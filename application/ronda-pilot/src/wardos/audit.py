from __future__ import annotations

import json
import secrets
import sqlite3
from datetime import datetime, timezone
from typing import Any


def append_audit_event(
    connection: sqlite3.Connection,
    *,
    actor_user_id: str | None,
    team_id: str | None,
    action: str,
    entity_type: str,
    entity_id: str | None,
    request_id: str,
    before: dict[str, Any] | None = None,
    after: dict[str, Any] | None = None,
    metadata: dict[str, Any] | None = None,
) -> str:
    event_id = secrets.token_hex(16)
    connection.execute(
        """
        INSERT INTO audit_events(
            id, occurred_at, actor_user_id, team_id, action, entity_type,
            entity_id, request_id, before_json, after_json, metadata_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            event_id,
            datetime.now(timezone.utc).isoformat(timespec="seconds"),
            actor_user_id,
            team_id,
            action,
            entity_type,
            entity_id,
            request_id,
            json.dumps(before, ensure_ascii=False, separators=(",", ":"))
            if before is not None
            else None,
            json.dumps(after, ensure_ascii=False, separators=(",", ":"))
            if after is not None
            else None,
            json.dumps(metadata or {}, ensure_ascii=False, separators=(",", ":")),
        ),
    )
    return event_id

