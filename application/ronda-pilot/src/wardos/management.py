from __future__ import annotations

import json
import sqlite3
from datetime import date, datetime, timezone
from typing import Any

from .audit import append_audit_event
from .repository import ConflictError, _new_id, ensure_present, get_episode, utc_iso
from .security import SessionPrincipal

PROBLEM_TYPES = frozenset({"PRIMARY", "COMORBIDITY", "COMPLICATION", "OTHER"})
PROBLEM_STATUSES = frozenset({"ACTIVE", "EVALUATING", "RESOLVED", "INACTIVE_ERROR"})
PROBLEM_TRANSITIONS = {
    "EVALUATING": frozenset({"ACTIVE", "RESOLVED", "INACTIVE_ERROR"}),
    "ACTIVE": frozenset({"EVALUATING", "RESOLVED", "INACTIVE_ERROR"}),
    "RESOLVED": frozenset({"ACTIVE", "EVALUATING"}),
    "INACTIVE_ERROR": frozenset({"EVALUATING"}),
}
OBJECTIVE_STATES = frozenset(
    {"PROPOSED", "ACTIVE", "MET", "NOT_MET", "REFRAMED", "CANCELLED"}
)
OBJECTIVE_TRANSITIONS = {
    "PROPOSED": frozenset({"ACTIVE", "CANCELLED"}),
    "ACTIVE": frozenset({"MET", "NOT_MET", "REFRAMED", "CANCELLED"}),
    "MET": frozenset(),
    "NOT_MET": frozenset(),
    "REFRAMED": frozenset(),
    "CANCELLED": frozenset(),
}
PLAN_ACTION_TYPES = frozenset(
    {"DIAGNOSTIC", "TREATMENT", "MONITORING", "CONSULTATION", "DISCHARGE", "PERIOPERATIVE", "OTHER"}
)
TASK_PRIORITIES = frozenset({"CRITICAL", "HIGH", "ROUTINE", "LOW"})
TASK_STATUSES = frozenset(
    {"DRAFT", "PENDING", "IN_PROGRESS", "WAITING", "COMPLETED", "CANCELLED", "NOT_DONE"}
)
TASK_TRANSITIONS = {
    "DRAFT": frozenset({"PENDING", "CANCELLED"}),
    "PENDING": frozenset({"IN_PROGRESS", "WAITING", "COMPLETED", "CANCELLED", "NOT_DONE"}),
    "IN_PROGRESS": frozenset({"PENDING", "WAITING", "COMPLETED", "CANCELLED", "NOT_DONE"}),
    "WAITING": frozenset({"PENDING", "IN_PROGRESS", "COMPLETED", "CANCELLED", "NOT_DONE"}),
    "COMPLETED": frozenset({"PENDING"}),
    "CANCELLED": frozenset({"PENDING"}),
    "NOT_DONE": frozenset({"PENDING"}),
}
OPEN_TASK_STATUSES = frozenset({"DRAFT", "PENDING", "IN_PROGRESS", "WAITING"})
TASK_SOURCES = frozenset({"HUMAN_PLAN", "RESULT", "CONSULTATION", "USER", "SUGGESTION_EXPLICIT", "OTHER"})
DEPENDENCY_TYPES = frozenset(
    {"BLOCKED_BY", "WAITS_FOR_RESULT", "REQUIRES_DECISION", "REQUIRES_RESOURCE", "DEPENDS_ON_THIRD_PARTY", "SUPERSEDES", "DERIVED_FROM"}
)
CONSULTATION_STATUSES = frozenset(
    {"DRAFTING", "PAPER_READY", "DELIVERED", "RECEIVED", "AWAITING_EVALUATION", "RESPONSE_AVAILABLE", "RESPONSE_REVIEWED", "CLOSED", "REJECTED", "NOT_DONE", "CANCELLED"}
)
CONSULTATION_TRANSITIONS = {
    "DRAFTING": frozenset({"PAPER_READY", "CANCELLED"}),
    "PAPER_READY": frozenset({"DELIVERED", "CANCELLED", "NOT_DONE"}),
    "DELIVERED": frozenset({"RECEIVED", "REJECTED", "NOT_DONE", "CANCELLED"}),
    "RECEIVED": frozenset({"AWAITING_EVALUATION", "REJECTED", "CANCELLED"}),
    "AWAITING_EVALUATION": frozenset({"RESPONSE_AVAILABLE", "NOT_DONE", "CANCELLED"}),
    "RESPONSE_AVAILABLE": frozenset({"RESPONSE_REVIEWED"}),
    "RESPONSE_REVIEWED": frozenset({"CLOSED"}),
    "CLOSED": frozenset(),
    "REJECTED": frozenset(),
    "NOT_DONE": frozenset(),
    "CANCELLED": frozenset(),
}


def _text(value: Any, label: str, *, minimum: int = 0, maximum: int = 500) -> str | None:
    parsed = str(value).strip() if value not in {None, ""} else None
    if parsed is None:
        if minimum:
            raise ValueError(f"{label} es obligatorio")
        return None
    if len(parsed) < minimum or len(parsed) > maximum:
        raise ValueError(f"{label} debe tener entre {minimum} y {maximum} caracteres")
    return parsed


def _expected(payload: dict[str, Any], key: str = "expectedVersion") -> int:
    try:
        version = int(payload.get(key))
    except (TypeError, ValueError) as exc:
        raise ValueError("Debes enviar la versión esperada del registro") from exc
    if version < 1:
        raise ValueError("La versión esperada no es válida")
    return version


def _reason(payload: dict[str, Any], *, label: str = "El motivo del cambio") -> str:
    return _text(payload.get("changeReason"), label, minimum=3, maximum=500) or ""


def _optional_date(value: Any, label: str) -> str | None:
    parsed = _text(value, label, maximum=10)
    if parsed:
        try:
            date.fromisoformat(parsed)
        except ValueError as exc:
            raise ValueError(f"{label} no es válida") from exc
    return parsed


def _optional_datetime(value: Any, label: str) -> str | None:
    parsed = _text(value, label, maximum=40)
    if parsed:
        try:
            datetime.fromisoformat(parsed.replace("Z", "+00:00"))
        except ValueError as exc:
            raise ValueError(f"{label} no es válida") from exc
    return parsed


def _reject_retired_fields(payload: dict[str, Any], fields: frozenset[str]) -> None:
    present = sorted(field for field in fields if field in payload)
    if present:
        raise ValueError(
            "Estos campos fueron retirados del modelo simplificado: " + ", ".join(present)
        )


def _episode_or_raise(
    connection: sqlite3.Connection, principal: SessionPrincipal, episode_id: str
) -> dict[str, Any]:
    episode = get_episode(connection, principal, episode_id)
    if not episode:
        raise LookupError("Episodio no encontrado")
    return episode


def _member_exists(connection: sqlite3.Connection, principal: SessionPrincipal, user_id: str) -> bool:
    return connection.execute(
        """
        SELECT 1 FROM team_memberships tm
        JOIN users u ON u.id = tm.user_id AND u.active = 1
        WHERE tm.team_id = ? AND tm.user_id = ? AND tm.active = 1
        """,
        (principal.team_id, user_id),
    ).fetchone() is not None


def _validate_owner(
    connection: sqlite3.Connection, principal: SessionPrincipal, value: Any
) -> str | None:
    owner = _text(value, "El responsable", maximum=100)
    if owner and not _member_exists(connection, principal, owner):
        raise ValueError("El responsable no pertenece al equipo activo")
    return owner


def _json_snapshot(row: dict[str, Any], keys: tuple[str, ...]) -> str:
    return json.dumps(
        {key: row.get(key) for key in keys},
        ensure_ascii=False,
        separators=(",", ":"),
    )


def _problem_row(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    problem_id: str,
    episode_id: str | None = None,
) -> dict[str, Any] | None:
    params: list[Any] = [problem_id, principal.team_id, principal.user_id]
    episode_clause = ""
    if episode_id:
        episode_clause = "AND cp.episode_id = ?"
        params.append(episode_id)
    row = connection.execute(
        f"""
        SELECT cp.*, creator.display_name AS creator_name,
               evaluator.display_name AS evaluator_name
        FROM clinical_problems cp
        JOIN team_memberships tm ON tm.team_id = cp.team_id
            AND tm.user_id = ? AND tm.active = 1
        JOIN users creator ON creator.id = cp.created_by
        JOIN users evaluator ON evaluator.id = cp.last_evaluated_by
        WHERE cp.id = ? AND cp.team_id = ? {episode_clause}
        """,
        [principal.user_id, problem_id, principal.team_id] + ([episode_id] if episode_id else []),
    ).fetchone()
    return dict(row) if row else None


PROBLEM_SNAPSHOT_KEYS = (
    "id", "episode_id", "title", "problem_type", "onset_date", "status",
    "current_summary", "last_evaluated_by", "last_evaluated_at", "version",
)


def _problem_revision(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    problem: dict[str, Any],
    *,
    kind: str,
    reason: str,
    now: str,
) -> None:
    connection.execute(
        """
        INSERT INTO clinical_problem_revisions(
            id, problem_id, episode_id, team_id, version, change_kind,
            change_reason, snapshot_json, changed_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            _new_id(), problem["id"], problem["episode_id"], principal.team_id,
            problem["version"], kind, reason,
            _json_snapshot(problem, PROBLEM_SNAPSHOT_KEYS), principal.user_id, now,
        ),
    )


def create_problem(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    _episode_or_raise(connection, principal, episode_id)
    title = _text(payload.get("title"), "El título del problema", minimum=2, maximum=160) or ""
    problem_type = str(payload.get("problemType", "OTHER")).upper()
    if problem_type not in PROBLEM_TYPES:
        raise ValueError("El tipo de problema no es válido")
    onset_date = _optional_date(payload.get("onsetDate"), "La fecha de inicio")
    summary = _text(payload.get("currentSummary"), "El resumen actual", maximum=2000)
    problem_id = _new_id()
    now = utc_iso()
    connection.execute(
        """
        INSERT INTO clinical_problems(
            id, episode_id, team_id, title, problem_type, onset_date, status,
            current_summary, created_by, last_evaluated_by, last_evaluated_at,
            created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'EVALUATING', ?, ?, ?, ?, ?, ?)
        """,
        (
            problem_id, episode_id, principal.team_id, title, problem_type,
            onset_date, summary, principal.user_id, principal.user_id, now, now, now,
        ),
    )
    problem = _problem_row(connection, principal, problem_id, episode_id)
    ensure_present(problem, "problem")
    _problem_revision(connection, principal, problem, kind="CREATED", reason="Problema creado por el usuario", now=now)
    append_audit_event(
        connection,
        actor_user_id=principal.user_id,
        team_id=principal.team_id,
        action="CLINICAL_PROBLEM_CREATED",
        entity_type="ClinicalProblem",
        entity_id=problem_id,
        request_id=request_id,
        after=json.loads(_json_snapshot(problem, PROBLEM_SNAPSHOT_KEYS)),
    )
    return problem


def update_problem(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    problem_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = _problem_row(connection, principal, problem_id)
    if not current:
        raise LookupError("Problema no encontrado")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("El problema cambió en otra sesión; recarga antes de guardar")
    reason = _reason(payload)
    title = _text(payload.get("title", current["title"]), "El título del problema", minimum=2, maximum=160) or ""
    problem_type = str(payload.get("problemType", current["problem_type"])).upper()
    if problem_type not in PROBLEM_TYPES:
        raise ValueError("El tipo de problema no es válido")
    onset_date = _optional_date(payload.get("onsetDate"), "La fecha de inicio") if "onsetDate" in payload else current["onset_date"]
    summary = _text(payload.get("currentSummary"), "El resumen actual", maximum=2000) if "currentSummary" in payload else current["current_summary"]
    before = json.loads(_json_snapshot(current, PROBLEM_SNAPSHOT_KEYS))
    now = utc_iso()
    cursor = connection.execute(
        """
        UPDATE clinical_problems
        SET title = ?, problem_type = ?, onset_date = ?, current_summary = ?,
            last_evaluated_by = ?, last_evaluated_at = ?, updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ?
        """,
        (title, problem_type, onset_date, summary, principal.user_id, now, now, problem_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("El problema fue modificado por otra sesión")
    updated = _problem_row(connection, principal, problem_id)
    ensure_present(updated, "updated")
    _problem_revision(connection, principal, updated, kind="UPDATED", reason=reason, now=now)
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="CLINICAL_PROBLEM_UPDATED", entity_type="ClinicalProblem",
        entity_id=problem_id, request_id=request_id, before=before,
        after=json.loads(_json_snapshot(updated, PROBLEM_SNAPSHOT_KEYS)),
        metadata={"changeReason": reason},
    )
    return updated


def transition_problem(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    problem_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = _problem_row(connection, principal, problem_id)
    if not current:
        raise LookupError("Problema no encontrado")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("El problema cambió en otra sesión; recarga antes de continuar")
    target = str(payload.get("targetStatus", "")).upper()
    if target not in PROBLEM_STATUSES or target not in PROBLEM_TRANSITIONS[current["status"]]:
        raise ValueError(f"No se permite cambiar el problema de {current['status']} a {target or 'vacío'}")
    reason = _reason(payload, label="El motivo de la transición")
    before = json.loads(_json_snapshot(current, PROBLEM_SNAPSHOT_KEYS))
    now = utc_iso()
    cursor = connection.execute(
        """
        UPDATE clinical_problems
        SET status = ?, last_evaluated_by = ?, last_evaluated_at = ?,
            updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ?
        """,
        (target, principal.user_id, now, now, problem_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("El problema fue modificado por otra sesión")
    updated = _problem_row(connection, principal, problem_id)
    ensure_present(updated, "updated")
    _problem_revision(connection, principal, updated, kind="TRANSITIONED", reason=reason, now=now)
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="CLINICAL_PROBLEM_STATUS_CHANGED", entity_type="ClinicalProblem",
        entity_id=problem_id, request_id=request_id, before=before,
        after=json.loads(_json_snapshot(updated, PROBLEM_SNAPSHOT_KEYS)),
        metadata={"changeReason": reason},
    )
    return updated


def _objective_row(
    connection: sqlite3.Connection, principal: SessionPrincipal, objective_id: str
) -> dict[str, Any] | None:
    row = connection.execute(
        """
        SELECT obj.*, cp.title AS problem_title,
               creator.display_name AS creator_name,
               evaluator.display_name AS evaluator_name
        FROM daily_objectives obj
        JOIN clinical_problems cp ON cp.id = obj.problem_id
            AND cp.episode_id = obj.episode_id AND cp.team_id = obj.team_id
        JOIN team_memberships tm ON tm.team_id = obj.team_id
            AND tm.user_id = ? AND tm.active = 1
        JOIN users creator ON creator.id = obj.created_by
        JOIN users evaluator ON evaluator.id = obj.last_evaluated_by
        WHERE obj.id = ? AND obj.team_id = ?
        """,
        (principal.user_id, objective_id, principal.team_id),
    ).fetchone()
    return dict(row) if row else None


OBJECTIVE_SNAPSHOT_KEYS = (
    "id", "episode_id", "problem_id", "formulation",
    "observable_criteria", "state", "change_reason", "last_evaluated_by",
    "last_evaluated_at", "version",
)


def _objective_revision(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    objective: dict[str, Any],
    *,
    kind: str,
    reason: str,
    now: str,
) -> None:
    connection.execute(
        """
        INSERT INTO daily_objective_revisions(
            id, objective_id, episode_id, team_id, version, change_kind,
            change_reason, snapshot_json, changed_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            _new_id(), objective["id"], objective["episode_id"], principal.team_id,
            objective["version"], kind, reason,
            _json_snapshot(objective, OBJECTIVE_SNAPSHOT_KEYS), principal.user_id, now,
        ),
    )


def create_objective(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    _reject_retired_fields(payload, frozenset({"horizon"}))
    _episode_or_raise(connection, principal, episode_id)
    problem_id = _text(payload.get("problemId"), "El problema", minimum=1, maximum=100) or ""
    if not _problem_row(connection, principal, problem_id, episode_id):
        raise ValueError("El problema vinculado no pertenece al episodio")
    formulation = _text(payload.get("formulation"), "El objetivo", minimum=3, maximum=500) or ""
    criteria = _text(payload.get("observableCriteria"), "Los criterios observables", maximum=1000)
    objective_id = _new_id()
    now = utc_iso()
    connection.execute(
        """
        INSERT INTO daily_objectives(
            id, episode_id, team_id, problem_id, formulation,
            observable_criteria, state, created_by, last_evaluated_by,
            last_evaluated_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'PROPOSED', ?, ?, ?, ?, ?)
        """,
        (objective_id, episode_id, principal.team_id, problem_id, formulation, criteria, principal.user_id, principal.user_id, now, now, now),
    )
    objective = _objective_row(connection, principal, objective_id)
    ensure_present(objective, "objective")
    _objective_revision(connection, principal, objective, kind="CREATED", reason="Objetivo propuesto por el usuario", now=now)
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="DAILY_OBJECTIVE_CREATED", entity_type="DailyObjective",
        entity_id=objective_id, request_id=request_id,
        after=json.loads(_json_snapshot(objective, OBJECTIVE_SNAPSHOT_KEYS)),
    )
    return objective


def update_objective(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    objective_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    _reject_retired_fields(payload, frozenset({"horizon"}))
    current = _objective_row(connection, principal, objective_id)
    if not current:
        raise LookupError("Objetivo no encontrado")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("El objetivo cambió en otra sesión; recarga antes de guardar")
    reason = _reason(payload)
    formulation = _text(payload.get("formulation", current["formulation"]), "El objetivo", minimum=3, maximum=500) or ""
    criteria = _text(payload.get("observableCriteria"), "Los criterios observables", maximum=1000) if "observableCriteria" in payload else current["observable_criteria"]
    before = json.loads(_json_snapshot(current, OBJECTIVE_SNAPSHOT_KEYS))
    now = utc_iso()
    cursor = connection.execute(
        """
        UPDATE daily_objectives
        SET formulation = ?, observable_criteria = ?,
            last_evaluated_by = ?, last_evaluated_at = ?, updated_at = ?,
            change_reason = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ?
        """,
        (formulation, criteria, principal.user_id, now, now, reason, objective_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("El objetivo fue modificado por otra sesión")
    updated = _objective_row(connection, principal, objective_id)
    ensure_present(updated, "updated")
    _objective_revision(connection, principal, updated, kind="UPDATED", reason=reason, now=now)
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="DAILY_OBJECTIVE_UPDATED", entity_type="DailyObjective",
        entity_id=objective_id, request_id=request_id, before=before,
        after=json.loads(_json_snapshot(updated, OBJECTIVE_SNAPSHOT_KEYS)),
        metadata={"changeReason": reason},
    )
    return updated


def transition_objective(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    objective_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    current = _objective_row(connection, principal, objective_id)
    if not current:
        raise LookupError("Objetivo no encontrado")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("El objetivo cambió en otra sesión; recarga antes de continuar")
    target = str(payload.get("targetState", "")).upper()
    if target not in OBJECTIVE_STATES or target not in OBJECTIVE_TRANSITIONS[current["state"]]:
        raise ValueError(f"No se permite cambiar el objetivo de {current['state']} a {target or 'vacío'}")
    reason = _reason(payload, label="El motivo de la evaluación")
    before = json.loads(_json_snapshot(current, OBJECTIVE_SNAPSHOT_KEYS))
    now = utc_iso()
    cursor = connection.execute(
        """
        UPDATE daily_objectives
        SET state = ?, change_reason = ?, last_evaluated_by = ?,
            last_evaluated_at = ?, updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ?
        """,
        (target, reason, principal.user_id, now, now, objective_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("El objetivo fue modificado por otra sesión")
    updated = _objective_row(connection, principal, objective_id)
    ensure_present(updated, "updated")
    _objective_revision(connection, principal, updated, kind="TRANSITIONED", reason=reason, now=now)
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="DAILY_OBJECTIVE_STATE_CHANGED", entity_type="DailyObjective",
        entity_id=objective_id, request_id=request_id, before=before,
        after=json.loads(_json_snapshot(updated, OBJECTIVE_SNAPSHOT_KEYS)),
        metadata={"changeReason": reason},
    )
    return updated


def _plan_row(
    connection: sqlite3.Connection, principal: SessionPrincipal, plan_id: str
) -> dict[str, Any] | None:
    row = connection.execute(
        """
        SELECT hp.*, cp.title AS problem_title,
               creator.display_name AS creator_name,
               updater.display_name AS updater_name
        FROM human_plan_entries hp
        JOIN team_memberships tm ON tm.team_id = hp.team_id
            AND tm.user_id = ? AND tm.active = 1
        LEFT JOIN clinical_problems cp ON cp.id = hp.problem_id
            AND cp.episode_id = hp.episode_id AND cp.team_id = hp.team_id
        JOIN users creator ON creator.id = hp.created_by
        JOIN users updater ON updater.id = hp.updated_by
        WHERE hp.id = ? AND hp.team_id = ?
        """,
        (principal.user_id, plan_id, principal.team_id),
    ).fetchone()
    return dict(row) if row else None


PLAN_SNAPSHOT_KEYS = (
    "id", "episode_id", "problem_id", "text", "action_type",
    "condition_text", "created_by", "updated_by", "version",
)


def _plan_revision(connection: sqlite3.Connection, principal: SessionPrincipal, plan: dict[str, Any], *, kind: str, reason: str, now: str) -> None:
    connection.execute(
        """
        INSERT INTO human_plan_revisions(
            id, plan_entry_id, episode_id, team_id, version, change_kind,
            change_reason, snapshot_json, changed_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (_new_id(), plan["id"], plan["episode_id"], principal.team_id, plan["version"], kind, reason, _json_snapshot(plan, PLAN_SNAPSHOT_KEYS), principal.user_id, now),
    )


def create_plan_entry(connection: sqlite3.Connection, principal: SessionPrincipal, episode_id: str, payload: dict[str, Any], request_id: str) -> dict[str, Any]:
    _reject_retired_fields(payload, frozenset({"horizon"}))
    _episode_or_raise(connection, principal, episode_id)
    problem_id = _text(payload.get("problemId"), "El problema", maximum=100)
    if problem_id and not _problem_row(connection, principal, problem_id, episode_id):
        raise ValueError("El problema vinculado no pertenece al episodio")
    text = _text(payload.get("text"), "El plan humano", minimum=3, maximum=4000) or ""
    action_type = str(payload.get("actionType", "OTHER")).upper()
    if action_type not in PLAN_ACTION_TYPES:
        raise ValueError("El tipo de acción del plan no es válido")
    condition = _text(payload.get("conditionText"), "La condición", maximum=1000)
    plan_id = _new_id()
    now = utc_iso()
    connection.execute(
        """
        INSERT INTO human_plan_entries(
            id, episode_id, team_id, problem_id, text, action_type,
            condition_text, created_by, updated_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (plan_id, episode_id, principal.team_id, problem_id, text, action_type, condition, principal.user_id, principal.user_id, now, now),
    )
    plan = _plan_row(connection, principal, plan_id)
    ensure_present(plan, "plan")
    _plan_revision(connection, principal, plan, kind="CREATED", reason="Plan escrito por el usuario", now=now)
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="HUMAN_PLAN_CREATED", entity_type="HumanPlanEntry",
        entity_id=plan_id, request_id=request_id,
        after=json.loads(_json_snapshot(plan, PLAN_SNAPSHOT_KEYS)),
        metadata={"provenance": "human"},
    )
    return plan


def update_plan_entry(connection: sqlite3.Connection, principal: SessionPrincipal, plan_id: str, payload: dict[str, Any], request_id: str) -> dict[str, Any]:
    _reject_retired_fields(payload, frozenset({"horizon"}))
    current = _plan_row(connection, principal, plan_id)
    if not current:
        raise LookupError("Entrada de plan no encontrada")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("El plan cambió en otra sesión; recarga antes de guardar")
    reason = _reason(payload)
    text = _text(payload.get("text", current["text"]), "El plan humano", minimum=3, maximum=4000) or ""
    action_type = str(payload.get("actionType", current["action_type"])).upper()
    if action_type not in PLAN_ACTION_TYPES:
        raise ValueError("El tipo de acción del plan no es válido")
    condition = _text(payload.get("conditionText"), "La condición", maximum=1000) if "conditionText" in payload else current["condition_text"]
    before = json.loads(_json_snapshot(current, PLAN_SNAPSHOT_KEYS))
    now = utc_iso()
    cursor = connection.execute(
        """
        UPDATE human_plan_entries
        SET text = ?, action_type = ?, condition_text = ?,
            updated_by = ?, updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ?
        """,
        (text, action_type, condition, principal.user_id, now, plan_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("El plan fue modificado por otra sesión")
    updated = _plan_row(connection, principal, plan_id)
    ensure_present(updated, "updated")
    _plan_revision(connection, principal, updated, kind="UPDATED", reason=reason, now=now)
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="HUMAN_PLAN_UPDATED", entity_type="HumanPlanEntry",
        entity_id=plan_id, request_id=request_id, before=before,
        after=json.loads(_json_snapshot(updated, PLAN_SNAPSHOT_KEYS)),
        metadata={"changeReason": reason, "provenance": "human"},
    )
    return updated


def _task_row(connection: sqlite3.Connection, principal: SessionPrincipal, task_id: str) -> dict[str, Any] | None:
    row = connection.execute(
        """
        SELECT ct.*, cp.title AS problem_title, hp.text AS plan_text,
               creator.display_name AS creator_name,
               updater.display_name AS updater_name,
               owner.display_name AS owner_name
        FROM clinical_tasks ct
        JOIN team_memberships tm ON tm.team_id = ct.team_id
            AND tm.user_id = ? AND tm.active = 1
        LEFT JOIN clinical_problems cp ON cp.id = ct.problem_id
            AND cp.episode_id = ct.episode_id AND cp.team_id = ct.team_id
        LEFT JOIN human_plan_entries hp ON hp.id = ct.plan_entry_id
            AND hp.episode_id = ct.episode_id AND hp.team_id = ct.team_id
        JOIN users creator ON creator.id = ct.created_by
        JOIN users updater ON updater.id = ct.updated_by
        LEFT JOIN users owner ON owner.id = ct.owner_user_id
        WHERE ct.id = ? AND ct.team_id = ?
        """,
        (principal.user_id, task_id, principal.team_id),
    ).fetchone()
    return dict(row) if row else None


TASK_SNAPSHOT_KEYS = (
    "id", "episode_id", "problem_id", "plan_entry_id", "title", "description",
    "task_type", "owner_user_id", "priority", "priority_reason", "status", "due_at",
    "source", "closure_note", "status_reason", "updated_by", "closed_at", "version",
)


def _task_revision(connection: sqlite3.Connection, principal: SessionPrincipal, task: dict[str, Any], *, kind: str, reason: str, now: str) -> None:
    connection.execute(
        """
        INSERT INTO clinical_task_revisions(
            id, task_id, episode_id, team_id, version, change_kind,
            change_reason, snapshot_json, changed_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (_new_id(), task["id"], task["episode_id"], principal.team_id, task["version"], kind, reason, _json_snapshot(task, TASK_SNAPSHOT_KEYS), principal.user_id, now),
    )


def _validate_task_links(connection: sqlite3.Connection, principal: SessionPrincipal, episode_id: str, problem_id: str | None, plan_id: str | None) -> None:
    if problem_id and not _problem_row(connection, principal, problem_id, episode_id):
        raise ValueError("El problema vinculado no pertenece al episodio")
    if plan_id:
        plan = _plan_row(connection, principal, plan_id)
        if not plan or plan["episode_id"] != episode_id:
            raise ValueError("El plan vinculado no pertenece al episodio")


def create_task(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    payload: dict[str, Any],
    request_id: str,
    *,
    task_type: str = "GENERAL",
) -> dict[str, Any]:
    _reject_retired_fields(
        payload,
        frozenset({"executorLabel", "reevaluateWhen", "closeCriterion", "closeEvidence"}),
    )
    _episode_or_raise(connection, principal, episode_id)
    title = _text(payload.get("title"), "El título de la tarea", minimum=3, maximum=180) or ""
    description = _text(payload.get("description"), "La descripción", maximum=2000)
    problem_id = _text(payload.get("problemId"), "El problema", maximum=100)
    plan_id = _text(payload.get("planEntryId"), "La entrada de plan", maximum=100)
    _validate_task_links(connection, principal, episode_id, problem_id, plan_id)
    owner = _validate_owner(connection, principal, payload.get("ownerUserId"))
    priority = str(payload.get("priority", "ROUTINE")).upper()
    if priority not in TASK_PRIORITIES:
        raise ValueError("La prioridad de la tarea no es válida")
    priority_reason = _text(payload.get("priorityReason"), "El motivo de prioridad", maximum=500)
    if priority in {"CRITICAL", "HIGH"} and not priority_reason:
        raise ValueError("Las tareas críticas y altas requieren un motivo visible")
    due_at = _optional_datetime(payload.get("dueAt"), "La fecha límite")
    source = str(payload.get("source", "USER")).upper()
    if source not in TASK_SOURCES:
        raise ValueError("La procedencia de la tarea no es válida")
    if source == "SUGGESTION_EXPLICIT" and payload.get("explicitHumanAction") is not True:
        raise ValueError("Una sugerencia solo puede convertirse en tarea por acción humana explícita")
    if plan_id and connection.execute(
        """
        SELECT 1 FROM clinical_tasks
        WHERE team_id = ? AND episode_id = ? AND plan_entry_id = ?
        AND lower(trim(title)) = lower(trim(?))
        AND status IN ('DRAFT','PENDING','IN_PROGRESS','WAITING')
        LIMIT 1
        """,
        (principal.team_id, episode_id, plan_id, title),
    ).fetchone():
        raise ValueError("Ya existe una tarea abierta equivalente para esta entrada de plan")
    task_id = _new_id()
    now = utc_iso()
    connection.execute(
        """
        INSERT INTO clinical_tasks(
            id, episode_id, team_id, problem_id, plan_entry_id, title,
            description, task_type, owner_user_id, priority,
            priority_reason, status, due_at,
            source, created_by, updated_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'DRAFT', ?, ?, ?, ?, ?, ?)
        """,
        (task_id, episode_id, principal.team_id, problem_id, plan_id, title, description, task_type, owner, priority, priority_reason, due_at, source, principal.user_id, principal.user_id, now, now),
    )
    task = _task_row(connection, principal, task_id)
    ensure_present(task, "task")
    _task_revision(connection, principal, task, kind="CREATED", reason="Tarea creada por el usuario", now=now)
    connection.execute(
        """
        INSERT INTO clinical_task_state_transitions(
            id, task_id, episode_id, team_id, from_status, to_status, reason,
            actor_user_id, occurred_at, version_before, version_after
        ) VALUES (?, ?, ?, ?, NULL, 'DRAFT', ?, ?, ?, 0, 1)
        """,
        (_new_id(), task_id, episode_id, principal.team_id, "Creación explícita de tarea", principal.user_id, now),
    )
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="CLINICAL_TASK_CREATED", entity_type="ClinicalTask",
        entity_id=task_id, request_id=request_id,
        after=json.loads(_json_snapshot(task, TASK_SNAPSHOT_KEYS)),
        metadata={"source": source, "taskType": task_type},
    )
    depends_on = _text(payload.get("dependsOnTaskId"), "La tarea precedente", maximum=100)
    if depends_on:
        add_task_dependency(
            connection,
            principal,
            task_id,
            {
                "dependsOnTaskId": depends_on,
                "relationship": payload.get("dependencyRelationship", "BLOCKED_BY"),
            },
            request_id + ":dependency",
        )
    return task


def update_task(connection: sqlite3.Connection, principal: SessionPrincipal, task_id: str, payload: dict[str, Any], request_id: str) -> dict[str, Any]:
    _reject_retired_fields(
        payload,
        frozenset({"executorLabel", "reevaluateWhen", "closeCriterion", "closeEvidence"}),
    )
    current = _task_row(connection, principal, task_id)
    if not current:
        raise LookupError("Tarea no encontrada")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("La tarea cambió en otra sesión; recarga antes de guardar")
    reason = _reason(payload)
    title = _text(payload.get("title", current["title"]), "El título de la tarea", minimum=3, maximum=180) or ""
    description = _text(payload.get("description"), "La descripción", maximum=2000) if "description" in payload else current["description"]
    owner = _validate_owner(connection, principal, payload.get("ownerUserId")) if "ownerUserId" in payload else current["owner_user_id"]
    priority = str(payload.get("priority", current["priority"])).upper()
    if priority not in TASK_PRIORITIES:
        raise ValueError("La prioridad de la tarea no es válida")
    priority_reason = _text(payload.get("priorityReason"), "El motivo de prioridad", maximum=500) if "priorityReason" in payload else current["priority_reason"]
    if priority in {"CRITICAL", "HIGH"} and not priority_reason:
        raise ValueError("Las tareas críticas y altas requieren un motivo visible")
    due_at = _optional_datetime(payload.get("dueAt"), "La fecha límite") if "dueAt" in payload else current["due_at"]
    problem_id = _text(payload.get("problemId"), "El problema", maximum=100) if "problemId" in payload else current["problem_id"]
    plan_id = _text(payload.get("planEntryId"), "La entrada de plan", maximum=100) if "planEntryId" in payload else current["plan_entry_id"]
    _validate_task_links(connection, principal, current["episode_id"], problem_id, plan_id)
    before = json.loads(_json_snapshot(current, TASK_SNAPSHOT_KEYS))
    now = utc_iso()
    cursor = connection.execute(
        """
        UPDATE clinical_tasks
        SET problem_id = ?, plan_entry_id = ?, title = ?, description = ?,
            owner_user_id = ?, priority = ?, priority_reason = ?,
            due_at = ?, updated_by = ?,
            updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ?
        """,
        (problem_id, plan_id, title, description, owner, priority, priority_reason, due_at, principal.user_id, now, task_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("La tarea fue modificada por otra sesión")
    updated = _task_row(connection, principal, task_id)
    ensure_present(updated, "updated")
    _task_revision(connection, principal, updated, kind="UPDATED", reason=reason, now=now)
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="CLINICAL_TASK_UPDATED", entity_type="ClinicalTask",
        entity_id=task_id, request_id=request_id, before=before,
        after=json.loads(_json_snapshot(updated, TASK_SNAPSHOT_KEYS)),
        metadata={"changeReason": reason},
    )
    return updated


def transition_task(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    task_id: str,
    payload: dict[str, Any],
    request_id: str,
    *,
    allow_consultation: bool = False,
) -> dict[str, Any]:
    _reject_retired_fields(
        payload,
        frozenset({"executorLabel", "reevaluateWhen", "closeCriterion", "closeEvidence"}),
    )
    current = _task_row(connection, principal, task_id)
    if not current:
        raise LookupError("Tarea no encontrada")
    if current["task_type"] == "CONSULTATION" and not allow_consultation:
        raise ValueError("La interconsulta debe avanzar por su circuito de papel específico")
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("La tarea cambió en otra sesión; recarga antes de continuar")
    target = str(payload.get("targetStatus", "")).upper()
    if target not in TASK_STATUSES or target not in TASK_TRANSITIONS[current["status"]]:
        raise ValueError(f"No se permite cambiar la tarea de {current['status']} a {target or 'vacío'}")
    reason = _text(payload.get("reason"), "El motivo de la transición", maximum=500)
    if reason and len(reason) < 3:
        raise ValueError("El motivo de la transición debe tener entre 3 y 500 caracteres")
    if target == "COMPLETED" and not reason:
        reason = "Cierre explícito de tarea"
    if not reason:
        raise ValueError("El motivo de la transición es obligatorio")
    if target in {"PENDING", "IN_PROGRESS", "WAITING"} and not current["owner_user_id"]:
        raise ValueError("La tarea debe tener responsable de seguimiento antes de activarse")
    closure_note = _text(payload.get("closureNote"), "La nota de cierre", maximum=2000)
    if target in {"CANCELLED", "NOT_DONE"} and len(reason) < 3:
        raise ValueError("Cancelar o marcar no realizada exige un motivo")
    if current["status"] in {"COMPLETED", "CANCELLED", "NOT_DONE"} and target == "PENDING":
        closure_note = None
    before = json.loads(_json_snapshot(current, TASK_SNAPSHOT_KEYS))
    now = utc_iso()
    closed_at = now if target in {"COMPLETED", "CANCELLED", "NOT_DONE"} else None
    cursor = connection.execute(
        """
        UPDATE clinical_tasks
        SET status = ?, closure_note = ?, status_reason = ?, closed_at = ?,
            updated_by = ?, updated_at = ?, version = version + 1
        WHERE id = ? AND team_id = ? AND version = ?
        """,
        (target, closure_note, reason, closed_at, principal.user_id, now, task_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("La tarea fue modificada por otra sesión")
    updated = _task_row(connection, principal, task_id)
    ensure_present(updated, "updated")
    kind_reason = "Reapertura: " + reason if target == "PENDING" and current["status"] in {"COMPLETED", "CANCELLED", "NOT_DONE"} else reason
    _task_revision(connection, principal, updated, kind="TRANSITIONED", reason=kind_reason, now=now)
    connection.execute(
        """
        INSERT INTO clinical_task_state_transitions(
            id, task_id, episode_id, team_id, from_status, to_status, reason,
            closure_note, actor_user_id, occurred_at, version_before, version_after
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (_new_id(), task_id, current["episode_id"], principal.team_id, current["status"], target, reason, closure_note, principal.user_id, now, expected, updated["version"]),
    )
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="CLINICAL_TASK_STATUS_CHANGED", entity_type="ClinicalTask",
        entity_id=task_id, request_id=request_id, before=before,
        after=json.loads(_json_snapshot(updated, TASK_SNAPSHOT_KEYS)),
        metadata={"reason": reason, "closureNotePresent": closure_note is not None},
    )
    return updated


def add_task_dependency(connection: sqlite3.Connection, principal: SessionPrincipal, task_id: str, payload: dict[str, Any], request_id: str) -> dict[str, Any]:
    task = _task_row(connection, principal, task_id)
    if not task:
        raise LookupError("Tarea no encontrada")
    depends_on_id = _text(payload.get("dependsOnTaskId"), "La tarea precedente", minimum=1, maximum=100) or ""
    predecessor = _task_row(connection, principal, depends_on_id)
    if not predecessor or predecessor["episode_id"] != task["episode_id"]:
        raise ValueError("La tarea precedente no pertenece al mismo episodio")
    if depends_on_id == task_id:
        raise ValueError("Una tarea no puede depender de sí misma")
    relationship = str(payload.get("relationship", "BLOCKED_BY")).upper()
    if relationship not in DEPENDENCY_TYPES:
        raise ValueError("El tipo de dependencia no es válido")
    cycle = connection.execute(
        """
        WITH RECURSIVE chain(task_id) AS (
            SELECT depends_on_task_id FROM clinical_task_dependencies
            WHERE task_id = ? AND team_id = ? AND active = 1
            UNION ALL
            SELECT d.depends_on_task_id FROM clinical_task_dependencies d
            JOIN chain c ON d.task_id = c.task_id
            WHERE d.team_id = ? AND d.active = 1
        ) SELECT 1 FROM chain WHERE task_id = ? LIMIT 1
        """,
        (depends_on_id, principal.team_id, principal.team_id, task_id),
    ).fetchone()
    if cycle:
        raise ValueError("La dependencia crearía un ciclo")
    dependency_id = _new_id()
    now = utc_iso()
    try:
        connection.execute(
            """
            INSERT INTO clinical_task_dependencies(
                id, episode_id, team_id, task_id, depends_on_task_id,
                relationship, created_by, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (dependency_id, task["episode_id"], principal.team_id, task_id, depends_on_id, relationship, principal.user_id, now, now),
        )
    except sqlite3.IntegrityError as exc:
        raise ValueError("La dependencia ya existe") from exc
    item = dict(connection.execute("SELECT * FROM clinical_task_dependencies WHERE id = ?", (dependency_id,)).fetchone())
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="CLINICAL_TASK_DEPENDENCY_CREATED", entity_type="ClinicalTaskDependency",
        entity_id=dependency_id, request_id=request_id, after=item,
    )
    return item


def _task_filters(view: str | None) -> tuple[str, list[Any]]:
    normalized = (view or "OPEN").upper()
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    if normalized == "ALL":
        return "1 = 1", []
    if normalized == "CRITICAL":
        return "ct.priority = 'CRITICAL' AND ct.status IN ('DRAFT','PENDING','IN_PROGRESS','WAITING')", []
    if normalized == "OVERDUE":
        return "ct.due_at IS NOT NULL AND ct.due_at < ? AND ct.status IN ('DRAFT','PENDING','IN_PROGRESS','WAITING')", [now]
    if normalized == "WAITING":
        return "ct.status = 'WAITING'", []
    if normalized == "UNASSIGNED":
        return "ct.owner_user_id IS NULL AND ct.status IN ('DRAFT','PENDING','IN_PROGRESS','WAITING')", []
    if normalized == "COMPLETED":
        return "ct.status = 'COMPLETED'", []
    if normalized == "NEW":
        return "ct.status = 'DRAFT'", []
    if normalized != "OPEN":
        raise ValueError("La vista de pendientes no es válida")
    return "ct.status IN ('DRAFT','PENDING','IN_PROGRESS','WAITING')", []


def list_tasks(connection: sqlite3.Connection, principal: SessionPrincipal, *, view: str | None = None, episode_id: str | None = None) -> dict[str, Any]:
    clause, extra = _task_filters(view)
    params: list[Any] = [principal.user_id, principal.team_id]
    episode_clause = ""
    if episode_id:
        _episode_or_raise(connection, principal, episode_id)
        episode_clause = "AND ct.episode_id = ?"
        params.append(episode_id)
    params.extend(extra)
    rows = connection.execute(
        f"""
        SELECT ct.*, p.display_alias, cp.title AS problem_title,
               owner.display_name AS owner_name
        FROM clinical_tasks ct
        JOIN hospital_episodes e ON e.id = ct.episode_id AND e.team_id = ct.team_id
        JOIN patients p ON p.id = e.patient_id AND p.team_id = e.team_id
        JOIN team_memberships tm ON tm.team_id = ct.team_id
            AND tm.user_id = ? AND tm.active = 1
        LEFT JOIN clinical_problems cp ON cp.id = ct.problem_id
        LEFT JOIN users owner ON owner.id = ct.owner_user_id
        WHERE ct.team_id = ? {episode_clause} AND {clause}
        ORDER BY CASE ct.priority WHEN 'CRITICAL' THEN 0 WHEN 'HIGH' THEN 1 WHEN 'ROUTINE' THEN 2 ELSE 3 END,
                 CASE WHEN ct.due_at IS NULL THEN 1 ELSE 0 END, ct.due_at, ct.created_at
        """,
        params,
    ).fetchall()
    items = [dict(row) for row in rows]
    counter_row = connection.execute(
        """
        SELECT
            SUM(CASE WHEN status IN ('DRAFT','PENDING','IN_PROGRESS','WAITING') THEN 1 ELSE 0 END) AS open_count,
            SUM(CASE WHEN status = 'DRAFT' THEN 1 ELSE 0 END) AS new_count,
            SUM(CASE WHEN priority = 'CRITICAL' AND status IN ('DRAFT','PENDING','IN_PROGRESS','WAITING') THEN 1 ELSE 0 END) AS critical_count,
            SUM(CASE WHEN due_at IS NOT NULL AND due_at < ? AND status IN ('DRAFT','PENDING','IN_PROGRESS','WAITING') THEN 1 ELSE 0 END) AS overdue_count,
            SUM(CASE WHEN owner_user_id IS NULL AND status IN ('DRAFT','PENDING','IN_PROGRESS','WAITING') THEN 1 ELSE 0 END) AS unassigned_count,
            SUM(CASE WHEN status = 'WAITING' THEN 1 ELSE 0 END) AS waiting_count
        FROM clinical_tasks WHERE team_id = ?
        """,
        (datetime.now(timezone.utc).isoformat(timespec="seconds"), principal.team_id),
    ).fetchone()
    counters = {key: int(value or 0) for key, value in dict(counter_row).items()}
    return {"items": items, "counters": counters, "newDefinition": "Tareas en borrador; la definición temporal de nuevo permanece abierta"}


def _attach_task_details(connection: sqlite3.Connection, tasks: list[dict[str, Any]], team_id: str) -> None:
    if not tasks:
        return
    by_id = {task["id"]: task for task in tasks}
    placeholders = ",".join("?" for _ in tasks)
    params = [team_id, *by_id]
    for task in tasks:
        task["dependencies"] = []
        task["consultation"] = None
    deps = connection.execute(
        f"""
        SELECT d.*, prerequisite.title AS depends_on_title,
               prerequisite.status AS depends_on_status
        FROM clinical_task_dependencies d
        JOIN clinical_tasks prerequisite ON prerequisite.id = d.depends_on_task_id
        WHERE d.team_id = ? AND d.task_id IN ({placeholders}) AND d.active = 1
        """,
        params,
    ).fetchall()
    for row in deps:
        item = dict(row)
        by_id[item["task_id"]]["dependencies"].append(item)
    consultations = connection.execute(
        f"SELECT * FROM consultation_task_details WHERE team_id = ? AND task_id IN ({placeholders})",
        params,
    ).fetchall()
    for row in consultations:
        item = dict(row)
        by_id[item["task_id"]]["consultation"] = item


def get_management_bundle(connection: sqlite3.Connection, principal: SessionPrincipal, episode_id: str) -> dict[str, Any]:
    episode = _episode_or_raise(connection, principal, episode_id)
    members = [dict(row) for row in connection.execute(
        """
        SELECT u.id, u.display_name, u.professional_type
        FROM team_memberships tm JOIN users u ON u.id = tm.user_id
        WHERE tm.team_id = ? AND tm.active = 1 AND u.active = 1
        ORDER BY u.display_name COLLATE NOCASE
        """, (principal.team_id,)).fetchall()]
    problems = [dict(row) for row in connection.execute(
        """
        SELECT cp.*, u.display_name AS evaluator_name
        FROM clinical_problems cp JOIN users u ON u.id = cp.last_evaluated_by
        WHERE cp.episode_id = ? AND cp.team_id = ?
        ORDER BY CASE cp.status WHEN 'ACTIVE' THEN 0 WHEN 'EVALUATING' THEN 1 WHEN 'RESOLVED' THEN 2 ELSE 3 END,
                 CASE cp.problem_type WHEN 'PRIMARY' THEN 0 WHEN 'COMPLICATION' THEN 1 WHEN 'COMORBIDITY' THEN 2 ELSE 3 END,
                 cp.updated_at DESC
        """, (episode_id, principal.team_id)).fetchall()]
    objectives = [dict(row) for row in connection.execute(
        """
        SELECT obj.*, cp.title AS problem_title, u.display_name AS evaluator_name
        FROM daily_objectives obj
        JOIN clinical_problems cp ON cp.id = obj.problem_id
        JOIN users u ON u.id = obj.last_evaluated_by
        WHERE obj.episode_id = ? AND obj.team_id = ?
        ORDER BY CASE obj.state WHEN 'ACTIVE' THEN 0 WHEN 'PROPOSED' THEN 1 ELSE 2 END, obj.updated_at DESC
        """, (episode_id, principal.team_id)).fetchall()]
    plans = [dict(row) for row in connection.execute(
        """
        SELECT hp.*, cp.title AS problem_title, u.display_name AS author_name
        FROM human_plan_entries hp
        LEFT JOIN clinical_problems cp ON cp.id = hp.problem_id
        JOIN users u ON u.id = hp.updated_by
        WHERE hp.episode_id = ? AND hp.team_id = ?
        ORDER BY hp.updated_at DESC
        """, (episode_id, principal.team_id)).fetchall()]
    tasks = [dict(row) for row in connection.execute(
        """
        SELECT ct.*, cp.title AS problem_title, owner.display_name AS owner_name
        FROM clinical_tasks ct
        LEFT JOIN clinical_problems cp ON cp.id = ct.problem_id
        LEFT JOIN users owner ON owner.id = ct.owner_user_id
        WHERE ct.episode_id = ? AND ct.team_id = ?
        ORDER BY CASE ct.status WHEN 'DRAFT' THEN 0 WHEN 'PENDING' THEN 1 WHEN 'IN_PROGRESS' THEN 2 WHEN 'WAITING' THEN 3 ELSE 4 END,
                 CASE ct.priority WHEN 'CRITICAL' THEN 0 WHEN 'HIGH' THEN 1 WHEN 'ROUTINE' THEN 2 ELSE 3 END,
                 ct.updated_at DESC
        """, (episode_id, principal.team_id)).fetchall()]
    _attach_task_details(connection, tasks, principal.team_id)
    open_tasks = [task for task in tasks if task["status"] in OPEN_TASK_STATUSES]
    active_objectives = [obj for obj in objectives if obj["state"] in {"PROPOSED", "ACTIVE"}]
    encounter_stats = dict(connection.execute(
        """
        SELECT COUNT(*) AS encounter_count,
               MAX(period_end) AS latest_period_end
        FROM clinical_encounters
        WHERE episode_id = ? AND team_id = ? AND status IN ('CONFIRMED', 'CORRECTED')
        """,
        (episode_id, principal.team_id),
    ).fetchone())
    laboratory_stats = dict(connection.execute(
        """
        SELECT COUNT(*) AS result_count,
               MAX(COALESCE(sample_datetime, result_datetime, created_at)) AS latest_result_at
        FROM lab_results
        WHERE episode_id = ? AND team_id = ?
        """,
        (episode_id, principal.team_id),
    ).fetchone())
    visit_summary = {
        "identificationAndTime": {
            "displayAlias": episode["display_alias"],
            "ageYears": episode["age_years"],
            "hospitalDays": episode["hospital_days"],
            "antibioticDays": None,
            "antibioticDaysState": "NOT_RECORDED",
        },
        "clinicalContext": {
            "reasonForAdmission": episode["reason_for_admission"],
            "problems": [{"id": p["id"], "title": p["title"], "type": p["problem_type"], "status": p["status"]} for p in problems],
        },
        "historyAndTrajectory": {
            "admissionContext": episode["reason_for_admission"],
            "encounterCount": encounter_stats["encounter_count"],
            "latestPeriodEnd": encounter_stats["latest_period_end"],
            "state": "RECORDED" if encounter_stats["encounter_count"] else "NOT_RECORDED",
        },
        "resultsAndTrends": {
            "laboratory": {
                "resultCount": laboratory_stats["result_count"],
                "latestResultAt": laboratory_stats["latest_result_at"],
            },
            "imaging": None,
            "state": "RECORDED" if laboratory_stats["result_count"] else "NOT_RECORDED",
        },
        "action": {
            "openTasks": [{"id": t["id"], "title": t["title"], "priority": t["priority"], "status": t["status"]} for t in open_tasks],
            "activeObjectives": [{"id": o["id"], "formulation": o["formulation"], "state": o["state"]} for o in active_objectives],
            "humanPlan": [{"id": p["id"], "text": p["text"], "actionType": p["action_type"]} for p in plans[:10]],
        },
    }
    return {
        "episode": episode,
        "members": members,
        "problems": problems,
        "objectives": objectives,
        "plans": plans,
        "tasks": tasks,
        "visitSummary": visit_summary,
        "counts": {
            "activeProblems": sum(p["status"] in {"ACTIVE", "EVALUATING"} for p in problems),
            "activeObjectives": len(active_objectives),
            "openTasks": len(open_tasks),
            "criticalTasks": sum(t["priority"] == "CRITICAL" for t in open_tasks),
            "unassignedTasks": sum(t["owner_user_id"] is None for t in open_tasks),
        },
    }


def get_task_history(connection: sqlite3.Connection, principal: SessionPrincipal, task_id: str) -> dict[str, Any]:
    task = _task_row(connection, principal, task_id)
    if not task:
        raise LookupError("Tarea no encontrada")
    revisions = []
    for row in connection.execute(
        """
        SELECT ctr.*, u.display_name AS actor_name
        FROM clinical_task_revisions ctr JOIN users u ON u.id = ctr.changed_by
        WHERE ctr.task_id = ? AND ctr.team_id = ? ORDER BY ctr.version DESC
        """, (task_id, principal.team_id)).fetchall():
        item = dict(row)
        item["snapshot"] = json.loads(item.pop("snapshot_json"))
        revisions.append(item)
    transitions = [dict(row) for row in connection.execute(
        """
        SELECT ctt.*, u.display_name AS actor_name
        FROM clinical_task_state_transitions ctt JOIN users u ON u.id = ctt.actor_user_id
        WHERE ctt.task_id = ? AND ctt.team_id = ?
        ORDER BY ctt.occurred_at DESC, ctt.version_after DESC
        """, (task_id, principal.team_id)).fetchall()]
    consultation_revisions = []
    if task["task_type"] == "CONSULTATION":
        for row in connection.execute(
            """SELECT ctr.*, u.display_name AS actor_name
            FROM consultation_task_revisions ctr JOIN users u ON u.id = ctr.changed_by
            WHERE ctr.task_id = ? AND ctr.team_id = ? ORDER BY ctr.version DESC""",
            (task_id, principal.team_id),
        ).fetchall():
            item = dict(row)
            item["snapshot"] = json.loads(item.pop("snapshot_json"))
            consultation_revisions.append(item)
    return {"task": task, "revisions": revisions, "transitions": transitions,
            "consultationRevisions": consultation_revisions}


def create_consultation(connection: sqlite3.Connection, principal: SessionPrincipal, episode_id: str, payload: dict[str, Any], request_id: str) -> dict[str, Any]:
    specialty = _text(payload.get("specialty"), "La especialidad", minimum=2, maximum=120) or ""
    question = _text(payload.get("questionText"), "La pregunta clínica", minimum=3, maximum=1000) or ""
    urgency = str(payload.get("urgency", "ROUTINE")).upper()
    if urgency not in {"URGENT", "ROUTINE"}:
        raise ValueError("La urgencia de interconsulta no es válida")
    task_payload = dict(payload)
    task_payload.update({
        "title": payload.get("title") or f"Interconsulta a {specialty}",
        "description": question,
        "source": "CONSULTATION",
    })
    task = create_task(connection, principal, episode_id, task_payload, request_id + ":task", task_type="CONSULTATION")
    now = utc_iso()
    connection.execute(
        """
        INSERT INTO consultation_task_details(
            task_id, episode_id, team_id, specialty, question_text, urgency,
            paper_status, original_author_text, updated_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'DRAFTING', ?, ?, ?, ?)
        """,
        (task["id"], episode_id, principal.team_id, specialty, question, urgency, _text(payload.get("originalAuthorText"), "El autor original", maximum=200), principal.user_id, now, now),
    )
    detail = dict(connection.execute("SELECT * FROM consultation_task_details WHERE task_id = ?", (task["id"],)).fetchone())
    connection.execute(
        """
        INSERT INTO consultation_task_revisions(
            id, task_id, episode_id, team_id, version, change_reason,
            snapshot_json, changed_by, created_at
        ) VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?)
        """,
        (_new_id(), task["id"], episode_id, principal.team_id, "Interconsulta en papel creada por el usuario", json.dumps(detail, ensure_ascii=False, separators=(",", ":")), principal.user_id, now),
    )
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="CONSULTATION_TASK_CREATED", entity_type="ConsultationTask",
        entity_id=task["id"], request_id=request_id, after=detail,
        metadata={"deliveryChannel": "paper", "doesNotSend": True},
    )
    task["consultation"] = detail
    return task


def transition_consultation(connection: sqlite3.Connection, principal: SessionPrincipal, task_id: str, payload: dict[str, Any], request_id: str) -> dict[str, Any]:
    _reject_retired_fields(payload, frozenset({"closeEvidence"}))
    task = _task_row(connection, principal, task_id)
    if not task or task["task_type"] != "CONSULTATION":
        raise LookupError("Interconsulta no encontrada")
    detail_row = connection.execute(
        "SELECT * FROM consultation_task_details WHERE task_id = ? AND team_id = ?",
        (task_id, principal.team_id),
    ).fetchone()
    if not detail_row:
        raise LookupError("Interconsulta no encontrada")
    current = dict(detail_row)
    expected = _expected(payload)
    if current["version"] != expected:
        raise ConflictError("La interconsulta cambió en otra sesión; recarga antes de continuar")
    target = str(payload.get("targetStatus", "")).upper()
    if target not in CONSULTATION_STATUSES or target not in CONSULTATION_TRANSITIONS[current["paper_status"]]:
        raise ValueError(f"No se permite cambiar la interconsulta de {current['paper_status']} a {target or 'vacío'}")
    reason = _text(payload.get("reason"), "El motivo de la transición", minimum=3, maximum=500) or ""
    response = _text(payload.get("responseSummary"), "La síntesis de respuesta", maximum=3000) if "responseSummary" in payload else current["response_summary"]
    if target in {"RESPONSE_REVIEWED", "CLOSED"} and not response:
        raise ValueError("No puede revisarse o cerrarse una interconsulta sin síntesis de respuesta")
    task_target: str | None = None
    if target == "PAPER_READY" and task["status"] == "DRAFT":
        task_target = "PENDING"
    elif target == "DELIVERED" and task["status"] in {"PENDING", "IN_PROGRESS"}:
        task_target = "WAITING"
    elif target == "RESPONSE_REVIEWED" and task["status"] == "WAITING":
        task_target = "IN_PROGRESS"
    elif target == "CLOSED":
        task_target = "COMPLETED"
    elif target == "CANCELLED":
        task_target = "CANCELLED"
    elif target in {"NOT_DONE", "REJECTED"}:
        task_target = "NOT_DONE"
    if task_target:
        task_payload = {
            "expectedVersion": int(payload.get("expectedTaskVersion", task["version"])),
            "targetStatus": task_target,
            "reason": reason,
        }
        if task_target == "COMPLETED":
            task_payload["closureNote"] = _text(payload.get("closureNote"), "La nota de cierre", maximum=2000)
        task = transition_task(
            connection,
            principal,
            task_id,
            task_payload,
            request_id + ":task",
            allow_consultation=True,
        )
    before = dict(current)
    now = utc_iso()
    transcribed_by = principal.user_id if "responseSummary" in payload and response else current["transcribed_by"]
    cursor = connection.execute(
        """
        UPDATE consultation_task_details
        SET paper_status = ?, response_summary = ?, transcribed_by = ?,
            updated_by = ?, updated_at = ?, version = version + 1
        WHERE task_id = ? AND team_id = ? AND version = ?
        """,
        (target, response, transcribed_by, principal.user_id, now, task_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("La interconsulta fue modificada por otra sesión")
    updated = dict(connection.execute("SELECT * FROM consultation_task_details WHERE task_id = ?", (task_id,)).fetchone())
    connection.execute(
        """
        INSERT INTO consultation_task_revisions(
            id, task_id, episode_id, team_id, version, change_reason,
            snapshot_json, changed_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (_new_id(), task_id, updated["episode_id"], principal.team_id, updated["version"], reason, json.dumps(updated, ensure_ascii=False, separators=(",", ":")), principal.user_id, now),
    )
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="CONSULTATION_STATUS_CHANGED", entity_type="ConsultationTask",
        entity_id=task_id, request_id=request_id, before=before, after=updated,
        metadata={"reason": reason, "deliveryChannel": "paper"},
    )
    task["consultation"] = updated
    return task


def _validated_task_reconciliation(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    reconciliation: Any,
) -> tuple[list[dict[str, Any]], dict[str, dict[str, Any]], str | None]:
    tasks = [dict(row) for row in connection.execute(
        """
        SELECT * FROM clinical_tasks
        WHERE episode_id = ? AND team_id = ?
        AND status IN ('DRAFT','PENDING','IN_PROGRESS','WAITING')
        ORDER BY id
        """, (episode_id, principal.team_id)).fetchall()]
    if not tasks:
        return [], {}, None
    if not isinstance(reconciliation, dict) or not isinstance(reconciliation.get("items"), list):
        raise ValueError("Debes reconciliar individualmente cada tarea abierta")
    supplied = reconciliation["items"]
    by_id = {str(item.get("taskId")): item for item in supplied if isinstance(item, dict)}
    if len(by_id) != len(supplied):
        raise ValueError("La reconciliación contiene tareas repetidas o entradas no válidas")
    expected_ids = {task["id"] for task in tasks}
    if set(by_id) != expected_ids:
        raise ValueError("La reconciliación debe incluir exactamente todas las tareas abiertas")
    summary = _text(reconciliation.get("summary"), "El resumen de reconciliación", minimum=3, maximum=500)
    for task in tasks:
        item = by_id[task["id"]]
        action = str(item.get("action", "")).upper()
        if action not in {"RETAINED_WITH_OWNER", "TRANSFERRED", "CANCELLED_WITH_REASON"}:
            raise ValueError("La acción de reconciliación de una tarea no es válida")
        _text(item.get("note"), "La nota de reconciliación", minimum=3, maximum=500)
        if action == "RETAINED_WITH_OWNER" and not task["owner_user_id"]:
            raise ValueError("No puede mantenerse una tarea sin responsable")
        if action == "TRANSFERRED" and not _validate_owner(connection, principal, item.get("newOwnerUserId")):
            raise ValueError("Transferir una tarea exige un nuevo responsable")
        if action == "CANCELLED_WITH_REASON" and task["priority"] == "CRITICAL" and item.get("confirmCritical") is not True:
            raise ValueError("Cancelar una tarea crítica exige confirmación reforzada")
    return tasks, by_id, summary


def validate_open_task_reconciliation(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    reconciliation: Any,
) -> tuple[int, str | None]:
    tasks, _, summary = _validated_task_reconciliation(
        connection, principal, episode_id, reconciliation
    )
    return len(tasks), summary


def reconcile_open_tasks(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    reconciliation: Any,
    *,
    transition_id: str,
    request_id: str,
    now: str,
) -> tuple[int, str, str | None]:
    tasks, by_id, summary = _validated_task_reconciliation(
        connection, principal, episode_id, reconciliation
    )
    if not tasks:
        return 0, "NO_OPEN_WORK", None
    ensure_present(summary, "summary")
    for task in tasks:
        item = by_id[task["id"]]
        action = str(item.get("action", "")).upper()
        if action not in {"RETAINED_WITH_OWNER", "TRANSFERRED", "CANCELLED_WITH_REASON"}:
            raise ValueError("La acción de reconciliación de una tarea no es válida")
        note = _text(item.get("note"), "La nota de reconciliación", minimum=3, maximum=500) or ""
        previous_owner = task["owner_user_id"]
        new_owner = previous_owner
        new_status = task["status"]
        if action == "RETAINED_WITH_OWNER":
            if not previous_owner:
                raise ValueError("No puede mantenerse una tarea sin responsable")
        elif action == "TRANSFERRED":
            new_owner = _validate_owner(connection, principal, item.get("newOwnerUserId"))
            if not new_owner:
                raise ValueError("Transferir una tarea exige un nuevo responsable")
        else:
            if task["priority"] == "CRITICAL" and item.get("confirmCritical") is not True:
                raise ValueError("Cancelar una tarea crítica exige confirmación reforzada")
            new_status = "CANCELLED"
        before = json.loads(_json_snapshot(task, TASK_SNAPSHOT_KEYS))
        cursor = connection.execute(
            """
            UPDATE clinical_tasks
            SET owner_user_id = ?, status = ?, status_reason = ?,
                closed_at = CASE WHEN ? = 'CANCELLED' THEN ? ELSE closed_at END,
                updated_by = ?, updated_at = ?, version = version + 1
            WHERE id = ? AND team_id = ? AND version = ?
            """,
            (new_owner, new_status, note, new_status, now, principal.user_id, now, task["id"], principal.team_id, task["version"]),
        )
        if cursor.rowcount != 1:
            raise ConflictError("Una tarea cambió durante la reconciliación; recarga el episodio")
        updated = _task_row(connection, principal, task["id"])
        ensure_present(updated, "updated")
        _task_revision(connection, principal, updated, kind="RECONCILED", reason=note, now=now)
        if new_status != task["status"]:
            connection.execute(
                """
                INSERT INTO clinical_task_state_transitions(
                    id, task_id, episode_id, team_id, from_status, to_status,
                    reason, actor_user_id, occurred_at, version_before, version_after
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (_new_id(), task["id"], episode_id, principal.team_id, task["status"], new_status, note, principal.user_id, now, task["version"], updated["version"]),
            )
        connection.execute(
            """
            INSERT INTO episode_task_reconciliations(
                id, episode_transition_id, episode_id, team_id, task_id, action,
                previous_owner_user_id, new_owner_user_id, note,
                actor_user_id, occurred_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (_new_id(), transition_id, episode_id, principal.team_id, task["id"], action, previous_owner, new_owner, note, principal.user_id, now),
        )
        append_audit_event(
            connection, actor_user_id=principal.user_id, team_id=principal.team_id,
            action="CLINICAL_TASK_RECONCILED", entity_type="ClinicalTask",
            entity_id=task["id"], request_id=request_id, before=before,
            after=json.loads(_json_snapshot(updated, TASK_SNAPSHOT_KEYS)),
            metadata={"episodeTransitionId": transition_id, "reconciliationAction": action},
        )
    return len(tasks), "ITEMIZED", summary
