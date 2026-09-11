"""Hoja de indicaciones: lo que se dicta en la visita, en el orden en que se piensa.

El orden de las secciones es fijo y no se puede reordenar desde la interfaz. Ese es el
punto: quien llena la hoja no decide dónde va cada cosa, la busca siempre en el mismo
lugar. Una sección sin texto queda vacía y no se muestra ni se imprime.

Ronda no interpreta, no propone y no copia la hoja del día anterior.
"""
from __future__ import annotations

import sqlite3
from datetime import date, datetime, timezone
from typing import Any

from .audit import append_audit_event
from .repository import ConflictError, _new_id, utc_iso
from .security import SessionPrincipal

# El orden es la decisión. Cambiarlo es cambiar el producto, así que vive aquí y no en una
# tabla editable: si mañana hay que mover una sección, se mueve con una migración y queda
# en el historial del proyecto.
#
# Los grupos llegaron el 11-09-2026, con el primer día de uso: Jorge pidió separar los
# fármacos «por grupos medicamentosos de relevancia». El grupo no cambia el orden ni divide
# la hoja en pantallas: es un encabezado cada cuatro o cinco filas, para que el ojo aterrice
# donde va sin leer las catorce etiquetas.
GROUP_CARE = "CUIDADOS"
GROUP_DRUGS = "FARMACOS"
GROUP_NURSING = "ENFERMERIA"
GROUP_OTHER = "OTROS"
GROUP_LABELS = {
    GROUP_CARE: "Cuidados generales",
    GROUP_DRUGS: "Medicamentos",
    GROUP_NURSING: "Cuidados de enfermería",
    GROUP_OTHER: "Otros",
}

# (código, etiqueta, ejemplo, grupo, cuenta días)
INDICATION_SECTIONS: tuple[tuple[str, str, str, str, bool], ...] = (
    ("REST", "Reposo", "Absoluto, relativo, levantar asistido", GROUP_CARE, False),
    ("DIET", "Régimen", "Cero, líquido, blando, común, por sonda", GROUP_CARE, False),
    ("OXYGEN", "Requerimiento de oxígeno", "Ambiental, naricera, mascarilla, ventilación", GROUP_CARE, False),
    ("FLUIDS", "Volemización", "Suero, volumen y velocidad", GROUP_CARE, False),
    ("ANTIBIOTICS", "Antibióticos", "Fármaco, dosis y vía", GROUP_DRUGS, True),
    ("ANALGESIA", "Analgesia", "Esquema fijo y de rescate", GROUP_DRUGS, False),
    ("ANTIEMETICS", "Antieméticos", "Fijo o condicional, con la condición escrita", GROUP_DRUGS, False),
    ("GASTRIC_PROTECTION", "Protección gástrica", "Fármaco, dosis y vía", GROUP_DRUGS, False),
    ("THROMBOPROPHYLAXIS", "Profilaxis tromboembólica", "Farmacológica o mecánica, o su omisión", GROUP_DRUGS, False),
    ("CHRONIC", "Tratamiento de patologías de base", "Lo habitual que se mantiene o se suspende", GROUP_DRUGS, False),
    ("MONITORING", "Control de signos", "Frecuencia y qué se controla", GROUP_NURSING, False),
    ("STOCKINGS", "Medias antiembólicas", "Uso, medida y horario", GROUP_NURSING, False),
    ("ISOLATION", "Aislamiento", "Tipo de precaución y motivo", GROUP_NURSING, False),
    ("WOUND_CARE", "Curaciones y drenajes", "Frecuencia, tipo y manejo del débito", GROUP_NURSING, False),
    ("PHYSIOTHERAPY", "Kinesioterapia", "Respiratoria, motora, frecuencia", GROUP_NURSING, False),
    ("OTHER", "Otros", "Preparación de pabellón, exámenes, avisos", GROUP_OTHER, False),
)
SECTION_LABELS = {code: label for code, label, _, _, _ in INDICATION_SECTIONS}
SECTION_ORDER = {code: index for index, (code, *_rest) in enumerate(INDICATION_SECTIONS)}
SECTIONS_THAT_COUNT_DAYS = frozenset(
    code for code, _label, _hint, _group, counts in INDICATION_SECTIONS if counts
)


def _day_of_treatment(started_on: str | None) -> int | None:
    """Día de tratamiento a partir de la fecha de inicio, o None si no se registró.

    No se deduce del día en que alguien escribió la línea: una indicación se transcribe
    tarde con toda normalidad, y contar desde ahí daría un número falso con aire de dato.
    """
    if not started_on:
        return None
    try:
        start = date.fromisoformat(str(started_on)[:10])
    except ValueError:
        return None
    return max(1, (datetime.now(timezone.utc).date() - start).days + 1)


def _episode_or_raise(connection: sqlite3.Connection, principal: SessionPrincipal, episode_id: str) -> None:
    row = connection.execute(
        """
        SELECT 1 FROM hospital_episodes e
        JOIN team_memberships tm ON tm.team_id = e.team_id AND tm.user_id = ? AND tm.active = 1
        WHERE e.id = ? AND e.team_id = ?
        """,
        (principal.user_id, episode_id, principal.team_id),
    ).fetchone()
    if not row:
        raise LookupError("Episodio no encontrado")


def _entry_view(row: sqlite3.Row) -> dict[str, Any]:
    item = dict(row)
    item["sectionLabel"] = SECTION_LABELS.get(item["section_code"], item["section_code"])
    item["displayOrder"] = SECTION_ORDER.get(item["section_code"], len(INDICATION_SECTIONS))
    item["dayOfTreatment"] = _day_of_treatment(item.get("started_on"))
    return item


def get_indication_sheet(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
) -> dict[str, Any]:
    """Las secciones escritas, en el orden fijo, más el catálogo para dibujar el formulario."""
    _episode_or_raise(connection, principal, episode_id)
    rows = connection.execute(
        """
        SELECT ie.*, u.display_name AS updated_by_name
        FROM indication_entries ie JOIN users u ON u.id = ie.updated_by
        WHERE ie.episode_id = ? AND ie.team_id = ?
        """,
        (episode_id, principal.team_id),
    ).fetchall()
    entries = sorted((_entry_view(row) for row in rows), key=lambda item: item["displayOrder"])
    return {
        "sections": [
            {
                "code": code, "label": label, "hint": hint,
                "group": group, "groupLabel": GROUP_LABELS[group], "countsDays": counts,
            }
            for code, label, hint, group, counts in INDICATION_SECTIONS
        ],
        "entries": entries,
        "writtenCount": len(entries),
        "contracts": {
            "orderIsFixed": True,
            "emptySectionsAreHidden": True,
            "copiedFromPreviousDay": False,
            "automaticSuggestions": False,
        },
    }


def save_indication_entry(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    """Escribe o corrige una sección. Vaciar el texto borra la sección, no la deja en blanco.

    Borrarla es una acción explícita del usuario y queda en el historial: no es lo mismo
    que nunca haberla escrito, pero para quien lee la hoja el resultado es el mismo —esa
    indicación no está indicada—, y esa es la lectura correcta.
    """
    _episode_or_raise(connection, principal, episode_id)
    section = str(payload.get("sectionCode") or "").strip().upper()
    if section not in SECTION_LABELS:
        raise ValueError("La sección de indicaciones no es válida")
    text = str(payload.get("text") or "").strip()
    if len(text) > 2000:
        raise ValueError("La indicación supera el largo permitido")
    started_on = str(payload.get("startedOn") or "").strip() or None
    if started_on is not None:
        if section not in SECTIONS_THAT_COUNT_DAYS:
            raise ValueError("Esta sección no lleva fecha de inicio")
        try:
            started_on = date.fromisoformat(started_on[:10]).isoformat()
        except ValueError as problem:
            raise ValueError("La fecha de inicio no es una fecha válida") from problem
        if date.fromisoformat(started_on) > datetime.now(timezone.utc).date():
            raise ValueError("La fecha de inicio no puede estar en el futuro")
    now = utc_iso()
    current = connection.execute(
        "SELECT * FROM indication_entries WHERE episode_id = ? AND team_id = ? AND section_code = ?",
        (episode_id, principal.team_id, section),
    ).fetchone()

    if current is not None:
        expected = payload.get("expectedVersion")
        if expected is not None and int(expected) != current["version"]:
            raise ConflictError("La indicación cambió en otra sesión; recarga antes de guardar")
        connection.execute(
            """
            INSERT INTO indication_entry_revisions(
                id, entry_id, episode_id, team_id, version, text, changed_by, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (_new_id(), current["id"], episode_id, principal.team_id, current["version"],
             current["text"], principal.user_id, now),
        )

    if not text:
        if current is None:
            return {"sectionCode": section, "text": None, "version": 0, "removed": False}
        connection.execute("DELETE FROM indication_entries WHERE id = ?", (current["id"],))
        append_audit_event(
            connection, actor_user_id=principal.user_id, team_id=principal.team_id,
            action="INDICATION_REMOVED", entity_type="IndicationEntry", entity_id=current["id"],
            request_id=request_id, before={"sectionCode": section, "text": current["text"]},
            metadata={"containsClinicalContent": True},
        )
        return {"sectionCode": section, "text": None, "version": 0, "removed": True}

    if current is None:
        entry_id = _new_id()
        connection.execute(
            """
            INSERT INTO indication_entries(
                id, episode_id, team_id, section_code, text, started_on,
                created_by, updated_by, created_at, updated_at, version
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
            """,
            (entry_id, episode_id, principal.team_id, section, text, started_on,
             principal.user_id, principal.user_id, now, now),
        )
        version = 1
        action, before = "INDICATION_CREATED", None
    else:
        entry_id = current["id"]
        version = current["version"] + 1
        # `startedOn` ausente conserva la fecha que ya estaba: la hoja guarda campo por campo
        # al salir de él, así que escribir el texto no puede borrar la fecha de al lado.
        if "startedOn" not in payload:
            started_on = current["started_on"]
        connection.execute(
            """
            UPDATE indication_entries
            SET text = ?, started_on = ?, updated_by = ?, updated_at = ?, version = ?
            WHERE id = ? AND team_id = ?
            """,
            (text, started_on, principal.user_id, now, version, entry_id, principal.team_id),
        )
        action, before = "INDICATION_UPDATED", {"text": current["text"], "version": current["version"]}

    item = {
        "id": entry_id, "episodeId": episode_id, "sectionCode": section,
        "sectionLabel": SECTION_LABELS[section], "text": text, "version": version,
        "startedOn": started_on, "dayOfTreatment": _day_of_treatment(started_on),
    }
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action=action, entity_type="IndicationEntry", entity_id=entry_id,
        request_id=request_id, before=before, after=item,
        metadata={"containsClinicalContent": True},
    )
    return item


def list_indication_revisions(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    entry_id: str,
) -> list[dict[str, Any]]:
    return [dict(row) for row in connection.execute(
        """
        SELECT r.*, u.display_name AS changed_by_name
        FROM indication_entry_revisions r
        JOIN users u ON u.id = r.changed_by
        JOIN team_memberships tm ON tm.team_id = r.team_id AND tm.user_id = ? AND tm.active = 1
        WHERE r.entry_id = ? AND r.team_id = ?
        ORDER BY r.version DESC
        """,
        (principal.user_id, entry_id, principal.team_id),
    ).fetchall()]
