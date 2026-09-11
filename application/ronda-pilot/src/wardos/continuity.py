from __future__ import annotations

import json
import secrets
import sqlite3
from datetime import datetime, timezone
from typing import Any

from .audit import append_audit_event
from .repository import ConflictError, ensure_present
from .security import SessionPrincipal

IGNORED_ACTIVITY_ACTIONS = frozenset({
    "SESSION_STARTED", "SESSION_ENDED", "EPISODE_REVIEW_MARKED",
})


def _new_id() -> str:
    return secrets.token_hex(16)


def _now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def _episode(connection: sqlite3.Connection, principal: SessionPrincipal, episode_id: str) -> dict[str, Any]:
    row = connection.execute(
        """
        SELECT e.*, p.display_alias, responsible.display_name AS responsible_name
        FROM hospital_episodes e
        JOIN patients p ON p.id = e.patient_id AND p.team_id = e.team_id
        JOIN team_memberships access ON access.team_id = e.team_id
            AND access.user_id = ? AND access.active = 1
        LEFT JOIN users responsible ON responsible.id = e.responsible_user_id
        WHERE e.id = ? AND e.team_id = ?
        """,
        (principal.user_id, episode_id, principal.team_id),
    ).fetchone()
    if not row:
        raise LookupError("Episodio no encontrado")
    return dict(row)


def _review(connection: sqlite3.Connection, principal: SessionPrincipal, episode_id: str) -> dict[str, Any] | None:
    row = connection.execute(
        """
        SELECT eur.*, u.display_name AS user_name
        FROM episode_user_reviews eur JOIN users u ON u.id = eur.user_id
        WHERE eur.episode_id = ? AND eur.user_id = ? AND eur.team_id = ?
        """,
        (episode_id, principal.user_id, principal.team_id),
    ).fetchone()
    return dict(row) if row else None


def _relevant_events(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    review: dict[str, Any] | None,
) -> list[dict[str, Any]]:
    clauses = ["ae.team_id = ?", "ae.action NOT IN ('SESSION_STARTED','SESSION_ENDED','EPISODE_REVIEW_MARKED')"]
    params: list[Any] = [principal.team_id]
    if review and review.get("last_audit_event_id"):
        clauses.append("ae.rowid > COALESCE((SELECT rowid FROM audit_events WHERE id = ?), -1)")
        params.append(review["last_audit_event_id"])
    elif review:
        clauses.append("ae.occurred_at > ?")
        params.append(review["last_reviewed_at"])
    clauses.append(
        "(ae.entity_id = ? OR json_extract(ae.after_json, '$.episode_id') = ? "
        "OR json_extract(ae.after_json, '$.episodeId') = ? "
        "OR json_extract(ae.before_json, '$.episode_id') = ? "
        "OR json_extract(ae.before_json, '$.episodeId') = ?)"
    )
    params.extend([episode_id] * 5)
    rows = connection.execute(
        f"""
        SELECT ae.id, ae.occurred_at, ae.action, ae.entity_type, ae.entity_id,
               ae.after_json, ae.metadata_json, u.display_name AS actor_name
        FROM audit_events ae
        LEFT JOIN users u ON u.id = ae.actor_user_id
        WHERE {' AND '.join(clauses)}
        ORDER BY ae.occurred_at DESC, ae.rowid DESC
        LIMIT 250
        """,
        params,
    ).fetchall()
    result = []
    for row in rows:
        item = dict(row)
        item["after"] = json.loads(item.pop("after_json") or "null")
        item["metadata"] = json.loads(item.pop("metadata_json") or "{}")
        action = item["action"]
        item["category"] = (
            "LAB" if "LAB_" in action or action.startswith("LAB")
            else "TASK" if "TASK" in action or "CONSULTATION" in action
            else "ENCOUNTER" if "ENCOUNTER" in action
            else "EVOLUTION" if "EVOLUTION" in action
            else "IMAGING" if "IMAGING" in action
            else "EPISODE"
        )
        result.append(item)
    return result


def get_continuity_bundle(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
) -> dict[str, Any]:
    episode = _episode(connection, principal, episode_id)
    review = _review(connection, principal, episode_id)
    events = _relevant_events(connection, principal, episode_id, review)
    members = [dict(row) for row in connection.execute(
        """
        SELECT u.id, u.display_name, u.email
        FROM team_memberships tm JOIN users u ON u.id = tm.user_id
        WHERE tm.team_id = ? AND tm.active = 1
        ORDER BY u.display_name COLLATE NOCASE
        """,
        (principal.team_id,),
    ).fetchall()]
    handoffs = [dict(row) for row in connection.execute(
        """
        SELECT eh.*, previous.display_name AS from_name, next.display_name AS to_name,
               actor.display_name AS actor_name
        FROM episode_handoffs eh
        JOIN users previous ON previous.id = eh.from_user_id
        JOIN users next ON next.id = eh.to_user_id
        JOIN users actor ON actor.id = eh.handed_off_by
        WHERE eh.episode_id = ? AND eh.team_id = ?
        ORDER BY eh.handed_off_at DESC
        """,
        (episode_id, principal.team_id),
    ).fetchall()]
    for handoff in handoffs:
        handoff["openTasksSnapshot"] = json.loads(handoff.pop("open_tasks_snapshot_json"))
    counts = dict.fromkeys(("LAB", "TASK", "ENCOUNTER", "EVOLUTION", "IMAGING", "EPISODE"), 0)
    for event in events:
        counts[event["category"]] += 1
    return {
        "review": review,
        "activitySinceReview": events,
        "counts": counts,
        "latestRelevantEventId": events[0]["id"] if events else None,
        "latestRelevantEventAt": events[0]["occurred_at"] if events else None,
        "responsibility": {
            "userId": episode["responsible_user_id"],
            "name": episode["responsible_name"],
            "version": episode["responsibility_version"],
        },
        "members": members,
        "handoffs": handoffs,
        "staleWarning": bool(events),
    }


def mark_episode_reviewed(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    _episode(connection, principal, episode_id)
    current = _review(connection, principal, episode_id)
    try:
        expected = int(payload.get("expectedVersion", 0))
    except (TypeError, ValueError) as exc:
        raise ValueError("La versión de revisión no es válida") from exc
    current_version = current["version"] if current else 0
    if expected != current_version:
        raise ConflictError("La marca de revisión cambió; recarga para no ocultar actividad nueva")
    event_id = payload.get("lastSeenAuditEventId")
    reviewed_at = _now()
    if event_id:
        event = connection.execute(
            "SELECT id, occurred_at FROM audit_events WHERE id = ? AND team_id = ?",
            (str(event_id), principal.team_id),
        ).fetchone()
        if not event:
            raise ValueError("El último cambio visible ya no está disponible")
        reviewed_at = event["occurred_at"]
    now = _now()
    if current:
        cursor = connection.execute(
            """
            UPDATE episode_user_reviews
            SET last_reviewed_at = ?, last_audit_event_id = ?, version = version + 1, updated_at = ?
            WHERE id = ? AND version = ? AND user_id = ?
            """,
            (reviewed_at, event_id, now, current["id"], expected, principal.user_id),
        )
        if cursor.rowcount != 1:
            raise ConflictError("La marca de revisión fue modificada; recarga")
    else:
        connection.execute(
            """
            INSERT INTO episode_user_reviews(
                id, episode_id, team_id, user_id, last_reviewed_at,
                last_audit_event_id, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (_new_id(), episode_id, principal.team_id, principal.user_id, reviewed_at, event_id, now, now),
        )
    updated = _review(connection, principal, episode_id)
    ensure_present(updated, "updated")
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="EPISODE_REVIEW_MARKED", entity_type="EpisodeUserReview", entity_id=updated["id"],
        request_id=request_id, before=current, after=updated,
        metadata={"episodeId": episode_id, "reviewedThroughEventId": event_id},
    )
    return updated


def handoff_episode(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    episode = _episode(connection, principal, episode_id)
    try:
        expected = int(payload.get("expectedResponsibilityVersion"))
    except (TypeError, ValueError) as exc:
        raise ValueError("La versión de responsabilidad es obligatoria") from exc
    if expected != episode["responsibility_version"]:
        raise ConflictError("La responsabilidad cambió en otra sesión; recarga antes del traspaso")
    target_id = str(payload.get("toUserId", "")).strip()
    target = connection.execute(
        """
        SELECT u.id, u.display_name FROM users u
        JOIN team_memberships tm ON tm.user_id = u.id
        WHERE u.id = ? AND tm.team_id = ? AND tm.active = 1
        """,
        (target_id, principal.team_id),
    ).fetchone()
    if not target:
        raise ValueError("El nuevo responsable no pertenece al equipo activo")
    previous_id = episode["responsible_user_id"] or episode["created_by"]
    if target_id == previous_id:
        raise ValueError("Selecciona un responsable diferente para el traspaso")
    summary = str(payload.get("summary", "")).strip()
    if not 3 <= len(summary) <= 4000:
        raise ValueError("El resumen de traspaso debe tener entre 3 y 4000 caracteres")
    open_tasks = [dict(row) for row in connection.execute(
        """
        SELECT id, title, status, priority, owner_user_id, due_at
        FROM clinical_tasks
        WHERE episode_id = ? AND team_id = ?
          AND status IN ('DRAFT','PENDING','IN_PROGRESS','WAITING')
        ORDER BY CASE priority WHEN 'CRITICAL' THEN 0 WHEN 'HIGH' THEN 1 ELSE 2 END, updated_at DESC
        """,
        (episode_id, principal.team_id),
    ).fetchall()]
    now = _now()
    cursor = connection.execute(
        """
        UPDATE hospital_episodes
        SET responsible_user_id = ?, responsibility_version = responsibility_version + 1, updated_at = ?
        WHERE id = ? AND team_id = ? AND responsibility_version = ?
        """,
        (target_id, now, episode_id, principal.team_id, expected),
    )
    if cursor.rowcount != 1:
        raise ConflictError("La responsabilidad fue modificada durante el traspaso; recarga")
    handoff_id = _new_id()
    connection.execute(
        """
        INSERT INTO episode_handoffs(
            id, episode_id, team_id, from_user_id, to_user_id, summary,
            open_tasks_snapshot_json, handed_off_by, handed_off_at,
            responsibility_version_before, responsibility_version_after
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            handoff_id, episode_id, principal.team_id, previous_id, target_id, summary,
            json.dumps(open_tasks, ensure_ascii=False, separators=(",", ":")),
            principal.user_id, now, expected, expected + 1,
        ),
    )
    after = {
        "id": handoff_id, "episodeId": episode_id, "fromUserId": previous_id,
        "toUserId": target_id, "toName": target["display_name"], "summary": summary,
        "openTasksSnapshot": open_tasks, "handedOffAt": now,
        "responsibilityVersion": expected + 1,
    }
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="EPISODE_RESPONSIBILITY_HANDED_OFF", entity_type="EpisodeHandoff",
        entity_id=handoff_id, request_id=request_id,
        before={"episodeId": episode_id, "responsibleUserId": previous_id, "responsibilityVersion": expected},
        after=after,
        metadata={"clinicalDataChanged": False, "openTaskCount": len(open_tasks)},
    )
    return after
