from __future__ import annotations

import hashlib
import json
import re
import sqlite3
import unicodedata
from datetime import datetime, timezone
from typing import Any

from .audit import append_audit_event
from .clinical import get_clinical_bundle
from .perioperative import get_perioperative_bundle
from .repository import ConflictError, _new_id, ensure_present, get_episode, utc_iso
from .security import SessionPrincipal

EVOLUTION_FORMATS = frozenset({"BRIEF", "VISIT", "COMPLETE"})
EVOLUTION_STATUSES = frozenset({"DRAFT", "REGISTERED_INTERNAL", "COPIED", "CORRECTED"})
IMAGING_STATUSES = frozenset({"AVAILABLE", "REVIEWED", "INCORPORATED"})
IMAGING_WORKFLOW_STATUSES = frozenset({"PENDING", "PERFORMED", "RESULT_AVAILABLE"})
IMAGING_TRANSITIONS = {
    "AVAILABLE": frozenset({"REVIEWED"}),
    "REVIEWED": frozenset({"INCORPORATED"}),
    "INCORPORATED": frozenset(),
}
COURSE_STATUSES = frozenset({"ACTIVE", "COMPLETED", "CANCELLED"})
TREATMENT_STATUSES = frozenset({"ACTIVE", "COMPLETED", "CANCELLED"})
TREATMENT_KINDS = frozenset({"NOT_RECORDED", "MEDICATION", "NON_PHARMACOLOGICAL"})
TREATMENT_CATEGORIES = {
    "NOT_RECORDED": frozenset({"NOT_RECORDED"}),
    "MEDICATION": frozenset({
        "NOT_RECORDED", "ANALGESIA", "ANTITHROMBOTIC", "CARDIOVASCULAR",
        "ENDOCRINE_METABOLIC", "GASTROINTESTINAL", "RESPIRATORY_MEDICATION",
        "FLUID_ELECTROLYTE", "OTHER_MEDICATION",
    }),
    "NON_PHARMACOLOGICAL": frozenset({
        "NOT_RECORDED", "NUTRITION", "MOBILIZATION_REHABILITATION",
        "RESPIRATORY_SUPPORT", "DEVICE_DRAIN_CARE", "WOUND_CARE",
        "RENAL_REPLACEMENT", "MONITORING", "OTHER_NON_PHARMACOLOGICAL",
    }),
}
RECONCILIATION_DECISIONS = frozenset({
    "PENDING_REVIEW", "CONTINUED", "TEMPORARILY_HELD", "STOPPED", "SUBSTITUTED",
})
SOAP_SECTIONS = ("S", "O", "A", "P")


class PossibleTreatmentDuplicateError(Exception):
    def __init__(self, matches: list[dict[str, Any]]) -> None:
        super().__init__("Existe al menos un tratamiento activo con el mismo nombre normalizado")
        self.matches = matches


def _text(value: Any, label: str, *, minimum: int = 0, maximum: int = 4000) -> str | None:
    if value is None:
        return None
    if not isinstance(value, str):
        raise ValueError(f"{label} debe ser texto")
    cleaned = value.strip()
    if not cleaned:
        return None
    if len(cleaned) < minimum or len(cleaned) > maximum:
        raise ValueError(f"{label} debe tener entre {minimum} y {maximum} caracteres")
    return cleaned


def _expected(payload: dict[str, Any]) -> int:
    value = payload.get("expectedVersion")
    if isinstance(value, bool) or not isinstance(value, int) or value < 1:
        raise ValueError("Debes indicar una versión vigente")
    return value


def _episode_or_raise(
    connection: sqlite3.Connection, principal: SessionPrincipal, episode_id: str
) -> dict[str, Any]:
    episode = get_episode(connection, principal, episode_id)
    if not episode:
        raise LookupError("Episodio no encontrado")
    return episode


def _iso_datetime(value: Any, label: str, *, required: bool = False) -> str | None:
    if value in {None, ""}:
        if required:
            raise ValueError(f"{label} es obligatorio")
        return None
    if not isinstance(value, str):
        raise ValueError(f"{label} no es válida")
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError as exc:
        raise ValueError(f"{label} no es válida") from exc
    return parsed.isoformat(timespec="seconds")


def _boolean(value: Any, label: str) -> bool:
    if isinstance(value, bool):
        return value
    if value in {0, 1}:
        return bool(value)
    raise ValueError(f"{label} debe ser verdadero o falso")


def _cuenta(total: int, singular: str, plural: str) -> str:
    """«1 imágenes registradas» se lee como descuido, y esta línea se imprime."""
    return f"{total} {singular if total == 1 else plural}"


def _treatment_classification(
    payload: dict[str, Any], current: dict[str, Any] | None = None
) -> tuple[str, str]:
    kind = str(
        payload.get("treatmentKind", (current or {}).get("treatment_kind", "NOT_RECORDED"))
        or "NOT_RECORDED"
    ).strip().upper()
    category = str(
        payload.get("categoryCode", (current or {}).get("category_code", "NOT_RECORDED"))
        or "NOT_RECORDED"
    ).strip().upper()
    if kind not in TREATMENT_KINDS:
        raise ValueError("El tipo de tratamiento no es válido")
    if category not in TREATMENT_CATEGORIES[kind]:
        raise ValueError("La categoría no corresponde al tipo de tratamiento seleccionado")
    return kind, category


def _conditional_treatment(
    payload: dict[str, Any], current: dict[str, Any] | None = None
) -> tuple[int, str | None]:
    raw = payload.get("isConditional", (current or {}).get("is_conditional", 0))
    conditional = _boolean(raw, "La condición del tratamiento") if raw is not None else False
    condition_text = _text(
        payload.get("conditionText", (current or {}).get("condition_text")),
        "La condición de administración",
        maximum=500,
    )
    if conditional and (not condition_text or len(condition_text) < 3):
        raise ValueError("Un tratamiento condicional requiere una condición de al menos 3 caracteres")
    if not conditional:
        condition_text = None
    return int(conditional), condition_text


def _normalized_treatment_name(value: str) -> str:
    decomposed = unicodedata.normalize("NFKD", value)
    without_marks = "".join(character for character in decomposed if not unicodedata.combining(character))
    return " ".join(re.sub(r"[^a-z0-9]+", " ", without_marks.lower()).split())


def _imaging_workflow_status(value: Any) -> str:
    status = str(value or "PENDING").strip().upper()
    if status not in IMAGING_WORKFLOW_STATUSES:
        raise ValueError("El estado del estudio o procedimiento no es válido")
    return status


def _course_row(
    connection: sqlite3.Connection, principal: SessionPrincipal, course_id: str
) -> dict[str, Any] | None:
    row = connection.execute(
        """
        SELECT ac.*, creator.display_name AS created_by_name,
               updater.display_name AS updated_by_name
        FROM antimicrobial_courses ac
        JOIN team_memberships tm ON tm.team_id = ac.team_id
            AND tm.user_id = ? AND tm.active = 1
        JOIN users creator ON creator.id = ac.created_by
        JOIN users updater ON updater.id = ac.updated_by
        WHERE ac.id = ? AND ac.team_id = ?
        """,
        (principal.user_id, course_id, principal.team_id),
    ).fetchone()
    return dict(row) if row else None


def _treatment_row(
    connection: sqlite3.Connection, principal: SessionPrincipal, treatment_id: str
) -> dict[str, Any] | None:
    row = connection.execute(
        """
        SELECT ht.*, creator.display_name AS created_by_name,
               updater.display_name AS updated_by_name
        FROM hospital_treatments ht
        JOIN team_memberships tm ON tm.team_id = ht.team_id
            AND tm.user_id = ? AND tm.active = 1
        JOIN users creator ON creator.id = ht.created_by
        JOIN users updater ON updater.id = ht.updated_by
        WHERE ht.id = ? AND ht.team_id = ?
        """,
        (principal.user_id, treatment_id, principal.team_id),
    ).fetchone()
    if not row:
        return None
    item = dict(row)
    suspensions = [dict(suspension) for suspension in connection.execute(
        """
        SELECT hts.*, creator.display_name AS created_by_name,
               resumer.display_name AS resumed_by_name
        FROM hospital_treatment_suspensions hts
        JOIN users creator ON creator.id = hts.created_by
        LEFT JOIN users resumer ON resumer.id = hts.resumed_by
        WHERE hts.treatment_id = ? AND hts.team_id = ?
        ORDER BY hts.suspended_at DESC, hts.created_at DESC
        """,
        (treatment_id, principal.team_id),
    ).fetchall()]
    item["suspensions"] = suspensions
    item["active_suspension"] = next(
        (suspension for suspension in suspensions if suspension["resumed_at"] is None), None
    )
    item["effective_status"] = (
        "TEMPORARILY_PAUSED" if item["status"] == "ACTIVE" and item["active_suspension"]
        else item["status"]
    )
    return item


def find_possible_treatment_duplicates(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    name: Any,
    treatment_kind: str = "NOT_RECORDED",
    *,
    exclude_treatment_id: str | None = None,
) -> list[dict[str, Any]]:
    _episode_or_raise(connection, principal, episode_id)
    cleaned_name = _text(name, "El tratamiento", minimum=1, maximum=200) or ""
    normalized = _normalized_treatment_name(cleaned_name)
    matches = []
    rows = connection.execute(
        """
        SELECT id, name, dose, route, frequency, treatment_kind, category_code, version
        FROM hospital_treatments
        WHERE episode_id = ? AND team_id = ? AND status = 'ACTIVE'
        ORDER BY created_at DESC
        """,
        (episode_id, principal.team_id),
    ).fetchall()
    for row in rows:
        item = dict(row)
        if item["id"] == exclude_treatment_id:
            continue
        if (
            treatment_kind != "NOT_RECORDED"
            and item["treatment_kind"] != "NOT_RECORDED"
            and item["treatment_kind"] != treatment_kind
        ):
            continue
        if _normalized_treatment_name(item["name"]) != normalized:
            continue
        item["reasonCode"] = "EXACT_NORMALIZED_NAME"
        item["reason"] = "Mismo nombre tras ignorar mayúsculas, tildes y puntuación"
        matches.append(item)
    return matches


def _treatment_revision(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    treatment: dict[str, Any],
    reason: str,
    now: str,
) -> None:
    connection.execute(
        """
        INSERT INTO hospital_treatment_revisions(
            id, treatment_id, episode_id, team_id, version, change_reason,
            snapshot_json, changed_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            _new_id(), treatment["id"], treatment["episode_id"], principal.team_id,
            treatment["version"], reason,
            json.dumps(treatment, ensure_ascii=False, separators=(",", ":")),
            principal.user_id, now,
        ),
    )


def create_hospital_treatment(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    _episode_or_raise(connection, principal, episode_id)
    name = _text(payload.get("name"), "El tratamiento", minimum=1, maximum=200) or ""
    started_at = _iso_datetime(payload.get("startedAt"), "El inicio")
    treatment_kind, category_code = _treatment_classification(payload)
    is_conditional, condition_text = _conditional_treatment(payload)
    duplicate_acknowledged = _boolean(
        payload.get("duplicateAcknowledged", False), "La confirmación de posible duplicación"
    )
    duplicates = find_possible_treatment_duplicates(
        connection, principal, episode_id, name, treatment_kind
    )
    if duplicates and not duplicate_acknowledged:
        raise PossibleTreatmentDuplicateError(duplicates)
    treatment_id = _new_id()
    now = utc_iso()
    connection.execute(
        """
        INSERT INTO hospital_treatments(
            id, episode_id, team_id, name, dose, route, frequency, indication,
            started_at, treatment_kind, category_code, is_conditional, condition_text,
            created_by, updated_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            treatment_id, episode_id, principal.team_id, name,
            _text(payload.get("dose"), "La dosis", maximum=120),
            _text(payload.get("route"), "La vía", maximum=80),
            _text(payload.get("frequency"), "La frecuencia", maximum=120),
            _text(payload.get("indication"), "La indicación", maximum=500),
            started_at, treatment_kind, category_code, is_conditional, condition_text,
            principal.user_id, principal.user_id, now, now,
        ),
    )
    treatment = _treatment_row(connection, principal, treatment_id)
    ensure_present(treatment, "treatment")
    _treatment_revision(connection, principal, treatment, "Tratamiento hospitalario registrado por el usuario", now)
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="HOSPITAL_TREATMENT_CREATED", entity_type="HospitalTreatment",
        entity_id=treatment_id, request_id=request_id, after=treatment,
    )
    return treatment


def update_hospital_treatment(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    treatment_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = _treatment_row(connection, principal, treatment_id)
    if not current:
        raise LookupError("Tratamiento hospitalario no encontrado")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("El tratamiento cambió en otra sesión")
    reason = _text(payload.get("changeReason"), "El motivo", minimum=3, maximum=500) or "Estado actualizado por el usuario"
    status = str(payload.get("status", current["status"])).upper()
    if status not in TREATMENT_STATUSES:
        raise ValueError("El estado del tratamiento no es válido")
    if status != "ACTIVE" and current["active_suspension"]:
        raise ValueError("Reanuda el tratamiento antes de completarlo o cancelarlo")
    name = _text(payload.get("name", current["name"]), "El tratamiento", minimum=1, maximum=200) or ""
    dose = _text(payload.get("dose", current["dose"]), "La dosis", maximum=120)
    route = _text(payload.get("route", current["route"]), "La vía", maximum=80)
    frequency = _text(payload.get("frequency", current["frequency"]), "La frecuencia", maximum=120)
    indication = _text(payload.get("indication", current["indication"]), "La indicación", maximum=500)
    treatment_kind, category_code = _treatment_classification(payload, current)
    is_conditional, condition_text = _conditional_treatment(payload, current)
    started_at = (
        _iso_datetime(payload.get("startedAt"), "El inicio")
        if "startedAt" in payload else current["started_at"]
    )
    if (
        _normalized_treatment_name(name) != _normalized_treatment_name(current["name"])
        or treatment_kind != current["treatment_kind"]
    ):
        duplicates = find_possible_treatment_duplicates(
            connection, principal, current["episode_id"], name, treatment_kind,
            exclude_treatment_id=treatment_id,
        )
        duplicate_acknowledged = _boolean(
            payload.get("duplicateAcknowledged", False), "La confirmación de posible duplicación"
        )
        if duplicates and not duplicate_acknowledged:
            raise PossibleTreatmentDuplicateError(duplicates)
    ended_at = _iso_datetime(payload.get("endedAt"), "El término") if "endedAt" in payload else current["ended_at"]
    # Restoring ACTIVE corrects the current record; the prior end remains in revisions.
    if status == "ACTIVE":
        if payload.get("endedAt"):
            raise ValueError("Un tratamiento activo no puede tener fecha de término")
        ended_at = None
    if status == "COMPLETED" and not ended_at:
        ended_at = utc_iso()
    if ended_at and started_at and ended_at < started_at:
        raise ValueError("El término no puede preceder al inicio")
    before = dict(current)
    now = utc_iso()
    cursor = connection.execute(
        """
        UPDATE hospital_treatments
        SET name = ?, dose = ?, route = ?, frequency = ?, indication = ?, started_at = ?,
            treatment_kind = ?, category_code = ?, is_conditional = ?, condition_text = ?,
            status = ?, ended_at = ?, updated_by = ?, updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ?
        """,
        (
            name, dose, route, frequency, indication, started_at,
            treatment_kind, category_code, is_conditional, condition_text,
            status, ended_at, principal.user_id, now,
            treatment_id, principal.team_id, expected,
        ),
    )
    if cursor.rowcount != 1:
        raise ConflictError("El tratamiento fue modificado en otra sesión")
    updated = _treatment_row(connection, principal, treatment_id)
    ensure_present(updated, "updated")
    _treatment_revision(connection, principal, updated, reason, now)
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="HOSPITAL_TREATMENT_UPDATED", entity_type="HospitalTreatment",
        entity_id=treatment_id, request_id=request_id, before=before, after=updated,
        metadata={"changeReason": reason},
    )
    return updated


def _suspension_row(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    suspension_id: str,
) -> dict[str, Any] | None:
    row = connection.execute(
        """
        SELECT hts.*, creator.display_name AS created_by_name,
               resumer.display_name AS resumed_by_name
        FROM hospital_treatment_suspensions hts
        JOIN team_memberships tm ON tm.team_id = hts.team_id
            AND tm.user_id = ? AND tm.active = 1
        JOIN users creator ON creator.id = hts.created_by
        LEFT JOIN users resumer ON resumer.id = hts.resumed_by
        WHERE hts.id = ? AND hts.team_id = ?
        """,
        (principal.user_id, suspension_id, principal.team_id),
    ).fetchone()
    return dict(row) if row else None


def _suspension_revision(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    suspension: dict[str, Any],
    reason: str,
    now: str,
) -> None:
    connection.execute(
        """
        INSERT INTO hospital_treatment_suspension_revisions(
            id, suspension_id, treatment_id, episode_id, team_id, version,
            change_reason, snapshot_json, changed_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            _new_id(), suspension["id"], suspension["treatment_id"],
            suspension["episode_id"], principal.team_id, suspension["version"],
            reason, json.dumps(suspension, ensure_ascii=False, separators=(",", ":")),
            principal.user_id, now,
        ),
    )


def suspend_hospital_treatment(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    treatment_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = _treatment_row(connection, principal, treatment_id)
    if not current:
        raise LookupError("Tratamiento hospitalario no encontrado")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("El tratamiento cambió en otra sesión")
    if current["status"] != "ACTIVE":
        raise ValueError("Solo se puede suspender temporalmente un tratamiento activo")
    if current["active_suspension"]:
        raise ValueError("El tratamiento ya está suspendido temporalmente")
    reason = _text(payload.get("reason"), "El motivo de suspensión", minimum=3, maximum=1000) or ""
    suspended_at = _iso_datetime(payload.get("suspendedAt"), "El inicio de la suspensión") or utc_iso()
    planned_resume_at = _iso_datetime(payload.get("plannedResumeAt"), "La reanudación prevista")
    if planned_resume_at and planned_resume_at < suspended_at:
        raise ValueError("La reanudación prevista no puede preceder a la suspensión")
    now = utc_iso()
    suspension_id = _new_id()
    connection.execute(
        """
        INSERT INTO hospital_treatment_suspensions(
            id, treatment_id, episode_id, team_id, suspended_at, reason,
            planned_resume_at, created_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            suspension_id, treatment_id, current["episode_id"], principal.team_id,
            suspended_at, reason, planned_resume_at, principal.user_id, now, now,
        ),
    )
    cursor = connection.execute(
        """
        UPDATE hospital_treatments
        SET updated_by = ?, updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ?
        """,
        (principal.user_id, now, treatment_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("El tratamiento fue modificado en otra sesión")
    suspension = _suspension_row(connection, principal, suspension_id)
    updated = _treatment_row(connection, principal, treatment_id)
    ensure_present(suspension, "suspension")
    ensure_present(updated, "updated")
    _suspension_revision(connection, principal, suspension, "Suspensión temporal registrada por el usuario", now)
    _treatment_revision(connection, principal, updated, "Tratamiento suspendido temporalmente por el usuario", now)
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="HOSPITAL_TREATMENT_PAUSED", entity_type="HospitalTreatment",
        entity_id=treatment_id, request_id=request_id, before=current, after=updated,
        metadata={"suspensionId": suspension_id},
    )
    return updated


def resume_hospital_treatment(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    treatment_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = _treatment_row(connection, principal, treatment_id)
    if not current:
        raise LookupError("Tratamiento hospitalario no encontrado")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("El tratamiento cambió en otra sesión")
    active = current["active_suspension"]
    if current["status"] != "ACTIVE" or not active:
        raise ValueError("El tratamiento no tiene una suspensión temporal abierta")
    resumed_at = _iso_datetime(payload.get("resumedAt"), "La fecha de reanudación") or utc_iso()
    if resumed_at < active["suspended_at"]:
        raise ValueError("La reanudación no puede preceder a la suspensión")
    note = _text(payload.get("resumeNote"), "La nota de reanudación", maximum=1000)
    now = utc_iso()
    connection.execute(
        """
        UPDATE hospital_treatment_suspensions
        SET resumed_at = ?, resume_note = ?, resumed_by = ?, updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ? AND resumed_at IS NULL
        """,
        (
            resumed_at, note, principal.user_id, now, active["id"], principal.team_id,
            active["version"],
        ),
    )
    cursor = connection.execute(
        """
        UPDATE hospital_treatments
        SET updated_by = ?, updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ?
        """,
        (principal.user_id, now, treatment_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("El tratamiento fue modificado en otra sesión")
    suspension = _suspension_row(connection, principal, active["id"])
    updated = _treatment_row(connection, principal, treatment_id)
    ensure_present(suspension, "suspension")
    ensure_present(updated, "updated")
    _suspension_revision(connection, principal, suspension, "Tratamiento reanudado por el usuario", now)
    _treatment_revision(connection, principal, updated, "Tratamiento reanudado por el usuario", now)
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="HOSPITAL_TREATMENT_RESUMED", entity_type="HospitalTreatment",
        entity_id=treatment_id, request_id=request_id, before=current, after=updated,
        metadata={"suspensionId": active["id"]},
    )
    return updated


def get_hospital_treatment_history(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    treatment_id: str,
) -> dict[str, Any]:
    treatment = _treatment_row(connection, principal, treatment_id)
    if not treatment:
        raise LookupError("Tratamiento hospitalario no encontrado")
    revisions = []
    for row in connection.execute(
        """
        SELECT htr.*, u.display_name AS actor_name
        FROM hospital_treatment_revisions htr JOIN users u ON u.id = htr.changed_by
        WHERE htr.treatment_id = ? AND htr.team_id = ?
        ORDER BY htr.version DESC
        """,
        (treatment_id, principal.team_id),
    ).fetchall():
        item = dict(row)
        item["snapshot"] = json.loads(item.pop("snapshot_json"))
        revisions.append(item)
    suspension_revisions = []
    for row in connection.execute(
        """
        SELECT htsr.*, u.display_name AS actor_name
        FROM hospital_treatment_suspension_revisions htsr
        JOIN users u ON u.id = htsr.changed_by
        WHERE htsr.treatment_id = ? AND htsr.team_id = ?
        ORDER BY htsr.created_at DESC, htsr.version DESC
        """,
        (treatment_id, principal.team_id),
    ).fetchall():
        item = dict(row)
        item["snapshot"] = json.loads(item.pop("snapshot_json"))
        suspension_revisions.append(item)
    return {"item": treatment, "revisions": revisions, "suspensionRevisions": suspension_revisions}


def _reconciliation_row(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    reconciliation_id: str,
) -> dict[str, Any] | None:
    row = connection.execute(
        """
        SELECT mr.*, creator.display_name AS created_by_name,
               updater.display_name AS updated_by_name,
               ht.name AS linked_treatment_name
        FROM medication_reconciliations mr
        JOIN team_memberships tm ON tm.team_id = mr.team_id
            AND tm.user_id = ? AND tm.active = 1
        JOIN users creator ON creator.id = mr.created_by
        JOIN users updater ON updater.id = mr.updated_by
        LEFT JOIN hospital_treatments ht ON ht.id = mr.linked_treatment_id
        WHERE mr.id = ? AND mr.team_id = ?
        """,
        (principal.user_id, reconciliation_id, principal.team_id),
    ).fetchone()
    return dict(row) if row else None


def _validated_reconciliation_fields(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    payload: dict[str, Any],
    current: dict[str, Any] | None = None,
) -> dict[str, Any]:
    name = _text(
        payload.get("medicationName", (current or {}).get("medication_name")),
        "El medicamento habitual", minimum=1, maximum=200,
    ) or ""
    decision = str(
        payload.get("decision", (current or {}).get("decision", "PENDING_REVIEW"))
        or "PENDING_REVIEW"
    ).strip().upper()
    if decision not in RECONCILIATION_DECISIONS:
        raise ValueError("La decisión de conciliación no es válida")
    reason = _text(
        payload.get("decisionReason", (current or {}).get("decision_reason")),
        "El motivo de conciliación", maximum=1000,
    )
    if decision in {"TEMPORARILY_HELD", "STOPPED", "SUBSTITUTED"} and (
        not reason or len(reason) < 3
    ):
        raise ValueError("Esta decisión de conciliación requiere un motivo de al menos 3 caracteres")
    linked_id = payload.get("linkedTreatmentId", (current or {}).get("linked_treatment_id")) or None
    if linked_id:
        linked = _treatment_row(connection, principal, str(linked_id))
        if not linked or linked["episode_id"] != episode_id:
            raise ValueError("El tratamiento vinculado no pertenece a esta hospitalización")
        if linked["treatment_kind"] == "NON_PHARMACOLOGICAL":
            raise ValueError("La conciliación de medicamentos no puede vincularse a un tratamiento no farmacológico")
    return {
        "medication_name": name,
        "home_dose": _text(payload.get("homeDose", (current or {}).get("home_dose")), "La dosis habitual", maximum=120),
        "home_route": _text(payload.get("homeRoute", (current or {}).get("home_route")), "La vía habitual", maximum=80),
        "home_frequency": _text(payload.get("homeFrequency", (current or {}).get("home_frequency")), "La frecuencia habitual", maximum=120),
        "decision": decision,
        "decision_reason": reason,
        "linked_treatment_id": linked_id,
    }


def _reconciliation_revision(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    item: dict[str, Any],
    reason: str,
    now: str,
) -> None:
    connection.execute(
        """
        INSERT INTO medication_reconciliation_revisions(
            id, reconciliation_id, episode_id, team_id, version, change_reason,
            snapshot_json, changed_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            _new_id(), item["id"], item["episode_id"], principal.team_id, item["version"],
            reason, json.dumps(item, ensure_ascii=False, separators=(",", ":")),
            principal.user_id, now,
        ),
    )


def create_medication_reconciliation(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    _episode_or_raise(connection, principal, episode_id)
    fields = _validated_reconciliation_fields(connection, principal, episode_id, payload)
    reconciliation_id = _new_id()
    now = utc_iso()
    connection.execute(
        """
        INSERT INTO medication_reconciliations(
            id, episode_id, team_id, medication_name, home_dose, home_route,
            home_frequency, decision, decision_reason, linked_treatment_id,
            created_by, updated_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            reconciliation_id, episode_id, principal.team_id, fields["medication_name"],
            fields["home_dose"], fields["home_route"], fields["home_frequency"],
            fields["decision"], fields["decision_reason"], fields["linked_treatment_id"],
            principal.user_id, principal.user_id, now, now,
        ),
    )
    item = _reconciliation_row(connection, principal, reconciliation_id)
    ensure_present(item, "item")
    _reconciliation_revision(connection, principal, item, "Conciliación registrada por el usuario", now)
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="MEDICATION_RECONCILIATION_CREATED", entity_type="MedicationReconciliation",
        entity_id=reconciliation_id, request_id=request_id, after=item,
    )
    return item


def update_medication_reconciliation(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    reconciliation_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = _reconciliation_row(connection, principal, reconciliation_id)
    if not current:
        raise LookupError("Conciliación de medicamento no encontrada")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("La conciliación cambió en otra sesión")
    fields = _validated_reconciliation_fields(
        connection, principal, current["episode_id"], payload, current
    )
    reason = _text(payload.get("changeReason"), "El motivo de cambio", minimum=3, maximum=500) or "Conciliación actualizada por el usuario"
    now = utc_iso()
    cursor = connection.execute(
        """
        UPDATE medication_reconciliations
        SET medication_name = ?, home_dose = ?, home_route = ?, home_frequency = ?,
            decision = ?, decision_reason = ?, linked_treatment_id = ?,
            updated_by = ?, updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ?
        """,
        (
            fields["medication_name"], fields["home_dose"], fields["home_route"],
            fields["home_frequency"], fields["decision"], fields["decision_reason"],
            fields["linked_treatment_id"], principal.user_id, now,
            reconciliation_id, principal.team_id, expected,
        ),
    )
    if cursor.rowcount != 1:
        raise ConflictError("La conciliación fue modificada en otra sesión")
    updated = _reconciliation_row(connection, principal, reconciliation_id)
    ensure_present(updated, "updated")
    _reconciliation_revision(connection, principal, updated, reason, now)
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="MEDICATION_RECONCILIATION_UPDATED", entity_type="MedicationReconciliation",
        entity_id=reconciliation_id, request_id=request_id, before=current, after=updated,
        metadata={"changeReason": reason},
    )
    return updated


def get_medication_reconciliation_history(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    reconciliation_id: str,
) -> dict[str, Any]:
    item = _reconciliation_row(connection, principal, reconciliation_id)
    if not item:
        raise LookupError("Conciliación de medicamento no encontrada")
    revisions = []
    for row in connection.execute(
        """
        SELECT mrr.*, u.display_name AS actor_name
        FROM medication_reconciliation_revisions mrr JOIN users u ON u.id = mrr.changed_by
        WHERE mrr.reconciliation_id = ? AND mrr.team_id = ?
        ORDER BY mrr.version DESC
        """,
        (reconciliation_id, principal.team_id),
    ).fetchall():
        revision = dict(row)
        revision["snapshot"] = json.loads(revision.pop("snapshot_json"))
        revisions.append(revision)
    return {"item": item, "revisions": revisions}


def _course_revision(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    course: dict[str, Any],
    reason: str,
    now: str,
) -> None:
    connection.execute(
        """
        INSERT INTO antimicrobial_course_revisions(
            id, course_id, episode_id, team_id, version, change_reason,
            snapshot_json, changed_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            _new_id(), course["id"], course["episode_id"], principal.team_id,
            course["version"], reason,
            json.dumps(course, ensure_ascii=False, separators=(",", ":")),
            principal.user_id, now,
        ),
    )


def create_antimicrobial_course(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    _episode_or_raise(connection, principal, episode_id)
    agent = _text(payload.get("agentName"), "El antimicrobiano", minimum=1, maximum=160) or ""
    started_at = _iso_datetime(payload.get("startedAt"), "El inicio", required=True) or ""
    course_id = _new_id()
    now = utc_iso()
    connection.execute(
        """
        INSERT INTO antimicrobial_courses(
            id, episode_id, team_id, agent_name, route, indication, started_at,
            created_by, updated_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            course_id, episode_id, principal.team_id, agent,
            _text(payload.get("route"), "La vía", maximum=80),
            _text(payload.get("indication"), "La indicación", maximum=500),
            started_at, principal.user_id, principal.user_id, now, now,
        ),
    )
    course = _course_row(connection, principal, course_id)
    ensure_present(course, "course")
    _course_revision(connection, principal, course, "Curso antimicrobiano registrado por el usuario", now)
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="ANTIMICROBIAL_COURSE_CREATED", entity_type="AntimicrobialCourse",
        entity_id=course_id, request_id=request_id, after=course,
    )
    return course


def update_antimicrobial_course(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    course_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = _course_row(connection, principal, course_id)
    if not current:
        raise LookupError("Curso antimicrobiano no encontrado")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("El curso antimicrobiano cambió en otra sesión")
    reason = _text(payload.get("changeReason"), "El motivo", minimum=3, maximum=500) or ""
    status = str(payload.get("status", current["status"])).upper()
    if status not in COURSE_STATUSES:
        raise ValueError("El estado del curso no es válido")
    ended_at = _iso_datetime(payload.get("endedAt"), "El término") if "endedAt" in payload else current["ended_at"]
    if status == "COMPLETED" and not ended_at:
        raise ValueError("Un curso completado requiere fecha de término")
    if ended_at and ended_at < current["started_at"]:
        raise ValueError("El término no puede preceder al inicio")
    before = dict(current)
    now = utc_iso()
    cursor = connection.execute(
        """
        UPDATE antimicrobial_courses
        SET status = ?, ended_at = ?, updated_by = ?, updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ?
        """,
        (status, ended_at, principal.user_id, now, course_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("El curso antimicrobiano fue modificado en otra sesión")
    updated = _course_row(connection, principal, course_id)
    ensure_present(updated, "updated")
    _course_revision(connection, principal, updated, reason, now)
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="ANTIMICROBIAL_COURSE_UPDATED", entity_type="AntimicrobialCourse",
        entity_id=course_id, request_id=request_id, before=before, after=updated,
        metadata={"changeReason": reason},
    )
    return updated


def _imaging_row(
    connection: sqlite3.Connection, principal: SessionPrincipal, imaging_id: str
) -> dict[str, Any] | None:
    row = connection.execute(
        """
        SELECT ir.*, author.display_name AS author_name, updater.display_name AS updated_by_name
        FROM imaging_records ir
        JOIN team_memberships tm ON tm.team_id = ir.team_id
            AND tm.user_id = ? AND tm.active = 1
        JOIN users author ON author.id = ir.author_user_id
        JOIN users updater ON updater.id = ir.updated_by
        WHERE ir.id = ? AND ir.team_id = ?
        """,
        (principal.user_id, imaging_id, principal.team_id),
    ).fetchone()
    return dict(row) if row else None


def _imaging_revision(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    imaging: dict[str, Any],
    *, kind: str,
    reason: str,
    previous_version: int | None,
    now: str,
) -> None:
    connection.execute(
        """
        INSERT INTO imaging_record_revisions(
            id, imaging_record_id, episode_id, team_id, version, previous_version,
            change_kind, change_reason, snapshot_json, changed_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            _new_id(), imaging["id"], imaging["episode_id"], principal.team_id,
            imaging["version"], previous_version, kind, reason,
            json.dumps(imaging, ensure_ascii=False, separators=(",", ":")),
            principal.user_id, now,
        ),
    )


def _imaging_draft_content(payload: dict[str, Any]) -> dict[str, Any]:
    return {
        "studyType": _text(payload.get("studyType"), "El tipo", maximum=160),
        "studyDatetime": _iso_datetime(payload.get("studyDatetime"), "La fecha"),
        "workflowStatus": _imaging_workflow_status(payload.get("workflowStatus")),
        "resultText": _text(payload.get("resultText"), "El resultado", maximum=12000),
        "relevantFinding": _boolean(payload.get("relevantFinding", False), "El hallazgo relevante"),
    }


def _imaging_draft_row(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
) -> dict[str, Any] | None:
    row = connection.execute(
        """
        SELECT * FROM imaging_capture_drafts
        WHERE episode_id = ? AND team_id = ? AND user_id = ?
        """,
        (episode_id, principal.team_id, principal.user_id),
    ).fetchone()
    if not row:
        return None
    item = dict(row)
    item["content"] = json.loads(item.pop("content_json"))
    return item


def save_imaging_capture_draft(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    payload: dict[str, Any],
) -> dict[str, Any]:
    _episode_or_raise(connection, principal, episode_id)
    expected = payload.get("expectedVersion", 0)
    if isinstance(expected, bool) or not isinstance(expected, int) or expected < 0:
        raise ValueError("La versión del borrador no es válida")
    current = _imaging_draft_row(connection, principal, episode_id)
    current_version = current["version"] if current else 0
    if current_version != expected:
        raise ConflictError("El borrador de estudio cambió en otra sesión")
    content = _imaging_draft_content(payload)
    now = utc_iso()
    if current:
        cursor = connection.execute(
            """
            UPDATE imaging_capture_drafts
            SET content_json = ?, updated_at = ?, version = version + 1
            WHERE id = ? AND team_id = ? AND user_id = ? AND version = ?
            """,
            (
                json.dumps(content, ensure_ascii=False, separators=(",", ":")),
                now, current["id"], principal.team_id, principal.user_id, expected,
            ),
        )
        if cursor.rowcount != 1:
            raise ConflictError("El borrador de estudio cambió en otra sesión")
    else:
        connection.execute(
            """
            INSERT INTO imaging_capture_drafts(
                id, episode_id, team_id, user_id, content_json,
                created_at, updated_at, version
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 1)
            """,
            (
                _new_id(), episode_id, principal.team_id, principal.user_id,
                json.dumps(content, ensure_ascii=False, separators=(",", ":")),
                now, now,
            ),
        )
    saved = _imaging_draft_row(connection, principal, episode_id)
    ensure_present(saved, "saved")
    return saved


def discard_imaging_capture_draft(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
) -> None:
    _episode_or_raise(connection, principal, episode_id)
    connection.execute(
        "DELETE FROM imaging_capture_drafts WHERE episode_id = ? AND team_id = ? AND user_id = ?",
        (episode_id, principal.team_id, principal.user_id),
    )


def create_imaging_record(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    _episode_or_raise(connection, principal, episode_id)
    study_type = _text(payload.get("studyType"), "El tipo de estudio", minimum=1, maximum=160) or ""
    result_text = _text(
        payload.get("resultText", payload.get("reportText")),
        "El resultado",
        maximum=12000,
    )
    workflow_status = _imaging_workflow_status(
        payload.get("workflowStatus", "RESULT_AVAILABLE" if result_text else "PENDING")
    )
    if workflow_status == "RESULT_AVAILABLE" and not result_text:
        raise ValueError("Un resultado disponible requiere registrar su texto")
    relevant_finding = _boolean(payload.get("relevantFinding", False), "El hallazgo relevante")
    imaging_id = _new_id()
    now = utc_iso()
    connection.execute(
        """
        INSERT INTO imaging_records(
            id, episode_id, team_id, study_type, body_region, study_datetime,
            source_reference, report_text, human_summary, author_user_id,
            updated_by, created_at, updated_at, workflow_status, relevant_finding
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            imaging_id, episode_id, principal.team_id, study_type,
            _text(payload.get("bodyRegion"), "La región", maximum=160),
            _iso_datetime(payload.get("studyDatetime"), "La fecha del estudio"),
            _text(payload.get("sourceReference"), "La referencia", maximum=500),
            result_text,
            _text(payload.get("humanSummary"), "La síntesis humana", maximum=4000),
            principal.user_id, principal.user_id, now, now,
            workflow_status, int(relevant_finding),
        ),
    )
    connection.execute(
        "DELETE FROM imaging_capture_drafts WHERE episode_id = ? AND team_id = ? AND user_id = ?",
        (episode_id, principal.team_id, principal.user_id),
    )
    imaging = _imaging_row(connection, principal, imaging_id)
    ensure_present(imaging, "imaging")
    reason = "Estudio o procedimiento confirmado por el usuario"
    _imaging_revision(connection, principal, imaging, kind="CREATED", reason=reason, previous_version=None, now=now)
    connection.execute(
        """
        INSERT INTO imaging_state_transitions(
            id, imaging_record_id, episode_id, team_id, from_status, to_status,
            reason, actor_user_id, occurred_at, version_before, version_after
        ) VALUES (?, ?, ?, ?, NULL, 'AVAILABLE', ?, ?, ?, 0, 1)
        """,
        (_new_id(), imaging_id, episode_id, principal.team_id, reason, principal.user_id, now),
    )
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="IMAGING_RECORD_CREATED", entity_type="ImagingRecord", entity_id=imaging_id,
        request_id=request_id, after=imaging,
    )
    return imaging


def correct_imaging_record(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    imaging_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = _imaging_row(connection, principal, imaging_id)
    if not current:
        raise LookupError("Registro de imagen no encontrado")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("El registro de imagen cambió en otra sesión")
    reason = _text(payload.get("correctionReason"), "El motivo de corrección", minimum=3, maximum=500) or "Corrección confirmada por el usuario"
    before = dict(current)
    now = utc_iso()
    study_type = (
        _text(payload.get("studyType"), "El tipo de estudio", minimum=1, maximum=160)
        if "studyType" in payload else current["study_type"]
    ) or ""
    result_text = (
        _text(payload.get("resultText"), "El resultado", maximum=12000)
        if "resultText" in payload else current["report_text"]
    )
    workflow_status = (
        _imaging_workflow_status(payload.get("workflowStatus"))
        if "workflowStatus" in payload else current["workflow_status"]
    )
    if workflow_status == "RESULT_AVAILABLE" and not result_text:
        raise ValueError("Un resultado disponible requiere registrar su texto")
    relevant_finding = (
        _boolean(payload.get("relevantFinding"), "El hallazgo relevante")
        if "relevantFinding" in payload else bool(current["relevant_finding"])
    )
    values = {
        "bodyRegion": _text(payload.get("bodyRegion"), "La región", maximum=160) if "bodyRegion" in payload else current["body_region"],
        "studyDatetime": _iso_datetime(payload.get("studyDatetime"), "La fecha del estudio") if "studyDatetime" in payload else current["study_datetime"],
        "sourceReference": _text(payload.get("sourceReference"), "La referencia", maximum=500) if "sourceReference" in payload else current["source_reference"],
        "reportText": result_text,
        "humanSummary": _text(payload.get("humanSummary"), "La síntesis humana", maximum=4000) if "humanSummary" in payload else current["human_summary"],
    }
    cursor = connection.execute(
        """
        UPDATE imaging_records
        SET study_type = ?, body_region = ?, study_datetime = ?, source_reference = ?, report_text = ?,
            human_summary = ?, workflow_status = ?, relevant_finding = ?,
            correction_reason = ?, corrects_version = ?, updated_by = ?,
            updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ?
        """,
        (
            study_type, values["bodyRegion"], values["studyDatetime"], values["sourceReference"],
            values["reportText"], values["humanSummary"], workflow_status,
            int(relevant_finding), reason, expected,
            principal.user_id, now, imaging_id, principal.team_id, expected,
        ),
    )
    if cursor.rowcount != 1:
        raise ConflictError("El registro de imagen fue modificado en otra sesión")
    updated = _imaging_row(connection, principal, imaging_id)
    ensure_present(updated, "updated")
    _imaging_revision(connection, principal, updated, kind="CORRECTED", reason=reason, previous_version=expected, now=now)
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="IMAGING_RECORD_CORRECTED", entity_type="ImagingRecord", entity_id=imaging_id,
        request_id=request_id, before=before, after=updated, metadata={"correctionReason": reason},
    )
    return updated


def get_imaging_history(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    imaging_id: str,
) -> dict[str, Any]:
    item = _imaging_row(connection, principal, imaging_id)
    if not item:
        raise LookupError("Registro de estudio o procedimiento no encontrado")
    revisions = []
    for row in connection.execute(
        """
        SELECT irr.*, u.display_name AS actor_name
        FROM imaging_record_revisions irr
        JOIN users u ON u.id = irr.changed_by
        WHERE irr.imaging_record_id = ? AND irr.team_id = ?
        ORDER BY irr.version DESC
        """,
        (imaging_id, principal.team_id),
    ).fetchall():
        revision = dict(row)
        revision["snapshot"] = json.loads(revision.pop("snapshot_json"))
        revisions.append(revision)
    return {"item": item, "revisions": revisions}


def transition_imaging_record(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    imaging_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = _imaging_row(connection, principal, imaging_id)
    if not current:
        raise LookupError("Registro de imagen no encontrado")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("El registro de imagen cambió en otra sesión")
    target = str(payload.get("targetStatus", "")).upper()
    if target not in IMAGING_TRANSITIONS[current["status"]]:
        raise ValueError("La transición de imagen no es válida")
    reason = _text(payload.get("reason"), "El motivo", minimum=3, maximum=500) or ""
    before = dict(current)
    now = utc_iso()
    cursor = connection.execute(
        """
        UPDATE imaging_records SET status = ?, updated_by = ?, updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ?
        """,
        (target, principal.user_id, now, imaging_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("El registro de imagen fue modificado en otra sesión")
    updated = _imaging_row(connection, principal, imaging_id)
    ensure_present(updated, "updated")
    _imaging_revision(connection, principal, updated, kind="TRANSITIONED", reason=reason, previous_version=expected, now=now)
    connection.execute(
        """
        INSERT INTO imaging_state_transitions(
            id, imaging_record_id, episode_id, team_id, from_status, to_status,
            reason, actor_user_id, occurred_at, version_before, version_after
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (_new_id(), imaging_id, current["episode_id"], principal.team_id, current["status"], target, reason, principal.user_id, now, expected, updated["version"]),
    )
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="IMAGING_STATUS_CHANGED", entity_type="ImagingRecord", entity_id=imaging_id,
        request_id=request_id, before=before, after=updated, metadata={"reason": reason},
    )
    return updated


def _course_days(course: dict[str, Any]) -> int:
    start = datetime.fromisoformat(course["started_at"].replace("Z", "+00:00")).date()
    if course.get("ended_at"):
        end = datetime.fromisoformat(course["ended_at"].replace("Z", "+00:00")).date()
    else:
        end = datetime.now(timezone.utc).date()
    return max(1, (end - start).days + 1)


def _latest_subjective(encounter: dict[str, Any]) -> str | None:
    component = encounter.get("components", {}).get("SUBJECTIVE")
    if not component or component.get("data_state") != "RECORDED":
        return None
    narrative = component.get("content", {}).get("narrative", {})
    value = narrative.get("value") if isinstance(narrative, dict) else None
    return str(value).strip() if value not in {None, ""} else None


def _recorded_component_values(encounter: dict[str, Any], component_type: str) -> list[str]:
    component = encounter.get("components", {}).get(component_type)
    if not component or component.get("data_state") != "RECORDED":
        return []
    values: list[str] = []

    def collect(value: Any) -> None:
        if isinstance(value, dict):
            if value.get("state") == "RECORDED" and value.get("value") not in (None, ""):
                values.append(str(value["value"]).strip())
                return
            for nested in value.values():
                collect(nested)
        elif isinstance(value, list):
            for nested in value:
                collect(nested)

    collect(component.get("content", {}))
    return [value for value in values if value]


def _visit_summary(
    episode: dict[str, Any],
    management: dict[str, Any],
    clinical: dict[str, Any],
    courses: list[dict[str, Any]],
    imaging: list[dict[str, Any]],
    perioperative: list[dict[str, Any]],
) -> dict[str, Any]:
    confirmed = [item for item in clinical["encounters"] if item["status"] in {"CONFIRMED", "CORRECTED"}]
    problems = management["problems"]
    active_tasks = [item for item in management["tasks"] if item["status"] in {"DRAFT", "PENDING", "IN_PROGRESS", "WAITING"}]
    objectives = [item for item in management["objectives"] if item["state"] in {"PROPOSED", "ACTIVE"}]
    lab_latest: dict[str, dict[str, Any]] = {}
    for result in clinical["results"]:
        lab_latest.setdefault(result["analyte_id"], result)
    trajectory = []
    daily_confirmed = [item for item in confirmed if item["encounter_type"] != "ADMISSION"]
    for encounter in reversed(daily_confirmed[:14]):
        trajectory.append({
            "encounterId": encounter["id"],
            "type": encounter["encounter_type"],
            "periodStart": encounter["period_start"],
            "periodEnd": encounter["period_end"],
            "author": encounter["author_name"],
            "subjective": _latest_subjective(encounter),
            "physicalExam": _recorded_component_values(encounter, "PHYSICAL_EXAM")[:4],
            "physicalExamState": encounter.get("components", {}).get("PHYSICAL_EXAM", {}).get("data_state", "MISSING"),
        })
    course_items = [{
        "id": item["id"], "agentName": item["agent_name"], "status": item["status"],
        "startedAt": item["started_at"], "endedAt": item["ended_at"], "dayCount": _course_days(item),
        "route": item["route"], "indication": item["indication"],
    } for item in courses if item["status"] != "CANCELLED"]
    admission_encounter = next(
        (item for item in reversed(confirmed) if item["encounter_type"] == "ADMISSION"),
        None,
    )
    latest_encounter = confirmed[0] if confirmed else None
    plans = management["plans"]
    summary = {
        "identificationAndTime": {
            "displayAlias": episode["display_alias"], "ageYears": episode["age_years"],
            "hospitalDays": episode["hospital_days"], "antimicrobialCourses": course_items,
            "antibioticDaysState": "RECORDED" if course_items else "MISSING",
        },
        "clinicalContext": {
            "basePathologies": [item for item in problems if item["problem_type"] == "COMORBIDITY"],
            "hospitalizationProblems": [item for item in problems if item["problem_type"] != "COMORBIDITY"],
            "reasonForAdmission": episode["reason_for_admission"],
            "carePathway": episode["care_pathway"],
            "admissionDate": episode["admission_date"],
        },
        "historyAndTrajectory": {
            "admissionContext": episode["reason_for_admission"], "encounters": trajectory,
            "admissionEncounter": admission_encounter,
            "state": "RECORDED" if trajectory or admission_encounter else "MISSING",
        },
        "currentState": {
            "encounter": latest_encounter,
            "laboratory": list(lab_latest.values()),
            "trends": clinical["trends"],
            "fluidCalculations": clinical["fluidCalculations"],
            "imaging": imaging,
            "state": "RECORDED" if latest_encounter or lab_latest or imaging else "MISSING",
            "automaticClinicalAssessment": None,
        },
        "resultsAndTrends": {
            "laboratory": list(lab_latest.values()), "trends": clinical["trends"],
            "fluidCalculations": clinical["fluidCalculations"],
            "imaging": imaging, "state": "RECORDED" if lab_latest or imaging else "MISSING",
            "automaticClinicalAssessment": None,
        },
        "perioperative": perioperative,
        "action": {
            "openTasks": active_tasks, "activeObjectives": objectives,
            "humanPlans": plans,
            "consultations": [item for item in active_tasks if item["task_type"] == "CONSULTATION"],
            "suggestions": {"state": "DISABLED", "items": []},
        },
    }
    summary["briefPresentation"] = [
        f"{episode['display_alias']} · {episode['age_years'] if episode['age_years'] is not None else 'Edad sin registrar'} · {episode['hospital_days'] if episode['hospital_days'] is not None else 'Días hospitalizado sin registrar'}.",
        episode["reason_for_admission"] or "Causa de hospitalización: Sin registrar.",
        f"{_cuenta(len(trajectory), 'encuentro confirmado', 'encuentros confirmados')}"
        f" · {_cuenta(len(lab_latest), 'laboratorio actual', 'laboratorios actuales')}"
        f" · {_cuenta(len(imaging), 'imagen registrada', 'imágenes registradas')}.",
        f"{_cuenta(len(active_tasks), 'pendiente abierto', 'pendientes abiertos')}"
        f" · {_cuenta(len(objectives), 'objetivo activo', 'objetivos activos')}.",
    ]
    return summary


def _encounter_with_components(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    encounter_id: str,
) -> dict[str, Any] | None:
    row = connection.execute(
        """
        SELECT ce.*, u.display_name AS author_name
        FROM clinical_encounters ce
        JOIN users u ON u.id = ce.author_user_id
        JOIN team_memberships tm ON tm.team_id = ce.team_id
            AND tm.user_id = ? AND tm.active = 1
        WHERE ce.id = ? AND ce.team_id = ?
        """,
        (principal.user_id, encounter_id, principal.team_id),
    ).fetchone()
    if not row:
        return None
    item = dict(row)
    item["components"] = {}
    for component in connection.execute(
        "SELECT * FROM clinical_encounter_components WHERE encounter_id = ? AND team_id = ?",
        (encounter_id, principal.team_id),
    ).fetchall():
        value = dict(component)
        value["content"] = json.loads(value.pop("content_json"))
        item["components"][value["component_type"]] = value
    return item


def _source_ref(entity_type: str, item: dict[str, Any]) -> dict[str, Any]:
    return {"entityType": entity_type, "id": item["id"], "version": item.get("version", 1)}


def _compose_content(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    encounter: dict[str, Any],
    format_name: str,
) -> tuple[dict[str, Any], list[dict[str, Any]], dict[str, Any]]:
    sentences: dict[str, list[dict[str, Any]]] = {section: [] for section in SOAP_SECTIONS}
    warnings: list[dict[str, Any]] = []
    sources: dict[str, Any] = {}

    def add(section: str, text: str, refs: list[dict[str, Any]], snapshots: list[tuple[str, dict[str, Any]]]) -> None:
        if not text.strip() or not refs:
            return
        sentence = {"id": _new_id(), "text": text.strip(), "sourceRefs": refs, "origin": "CONFIRMED_DATA"}
        sentences[section].append(sentence)
        for key, snapshot in snapshots:
            sources[key] = snapshot

    components = encounter["components"]
    subjective = components.get("SUBJECTIVE")
    subjective_value = None
    if subjective and subjective["data_state"] == "RECORDED":
        subjective_value = subjective["content"].get("narrative", {}).get("value")
    if subjective_value:
        ref = _source_ref("ClinicalEncounterComponent", subjective)
        add("S", str(subjective_value), [ref], [(f"ClinicalEncounterComponent:{subjective['id']}", subjective)])
    else:
        warnings.append({"section": "S", "code": "SUBJECTIVE_MISSING", "message": "Subjetivo del período sin registrar; no se usó información previa."})

    vitals = components.get("VITAL_SIGNS")
    vital_parts = []
    vital_labels = {"systolic": "PAS", "diastolic": "PAD", "heartRate": "FC", "respiratoryRate": "FR", "temperature": "T°", "oxygenSaturation": "SatO₂", "oxygenSupport": "soporte O₂", "pain": "dolor", "urineOutput": "diuresis"}
    if vitals and vitals["data_state"] == "RECORDED":
        for key, item in vitals["content"].get("items", {}).items():
            if isinstance(item, dict) and item.get("state") == "RECORDED" and item.get("value") not in {None, ""}:
                vital_parts.append(f"{vital_labels.get(key, key)} {item['value']}{(' ' + item['unit']) if item.get('unit') else ''}")
    if vital_parts:
        ref = _source_ref("ClinicalEncounterComponent", vitals)
        add("O", "Signos vitales registrados: " + ", ".join(vital_parts) + ".", [ref], [(f"ClinicalEncounterComponent:{vitals['id']}", vitals)])
    else:
        warnings.append({"section": "O", "code": "VITALS_MISSING", "message": "Signos vitales del período sin registrar; no se asumieron valores normales."})

    current_support_parts = []
    bowel = components.get("BOWEL_TRANSIT")
    if bowel and bowel["data_state"] == "RECORDED":
        stool = bowel["content"].get("stool", {})
        notes = bowel["content"].get("notes", {})
        if stool.get("state") == "RECORDED" and stool.get("value"):
            current_support_parts.append(
                "deposiciones presentes" if stool["value"] == "PRESENT" else "deposiciones ausentes"
            )
        if notes.get("state") == "RECORDED" and notes.get("value"):
            current_support_parts.append(str(notes["value"]))
    nutrition = components.get("NUTRITION")
    if nutrition and nutrition["data_state"] == "RECORDED":
        route = nutrition["content"].get("route", {})
        notes = nutrition["content"].get("notes", {})
        route_labels = {"ORAL": "vía oral", "ENTERAL": "nutrición enteral", "PARENTERAL": "nutrición parenteral", "NPO": "régimen cero"}
        if route.get("state") == "RECORDED" and route.get("value"):
            current_support_parts.append(route_labels.get(route["value"], str(route["value"])))
        if notes.get("state") == "RECORDED" and notes.get("value"):
            current_support_parts.append(str(notes["value"]))
    if current_support_parts:
        support_components = [item for item in (bowel, nutrition) if item and item["data_state"] == "RECORDED"]
        refs = [_source_ref("ClinicalEncounterComponent", item) for item in support_components]
        snapshots = [(f"ClinicalEncounterComponent:{item['id']}", item) for item in support_components]
        add("O", "Funciones y soporte actuales: " + "; ".join(current_support_parts) + ".", refs, snapshots)

    physical = components.get("PHYSICAL_EXAM")
    physical_parts = []
    if physical and physical["data_state"] == "RECORDED":
        physical_labels = {
            "general": "Estado general", "perfusionHydration": "Perfusión e hidratación",
            "respiratory": "Respiratorio", "cardiovascular": "Cardiovascular",
            "abdominal": "Abdomen", "skin": "Piel", "extremities": "Extremidades y vascular",
            "neurological": "Neurológico", "surgicalSite": "Herida o sitio quirúrgico",
        }
        physical_order = tuple(physical_labels)
        systems = physical["content"].get("systems", {})
        for key in physical_order:
            item = systems.get(key)
            if isinstance(item, dict) and item.get("state") == "RECORDED" and item.get("value"):
                physical_parts.append(f"{physical_labels[key]}: {item['value']}")
        for key, item in systems.items():
            if key not in physical_labels and isinstance(item, dict) and item.get("state") == "RECORDED" and item.get("value"):
                physical_parts.append(str(item["value"]))
        if physical["content"].get("customText"):
            physical_parts.append(str(physical["content"]["customText"]))
    if physical_parts:
        ref = _source_ref("ClinicalEncounterComponent", physical)
        add("O", "Examen físico actual: " + "; ".join(physical_parts) + ".", [ref], [(f"ClinicalEncounterComponent:{physical['id']}", physical)])
    else:
        warnings.append({"section": "O", "code": "PHYSICAL_EXAM_MISSING", "message": "Examen físico actual no confirmado; el examen previo no fue copiado."})

    results = [dict(row) for row in connection.execute(
        """
        SELECT lr.*, ac.name AS analyte_name, ac.category AS analyte_category
        FROM lab_results lr JOIN analyte_catalog ac ON ac.id = lr.analyte_id
        WHERE lr.episode_id = ? AND lr.team_id = ? AND lr.status IN ('AVAILABLE','REVIEWED','INCORPORATED')
        ORDER BY CASE ac.category
                    WHEN 'HEMOGRAMA' THEN 0
                    WHEN 'ELECTROLITOS' THEN 1
                    WHEN 'INFLAMACION' THEN 2
                    WHEN 'HEPATICO' THEN 3
                    WHEN 'RENAL' THEN 4
                    ELSE 5
                 END,
                 COALESCE(lr.sample_datetime, lr.result_datetime, lr.created_at) DESC
        LIMIT 20
        """,
        (encounter["episode_id"], principal.team_id),
    ).fetchall()]
    lab_group_labels = {
        "HEMOGRAMA": "Hemograma", "ELECTROLITOS": "Electrolitos",
        "INFLAMACION": "Inflamación", "HEPATICO": "Perfil hepático", "RENAL": "Perfil renal",
    }
    grouped_results: dict[str, list[dict[str, Any]]] = {}
    for result in results:
        grouped_results.setdefault(result.get("analyte_category") or "OTROS", []).append(result)
    for category, group in grouped_results.items():
        parts = []
        refs = []
        snapshots = []
        for result in group:
            value = result["value_numeric"] if result["result_type"] == "QUANTITATIVE" else result["value_text"]
            parts.append(f"{result['analyte_name']} {value}{(' ' + result['unit']) if result.get('unit') else ''}")
            refs.append(_source_ref("LaboratoryResult", result))
            snapshots.append((f"LaboratoryResult:{result['id']}", result))
        add("O", f"{lab_group_labels.get(category, 'Otros exámenes')}: " + ", ".join(parts) + ".", refs, snapshots)
    if not results:
        warnings.append({"section": "O", "code": "REGISTERED_LABS_MISSING", "message": "No hay laboratorios registrados para redactar."})

    treatments = [dict(row) for row in connection.execute(
        """
        SELECT * FROM hospital_treatments
        WHERE episode_id = ? AND team_id = ? AND status = 'ACTIVE'
        ORDER BY COALESCE(started_at, created_at), created_at
        """,
        (encounter["episode_id"], principal.team_id),
    ).fetchall()]
    if treatments:
        parts = []
        refs = []
        snapshots = []
        for treatment in treatments:
            active_suspension = connection.execute(
                """
                SELECT * FROM hospital_treatment_suspensions
                WHERE treatment_id = ? AND team_id = ? AND resumed_at IS NULL
                """,
                (treatment["id"], principal.team_id),
            ).fetchone()
            detail = " ".join(
                str(value) for value in (
                    treatment["dose"], treatment["route"], treatment["frequency"]
                ) if value
            )
            item_text = f"{treatment['name']}{(' ' + detail) if detail else ''}"
            if treatment.get("is_conditional"):
                item_text += f"; condicional: {treatment['condition_text']}"
            if active_suspension:
                suspension_source = dict(active_suspension)
                refs.append(_source_ref("HospitalTreatmentSuspension", suspension_source))
                snapshots.append((f"HospitalTreatmentSuspension:{suspension_source['id']}", suspension_source))
                item_text += (
                    f"; suspendido temporalmente desde {active_suspension['suspended_at']}"
                    f"; motivo: {active_suspension['reason']}"
                )
            parts.append(item_text)
            refs.append(_source_ref("HospitalTreatment", treatment))
            snapshots.append((f"HospitalTreatment:{treatment['id']}", treatment))
        add(
            "O",
            "Tratamiento hospitalario actual registrado: " + "; ".join(parts) + ".",
            refs,
            snapshots,
        )

    antimicrobial_courses = [dict(row) for row in connection.execute(
        """
        SELECT * FROM antimicrobial_courses
        WHERE episode_id = ? AND team_id = ? AND status = 'ACTIVE'
        ORDER BY started_at, created_at
        """,
        (encounter["episode_id"], principal.team_id),
    ).fetchall()]
    if antimicrobial_courses:
        parts = []
        refs = []
        snapshots = []
        for course in antimicrobial_courses:
            detail = [f"día {_course_days(course)}"]
            if course["route"]:
                detail.append(course["route"])
            if course["indication"]:
                detail.append(course["indication"])
            parts.append(f"{course['agent_name']} ({', '.join(detail)})")
            refs.append(_source_ref("AntimicrobialCourse", course))
            snapshots.append((f"AntimicrobialCourse:{course['id']}", course))
        add(
            "O",
            "Antimicrobianos actuales registrados: " + "; ".join(parts) + ".",
            refs,
            snapshots,
        )

    imaging = [dict(row) for row in connection.execute(
        """
        SELECT * FROM imaging_records
        WHERE episode_id = ? AND team_id = ? AND status IN ('AVAILABLE','REVIEWED','INCORPORATED')
        ORDER BY COALESCE(study_datetime, created_at) DESC LIMIT 10
        """,
        (encounter["episode_id"], principal.team_id),
    ).fetchall()]
    for image in imaging:
        detail = image.get("human_summary") or image.get("report_text")
        text = f"Imagen o procedimiento — {image['study_type']}"
        if detail:
            text += f": {detail}"
        ref = _source_ref("ImagingRecord", image)
        add(
            "O",
            text + ".",
            [ref],
            [(f"ImagingRecord:{image['id']}", image)],
        )

    perioperative_records = [dict(row) for row in connection.execute(
        """
        SELECT * FROM perioperative_records
        WHERE episode_id = ? AND team_id = ?
        ORDER BY CASE status WHEN 'READY' THEN 0 WHEN 'PLANNED' THEN 1
                     WHEN 'POSTPONED' THEN 2 WHEN 'COMPLETED' THEN 3 ELSE 4 END,
                 COALESCE(scheduled_at, performed_at, created_at) DESC
        LIMIT 5
        """,
        (encounter["episode_id"], principal.team_id),
    ).fetchall()]
    perioperative_status_labels = {
        "PLANNED": "planificado", "READY": "preparado según registro",
        "POSTPONED": "postergado", "COMPLETED": "realizado",
        "CANCELLED": "cancelado", "CLOSED": "seguimiento perioperatorio cerrado",
    }
    perioperative_plan_added = False
    for record in perioperative_records:
        ref = _source_ref("PerioperativeRecord", record)
        snapshot = [(f"PerioperativeRecord:{record['id']}", record)]
        if record["status"] in {"COMPLETED", "CLOSED"}:
            objective_parts = [
                f"Procedimiento realizado: {record['actual_procedure']}",
                f"fecha {record['performed_at']}",
            ]
            if record.get("operative_findings"):
                objective_parts.append(f"hallazgos: {record['operative_findings']}")
            if record.get("intraoperative_events"):
                objective_parts.append(f"eventos: {record['intraoperative_events']}")
            if record.get("estimated_blood_loss_ml") is not None:
                objective_parts.append(f"pérdida sanguínea estimada {record['estimated_blood_loss_ml']} ml")
            if record.get("drains"):
                objective_parts.append(f"drenajes: {record['drains']}")
            if record.get("postoperative_destination"):
                objective_parts.append(f"destino: {record['postoperative_destination']}")
            add("O", "Perioperatorio registrado — " + "; ".join(objective_parts) + ".", [ref], snapshot)
        else:
            objective_parts = [
                f"procedimiento {record['planned_procedure']}",
                f"estado {perioperative_status_labels[record['status']]}",
            ]
            if record.get("urgency") != "NOT_RECORDED":
                objective_parts.append(f"urgencia {record['urgency'].lower()}")
            if record.get("surgical_site"):
                objective_parts.append(f"sitio/lateralidad {record['surgical_site']}")
            if record.get("scheduled_at"):
                objective_parts.append(f"programado {record['scheduled_at']}")
            if record.get("readiness_blockers"):
                objective_parts.append(f"bloqueos informados: {record['readiness_blockers']}")
            add("O", "Perioperatorio registrado — " + "; ".join(objective_parts) + ".", [ref], snapshot)

        plan_parts = []
        for label, key in (
            ("ayuno", "fasting_plan"),
            ("manejo antitrombótico", "antithrombotic_plan"),
            ("profilaxis antimicrobiana", "antimicrobial_prophylaxis_plan"),
            ("prevención de TEV", "vte_prophylaxis_plan"),
            ("preparación sanguínea", "blood_preparation_plan"),
            ("indicaciones posoperatorias", "postoperative_instructions"),
            ("próximo hito", "next_milestone"),
        ):
            if record.get(key):
                plan_parts.append(f"{label}: {record[key]}")
        if plan_parts:
            perioperative_plan_added = True
            add(
                "P",
                "Plan perioperatorio escrito por el profesional — " + "; ".join(plan_parts) + ".",
                [ref],
                snapshot,
            )

    problems = [dict(row) for row in connection.execute(
        """
        SELECT * FROM clinical_problems
        WHERE episode_id = ? AND team_id = ? AND status IN ('ACTIVE','EVALUATING')
        ORDER BY CASE problem_type WHEN 'PRIMARY' THEN 0 ELSE 1 END, updated_at DESC
        """,
        (encounter["episode_id"], principal.team_id),
    ).fetchall()]
    if problems:
        analysis_parts = []
        analysis_refs = []
        analysis_snapshots = []
        for problem in problems:
            part = problem["title"]
            if problem.get("current_summary"):
                part += f": {problem['current_summary']}"
            analysis_parts.append(part)
            analysis_refs.append(_source_ref("ClinicalProblem", problem))
            analysis_snapshots.append((f"ClinicalProblem:{problem['id']}", problem))
        add(
            "A",
            "Análisis general del paciente: " + "; ".join(analysis_parts) + ".",
            analysis_refs,
            analysis_snapshots,
        )
    else:
        warnings.append({"section": "A", "code": "ACTIVE_PROBLEMS_MISSING", "message": "No hay problemas activos confirmados; Ronda no generó un análisis clínico."})

    plans = [dict(row) for row in connection.execute(
        """
        SELECT hp.*, cp.title AS problem_title
        FROM human_plan_entries hp LEFT JOIN clinical_problems cp ON cp.id = hp.problem_id
        WHERE hp.episode_id = ? AND hp.team_id = ?
        ORDER BY hp.updated_at DESC LIMIT 30
        """,
        (encounter["episode_id"], principal.team_id),
    ).fetchall()]
    for plan in plans:
        prefix = f"{plan['problem_title']}: " if plan.get("problem_title") else ""
        ref = _source_ref("HumanPlanEntry", plan)
        add("P", prefix + plan["text"], [ref], [(f"HumanPlanEntry:{plan['id']}", plan)])
    if not plans and not perioperative_plan_added:
        warnings.append({"section": "P", "code": "HUMAN_PLAN_MISSING", "message": "Plan humano sin registrar; Ronda no agregó recomendaciones."})

    limits = {"BRIEF": 1, "VISIT": 4, "COMPLETE": 100}
    limit = limits[format_name]
    content = {"sections": {}}
    for section in SOAP_SECTIONS:
        generated = sentences[section][:limit]
        content["sections"][section] = {
            "generatedSentences": generated,
            "editedText": "\n".join(item["text"] for item in generated),
        }
    return content, warnings, sources


def _evolution_row(
    connection: sqlite3.Connection, principal: SessionPrincipal, draft_id: str
) -> dict[str, Any] | None:
    row = connection.execute(
        """
        SELECT ed.*, author.display_name AS author_name, updater.display_name AS updated_by_name
        FROM evolution_drafts ed
        JOIN team_memberships tm ON tm.team_id = ed.team_id
            AND tm.user_id = ? AND tm.active = 1
        JOIN users author ON author.id = ed.author_user_id
        JOIN users updater ON updater.id = ed.updated_by
        WHERE ed.id = ? AND ed.team_id = ?
        """,
        (principal.user_id, draft_id, principal.team_id),
    ).fetchone()
    if not row:
        return None
    item = dict(row)
    item["content"] = json.loads(item.pop("content_json"))
    item["sourceSnapshot"] = json.loads(item.pop("source_snapshot_json"))
    item["warnings"] = json.loads(item.pop("warnings_json"))
    return item


def _evolution_snapshot(item: dict[str, Any]) -> dict[str, Any]:
    return {key: value for key, value in item.items() if not key.endswith("_name")}


def _evolution_revision(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    draft: dict[str, Any],
    *, kind: str,
    reason: str,
    previous_version: int | None,
    now: str,
) -> None:
    connection.execute(
        """
        INSERT INTO evolution_draft_revisions(
            id, evolution_draft_id, episode_id, team_id, version, previous_version,
            change_kind, change_reason, snapshot_json, changed_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            _new_id(), draft["id"], draft["episode_id"], principal.team_id,
            draft["version"], previous_version, kind, reason,
            json.dumps(_evolution_snapshot(draft), ensure_ascii=False, separators=(",", ":")),
            principal.user_id, now,
        ),
    )


def compose_evolution_draft(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    _episode_or_raise(connection, principal, episode_id)
    encounter_id = _text(payload.get("encounterId"), "El encuentro", minimum=1, maximum=100) or ""
    encounter = _encounter_with_components(connection, principal, encounter_id)
    if not encounter or encounter["episode_id"] != episode_id:
        raise LookupError("Encuentro no encontrado")
    if encounter["status"] not in {"CONFIRMED", "CORRECTED"}:
        raise ValueError("La evolución solo puede componerse desde un encuentro confirmado")
    format_name = str(payload.get("format", "COMPLETE")).upper()
    if format_name not in EVOLUTION_FORMATS:
        raise ValueError("El formato de evolución no es válido")
    content, warnings, sources = _compose_content(connection, principal, encounter, format_name)
    draft_id = _new_id()
    now = utc_iso()
    connection.execute(
        """
        INSERT INTO evolution_drafts(
            id, episode_id, encounter_id, team_id, format, content_json,
            source_snapshot_json, warnings_json, author_user_id, updated_by,
            created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            draft_id, episode_id, encounter_id, principal.team_id, format_name,
            json.dumps(content, ensure_ascii=False, separators=(",", ":")),
            json.dumps(sources, ensure_ascii=False, separators=(",", ":")),
            json.dumps(warnings, ensure_ascii=False, separators=(",", ":")),
            principal.user_id, principal.user_id, now, now,
        ),
    )
    draft = _evolution_row(connection, principal, draft_id)
    ensure_present(draft, "draft")
    _evolution_revision(connection, principal, draft, kind="COMPOSED", reason="Borrador compuesto desde datos confirmados", previous_version=None, now=now)
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="EVOLUTION_DRAFT_COMPOSED", entity_type="EvolutionDraft", entity_id=draft_id,
        request_id=request_id, after=_evolution_snapshot(draft),
        metadata={"confirmedSourcesOnly": True, "warnings": len(warnings)},
    )
    return draft


def refresh_unedited_evolution_drafts(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    request_id: str,
    *,
    reason: str,
) -> list[dict[str, Any]]:
    """Actualiza SOAP no revisados cuando cambia una fuente confirmada.

    Nunca reemplaza texto escrito por el usuario ni un búfer de recuperación.
    """
    refreshed: list[dict[str, Any]] = []
    rows = connection.execute(
        """
        SELECT id FROM evolution_drafts
        WHERE episode_id = ? AND team_id = ? AND status = 'DRAFT'
        ORDER BY updated_at DESC
        """,
        (episode_id, principal.team_id),
    ).fetchall()
    for row in rows:
        current = _evolution_row(connection, principal, row["id"])
        if not current:
            continue
        sections = current.get("content", {}).get("sections", {})
        if any(section.get("editedByUser") is True for section in sections.values()):
            continue
        if _evolution_edit_buffer_row(connection, principal, current["id"]):
            continue
        encounter = _encounter_with_components(connection, principal, current["encounter_id"])
        if not encounter or encounter["status"] not in {"CONFIRMED", "CORRECTED"}:
            continue
        content, warnings, sources = _compose_content(
            connection, principal, encounter, current["format"]
        )
        now = utc_iso()
        cursor = connection.execute(
            """
            UPDATE evolution_drafts
            SET content_json = ?, source_snapshot_json = ?, warnings_json = ?,
                updated_by = ?, updated_at = ?, version = version + 1
            WHERE id = ? AND team_id = ? AND version = ? AND status = 'DRAFT'
            """,
            (
                json.dumps(content, ensure_ascii=False, separators=(",", ":")),
                json.dumps(sources, ensure_ascii=False, separators=(",", ":")),
                json.dumps(warnings, ensure_ascii=False, separators=(",", ":")),
                principal.user_id,
                now,
                current["id"],
                principal.team_id,
                current["version"],
            ),
        )
        if cursor.rowcount != 1:
            raise ConflictError("El borrador SOAP cambió mientras se actualizaban sus fuentes")
        updated = _evolution_row(connection, principal, current["id"])
        ensure_present(updated, "updated")
        _evolution_revision(
            connection,
            principal,
            updated,
            kind="DRAFT_SAVED",
            reason=reason,
            previous_version=current["version"],
            now=now,
        )
        append_audit_event(
            connection,
            actor_user_id=principal.user_id,
            team_id=principal.team_id,
            action="EVOLUTION_DRAFT_RECOMPOSED",
            entity_type="EvolutionDraft",
            entity_id=updated["id"],
            request_id=request_id + f":soap:{updated['id']}",
            before=_evolution_snapshot(current),
            after=_evolution_snapshot(updated),
            metadata={"reason": reason, "userTextProtected": True},
        )
        refreshed.append(updated)
    return refreshed


def _validated_edited_texts(payload: dict[str, Any], current: dict[str, Any]) -> dict[str, Any]:
    edited = payload.get("editedTexts")
    if not isinstance(edited, dict) or set(edited) - set(SOAP_SECTIONS):
        raise ValueError("Las secciones editadas no son válidas")
    content = json.loads(json.dumps(current["content"], ensure_ascii=False))
    for section in SOAP_SECTIONS:
        if section not in edited:
            continue
        value = edited[section]
        if not isinstance(value, str) or len(value) > 12000:
            raise ValueError(f"La sección {section} no es válida")
        # El texto clínico se conserva byte por byte. No se recorta aquí: hacerlo
        # impediría comprobar que lo persistido coincide exactamente con lo escrito.
        content["sections"][section]["editedText"] = value
        content["sections"][section]["editedByUser"] = True
    return content


def _evolution_edit_buffer_row(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    draft_id: str,
) -> dict[str, Any] | None:
    row = connection.execute(
        """
        SELECT * FROM evolution_edit_buffers
        WHERE evolution_draft_id = ? AND team_id = ? AND user_id = ?
        """,
        (draft_id, principal.team_id, principal.user_id),
    ).fetchone()
    if not row:
        return None
    item = dict(row)
    item["editedTexts"] = json.loads(item.pop("edited_texts_json"))
    return item


def _validated_edit_buffer_texts(payload: dict[str, Any]) -> dict[str, str]:
    edited = payload.get("editedTexts")
    if not isinstance(edited, dict) or set(edited) != set(SOAP_SECTIONS):
        raise ValueError("El borrador de recuperación debe contener las cuatro secciones SOAP")
    normalized: dict[str, str] = {}
    for section in SOAP_SECTIONS:
        value = edited.get(section)
        if not isinstance(value, str) or len(value) > 12000:
            raise ValueError(f"La sección {section} del borrador no es válida")
        normalized[section] = value
    return normalized


def save_evolution_edit_buffer(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    draft_id: str,
    payload: dict[str, Any],
) -> dict[str, Any]:
    draft = _evolution_row(connection, principal, draft_id)
    if not draft:
        raise LookupError("Borrador de evolución no encontrado")
    draft_version = payload.get("draftVersion")
    if isinstance(draft_version, bool) or not isinstance(draft_version, int) or draft_version < 1:
        raise ValueError("La versión de la evolución no es válida")
    if draft["version"] != draft_version:
        raise ConflictError("La evolución cambió; el texto visible no se sobrescribió")
    expected = payload.get("expectedVersion", 0)
    if isinstance(expected, bool) or not isinstance(expected, int) or expected < 0:
        raise ValueError("La versión del borrador de recuperación no es válida")
    edited_texts = _validated_edit_buffer_texts(payload)
    current = _evolution_edit_buffer_row(connection, principal, draft_id)
    current_version = current["version"] if current else 0
    if current_version != expected:
        raise ConflictError("El borrador de recuperación cambió en otra sesión")
    now = utc_iso()
    serialized = json.dumps(edited_texts, ensure_ascii=False, separators=(",", ":"))
    if current:
        cursor = connection.execute(
            """
            UPDATE evolution_edit_buffers
            SET edited_texts_json = ?, draft_version = ?, updated_at = ?, version = version + 1
            WHERE id = ? AND team_id = ? AND user_id = ? AND version = ?
            """,
            (serialized, draft_version, now, current["id"], principal.team_id, principal.user_id, expected),
        )
        if cursor.rowcount != 1:
            raise ConflictError("El borrador de recuperación cambió en otra sesión")
    else:
        connection.execute(
            """
            INSERT INTO evolution_edit_buffers(
                id, evolution_draft_id, episode_id, team_id, user_id,
                edited_texts_json, draft_version, created_at, updated_at, version
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
            """,
            (
                _new_id(), draft_id, draft["episode_id"], principal.team_id,
                principal.user_id, serialized, draft_version, now, now,
            ),
        )
    saved = _evolution_edit_buffer_row(connection, principal, draft_id)
    ensure_present(saved, "saved")
    return saved


def discard_evolution_edit_buffer(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    draft_id: str,
) -> None:
    if not _evolution_row(connection, principal, draft_id):
        raise LookupError("Borrador de evolución no encontrado")
    connection.execute(
        """
        DELETE FROM evolution_edit_buffers
        WHERE evolution_draft_id = ? AND team_id = ? AND user_id = ?
        """,
        (draft_id, principal.team_id, principal.user_id),
    )


def _reviewed_by_user(draft: dict[str, Any]) -> bool:
    sections = draft.get("content", {}).get("sections", {})
    return all(
        sections.get(section, {}).get("editedByUser") is True
        for section in SOAP_SECTIONS
    )


def save_evolution_draft(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    draft_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = _evolution_row(connection, principal, draft_id)
    if not current:
        raise LookupError("Borrador de evolución no encontrado")
    if current["status"] != "DRAFT":
        raise ValueError("Un texto registrado o copiado solo puede cambiar mediante corrección")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("El borrador cambió en otra sesión")
    content = _validated_edited_texts(payload, current)
    reason = _text(payload.get("changeReason"), "El motivo", maximum=500) or "Borrador editado por el usuario"
    now = utc_iso()
    cursor = connection.execute(
        """
        UPDATE evolution_drafts
        SET content_json = ?, updated_by = ?, updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ? AND status = 'DRAFT'
        """,
        (json.dumps(content, ensure_ascii=False, separators=(",", ":")), principal.user_id, now, draft_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("El borrador fue modificado en otra sesión")
    updated = _evolution_row(connection, principal, draft_id)
    ensure_present(updated, "updated")
    # Solo se elimina la copia de recuperación después de confirmar que la
    # escritura versionada terminó correctamente.
    connection.execute(
        """
        DELETE FROM evolution_edit_buffers
        WHERE evolution_draft_id = ? AND team_id = ? AND user_id = ?
        """,
        (draft_id, principal.team_id, principal.user_id),
    )
    _evolution_revision(connection, principal, updated, kind="DRAFT_SAVED", reason=reason, previous_version=expected, now=now)
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="EVOLUTION_DRAFT_SAVED", entity_type="EvolutionDraft", entity_id=draft_id,
        request_id=request_id, before=_evolution_snapshot(current), after=_evolution_snapshot(updated),
    )
    return updated


def register_evolution_internal(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    draft_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = _evolution_row(connection, principal, draft_id)
    if not current:
        raise LookupError("Borrador de evolución no encontrado")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("La evolución cambió en otra sesión")
    if current["status"] not in {"DRAFT", "CORRECTED"}:
        raise ValueError("La evolución no está disponible para registro interno")
    if not _reviewed_by_user(current):
        raise ValueError("Debes revisar y guardar las cuatro secciones SOAP antes de registrar")
    if _evolution_edit_buffer_row(connection, principal, draft_id):
        raise ValueError("Hay cambios SOAP pendientes de guardar; el registro fue bloqueado")
    now = utc_iso()
    cursor = connection.execute(
        """
        UPDATE evolution_drafts
        SET status = 'REGISTERED_INTERNAL', registered_at = ?, updated_by = ?,
            updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ?
        """,
        (now, principal.user_id, now, draft_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("La evolución fue modificada en otra sesión")
    updated = _evolution_row(connection, principal, draft_id)
    ensure_present(updated, "updated")
    reason = "Evolución registrada internamente por el usuario; no equivale a ficha hospitalaria"
    _evolution_revision(connection, principal, updated, kind="REGISTERED_INTERNAL", reason=reason, previous_version=expected, now=now)
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="EVOLUTION_REGISTERED_INTERNAL", entity_type="EvolutionDraft", entity_id=draft_id,
        request_id=request_id, before=_evolution_snapshot(current), after=_evolution_snapshot(updated),
        metadata={"officialRegistration": False},
    )
    return updated


def _evolution_plain_text(draft: dict[str, Any]) -> str:
    labels = {"S": "S — Subjetivo", "O": "O — Objetivo", "A": "A — Análisis", "P": "P — Plan"}
    lines = []
    for section in SOAP_SECTIONS:
        text = draft["content"]["sections"][section].get("editedText", "").strip()
        lines.append(f"{labels[section]}\n{text or '[Sin registrar]'}")
    return "\n\n".join(lines)


def copy_evolution(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    draft_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = _evolution_row(connection, principal, draft_id)
    if not current:
        raise LookupError("Evolución no encontrada")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("La evolución cambió en otra sesión")
    if not _reviewed_by_user(current):
        raise ValueError("Debes revisar y guardar las cuatro secciones SOAP antes de copiar")
    if _evolution_edit_buffer_row(connection, principal, draft_id):
        raise ValueError("Hay cambios SOAP pendientes de guardar; la copia fue bloqueada")
    text = _evolution_plain_text(current)
    digest = hashlib.sha256(text.encode("utf-8")).hexdigest()
    now = utc_iso()
    cursor = connection.execute(
        """
        UPDATE evolution_drafts
        SET status = 'COPIED', copied_at = ?, updated_by = ?, updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ?
        """,
        (now, principal.user_id, now, draft_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("La evolución fue modificada en otra sesión")
    updated = _evolution_row(connection, principal, draft_id)
    ensure_present(updated, "updated")
    connection.execute(
        """
        INSERT INTO evolution_copy_events(
            id, evolution_draft_id, episode_id, team_id, copied_version,
            content_sha256, actor_user_id, copied_at, official_registration
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)
        """,
        (_new_id(), draft_id, current["episode_id"], principal.team_id, expected, digest, principal.user_id, now),
    )
    reason = "Texto copiado desde Ronda; no registrado en ficha hospitalaria"
    _evolution_revision(connection, principal, updated, kind="COPIED", reason=reason, previous_version=expected, now=now)
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="EVOLUTION_COPIED", entity_type="EvolutionDraft", entity_id=draft_id,
        request_id=request_id, before=_evolution_snapshot(current), after=_evolution_snapshot(updated),
        metadata={"contentSha256": digest, "officialRegistration": False},
    )
    return {"item": updated, "copyText": text, "officialRegistration": False, "message": "Copiado desde Ronda; no registrado oficialmente. Verifica y registra manualmente en la ficha hospitalaria."}


def correct_evolution(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    draft_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = _evolution_row(connection, principal, draft_id)
    if not current:
        raise LookupError("Evolución no encontrada")
    if current["status"] == "DRAFT":
        raise ValueError("Un borrador se guarda; no requiere corrección")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("La evolución cambió en otra sesión")
    reason = _text(payload.get("correctionReason"), "El motivo de corrección", minimum=3, maximum=500) or ""
    content = _validated_edited_texts(payload, current)
    now = utc_iso()
    cursor = connection.execute(
        """
        UPDATE evolution_drafts
        SET status = 'CORRECTED', content_json = ?, correction_reason = ?,
            corrects_version = ?, updated_by = ?, updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ?
        """,
        (json.dumps(content, ensure_ascii=False, separators=(",", ":")), reason, expected, principal.user_id, now, draft_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("La evolución fue modificada en otra sesión")
    updated = _evolution_row(connection, principal, draft_id)
    ensure_present(updated, "updated")
    connection.execute(
        """
        DELETE FROM evolution_edit_buffers
        WHERE evolution_draft_id = ? AND team_id = ? AND user_id = ?
        """,
        (draft_id, principal.team_id, principal.user_id),
    )
    _evolution_revision(connection, principal, updated, kind="CORRECTED", reason=reason, previous_version=expected, now=now)
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="EVOLUTION_CORRECTED", entity_type="EvolutionDraft", entity_id=draft_id,
        request_id=request_id, before=_evolution_snapshot(current), after=_evolution_snapshot(updated),
    )
    return updated


def get_evolution_history(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    draft_id: str,
) -> dict[str, Any]:
    draft = _evolution_row(connection, principal, draft_id)
    if not draft:
        raise LookupError("Evolución no encontrada")
    revisions = []
    for row in connection.execute(
        """
        SELECT edr.*, u.display_name AS actor_name
        FROM evolution_draft_revisions edr JOIN users u ON u.id = edr.changed_by
        WHERE edr.evolution_draft_id = ? AND edr.team_id = ?
        ORDER BY edr.version DESC
        """,
        (draft_id, principal.team_id),
    ).fetchall():
        item = dict(row)
        item["snapshot"] = json.loads(item.pop("snapshot_json"))
        revisions.append(item)
    copies = [dict(row) for row in connection.execute(
        """
        SELECT ece.*, u.display_name AS actor_name
        FROM evolution_copy_events ece JOIN users u ON u.id = ece.actor_user_id
        WHERE ece.evolution_draft_id = ? AND ece.team_id = ? ORDER BY ece.copied_at DESC
        """,
        (draft_id, principal.team_id),
    ).fetchall()]
    return {"item": draft, "revisions": revisions, "copyEvents": copies}


def get_composition_bundle(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
) -> dict[str, Any]:
    episode = _episode_or_raise(connection, principal, episode_id)
    clinical = get_clinical_bundle(connection, principal, episode_id)
    from .management import get_management_bundle
    management = get_management_bundle(connection, principal, episode_id)
    perioperative_bundle = get_perioperative_bundle(connection, principal, episode_id)
    perioperative_records = perioperative_bundle["items"] if perioperative_bundle else []
    courses = [dict(row) for row in connection.execute(
        """
        SELECT ac.*, u.display_name AS updated_by_name
        FROM antimicrobial_courses ac JOIN users u ON u.id = ac.updated_by
        WHERE ac.episode_id = ? AND ac.team_id = ?
        ORDER BY CASE ac.status WHEN 'ACTIVE' THEN 0 ELSE 1 END, ac.started_at DESC
        """,
        (episode_id, principal.team_id),
    ).fetchall()]
    for course in courses:
        course["day_count"] = _course_days(course) if course["status"] != "CANCELLED" else None
    treatment_ids = [row["id"] for row in connection.execute(
        """
        SELECT ht.id
        FROM hospital_treatments ht
        WHERE ht.episode_id = ? AND ht.team_id = ?
        ORDER BY CASE ht.status WHEN 'ACTIVE' THEN 0 ELSE 1 END,
                 COALESCE(ht.started_at, ht.created_at) DESC
        """,
        (episode_id, principal.team_id),
    ).fetchall()]
    treatments = [item for treatment_id in treatment_ids if (item := _treatment_row(
        connection, principal, treatment_id
    ))]
    reconciliation_ids = [row["id"] for row in connection.execute(
        """
        SELECT id FROM medication_reconciliations
        WHERE episode_id = ? AND team_id = ?
        ORDER BY CASE decision WHEN 'PENDING_REVIEW' THEN 0 ELSE 1 END, created_at
        """,
        (episode_id, principal.team_id),
    ).fetchall()]
    reconciliations = [item for reconciliation_id in reconciliation_ids if (item := _reconciliation_row(
        connection, principal, reconciliation_id
    ))]
    imaging = [dict(row) for row in connection.execute(
        """
        SELECT ir.*, u.display_name AS author_name
        FROM imaging_records ir JOIN users u ON u.id = ir.author_user_id
        WHERE ir.episode_id = ? AND ir.team_id = ?
        ORDER BY COALESCE(ir.study_datetime, ir.created_at) DESC
        """,
        (episode_id, principal.team_id),
    ).fetchall()]
    drafts = []
    for row in connection.execute(
        "SELECT id FROM evolution_drafts WHERE episode_id = ? AND team_id = ? ORDER BY updated_at DESC",
        (episode_id, principal.team_id),
    ).fetchall():
        item = _evolution_row(connection, principal, row["id"])
        if item:
            item["editBuffer"] = _evolution_edit_buffer_row(connection, principal, item["id"])
            drafts.append(item)
    return {
        "summary": _visit_summary(episode, management, clinical, courses, imaging, perioperative_records),
        "antimicrobialCourses": courses,
        "hospitalTreatments": treatments,
        "medicationReconciliations": reconciliations,
        "treatmentContracts": {
            "deducedFromPlan": False,
            "duplicateDetectionIsAdvisory": True,
            "duplicateDetectionUsesDrugDatabase": False,
            "reconciliationCreatesTreatmentAutomatically": False,
        },
        "imaging": imaging,
        "perioperativeRecords": perioperative_records,
        "imagingDraft": _imaging_draft_row(connection, principal, episode_id),
        "eligibleEncounters": [item for item in clinical["encounters"] if item["status"] in {"CONFIRMED", "CORRECTED"}],
        "evolutionDrafts": drafts,
        "contracts": {
            "confirmedSourcesOnly": True,
            "sentenceTraceability": True,
            "copyIsOfficialRegistration": False,
            "suggestionsMixedIntoSoap": False,
        },
    }
