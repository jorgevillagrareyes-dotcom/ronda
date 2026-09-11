from __future__ import annotations

import json
import sqlite3
from datetime import date, datetime
from typing import Any

from .audit import append_audit_event
from .repository import ConflictError, _new_id, ensure_present, get_episode, utc_iso
from .security import SessionPrincipal

URGENCIES = frozenset({"NOT_RECORDED", "ELECTIVE", "EXPEDITED", "URGENT", "IMMEDIATE"})
STATUSES = frozenset({"PLANNED", "READY", "POSTPONED", "COMPLETED", "CANCELLED", "CLOSED"})
REPORTED_STATUSES = frozenset({"PENDING", "REPORTED_COMPLETE", "NOT_APPLICABLE"})
STATUS_TRANSITIONS = {
    "PLANNED": frozenset({"READY", "POSTPONED", "COMPLETED", "CANCELLED"}),
    "READY": frozenset({"PLANNED", "POSTPONED", "COMPLETED", "CANCELLED"}),
    "POSTPONED": frozenset({"PLANNED", "CANCELLED"}),
    "COMPLETED": frozenset({"CLOSED"}),
    "CANCELLED": frozenset(),
    "CLOSED": frozenset(),
}

TEXT_FIELDS = {
    "plannedProcedure": ("planned_procedure", "El procedimiento planificado", 500),
    "indication": ("indication", "La indicación", 4000),
    "surgicalSite": ("surgical_site", "El sitio o lateralidad", 500),
    "anesthesiaNotes": ("anesthesia_notes", "Las observaciones de anestesia", 4000),
    "fastingPlan": ("fasting_plan", "El plan de ayuno", 4000),
    "antithromboticPlan": ("antithrombotic_plan", "El plan antitrombótico", 4000),
    "antimicrobialProphylaxisPlan": ("antimicrobial_prophylaxis_plan", "El plan de profilaxis antimicrobiana", 4000),
    "vteProphylaxisPlan": ("vte_prophylaxis_plan", "El plan de prevención de TEV", 4000),
    "bloodPreparationPlan": ("blood_preparation_plan", "El plan de preparación sanguínea", 4000),
    "riskAssessment": ("risk_assessment", "La evaluación de riesgo", 4000),
    "criticalRisks": ("critical_risks", "Los riesgos críticos", 4000),
    "readinessBlockers": ("readiness_blockers", "Los bloqueos", 4000),
    "actualProcedure": ("actual_procedure", "El procedimiento realizado", 1000),
    "operativeFindings": ("operative_findings", "Los hallazgos operatorios", 12000),
    "intraoperativeEvents": ("intraoperative_events", "Los eventos intraoperatorios", 8000),
    "specimens": ("specimens", "Las muestras", 4000),
    "drains": ("drains", "Los drenajes", 4000),
    "postoperativeDestination": ("postoperative_destination", "El destino posoperatorio", 1000),
    "postoperativeInstructions": ("postoperative_instructions", "Las indicaciones posoperatorias", 12000),
    "nextMilestone": ("next_milestone", "El próximo hito", 4000),
    "cancellationReason": ("cancellation_reason", "El motivo de cancelación", 4000),
}
DATETIME_FIELDS = {
    "scheduledAt": ("scheduled_at", "La fecha programada"),
    "performedAt": ("performed_at", "La fecha de la operación"),
    "endedAt": ("ended_at", "La fecha de término"),
}
REPORTED_STATUS_FIELDS = {
    "anesthesiaAssessmentStatus": ("anesthesia_assessment_status", "La evaluación anestésica"),
    "consentStatus": ("consent_status", "El consentimiento"),
    "safetyChecklistStatus": ("safety_checklist_status", "La lista institucional"),
}

ALWAYS_VISIBLE_FIELDS = (
    "status", "plannedProcedure", "indication", "urgency", "surgicalSite",
    "scheduledAt", "performedAt", "postoperativeDay", "readinessBlockers",
    "nextMilestone",
)


def _text(value: Any, label: str, maximum: int, *, required: bool = False) -> str | None:
    if value is None:
        if required:
            raise ValueError(f"{label} es obligatorio")
        return None
    if not isinstance(value, str):
        raise ValueError(f"{label} debe ser texto")
    cleaned = value.strip()
    if not cleaned:
        if required:
            raise ValueError(f"{label} es obligatorio")
        return None
    if len(cleaned) > maximum:
        raise ValueError(f"{label} no puede superar {maximum} caracteres")
    return cleaned


def _datetime(value: Any, label: str) -> str | None:
    if value in {None, ""}:
        return None
    if not isinstance(value, str):
        raise ValueError(f"{label} no es válida")
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00")).isoformat(timespec="seconds")
    except ValueError as exc:
        raise ValueError(f"{label} no es válida") from exc


def _expected(payload: dict[str, Any]) -> int:
    value = payload.get("expectedVersion")
    if isinstance(value, bool) or not isinstance(value, int) or value < 1:
        raise ValueError("Debes indicar una versión vigente")
    return value


def _phase(status: str) -> str:
    if status in {"COMPLETED", "CLOSED"}:
        return "POSTOPERATIVE"
    if status == "CANCELLED":
        return "CANCELLED"
    return "PREOPERATIVE"


def _postoperative_day(performed_at: str | None) -> int | None:
    if not performed_at:
        return None
    performed_date = datetime.fromisoformat(performed_at).date()
    return max(0, (date.today() - performed_date).days)


def _record_row(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    record_id: str,
) -> dict[str, Any] | None:
    row = connection.execute(
        """
        SELECT pr.*, creator.display_name AS created_by_name,
               updater.display_name AS updated_by_name
        FROM perioperative_records pr
        JOIN team_memberships tm ON tm.team_id = pr.team_id
            AND tm.user_id = ? AND tm.active = 1
        JOIN users creator ON creator.id = pr.created_by
        JOIN users updater ON updater.id = pr.updated_by
        WHERE pr.id = ? AND pr.team_id = ?
        """,
        (principal.user_id, record_id, principal.team_id),
    ).fetchone()
    if not row:
        return None
    item = dict(row)
    item["phase"] = _phase(item["status"])
    item["postoperative_day"] = _postoperative_day(item["performed_at"])
    return item


def _snapshot(record: dict[str, Any]) -> dict[str, Any]:
    return {key: value for key, value in record.items() if not key.endswith("_name")}


def _revision(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    record: dict[str, Any],
    *,
    kind: str,
    reason: str,
    previous_version: int | None,
    now: str,
) -> None:
    connection.execute(
        """
        INSERT INTO perioperative_record_revisions(
            id, perioperative_record_id, episode_id, team_id, version,
            previous_version, change_kind, change_reason, snapshot_json,
            changed_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            _new_id(), record["id"], record["episode_id"], principal.team_id,
            record["version"], previous_version, kind, reason,
            json.dumps(_snapshot(record), ensure_ascii=False, separators=(",", ":")),
            principal.user_id, now,
        ),
    )


def create_perioperative_record(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    if not get_episode(connection, principal, episode_id):
        raise LookupError("Episodio no encontrado")
    procedure = _text(payload.get("plannedProcedure"), "El procedimiento planificado", 500, required=True)
    record_id = _new_id()
    now = utc_iso()
    connection.execute(
        """
        INSERT INTO perioperative_records(
            id, episode_id, team_id, planned_procedure, indication, urgency,
            surgical_site, scheduled_at, created_by, updated_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            record_id, episode_id, principal.team_id, procedure,
            _text(payload.get("indication"), "La indicación", 4000),
            _urgency(payload.get("urgency", "NOT_RECORDED")),
            _text(payload.get("surgicalSite"), "El sitio o lateralidad", 500),
            _datetime(payload.get("scheduledAt"), "La fecha programada"),
            principal.user_id, principal.user_id, now, now,
        ),
    )
    record = _record_row(connection, principal, record_id)
    ensure_present(record, "record")
    reason = "Registro perioperatorio creado por el usuario"
    _revision(connection, principal, record, kind="CREATED", reason=reason, previous_version=None, now=now)
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="PERIOPERATIVE_RECORD_CREATED", entity_type="PerioperativeRecord",
        entity_id=record_id, request_id=request_id, after=_snapshot(record),
    )
    return record


def _urgency(value: Any) -> str:
    urgency = str(value or "NOT_RECORDED").strip().upper()
    if urgency not in URGENCIES:
        raise ValueError("La urgencia perioperatoria no es válida")
    return urgency


def _reported_status(value: Any, label: str) -> str | None:
    if value in {None, ""}:
        return None
    status = str(value).strip().upper()
    if status not in REPORTED_STATUSES:
        raise ValueError(f"{label} no tiene un estado válido")
    return status


def update_perioperative_record(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    record_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = _record_row(connection, principal, record_id)
    if not current:
        raise LookupError("Registro perioperatorio no encontrado")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("El registro perioperatorio cambió en otra sesión")

    values = _snapshot(current)
    for api_key, (column, label, maximum) in TEXT_FIELDS.items():
        if api_key in payload:
            values[column] = _text(
                payload.get(api_key), label, maximum,
                required=api_key == "plannedProcedure",
            )
    for api_key, (column, label) in DATETIME_FIELDS.items():
        if api_key in payload:
            values[column] = _datetime(payload.get(api_key), label)
    for api_key, (column, label) in REPORTED_STATUS_FIELDS.items():
        if api_key in payload:
            values[column] = _reported_status(payload.get(api_key), label)
    if "urgency" in payload:
        values["urgency"] = _urgency(payload.get("urgency"))
    if "estimatedBloodLossMl" in payload:
        blood_loss = payload.get("estimatedBloodLossMl")
        if blood_loss in {None, ""}:
            values["estimated_blood_loss_ml"] = None
        elif isinstance(blood_loss, bool) or not isinstance(blood_loss, int) or not 0 <= blood_loss <= 100000:
            raise ValueError("La pérdida sanguínea estimada debe ser un entero entre 0 y 100000 ml")
        else:
            values["estimated_blood_loss_ml"] = blood_loss

    target_status = str(payload.get("status", current["status"])).strip().upper()
    if target_status not in STATUSES:
        raise ValueError("El estado perioperatorio no es válido")
    if target_status != current["status"] and target_status not in STATUS_TRANSITIONS[current["status"]]:
        raise ValueError(f"No se puede pasar de {current['status']} a {target_status}")
    values["status"] = target_status
    if target_status in {"COMPLETED", "CLOSED"} and (
        not values.get("actual_procedure") or not values.get("performed_at")
    ):
        raise ValueError("Para registrar la operación debes indicar procedimiento realizado y fecha/hora")
    if target_status == "CANCELLED" and not values.get("cancellation_reason"):
        raise ValueError("Debes registrar el motivo de cancelación")
    if values.get("ended_at") and values.get("performed_at") and values["ended_at"] < values["performed_at"]:
        raise ValueError("El término no puede preceder al inicio de la operación")

    reason = _text(payload.get("changeReason"), "El motivo del cambio", 500) or "Registro perioperatorio actualizado por el usuario"
    columns = [
        "planned_procedure", "indication", "urgency", "surgical_site", "scheduled_at", "status",
        "anesthesia_assessment_status", "anesthesia_notes", "consent_status", "safety_checklist_status",
        "fasting_plan", "antithrombotic_plan", "antimicrobial_prophylaxis_plan", "vte_prophylaxis_plan",
        "blood_preparation_plan", "risk_assessment", "critical_risks", "readiness_blockers",
        "actual_procedure", "performed_at", "ended_at", "operative_findings", "intraoperative_events",
        "estimated_blood_loss_ml", "specimens", "drains", "postoperative_destination",
        "postoperative_instructions", "next_milestone", "cancellation_reason",
    ]
    now = utc_iso()
    assignments = ", ".join(f"{column} = ?" for column in columns)
    cursor = connection.execute(
        f"""
        UPDATE perioperative_records
        SET {assignments}, updated_by = ?, updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ?
        """,
        (*(values[column] for column in columns), principal.user_id, now, record_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("El registro perioperatorio fue modificado en otra sesión")
    updated = _record_row(connection, principal, record_id)
    ensure_present(updated, "updated")
    kind = "TRANSITIONED" if target_status != current["status"] else "UPDATED"
    _revision(connection, principal, updated, kind=kind, reason=reason, previous_version=expected, now=now)
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="PERIOPERATIVE_RECORD_UPDATED", entity_type="PerioperativeRecord",
        entity_id=record_id, request_id=request_id, before=_snapshot(current), after=_snapshot(updated),
        metadata={"changeReason": reason, "changeKind": kind},
    )
    return updated


def get_perioperative_bundle(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
) -> dict[str, Any] | None:
    if not get_episode(connection, principal, episode_id):
        return None
    ids = connection.execute(
        """
        SELECT id FROM perioperative_records
        WHERE episode_id = ? AND team_id = ?
        ORDER BY CASE status WHEN 'READY' THEN 0 WHEN 'PLANNED' THEN 1
                     WHEN 'POSTPONED' THEN 2 WHEN 'COMPLETED' THEN 3 ELSE 4 END,
                 COALESCE(scheduled_at, performed_at, created_at) DESC
        """,
        (episode_id, principal.team_id),
    ).fetchall()
    items = [item for row in ids if (item := _record_row(connection, principal, row["id"]))]
    return {
        "items": items,
        "contracts": {
            "alwaysVisibleFields": list(ALWAYS_VISIBLE_FIELDS),
            "officialChecklistReplaced": False,
            "consentOrAuthorizationGranted": False,
            "clinicalRecommendationGenerated": False,
            "multipleProceduresPerAdmission": True,
        },
    }


def get_perioperative_history(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    record_id: str,
) -> dict[str, Any]:
    record = _record_row(connection, principal, record_id)
    if not record:
        raise LookupError("Registro perioperatorio no encontrado")
    rows = connection.execute(
        """
        SELECT prr.*, u.display_name AS changed_by_name
        FROM perioperative_record_revisions prr
        JOIN users u ON u.id = prr.changed_by
        WHERE prr.perioperative_record_id = ? AND prr.team_id = ?
        ORDER BY prr.version
        """,
        (record_id, principal.team_id),
    ).fetchall()
    revisions = []
    for row in rows:
        item = dict(row)
        item["snapshot"] = json.loads(item.pop("snapshot_json"))
        revisions.append(item)
    return {"item": record, "revisions": revisions}
