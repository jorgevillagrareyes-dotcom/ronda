from __future__ import annotations

import json
import math
import re
import sqlite3
import unicodedata
from datetime import datetime
from typing import Any

from .audit import append_audit_event
from .repository import ConflictError, _new_id, ensure_present, get_episode, utc_iso
from .security import SessionPrincipal

ENCOUNTER_TYPES = frozenset(
    {"ADMISSION", "DAILY", "EVENT", "PREOPERATIVE", "POSTOPERATIVE", "OTHER"}
)
ENCOUNTER_STATUSES = frozenset({"DRAFT", "CONFIRMED", "CORRECTED"})
COMPONENT_TYPES = frozenset(
    {
        "SUBJECTIVE",
        "VITAL_SIGNS",
        "PHYSICAL_EXAM",
        "FLUID_BALANCE",
        "NUTRITION",
        "BOWEL_TRANSIT",
        "MOBILITY",
        "DEVICES",
    }
)
DATA_STATES = frozenset(
    {"MISSING", "RECORDED", "NOT_EVALUATED", "NOT_APPLICABLE", "UNKNOWN"}
)
DEVICE_STATUSES = frozenset({"ACTIVE", "REMOVED", "MALFUNCTIONING"})
RESULT_TYPES = frozenset({"QUANTITATIVE", "QUALITATIVE", "ORDINAL", "TEXT"})
LAB_STATUSES = frozenset({"AVAILABLE", "REVIEWED", "INCORPORATED"})
LAB_TRANSITIONS = {
    "AVAILABLE": frozenset({"REVIEWED"}),
    "REVIEWED": frozenset({"INCORPORATED"}),
    "INCORPORATED": frozenset(),
}
SOURCE_METHODS = frozenset({"INDIVIDUAL", "PANEL", "PASTED_TEXT"})
HUMAN_TREND_ASSESSMENTS = frozenset(
    {"IMPROVED", "WORSENED", "STABLE", "UNCERTAIN"}
)


def _text(
    value: Any, label: str, *, minimum: int = 0, maximum: int = 500
) -> str | None:
    parsed = str(value).strip() if value not in {None, ""} else None
    if parsed is None:
        if minimum:
            raise ValueError(f"{label} es obligatorio")
        return None
    if len(parsed) < minimum or len(parsed) > maximum:
        raise ValueError(f"{label} debe tener entre {minimum} y {maximum} caracteres")
    return parsed


def _expected(payload: dict[str, Any]) -> int:
    try:
        version = int(payload.get("expectedVersion"))
    except (TypeError, ValueError) as exc:
        raise ValueError("Debes enviar la versión esperada del registro") from exc
    if version < 1:
        raise ValueError("La versión esperada no es válida")
    return version


def _iso_datetime(value: Any, label: str, *, required: bool = False) -> str | None:
    parsed = _text(value, label, minimum=1 if required else 0, maximum=40)
    if parsed:
        try:
            datetime.fromisoformat(parsed.replace("Z", "+00:00"))
        except ValueError as exc:
            raise ValueError(f"{label} no es válida") from exc
    return parsed


def _episode_or_raise(
    connection: sqlite3.Connection, principal: SessionPrincipal, episode_id: str
) -> dict[str, Any]:
    episode = get_episode(connection, principal, episode_id)
    if not episode:
        raise LookupError("Episodio no encontrado")
    return episode


def _normalize(value: str) -> str:
    decomposed = unicodedata.normalize("NFKD", value.strip().lower())
    return " ".join(
        "".join(character for character in decomposed if not unicodedata.combining(character))
        .replace("µ", "u")
        .split()
    )


def _json_object(value: Any, label: str, *, maximum: int = 30_000) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValueError(f"{label} debe ser un objeto estructurado")
    encoded = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
    if len(encoded) > maximum:
        raise ValueError(f"{label} excede el tamaño permitido")
    _validate_nested_states(value)
    return value


def _validate_nested_states(value: Any) -> None:
    if isinstance(value, dict):
        if "state" in value and str(value["state"]).upper() not in DATA_STATES:
            raise ValueError("Un estado interno del componente clínico no es válido")
        for nested in value.values():
            _validate_nested_states(nested)
    elif isinstance(value, list):
        for nested in value:
            _validate_nested_states(nested)


def _encounter_row(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    encounter_id: str,
    episode_id: str | None = None,
) -> dict[str, Any] | None:
    params: list[Any] = [principal.user_id, encounter_id, principal.team_id]
    episode_clause = ""
    if episode_id:
        episode_clause = "AND ce.episode_id = ?"
        params.append(episode_id)
    row = connection.execute(
        f"""
        SELECT ce.*, author.display_name AS author_name,
               changer.display_name AS last_changed_by_name
        FROM clinical_encounters ce
        JOIN team_memberships tm ON tm.team_id = ce.team_id
            AND tm.user_id = ? AND tm.active = 1
        JOIN users author ON author.id = ce.author_user_id
        JOIN users changer ON changer.id = ce.last_changed_by
        WHERE ce.id = ? AND ce.team_id = ? {episode_clause}
        """,
        params,
    ).fetchone()
    return dict(row) if row else None


def _encounter_components(
    connection: sqlite3.Connection, encounter_id: str, team_id: str
) -> dict[str, dict[str, Any]]:
    rows = connection.execute(
        """
        SELECT * FROM clinical_encounter_components
        WHERE encounter_id = ? AND team_id = ? ORDER BY component_type
        """,
        (encounter_id, team_id),
    ).fetchall()
    result: dict[str, dict[str, Any]] = {}
    for row in rows:
        item = dict(row)
        item["content"] = json.loads(item.pop("content_json"))
        result[item["component_type"]] = item
    return result


def _encounter_snapshot(
    connection: sqlite3.Connection, encounter: dict[str, Any], team_id: str
) -> dict[str, Any]:
    keys = (
        "id",
        "episode_id",
        "encounter_type",
        "period_start",
        "period_end",
        "status",
        "author_user_id",
        "last_changed_by",
        "correction_reason",
        "corrects_version",
        "created_at",
        "updated_at",
        "confirmed_at",
        "version",
    )
    return {
        **{key: encounter.get(key) for key in keys},
        "components": _encounter_components(connection, encounter["id"], team_id),
    }


def _encounter_revision(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    encounter: dict[str, Any],
    *,
    kind: str,
    reason: str,
    previous_version: int | None,
    now: str,
) -> None:
    snapshot = _encounter_snapshot(connection, encounter, principal.team_id)
    connection.execute(
        """
        INSERT INTO clinical_encounter_revisions(
            id, encounter_id, episode_id, team_id, version, previous_version,
            change_kind, change_reason, snapshot_json, changed_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            _new_id(),
            encounter["id"],
            encounter["episode_id"],
            principal.team_id,
            encounter["version"],
            previous_version,
            kind,
            reason,
            json.dumps(snapshot, ensure_ascii=False, separators=(",", ":")),
            principal.user_id,
            now,
        ),
    )


def _save_components(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    encounter: dict[str, Any],
    payload_components: Any,
    *,
    reason: str,
    now: str,
) -> None:
    if payload_components is None:
        return
    if not isinstance(payload_components, dict):
        raise ValueError("Los componentes del encuentro deben ser un objeto")
    unknown = set(payload_components) - COMPONENT_TYPES
    if unknown:
        raise ValueError("Existe un componente de encuentro no reconocido")
    for component_type, raw in payload_components.items():
        if not isinstance(raw, dict):
            raise ValueError("Cada componente debe declarar estado y contenido")
        state = str(raw.get("state", "MISSING")).upper()
        if state not in DATA_STATES:
            raise ValueError("El estado del componente no es válido")
        content = _json_object(raw.get("content", {}), "El contenido clínico")
        content_json = json.dumps(content, ensure_ascii=False, separators=(",", ":"))
        current = connection.execute(
            """
            SELECT * FROM clinical_encounter_components
            WHERE encounter_id = ? AND team_id = ? AND component_type = ?
            """,
            (encounter["id"], principal.team_id, component_type),
        ).fetchone()
        if current:
            version = current["version"] + 1
            connection.execute(
                """
                UPDATE clinical_encounter_components
                SET data_state = ?, content_json = ?, author_user_id = ?,
                    updated_at = ?, version = ?
                WHERE id = ? AND team_id = ? AND version = ?
                """,
                (
                    state,
                    content_json,
                    principal.user_id,
                    now,
                    version,
                    current["id"],
                    principal.team_id,
                    current["version"],
                ),
            )
            component_id = current["id"]
        else:
            version = 1
            component_id = _new_id()
            connection.execute(
                """
                INSERT INTO clinical_encounter_components(
                    id, encounter_id, episode_id, team_id, component_type,
                    data_state, content_json, author_user_id, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    component_id,
                    encounter["id"],
                    encounter["episode_id"],
                    principal.team_id,
                    component_type,
                    state,
                    content_json,
                    principal.user_id,
                    now,
                    now,
                ),
            )
        connection.execute(
            """
            INSERT INTO clinical_encounter_component_revisions(
                id, component_id, encounter_id, episode_id, team_id, version,
                data_state, content_json, change_reason, changed_by, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                _new_id(),
                component_id,
                encounter["id"],
                encounter["episode_id"],
                principal.team_id,
                version,
                state,
                content_json,
                reason,
                principal.user_id,
                now,
            ),
        )


def create_encounter(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    _episode_or_raise(connection, principal, episode_id)
    encounter_type = str(payload.get("encounterType", "DAILY")).upper()
    if encounter_type not in ENCOUNTER_TYPES:
        raise ValueError("El tipo de encuentro no es válido")
    now = utc_iso()
    period_start = _iso_datetime(payload.get("periodStart"), "La fecha y hora del encuentro") or now
    period_end = _iso_datetime(payload.get("periodEnd"), "La fecha y hora de término") or period_start
    if datetime.fromisoformat(period_end.replace("Z", "+00:00")) < datetime.fromisoformat(period_start.replace("Z", "+00:00")):
        raise ValueError("El fin del período no puede preceder a su inicio")
    encounter_id = _new_id()
    connection.execute(
        """
        INSERT INTO clinical_encounters(
            id, episode_id, team_id, encounter_type, period_start, period_end,
            status, author_user_id, last_changed_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'DRAFT', ?, ?, ?, ?)
        """,
        (
            encounter_id,
            episode_id,
            principal.team_id,
            encounter_type,
            period_start,
            period_end,
            principal.user_id,
            principal.user_id,
            now,
            now,
        ),
    )
    encounter = _encounter_row(connection, principal, encounter_id)
    ensure_present(encounter, "encounter")
    _encounter_revision(
        connection,
        principal,
        encounter,
        kind="CREATED",
        reason="Encuentro vacío creado por el usuario",
        previous_version=None,
        now=now,
    )
    append_audit_event(
        connection,
        actor_user_id=principal.user_id,
        team_id=principal.team_id,
        action="CLINICAL_ENCOUNTER_CREATED",
        entity_type="ClinicalEncounter",
        entity_id=encounter_id,
        request_id=request_id,
        after=_encounter_snapshot(connection, encounter, principal.team_id),
        metadata={"componentsInherited": False},
    )
    return {**encounter, "components": {}}


def save_encounter_draft(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    encounter_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = _encounter_row(connection, principal, encounter_id)
    if not current:
        raise LookupError("Encuentro no encontrado")
    if current["status"] != "DRAFT":
        raise ValueError("Un encuentro confirmado solo puede cambiar mediante corrección")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("El encuentro cambió en otra sesión; recarga antes de guardar")
    reason = _text(payload.get("changeReason"), "El motivo del guardado", maximum=500) or "Borrador guardado por el usuario"
    before = _encounter_snapshot(connection, current, principal.team_id)
    now = utc_iso()
    _save_components(
        connection,
        principal,
        current,
        payload.get("components"),
        reason=reason,
        now=now,
    )
    cursor = connection.execute(
        """
        UPDATE clinical_encounters
        SET last_changed_by = ?, updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ? AND status = 'DRAFT'
        """,
        (principal.user_id, now, encounter_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("El encuentro fue modificado por otra sesión")
    updated = _encounter_row(connection, principal, encounter_id)
    ensure_present(updated, "updated")
    _encounter_revision(
        connection,
        principal,
        updated,
        kind="DRAFT_SAVED",
        reason=reason,
        previous_version=expected,
        now=now,
    )
    append_audit_event(
        connection,
        actor_user_id=principal.user_id,
        team_id=principal.team_id,
        action="CLINICAL_ENCOUNTER_DRAFT_SAVED",
        entity_type="ClinicalEncounter",
        entity_id=encounter_id,
        request_id=request_id,
        before=before,
        after=_encounter_snapshot(connection, updated, principal.team_id),
    )
    return {**updated, "components": _encounter_components(connection, encounter_id, principal.team_id)}


def confirm_encounter(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    encounter_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = _encounter_row(connection, principal, encounter_id)
    if not current:
        raise LookupError("Encuentro no encontrado")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("El encuentro cambió en otra sesión; recarga antes de confirmar")
    if current["status"] != "DRAFT":
        raise ValueError("Solo un borrador puede confirmarse")
    components = _encounter_components(connection, encounter_id, principal.team_id)
    if not components or all(item["data_state"] == "MISSING" for item in components.values()):
        raise ValueError("Debes registrar o declarar explícitamente al menos un componente")
    before = _encounter_snapshot(connection, current, principal.team_id)
    now = utc_iso()
    cursor = connection.execute(
        """
        UPDATE clinical_encounters
        SET status = 'CONFIRMED', confirmed_at = ?, last_changed_by = ?,
            updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ? AND status = 'DRAFT'
        """,
        (now, principal.user_id, now, encounter_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("El encuentro fue modificado por otra sesión")
    updated = _encounter_row(connection, principal, encounter_id)
    ensure_present(updated, "updated")
    _encounter_revision(
        connection,
        principal,
        updated,
        kind="CONFIRMED",
        reason="Encuentro confirmado por el usuario",
        previous_version=expected,
        now=now,
    )
    append_audit_event(
        connection,
        actor_user_id=principal.user_id,
        team_id=principal.team_id,
        action="CLINICAL_ENCOUNTER_CONFIRMED",
        entity_type="ClinicalEncounter",
        entity_id=encounter_id,
        request_id=request_id,
        before=before,
        after=_encounter_snapshot(connection, updated, principal.team_id),
    )
    return {**updated, "components": components}


def correct_encounter(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    encounter_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = _encounter_row(connection, principal, encounter_id)
    if not current:
        raise LookupError("Encuentro no encontrado")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("El encuentro cambió en otra sesión; recarga antes de corregir")
    if current["status"] not in {"CONFIRMED", "CORRECTED"}:
        raise ValueError("Solo un encuentro confirmado puede corregirse")
    reason = _text(payload.get("correctionReason"), "El motivo de corrección", minimum=3, maximum=500) or ""
    if not isinstance(payload.get("components"), dict) or not payload["components"]:
        raise ValueError("La corrección debe identificar al menos un componente")
    before = _encounter_snapshot(connection, current, principal.team_id)
    now = utc_iso()
    _save_components(
        connection,
        principal,
        current,
        payload["components"],
        reason=reason,
        now=now,
    )
    cursor = connection.execute(
        """
        UPDATE clinical_encounters
        SET status = 'CORRECTED', correction_reason = ?, corrects_version = ?,
            last_changed_by = ?, updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ?
        """,
        (reason, expected, principal.user_id, now, encounter_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("El encuentro fue modificado por otra sesión")
    updated = _encounter_row(connection, principal, encounter_id)
    ensure_present(updated, "updated")
    _encounter_revision(
        connection,
        principal,
        updated,
        kind="CORRECTED",
        reason=reason,
        previous_version=expected,
        now=now,
    )
    append_audit_event(
        connection,
        actor_user_id=principal.user_id,
        team_id=principal.team_id,
        action="CLINICAL_ENCOUNTER_CORRECTED",
        entity_type="ClinicalEncounter",
        entity_id=encounter_id,
        request_id=request_id,
        before=before,
        after=_encounter_snapshot(connection, updated, principal.team_id),
        metadata={"correctionReason": reason, "previousVersion": expected},
    )
    return {**updated, "components": _encounter_components(connection, encounter_id, principal.team_id)}


def get_encounter_history(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    encounter_id: str,
) -> dict[str, Any]:
    encounter = _encounter_row(connection, principal, encounter_id)
    if not encounter:
        raise LookupError("Encuentro no encontrado")
    revisions = []
    for row in connection.execute(
        """
        SELECT cer.*, u.display_name AS actor_name
        FROM clinical_encounter_revisions cer
        JOIN users u ON u.id = cer.changed_by
        WHERE cer.encounter_id = ? AND cer.team_id = ?
        ORDER BY cer.version DESC
        """,
        (encounter_id, principal.team_id),
    ).fetchall():
        item = dict(row)
        item["snapshot"] = json.loads(item.pop("snapshot_json"))
        revisions.append(item)
    return {
        "encounter": {**encounter, "components": _encounter_components(connection, encounter_id, principal.team_id)},
        "revisions": revisions,
    }


CATALOG_TABLES = frozenset({"analyte_catalog", "device_type_catalog"})


def _catalog_item(
    connection: sqlite3.Connection,
    table: str,
    principal: SessionPrincipal,
    item_id: str,
) -> dict[str, Any] | None:
    # El nombre de tabla es lo único que se interpola en todo el proyecto, y no puede
    # venir de una petición: la lista blanca lo deja demostrado en el sitio, no en un
    # comentario. Si mañana alguien llama esto con un nombre calculado, falla aquí.
    if table not in CATALOG_TABLES:
        raise ValueError(f"Tabla de catálogo no permitida: {table}")
    row = connection.execute(
        f"SELECT * FROM {table} WHERE id = ? AND active = 1 AND (team_id IS NULL OR team_id = ?)",
        (item_id, principal.team_id),
    ).fetchone()
    return dict(row) if row else None


def create_device_type(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    name = _text(payload.get("name"), "El tipo de dispositivo", minimum=2, maximum=100) or ""
    normalized = _normalize(name)
    item_id = _new_id()
    now = utc_iso()
    try:
        connection.execute(
            """
            INSERT INTO device_type_catalog(
                id, team_id, name, normalized_name, created_by, created_at
            ) VALUES (?, ?, ?, ?, ?, ?)
            """,
            (item_id, principal.team_id, name, normalized, principal.user_id, now),
        )
    except sqlite3.IntegrityError as exc:
        raise ValueError("Ya existe un tipo de dispositivo con ese nombre") from exc
    item = dict(connection.execute("SELECT * FROM device_type_catalog WHERE id = ?", (item_id,)).fetchone())
    append_audit_event(
        connection,
        actor_user_id=principal.user_id,
        team_id=principal.team_id,
        action="DEVICE_TYPE_CREATED",
        entity_type="DeviceTypeCatalog",
        entity_id=item_id,
        request_id=request_id,
        after=item,
    )
    return item


def _device_row(
    connection: sqlite3.Connection, principal: SessionPrincipal, device_id: str
) -> dict[str, Any] | None:
    row = connection.execute(
        """
        SELECT cd.*, dt.name AS device_type_name, u.display_name AS updated_by_name
        FROM clinical_devices cd
        JOIN device_type_catalog dt ON dt.id = cd.device_type_id
        JOIN team_memberships tm ON tm.team_id = cd.team_id
            AND tm.user_id = ? AND tm.active = 1
        JOIN users u ON u.id = cd.updated_by
        WHERE cd.id = ? AND cd.team_id = ?
        """,
        (principal.user_id, device_id, principal.team_id),
    ).fetchone()
    return dict(row) if row else None


def _device_revision(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    device: dict[str, Any],
    reason: str,
    now: str,
) -> None:
    keys = (
        "id", "episode_id", "device_type_id", "custom_label", "location",
        "installed_at", "status", "notes", "updated_by", "updated_at", "version",
    )
    snapshot = {key: device.get(key) for key in keys}
    connection.execute(
        """
        INSERT INTO clinical_device_revisions(
            id, device_id, episode_id, team_id, version, change_reason,
            snapshot_json, changed_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            _new_id(), device["id"], device["episode_id"], principal.team_id,
            device["version"], reason,
            json.dumps(snapshot, ensure_ascii=False, separators=(",", ":")),
            principal.user_id, now,
        ),
    )


def create_device(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    _episode_or_raise(connection, principal, episode_id)
    type_id = _text(payload.get("deviceTypeId"), "El tipo de dispositivo", minimum=1, maximum=100) or ""
    if not _catalog_item(connection, "device_type_catalog", principal, type_id):
        raise ValueError("El tipo de dispositivo no está disponible para este equipo")
    installed_at = _iso_datetime(payload.get("installedAt"), "La fecha de instalación")
    device_id = _new_id()
    now = utc_iso()
    connection.execute(
        """
        INSERT INTO clinical_devices(
            id, episode_id, team_id, device_type_id, custom_label, location,
            installed_at, status, notes, created_by, updated_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?, ?, ?, ?)
        """,
        (
            device_id, episode_id, principal.team_id, type_id,
            _text(payload.get("customLabel"), "La etiqueta", maximum=160),
            _text(payload.get("location"), "La ubicación", maximum=200),
            installed_at,
            _text(payload.get("notes"), "Las notas", maximum=1000),
            principal.user_id, principal.user_id, now, now,
        ),
    )
    device = _device_row(connection, principal, device_id)
    ensure_present(device, "device")
    _device_revision(connection, principal, device, "Dispositivo registrado por el usuario", now)
    append_audit_event(
        connection,
        actor_user_id=principal.user_id,
        team_id=principal.team_id,
        action="CLINICAL_DEVICE_CREATED",
        entity_type="ClinicalDevice",
        entity_id=device_id,
        request_id=request_id,
        after=device,
    )
    return device


def update_device(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    device_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = _device_row(connection, principal, device_id)
    if not current:
        raise LookupError("Dispositivo no encontrado")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("El dispositivo cambió en otra sesión; recarga antes de guardar")
    reason = _text(payload.get("changeReason"), "El motivo del cambio", minimum=3, maximum=500) or ""
    status = str(payload.get("status", current["status"])).upper()
    if status not in DEVICE_STATUSES:
        raise ValueError("El estado del dispositivo no es válido")
    before = dict(current)
    now = utc_iso()
    cursor = connection.execute(
        """
        UPDATE clinical_devices
        SET custom_label = ?, location = ?, installed_at = ?, status = ?, notes = ?,
            updated_by = ?, updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ?
        """,
        (
            _text(payload.get("customLabel"), "La etiqueta", maximum=160) if "customLabel" in payload else current["custom_label"],
            _text(payload.get("location"), "La ubicación", maximum=200) if "location" in payload else current["location"],
            _iso_datetime(payload.get("installedAt"), "La fecha de instalación") if "installedAt" in payload else current["installed_at"],
            status,
            _text(payload.get("notes"), "Las notas", maximum=1000) if "notes" in payload else current["notes"],
            principal.user_id, now, device_id, principal.team_id, expected,
        ),
    )
    if cursor.rowcount != 1:
        raise ConflictError("El dispositivo fue modificado por otra sesión")
    updated = _device_row(connection, principal, device_id)
    ensure_present(updated, "updated")
    _device_revision(connection, principal, updated, reason, now)
    append_audit_event(
        connection,
        actor_user_id=principal.user_id,
        team_id=principal.team_id,
        action="CLINICAL_DEVICE_UPDATED",
        entity_type="ClinicalDevice",
        entity_id=device_id,
        request_id=request_id,
        before=before,
        after=updated,
        metadata={"changeReason": reason},
    )
    return updated


def create_analyte(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    name = _text(payload.get("name"), "El nombre del analito", minimum=1, maximum=120) or ""
    result_type = str(payload.get("resultType", "QUANTITATIVE")).upper()
    if result_type not in RESULT_TYPES:
        raise ValueError("El tipo de resultado no es válido")
    analyte_id = _new_id()
    now = utc_iso()
    try:
        connection.execute(
            """
            INSERT INTO analyte_catalog(
                id, team_id, name, normalized_name, category, result_type,
                default_unit, created_by, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                analyte_id, principal.team_id, name, _normalize(name),
                (_text(payload.get("category"), "La categoría", maximum=80) or "OTRO").upper(),
                result_type,
                _text(payload.get("defaultUnit"), "La unidad sugerida", maximum=60),
                principal.user_id, now,
            ),
        )
    except sqlite3.IntegrityError as exc:
        raise ValueError("Ya existe un analito con ese nombre") from exc
    item = dict(connection.execute("SELECT * FROM analyte_catalog WHERE id = ?", (analyte_id,)).fetchone())
    append_audit_event(
        connection,
        actor_user_id=principal.user_id,
        team_id=principal.team_id,
        action="ANALYTE_CATALOG_CREATED",
        entity_type="AnalyteCatalog",
        entity_id=analyte_id,
        request_id=request_id,
        after=item,
    )
    return item


def list_analytes(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
) -> list[dict[str, Any]]:
    """Catálogo del equipo con las preferencias personales ya resueltas.

    La unidad mostrada es la del usuario cuando existe y la del catálogo si no; `favorite`
    y `preference_version` pertenecen al usuario, nunca al equipo.
    """
    return [dict(row) for row in connection.execute(
        """
        SELECT ac.id, ac.team_id, ac.name, ac.normalized_name, ac.category,
               ac.result_type, COALESCE(uap.default_unit, ac.default_unit) AS default_unit,
               ac.default_unit AS system_default_unit, ac.active, ac.created_by, ac.created_at,
               COALESCE(uap.version, 0) AS preference_version,
               COALESCE(uap.favorite, 0) AS favorite
        FROM analyte_catalog ac
        LEFT JOIN user_analyte_preferences uap
          ON uap.analyte_id = ac.id AND uap.team_id = ? AND uap.user_id = ?
        WHERE ac.active = 1 AND (ac.team_id IS NULL OR ac.team_id = ?)
        ORDER BY ac.category, ac.name COLLATE NOCASE
        """,
        (principal.team_id, principal.user_id, principal.team_id),
    ).fetchall()]


def list_panel_templates(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
) -> list[dict[str, Any]]:
    """Paneles frecuentes del equipo, con la unidad personal de cada examen ya resuelta."""
    panels = []
    for row in connection.execute(
        """
        SELECT * FROM lab_panel_templates
        WHERE active = 1 AND (team_id IS NULL OR team_id = ?)
        ORDER BY name COLLATE NOCASE
        """,
        (principal.team_id,),
    ).fetchall():
        panel = dict(row)
        panel["items"] = [dict(item) for item in connection.execute(
            """
            SELECT ac.id, ac.name, ac.result_type,
                   COALESCE(uap.default_unit, ac.default_unit) AS default_unit,
                   lpti.display_order
            FROM lab_panel_template_items lpti
            JOIN analyte_catalog ac ON ac.id = lpti.analyte_id
            LEFT JOIN user_analyte_preferences uap
              ON uap.analyte_id = ac.id AND uap.team_id = ? AND uap.user_id = ?
            WHERE lpti.panel_id = ? ORDER BY lpti.display_order
            """,
            (principal.team_id, principal.user_id, panel["id"]),
        ).fetchall()]
        panels.append(panel)
    return panels


def save_analyte_unit_preferences(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    payload: dict[str, Any],
    request_id: str,
) -> list[dict[str, Any]]:
    entries = payload.get("entries")
    if not isinstance(entries, list) or not entries:
        raise ValueError("Debes enviar al menos una unidad predeterminada")
    if len(entries) > 200:
        raise ValueError("La configuración contiene demasiados exámenes")
    now = utc_iso()
    saved: list[dict[str, Any]] = []
    for entry in entries:
        if not isinstance(entry, dict):
            raise ValueError("Cada preferencia de unidad debe ser un objeto")
        analyte_id = _text(entry.get("analyteId"), "El examen", minimum=1, maximum=100) or ""
        analyte = _catalog_item(connection, "analyte_catalog", principal, analyte_id)
        if not analyte:
            raise ValueError("El examen no está disponible para este equipo")
        try:
            expected = int(entry.get("expectedVersion", 0))
        except (TypeError, ValueError) as exc:
            raise ValueError("La versión de la preferencia no es válida") from exc
        current = connection.execute(
            """
            SELECT * FROM user_analyte_preferences
            WHERE user_id = ? AND team_id = ? AND analyte_id = ?
            """,
            (principal.user_id, principal.team_id, analyte_id),
        ).fetchone()
        current_item = dict(current) if current else None
        current_version = current_item["version"] if current_item else 0
        if current_version != expected:
            raise ConflictError("La configuración de unidades cambió en otra sesión; recarga antes de guardar")
        default_unit = _text(entry.get("defaultUnit"), "La unidad predeterminada", maximum=60)
        # Omitir "favorite" conserva el valor actual: guardar unidades no debe apagar
        # los favoritos, ni marcar un favorito debe borrar la unidad.
        if "favorite" in entry:
            if not isinstance(entry["favorite"], bool):
                raise ValueError("El examen favorito debe ser verdadero o falso")
            favorite = 1 if entry["favorite"] else 0
        else:
            favorite = current_item["favorite"] if current_item else 0
        if current_item:
            connection.execute(
                """
                UPDATE user_analyte_preferences
                SET default_unit = ?, favorite = ?, updated_at = ?, version = version + 1
                WHERE user_id = ? AND team_id = ? AND analyte_id = ? AND version = ?
                """,
                (default_unit, favorite, now, principal.user_id, principal.team_id, analyte_id, expected),
            )
        else:
            connection.execute(
                """
                INSERT INTO user_analyte_preferences(
                    user_id, team_id, analyte_id, default_unit, favorite, updated_at, version
                ) VALUES (?, ?, ?, ?, ?, ?, 1)
                """,
                (principal.user_id, principal.team_id, analyte_id, default_unit, favorite, now),
            )
        updated = dict(connection.execute(
            """
            SELECT * FROM user_analyte_preferences
            WHERE user_id = ? AND team_id = ? AND analyte_id = ?
            """,
            (principal.user_id, principal.team_id, analyte_id),
        ).fetchone())
        append_audit_event(
            connection,
            actor_user_id=principal.user_id,
            team_id=principal.team_id,
            action="ANALYTE_UNIT_PREFERENCE_UPDATED",
            entity_type="AnalyteUnitPreference",
            entity_id=analyte_id,
            request_id=request_id,
            before=current_item,
            after=updated,
        )
        saved.append(updated)
    return saved


def _lab_row(
    connection: sqlite3.Connection, principal: SessionPrincipal, lab_id: str
) -> dict[str, Any] | None:
    row = connection.execute(
        """
        SELECT lr.*, ac.name AS analyte_name, ac.category,
               author.display_name AS author_name, updater.display_name AS updated_by_name
        FROM lab_results lr
        JOIN analyte_catalog ac ON ac.id = lr.analyte_id
        JOIN team_memberships tm ON tm.team_id = lr.team_id
            AND tm.user_id = ? AND tm.active = 1
        JOIN users author ON author.id = lr.author_user_id
        JOIN users updater ON updater.id = lr.updated_by
        WHERE lr.id = ? AND lr.team_id = ?
        """,
        (principal.user_id, lab_id, principal.team_id),
    ).fetchone()
    return dict(row) if row else None


LAB_SNAPSHOT_KEYS = (
    "id", "episode_id", "encounter_id", "analyte_id", "original_name",
    "result_type", "value_numeric", "value_text", "unit",
    "reference_range_from_source", "source_flag", "specimen", "sample_datetime",
    "result_datetime", "source_method", "source_text", "status",
    "human_trend_assessment", "updated_by", "correction_reason",
    "corrects_version", "updated_at", "version",
)


def _lab_snapshot(lab: dict[str, Any]) -> dict[str, Any]:
    return {key: lab.get(key) for key in LAB_SNAPSHOT_KEYS}


def _lab_revision(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    lab: dict[str, Any],
    *,
    kind: str,
    reason: str,
    previous_version: int | None,
    now: str,
) -> None:
    connection.execute(
        """
        INSERT INTO lab_result_revisions(
            id, lab_result_id, episode_id, team_id, version, previous_version,
            change_kind, change_reason, snapshot_json, changed_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            _new_id(), lab["id"], lab["episode_id"], principal.team_id,
            lab["version"], previous_version, kind, reason,
            json.dumps(_lab_snapshot(lab), ensure_ascii=False, separators=(",", ":")),
            principal.user_id, now,
        ),
    )


def _lab_values(payload: dict[str, Any], analyte: dict[str, Any]) -> tuple[float | None, str | None]:
    if analyte["result_type"] == "QUANTITATIVE":
        try:
            value = float(str(payload.get("valueNumeric", "")).replace(",", "."))
        except (TypeError, ValueError) as exc:
            raise ValueError("El resultado cuantitativo requiere un valor numérico") from exc
        if not math.isfinite(value):
            raise ValueError("El valor numérico no es finito")
        return value, None
    return None, _text(payload.get("valueText"), "El resultado", minimum=1, maximum=4000)


def _create_lab_result(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    payload: dict[str, Any],
    request_id: str,
    *,
    source_method: str,
    source_text: str | None = None,
) -> dict[str, Any]:
    _episode_or_raise(connection, principal, episode_id)
    analyte_id = _text(payload.get("analyteId"), "El examen", minimum=1, maximum=100) or ""
    analyte = _catalog_item(connection, "analyte_catalog", principal, analyte_id)
    if not analyte:
        raise ValueError("El examen no está disponible para este equipo")
    value_numeric, value_text = _lab_values(payload, analyte)
    encounter_id = _text(payload.get("encounterId"), "El encuentro", maximum=100)
    if encounter_id and not _encounter_row(connection, principal, encounter_id, episode_id):
        raise ValueError("El encuentro vinculado no pertenece al episodio")
    human_assessment = _text(payload.get("humanTrendAssessment"), "La evaluación humana", maximum=20)
    if human_assessment:
        human_assessment = human_assessment.upper()
        if human_assessment not in HUMAN_TREND_ASSESSMENTS:
            raise ValueError("La evaluación humana de tendencia no es válida")
    unit = _text(payload.get("unit"), "La unidad", maximum=60)
    if unit is None:
        preference = connection.execute(
            """
            SELECT default_unit
            FROM user_analyte_preferences
            WHERE user_id = ? AND team_id = ? AND analyte_id = ?
            """,
            (principal.user_id, principal.team_id, analyte_id),
        ).fetchone()
        unit = preference["default_unit"] if preference and preference["default_unit"] else analyte["default_unit"]
    sample_datetime = _iso_datetime(payload.get("sampleDatetime"), "La fecha de muestra")
    if sample_datetime is None:
        # El piloto asume el día local de registro, sin inventar una hora.
        sample_datetime = datetime.now().astimezone().date().isoformat()
    lab_id = _new_id()
    now = utc_iso()
    connection.execute(
        """
        INSERT INTO lab_results(
            id, episode_id, team_id, encounter_id, analyte_id, original_name,
            result_type, value_numeric, value_text, unit,
            reference_range_from_source, source_flag, specimen, sample_datetime,
            result_datetime, source_method, source_text, status,
            human_trend_assessment, author_user_id, updated_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'REVIEWED', ?, ?, ?, ?, ?)
        """,
        (
            lab_id, episode_id, principal.team_id, encounter_id, analyte_id,
            _text(payload.get("originalName"), "El nombre original", maximum=120) or analyte["name"],
            analyte["result_type"], value_numeric, value_text,
            unit,
            _text(payload.get("referenceRangeFromSource"), "El rango de referencia", maximum=200),
            _text(payload.get("sourceFlag"), "La bandera de la fuente", maximum=60),
            _text(payload.get("specimen"), "La muestra", maximum=100),
            sample_datetime,
            _iso_datetime(payload.get("resultDatetime"), "La fecha de resultado"),
            source_method, source_text, human_assessment,
            principal.user_id, principal.user_id, now, now,
        ),
    )
    lab = _lab_row(connection, principal, lab_id)
    ensure_present(lab, "lab")
    reason = "Resultado registrado y confirmado por el usuario"
    _lab_revision(connection, principal, lab, kind="CREATED", reason=reason, previous_version=None, now=now)
    connection.execute(
        """
        INSERT INTO lab_result_state_transitions(
            id, lab_result_id, episode_id, team_id, from_status, to_status,
            reason, actor_user_id, occurred_at, version_before, version_after
        ) VALUES (?, ?, ?, ?, NULL, 'REVIEWED', ?, ?, ?, 0, 1)
        """,
        (_new_id(), lab_id, episode_id, principal.team_id, reason, principal.user_id, now),
    )
    append_audit_event(
        connection,
        actor_user_id=principal.user_id,
        team_id=principal.team_id,
        action="LAB_RESULT_CREATED",
        entity_type="LaboratoryResult",
        entity_id=lab_id,
        request_id=request_id,
        after=_lab_snapshot(lab),
        metadata={"sourceMethod": source_method, "humanConfirmed": True},
    )
    return lab


def create_lab_result(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    if payload.get("humanConfirmed") is not True:
        raise ValueError("El usuario debe confirmar explícitamente el resultado")
    return _create_lab_result(
        connection, principal, episode_id, payload, request_id, source_method="INDIVIDUAL"
    )


def correct_lab_result(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    lab_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = _lab_row(connection, principal, lab_id)
    if not current:
        raise LookupError("Resultado de laboratorio no encontrado")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("El resultado cambió en otra sesión; recarga antes de corregir")
    reason = _text(payload.get("correctionReason"), "El motivo de corrección", minimum=3, maximum=500) or ""
    analyte_id = _text(
        payload.get("analyteId", current["analyte_id"]),
        "El examen",
        minimum=1,
        maximum=100,
    ) or ""
    analyte = _catalog_item(connection, "analyte_catalog", principal, analyte_id)
    if not analyte:
        raise ValueError("El examen no está disponible para este equipo")
    values_payload = {
        "valueNumeric": payload.get("valueNumeric", current["value_numeric"]),
        "valueText": payload.get("valueText", current["value_text"]),
    }
    value_numeric, value_text = _lab_values(values_payload, analyte)
    human_assessment = payload.get("humanTrendAssessment", current["human_trend_assessment"])
    if human_assessment not in {None, ""}:
        human_assessment = str(human_assessment).upper()
        if human_assessment not in HUMAN_TREND_ASSESSMENTS:
            raise ValueError("La evaluación humana de tendencia no es válida")
    else:
        human_assessment = None
    before = _lab_snapshot(current)
    now = utc_iso()
    cursor = connection.execute(
        """
        UPDATE lab_results
        SET analyte_id = ?, original_name = ?, result_type = ?,
            value_numeric = ?, value_text = ?, unit = ?,
            reference_range_from_source = ?, source_flag = ?, specimen = ?,
            sample_datetime = ?, result_datetime = ?, human_trend_assessment = ?,
            correction_reason = ?, corrects_version = ?, updated_by = ?,
            updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ?
        """,
        (
            analyte_id,
            analyte["name"] if analyte_id != current["analyte_id"] else current["original_name"],
            analyte["result_type"], value_numeric, value_text,
            _text(payload.get("unit"), "La unidad", maximum=60) if "unit" in payload else current["unit"],
            _text(payload.get("referenceRangeFromSource"), "El rango de referencia", maximum=200) if "referenceRangeFromSource" in payload else current["reference_range_from_source"],
            _text(payload.get("sourceFlag"), "La bandera", maximum=60) if "sourceFlag" in payload else current["source_flag"],
            _text(payload.get("specimen"), "La muestra", maximum=100) if "specimen" in payload else current["specimen"],
            _iso_datetime(payload.get("sampleDatetime"), "La fecha de muestra") if "sampleDatetime" in payload else current["sample_datetime"],
            _iso_datetime(payload.get("resultDatetime"), "La fecha de resultado") if "resultDatetime" in payload else current["result_datetime"],
            human_assessment, reason, expected, principal.user_id, now,
            lab_id, principal.team_id, expected,
        ),
    )
    if cursor.rowcount != 1:
        raise ConflictError("El resultado fue modificado por otra sesión")
    updated = _lab_row(connection, principal, lab_id)
    ensure_present(updated, "updated")
    _lab_revision(connection, principal, updated, kind="CORRECTED", reason=reason, previous_version=expected, now=now)
    append_audit_event(
        connection,
        actor_user_id=principal.user_id,
        team_id=principal.team_id,
        action="LAB_RESULT_CORRECTED",
        entity_type="LaboratoryResult",
        entity_id=lab_id,
        request_id=request_id,
        before=before,
        after=_lab_snapshot(updated),
        metadata={"correctionReason": reason, "previousVersion": expected},
    )
    return updated


def transition_lab_result(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    lab_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = _lab_row(connection, principal, lab_id)
    if not current:
        raise LookupError("Resultado de laboratorio no encontrado")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("El resultado cambió en otra sesión; recarga antes de continuar")
    target = str(payload.get("targetStatus", "")).upper()
    if target not in LAB_STATUSES or target not in LAB_TRANSITIONS[current["status"]]:
        raise ValueError("La transición del resultado no es válida")
    reason = _text(payload.get("reason"), "El motivo de la transición", minimum=3, maximum=500) or ""
    before = _lab_snapshot(current)
    now = utc_iso()
    cursor = connection.execute(
        """
        UPDATE lab_results SET status = ?, updated_by = ?, updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ?
        """,
        (target, principal.user_id, now, lab_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("El resultado fue modificado por otra sesión")
    updated = _lab_row(connection, principal, lab_id)
    ensure_present(updated, "updated")
    _lab_revision(connection, principal, updated, kind="TRANSITIONED", reason=reason, previous_version=expected, now=now)
    connection.execute(
        """
        INSERT INTO lab_result_state_transitions(
            id, lab_result_id, episode_id, team_id, from_status, to_status,
            reason, actor_user_id, occurred_at, version_before, version_after
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (_new_id(), lab_id, current["episode_id"], principal.team_id, current["status"], target, reason, principal.user_id, now, expected, updated["version"]),
    )
    append_audit_event(
        connection,
        actor_user_id=principal.user_id,
        team_id=principal.team_id,
        action="LAB_RESULT_STATUS_CHANGED",
        entity_type="LaboratoryResult",
        entity_id=lab_id,
        request_id=request_id,
        before=before,
        after=_lab_snapshot(updated),
        metadata={"reason": reason},
    )
    return updated


def get_lab_result_history(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    lab_id: str,
) -> dict[str, Any]:
    result = _lab_row(connection, principal, lab_id)
    if not result:
        raise LookupError("Resultado de laboratorio no encontrado")
    revisions = []
    for row in connection.execute(
        """
        SELECT lrr.*, u.display_name AS actor_name
        FROM lab_result_revisions lrr
        JOIN users u ON u.id = lrr.changed_by
        WHERE lrr.lab_result_id = ? AND lrr.team_id = ?
        ORDER BY lrr.version DESC
        """,
        (lab_id, principal.team_id),
    ).fetchall():
        item = dict(row)
        item["snapshot"] = json.loads(item.pop("snapshot_json"))
        revisions.append(item)
    transitions = [dict(row) for row in connection.execute(
        """
        SELECT lrst.*, u.display_name AS actor_name
        FROM lab_result_state_transitions lrst
        JOIN users u ON u.id = lrst.actor_user_id
        WHERE lrst.lab_result_id = ? AND lrst.team_id = ?
        ORDER BY lrst.occurred_at DESC
        """,
        (lab_id, principal.team_id),
    ).fetchall()]
    return {"result": result, "revisions": revisions, "transitions": transitions}


def _panel_draft_row(
    connection: sqlite3.Connection, principal: SessionPrincipal, draft_id: str
) -> dict[str, Any] | None:
    row = connection.execute(
        """
        SELECT lpd.*, lpt.name AS panel_name
        FROM lab_panel_drafts lpd
        LEFT JOIN lab_panel_templates lpt ON lpt.id = lpd.panel_id
        JOIN team_memberships tm ON tm.team_id = lpd.team_id
            AND tm.user_id = ? AND tm.active = 1
        WHERE lpd.id = ? AND lpd.team_id = ?
        """,
        (principal.user_id, draft_id, principal.team_id),
    ).fetchone()
    if not row:
        return None
    item = dict(row)
    item["entries"] = json.loads(item.pop("entries_json"))
    return item


def _panel_revision(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    draft: dict[str, Any],
    reason: str,
    now: str,
) -> None:
    connection.execute(
        """
        INSERT INTO lab_panel_draft_revisions(
            id, draft_id, episode_id, team_id, version, change_reason,
            snapshot_json, changed_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (_new_id(), draft["id"], draft["episode_id"], principal.team_id, draft["version"], reason, json.dumps(draft, ensure_ascii=False, separators=(",", ":")), principal.user_id, now),
    )


def create_panel_draft(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    _episode_or_raise(connection, principal, episode_id)
    panel_id = _text(payload.get("panelId"), "El panel", minimum=1, maximum=100) or ""
    panel = connection.execute(
        "SELECT * FROM lab_panel_templates WHERE id = ? AND active = 1 AND (team_id IS NULL OR team_id = ?)",
        (panel_id, principal.team_id),
    ).fetchone()
    if not panel:
        raise ValueError("El panel no está disponible para este equipo")
    entries = [
        {
            "analyteId": row["id"],
            "analyteName": row["name"],
            "resultType": row["result_type"],
            "defaultUnit": row["default_unit"],
            "valueNumeric": None,
            "valueText": None,
            "unit": None,
            "referenceRangeFromSource": None,
        }
        for row in connection.execute(
            """
            SELECT ac.* FROM lab_panel_template_items lpti
            JOIN analyte_catalog ac ON ac.id = lpti.analyte_id
            WHERE lpti.panel_id = ? ORDER BY lpti.display_order
            """,
            (panel_id,),
        ).fetchall()
    ]
    draft_id = _new_id()
    now = utc_iso()
    connection.execute(
        """
        INSERT INTO lab_panel_drafts(
            id, episode_id, team_id, panel_id, sample_datetime, entries_json,
            status, created_by, updated_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'DRAFT', ?, ?, ?, ?)
        """,
        (draft_id, episode_id, principal.team_id, panel_id, _iso_datetime(payload.get("sampleDatetime"), "La fecha de muestra"), json.dumps(entries, ensure_ascii=False, separators=(",", ":")), principal.user_id, principal.user_id, now, now),
    )
    draft = _panel_draft_row(connection, principal, draft_id)
    ensure_present(draft, "draft")
    _panel_revision(connection, principal, draft, "Borrador de panel creado por el usuario", now)
    append_audit_event(
        connection,
        actor_user_id=principal.user_id,
        team_id=principal.team_id,
        action="LAB_PANEL_DRAFT_CREATED",
        entity_type="LabPanelDraft",
        entity_id=draft_id,
        request_id=request_id,
        after=draft,
        metadata={"createsResults": False},
    )
    return draft


def _validated_panel_entries(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    value: Any,
) -> list[dict[str, Any]]:
    if not isinstance(value, list) or len(value) > 100:
        raise ValueError("Las entradas del panel no son válidas")
    entries: list[dict[str, Any]] = []
    for raw in value:
        if not isinstance(raw, dict):
            raise ValueError("Una entrada del panel no es válida")
        analyte_id = _text(raw.get("analyteId"), "El analito", minimum=1, maximum=100) or ""
        analyte = _catalog_item(connection, "analyte_catalog", principal, analyte_id)
        if not analyte:
            raise ValueError("Una entrada usa un analito no disponible")
        entry = {
            "analyteId": analyte_id,
            "analyteName": analyte["name"],
            "resultType": analyte["result_type"],
            "defaultUnit": analyte["default_unit"],
            "valueNumeric": raw.get("valueNumeric"),
            "valueText": raw.get("valueText"),
            "unit": _text(raw.get("unit"), "La unidad", maximum=60),
            "referenceRangeFromSource": _text(raw.get("referenceRangeFromSource"), "El rango", maximum=200),
        }
        entries.append(entry)
    return entries


def save_panel_draft(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    draft_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = _panel_draft_row(connection, principal, draft_id)
    if not current:
        raise LookupError("Borrador de panel no encontrado")
    if current["status"] != "DRAFT":
        raise ValueError("El panel ya no es un borrador editable")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("El panel cambió en otra sesión; recarga antes de guardar")
    entries = _validated_panel_entries(connection, principal, payload.get("entries", current["entries"]))
    now = utc_iso()
    cursor = connection.execute(
        """
        UPDATE lab_panel_drafts
        SET sample_datetime = ?, entries_json = ?, updated_by = ?, updated_at = ?,
            version = version + 1
        WHERE id = ? AND team_id = ? AND version = ? AND status = 'DRAFT'
        """,
        (_iso_datetime(payload.get("sampleDatetime"), "La fecha de muestra") if "sampleDatetime" in payload else current["sample_datetime"], json.dumps(entries, ensure_ascii=False, separators=(",", ":")), principal.user_id, now, draft_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("El panel fue modificado por otra sesión")
    updated = _panel_draft_row(connection, principal, draft_id)
    ensure_present(updated, "updated")
    _panel_revision(connection, principal, updated, "Borrador de panel guardado", now)
    append_audit_event(
        connection,
        actor_user_id=principal.user_id,
        team_id=principal.team_id,
        action="LAB_PANEL_DRAFT_SAVED",
        entity_type="LabPanelDraft",
        entity_id=draft_id,
        request_id=request_id,
        before=current,
        after=updated,
        metadata={"createsResults": False},
    )
    return updated


def confirm_panel_draft(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    draft_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = _panel_draft_row(connection, principal, draft_id)
    if not current:
        raise LookupError("Borrador de panel no encontrado")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("El panel cambió en otra sesión; recarga antes de confirmar")
    if current["status"] != "DRAFT":
        raise ValueError("El panel ya fue resuelto")
    if payload.get("humanConfirmed") is not True:
        raise ValueError("El usuario debe confirmar explícitamente el panel")
    # The HTTP handler owns a single transaction: latest edits, results and
    # revisions either commit together or all roll back. Older clients may
    # still confirm an already-saved draft without supplying entries.
    if "entries" in payload:
        current = save_panel_draft(connection, principal, draft_id, payload, request_id)
        expected = current["version"]
    completed: list[dict[str, Any]] = []
    for index, entry in enumerate(current["entries"]):
        has_value = entry.get("valueNumeric") not in {None, ""} or entry.get("valueText") not in {None, ""}
        if not has_value:
            continue
        result_payload = {
            **entry,
            "sampleDatetime": current["sample_datetime"],
            "originalName": entry["analyteName"],
        }
        completed.append(
            _create_lab_result(
                connection,
                principal,
                current["episode_id"],
                result_payload,
                f"{request_id}:result:{index}",
                source_method="PANEL",
            )
        )
    if not completed:
        raise ValueError("El panel no contiene resultados para confirmar")
    now = utc_iso()
    cursor = connection.execute(
        """
        UPDATE lab_panel_drafts
        SET status = 'CONFIRMED', confirmed_at = ?, updated_by = ?, updated_at = ?,
            version = version + 1
        WHERE id = ? AND team_id = ? AND version = ? AND status = 'DRAFT'
        """,
        (now, principal.user_id, now, draft_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("El panel fue modificado por otra sesión")
    updated = _panel_draft_row(connection, principal, draft_id)
    ensure_present(updated, "updated")
    _panel_revision(connection, principal, updated, "Panel confirmado por el usuario", now)
    append_audit_event(
        connection,
        actor_user_id=principal.user_id,
        team_id=principal.team_id,
        action="LAB_PANEL_CONFIRMED",
        entity_type="LabPanelDraft",
        entity_id=draft_id,
        request_id=request_id,
        before=current,
        after=updated,
        metadata={"resultsCreated": len(completed), "humanConfirmed": True},
    )
    return {"draft": updated, "results": completed}


STRICT_LAB_LINE = re.compile(
    r"^\s*([A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 .()/_-]{1,120})\s*[:=]\s*(-?\d+(?:[.,]\d+)?)\s*([^\s].{0,59})?\s*$"
)
LAB_ALIASES = {
    "hb": "hemoglobina",
    "hgb": "hemoglobina",
    "gb": "leucocitos",
    "leu": "leucocitos",
    "leucos": "leucocitos",
    "wbc": "leucocitos",
    "plt": "plaquetas",
    "plaq": "plaquetas",
    "pcr": "proteina c reactiva",
    "crp": "proteina c reactiva",
    "crea": "creatinina",
    "creat": "creatinina",
    "bun": "nitrogeno ureico",
    "na": "sodio",
    "k": "potasio",
    "cl": "cloro",
    "hco3": "bicarbonato",
    "bt": "bilirrubina total",
    "got": "ast",
    "gpt": "alt",
    "fa": "fosfatasa alcalina",
}


def _text_draft_row(
    connection: sqlite3.Connection, principal: SessionPrincipal, draft_id: str
) -> dict[str, Any] | None:
    row = connection.execute(
        """
        SELECT ltd.* FROM lab_text_extraction_drafts ltd
        JOIN team_memberships tm ON tm.team_id = ltd.team_id
            AND tm.user_id = ? AND tm.active = 1
        WHERE ltd.id = ? AND ltd.team_id = ?
        """,
        (principal.user_id, draft_id, principal.team_id),
    ).fetchone()
    if not row:
        return None
    item = dict(row)
    item["proposed"] = json.loads(item.pop("proposed_json"))
    item["unrecognized"] = json.loads(item.pop("unrecognized_json"))
    return item


def _text_revision(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    draft: dict[str, Any],
    reason: str,
    now: str,
) -> None:
    connection.execute(
        """
        INSERT INTO lab_text_extraction_draft_revisions(
            id, draft_id, episode_id, team_id, version, change_reason,
            snapshot_json, changed_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (_new_id(), draft["id"], draft["episode_id"], principal.team_id, draft["version"], reason, json.dumps(draft, ensure_ascii=False, separators=(",", ":")), principal.user_id, now),
    )


def create_text_extraction_draft(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    _episode_or_raise(connection, principal, episode_id)
    raw_text = _text(payload.get("rawText"), "El texto pegado", minimum=1, maximum=20_000) or ""
    analytes = [dict(row) for row in connection.execute(
        """
        SELECT * FROM analyte_catalog
        WHERE active = 1 AND (team_id IS NULL OR team_id = ?)
        ORDER BY CASE WHEN team_id = ? THEN 0 ELSE 1 END
        """,
        (principal.team_id, principal.team_id),
    ).fetchall()]
    by_name = {item["normalized_name"]: item for item in analytes}
    proposed: list[dict[str, Any]] = []
    unrecognized: list[dict[str, Any]] = []
    for line_number, raw_line in enumerate(raw_text.splitlines(), start=1):
        line = raw_line.strip()
        if not line:
            continue
        match = STRICT_LAB_LINE.fullmatch(line)
        if not match:
            unrecognized.append({"lineNumber": line_number, "raw": line, "reason": "Formato no reconocido; no se adivinó un valor"})
            continue
        name, raw_value, unit = match.groups()
        normalized = _normalize(name)
        normalized = LAB_ALIASES.get(normalized, normalized)
        analyte = by_name.get(normalized)
        if not analyte or analyte["result_type"] != "QUANTITATIVE":
            unrecognized.append({"lineNumber": line_number, "raw": line, "reason": "Analito cuantitativo no reconocido en el catálogo"})
            continue
        proposed.append({
            "index": len(proposed),
            "lineNumber": line_number,
            "raw": line,
            "analyteId": analyte["id"],
            "analyteName": analyte["name"],
            "resultType": analyte["result_type"],
            "valueNumeric": float(raw_value.replace(",", ".")),
            "unit": unit.strip() if unit else None,
        })
    draft_id = _new_id()
    now = utc_iso()
    connection.execute(
        """
        INSERT INTO lab_text_extraction_drafts(
            id, episode_id, team_id, raw_text, proposed_json,
            unrecognized_json, status, created_by, updated_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'DRAFT', ?, ?, ?, ?)
        """,
        (draft_id, episode_id, principal.team_id, raw_text, json.dumps(proposed, ensure_ascii=False, separators=(",", ":")), json.dumps(unrecognized, ensure_ascii=False, separators=(",", ":")), principal.user_id, principal.user_id, now, now),
    )
    draft = _text_draft_row(connection, principal, draft_id)
    ensure_present(draft, "draft")
    _text_revision(connection, principal, draft, "Extracción propuesta; sin resultados creados", now)
    append_audit_event(
        connection,
        actor_user_id=principal.user_id,
        team_id=principal.team_id,
        action="LAB_TEXT_EXTRACTION_PROPOSED",
        entity_type="LabTextExtractionDraft",
        entity_id=draft_id,
        request_id=request_id,
        after=draft,
        metadata={"createsResults": False, "proposed": len(proposed), "unrecognized": len(unrecognized)},
    )
    return draft


def confirm_text_extraction_draft(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    draft_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = _text_draft_row(connection, principal, draft_id)
    if not current:
        raise LookupError("Borrador de extracción no encontrado")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("La extracción cambió en otra sesión; recarga antes de confirmar")
    if current["status"] != "DRAFT":
        raise ValueError("La extracción ya fue resuelta")
    if payload.get("humanConfirmed") is not True:
        raise ValueError("El usuario debe confirmar explícitamente las líneas")
    indexes = payload.get("confirmedIndexes")
    if not isinstance(indexes, list) or not indexes:
        raise ValueError("Debes seleccionar al menos una línea reconocida")
    try:
        selected = {int(index) for index in indexes}
    except (TypeError, ValueError) as exc:
        raise ValueError("La selección de líneas no es válida") from exc
    available = {item["index"]: item for item in current["proposed"]}
    if not selected <= set(available):
        raise ValueError("La selección contiene una línea no propuesta")
    results = []
    sample_datetime = _iso_datetime(payload.get("sampleDatetime"), "La fecha de muestra")
    for index in sorted(selected):
        line = available[index]
        result_payload = {
            **line,
            "sampleDatetime": sample_datetime,
            "originalName": line["analyteName"],
        }
        results.append(
            _create_lab_result(
                connection,
                principal,
                current["episode_id"],
                result_payload,
                f"{request_id}:result:{index}",
                source_method="PASTED_TEXT",
                source_text=current["raw_text"],
            )
        )
    now = utc_iso()
    cursor = connection.execute(
        """
        UPDATE lab_text_extraction_drafts
        SET status = 'CONFIRMED', confirmed_at = ?, updated_by = ?,
            updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ? AND status = 'DRAFT'
        """,
        (now, principal.user_id, now, draft_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("La extracción fue modificada por otra sesión")
    updated = _text_draft_row(connection, principal, draft_id)
    ensure_present(updated, "updated")
    _text_revision(connection, principal, updated, "Líneas confirmadas por el usuario", now)
    append_audit_event(
        connection,
        actor_user_id=principal.user_id,
        team_id=principal.team_id,
        action="LAB_TEXT_EXTRACTION_CONFIRMED",
        entity_type="LabTextExtractionDraft",
        entity_id=draft_id,
        request_id=request_id,
        before=current,
        after=updated,
        metadata={"resultsCreated": len(results), "humanConfirmed": True},
    )
    return {"draft": updated, "results": results}


def _lab_trends(results: list[dict[str, Any]]) -> list[dict[str, Any]]:
    grouped: dict[tuple[str, str], list[dict[str, Any]]] = {}
    for result in results:
        if result["result_type"] != "QUANTITATIVE":
            continue
        unit_key = _normalize(result["unit"] or "[sin unidad]")
        grouped.setdefault((result["analyte_id"], unit_key), []).append(result)
    trends: list[dict[str, Any]] = []
    for (analyte_id, unit_key), items in grouped.items():
        items.sort(key=lambda item: (item["sample_datetime"] or item["result_datetime"] or item["created_at"], item["created_at"]))
        points = []
        previous: float | None = None
        for item in items:
            value = float(item["value_numeric"])
            delta = None if previous is None else value - previous
            percent = None if previous in {None, 0.0} else (delta / previous) * 100
            direction = None
            if delta is not None:
                direction = "INCREASED" if delta > 0 else "DECREASED" if delta < 0 else "UNCHANGED"
            points.append({
                "id": item["id"],
                "at": item["sample_datetime"] or item["result_datetime"] or item["created_at"],
                "value": value,
                "unit": item["unit"],
                "delta": delta,
                "percentDelta": percent,
                "direction": direction,
                "humanTrendAssessment": item["human_trend_assessment"],
            })
            previous = value
        trends.append({
            "analyteId": analyte_id,
            "analyteName": items[-1]["analyte_name"],
            "unit": items[-1]["unit"],
            "comparabilityKey": unit_key,
            "points": points,
            "automaticClinicalAssessment": None,
        })
    trends.sort(key=lambda item: item["analyteName"].casefold())
    return trends


# Cálculos pareados de líquidos.
#
# Son ARITMÉTICA sobre dos valores que el usuario registró, no una conclusión: Ronda
# divide o resta y muestra el número junto a sus dos orígenes con su fecha. No dice
# «exudado», «trasudado», «hipertensión portal» ni «meningitis bacteriana», y el umbral
# se imprime como referencia de la guía, nunca como veredicto. La interpretación es del
# médico tratante, y por eso cada cálculo viaja con los dos valores que lo formaron: si
# uno está mal transcrito, se ve.
#
# Decisión de Jorge del 11-09-2026: quería los cálculos hechos porque de todas maneras es
# él quien interpreta. Lo que no se hace es dar el paso siguiente por él.
FLUID_CALCULATIONS = (
    {
        "id": "pleural-protein-ratio", "operation": "ratio",
        "label": "Proteínas líquido/suero",
        "fluid": "analyte-fluid-protein", "blood": "analyte-total-protein",
        "reference": "Criterios de Light (BTS 2023): la razón > 0,5 acompaña a un exudado.",
    },
    {
        "id": "pleural-ldh-ratio", "operation": "ratio",
        "label": "LDH líquido/suero",
        "fluid": "analyte-fluid-ldh", "blood": "analyte-ldh",
        "reference": "Criterios de Light (BTS 2023): la razón > 0,6 acompaña a un exudado.",
    },
    # El gradiente de albúmina sale de los mismos dos exámenes en pleura y en ascitis. Es
    # un solo número y se publica una vez, con las dos referencias, en vez de repetirlo.
    {
        "id": "albumin-gradient", "operation": "gradient",
        "label": "Gradiente de albúmina suero − líquido",
        "fluid": "analyte-fluid-albumin", "blood": "analyte-albumin",
        "reference": "Ascitis (AASLD 2021): ≥ 1,1 g/dL acompaña a hipertensión portal. "
                     "Pleura: ≤ 1,2 g/dL acompaña a un exudado, útil si hubo diuréticos.",
    },
    {
        "id": "csf-glucose-ratio", "operation": "ratio",
        "label": "Glucosa LCR/sangre",
        "fluid": "analyte-fluid-glucose", "blood": "analyte-glucose",
        "reference": "OMS 2025: la razón se informa junto a la glucosa del LCR.",
    },
)
PAIRED_SAMPLE_HOURS = 24


def _sample_moment(result: dict[str, Any]) -> str:
    return str(result.get("sample_datetime") or result.get("result_datetime") or result.get("created_at") or "")


def _hours_between(first: str, second: str) -> float | None:
    """Horas entre dos marcas. Una fecha sin hora vale como el inicio de ese día."""
    try:
        left = datetime.fromisoformat(first.replace("Z", "+00:00"))
        right = datetime.fromisoformat(second.replace("Z", "+00:00"))
    except ValueError:
        return None
    if (left.tzinfo is None) != (right.tzinfo is None):
        left, right = left.replace(tzinfo=None), right.replace(tzinfo=None)
    return abs((left - right).total_seconds()) / 3600


def _latest_quantitative(results: list[dict[str, Any]], analyte_id: str) -> dict[str, Any] | None:
    """El resultado más reciente de un examen. La lista ya llega ordenada de nuevo a viejo."""
    for result in results:
        if result["analyte_id"] == analyte_id and result.get("value_numeric") is not None:
            return result
    return None


def _fluid_calculations(results: list[dict[str, Any]]) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    for definition in FLUID_CALCULATIONS:
        fluid = _latest_quantitative(results, definition["fluid"])
        blood = _latest_quantitative(results, definition["blood"])
        if not fluid or not blood:
            continue
        # Comparar números en unidades distintas produciría una cifra falsa: no se calcula.
        if _normalize(fluid["unit"] or "") != _normalize(blood["unit"] or ""):
            continue
        fluid_value, blood_value = float(fluid["value_numeric"]), float(blood["value_numeric"])
        if definition["operation"] == "ratio":
            if blood_value == 0:
                continue
            value, unit = fluid_value / blood_value, None
        else:
            value, unit = blood_value - fluid_value, blood["unit"]
        horas = _hours_between(_sample_moment(fluid), _sample_moment(blood))
        items.append({
            "id": definition["id"],
            "label": definition["label"],
            "value": round(value, 2),
            "unit": unit,
            "reference": definition["reference"],
            "fluidResult": {
                "analyteId": fluid["analyte_id"], "analyteName": fluid["analyte_name"],
                "value": fluid_value, "unit": fluid["unit"], "sampleAt": _sample_moment(fluid),
            },
            "bloodResult": {
                "analyteId": blood["analyte_id"], "analyteName": blood["analyte_name"],
                "value": blood_value, "unit": blood["unit"], "sampleAt": _sample_moment(blood),
            },
            "hoursApart": None if horas is None else round(horas, 1),
            # Una muestra lejana no invalida el número, pero cambia cuánto vale: se avisa.
            "pairedSample": horas is not None and horas <= PAIRED_SAMPLE_HOURS,
            "automaticClinicalAssessment": None,
        })
    return items


def get_clinical_bundle(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
) -> dict[str, Any]:
    episode = _episode_or_raise(connection, principal, episode_id)
    encounters = []
    for row in connection.execute(
        """
        SELECT ce.*, u.display_name AS author_name
        FROM clinical_encounters ce JOIN users u ON u.id = ce.author_user_id
        WHERE ce.episode_id = ? AND ce.team_id = ?
        ORDER BY ce.period_start DESC, ce.created_at DESC
        """,
        (episode_id, principal.team_id),
    ).fetchall():
        item = dict(row)
        item["components"] = _encounter_components(connection, item["id"], principal.team_id)
        previous = connection.execute(
            """
            SELECT ce2.id FROM clinical_encounters ce2
            JOIN clinical_encounter_components cec ON cec.encounter_id = ce2.id
            WHERE ce2.episode_id = ? AND ce2.team_id = ? AND ce2.id <> ?
              AND ce2.status IN ('CONFIRMED','CORRECTED')
              AND ce2.period_start < ? AND cec.component_type = 'PHYSICAL_EXAM'
            ORDER BY ce2.period_start DESC LIMIT 1
            """,
            (episode_id, principal.team_id, item["id"], item["period_start"]),
        ).fetchone()
        item["previousPhysicalExamReference"] = None
        if previous:
            prior_components = _encounter_components(connection, previous["id"], principal.team_id)
            item["previousPhysicalExamReference"] = {
                "encounterId": previous["id"],
                **prior_components["PHYSICAL_EXAM"],
            }
        encounters.append(item)
    devices = [dict(row) for row in connection.execute(
        """
        SELECT cd.*, dt.name AS device_type_name
        FROM clinical_devices cd JOIN device_type_catalog dt ON dt.id = cd.device_type_id
        WHERE cd.episode_id = ? AND cd.team_id = ?
        ORDER BY CASE cd.status WHEN 'ACTIVE' THEN 0 WHEN 'MALFUNCTIONING' THEN 1 ELSE 2 END, cd.updated_at DESC
        """,
        (episode_id, principal.team_id),
    ).fetchall()]
    device_types = [dict(row) for row in connection.execute(
        """
        SELECT * FROM device_type_catalog
        WHERE active = 1 AND (team_id IS NULL OR team_id = ?)
        ORDER BY name COLLATE NOCASE
        """,
        (principal.team_id,),
    ).fetchall()]
    analytes = list_analytes(connection, principal)
    panels = list_panel_templates(connection, principal)
    results = [dict(row) for row in connection.execute(
        """
        SELECT lr.*, ac.name AS analyte_name, ac.category, u.display_name AS author_name
        FROM lab_results lr
        JOIN analyte_catalog ac ON ac.id = lr.analyte_id
        JOIN users u ON u.id = lr.author_user_id
        WHERE lr.episode_id = ? AND lr.team_id = ?
        ORDER BY COALESCE(lr.sample_datetime, lr.result_datetime, lr.created_at) DESC, lr.created_at DESC
        """,
        (episode_id, principal.team_id),
    ).fetchall()]
    panel_drafts = []
    for row in connection.execute(
        "SELECT id FROM lab_panel_drafts WHERE episode_id = ? AND team_id = ? AND status = 'DRAFT' ORDER BY updated_at DESC",
        (episode_id, principal.team_id),
    ).fetchall():
        draft = _panel_draft_row(connection, principal, row["id"])
        if draft:
            panel_drafts.append(draft)
    text_drafts = []
    for row in connection.execute(
        "SELECT id FROM lab_text_extraction_drafts WHERE episode_id = ? AND team_id = ? AND status = 'DRAFT' ORDER BY updated_at DESC",
        (episode_id, principal.team_id),
    ).fetchall():
        draft = _text_draft_row(connection, principal, row["id"])
        if draft:
            text_drafts.append(draft)
    return {
        "episode": episode,
        "encounters": encounters,
        "devices": devices,
        "deviceTypes": device_types,
        "analytes": analytes,
        "panelTemplates": panels,
        "results": results,
        "trends": _lab_trends(results),
        "fluidCalculations": _fluid_calculations(results),
        "panelDrafts": panel_drafts,
        "textDrafts": text_drafts,
        "contracts": {
            "previousExamNeverPrefilled": True,
            "draftsPersistServerSide": True,
            "unitComparison": "exact-normalized-unit-only",
            "automaticClinicalTrendAssessment": False,
        },
    }
