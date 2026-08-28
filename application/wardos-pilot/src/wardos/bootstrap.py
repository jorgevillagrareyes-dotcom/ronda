from __future__ import annotations

from datetime import datetime, timezone
import json
import secrets
import sqlite3

from .database import Database
from .security import hash_password


DEFAULT_CAPABILITIES = [
    "episode:read",
    "episode:create",
    "episode:update",
    "priority:update:self",
    "audit:read:team",
    "management:read",
    "problem:write",
    "objective:write",
    "plan:write",
    "task:write",
    "consultation:write",
    "clinical:read",
    "encounter:write",
    "lab:write",
    "composition:read",
    "evolution:write",
    "imaging:write",
    "treatment:write",
    "perioperative:read",
    "perioperative:write",
    "continuity:read",
    "continuity:write",
    "contingency:read",
    "metrics:write",
    "evidence:read",
    "evidence:evaluate",
    "evidence:configure",
]


def bootstrap_individual_pilot(
    database: Database,
    *,
    email: str,
    display_name: str,
    password: str,
) -> dict[str, str]:
    with database.transaction() as connection:
        return bootstrap_individual_pilot_in_connection(
            connection,
            email=email,
            display_name=display_name,
            password=password,
        )


def bootstrap_individual_pilot_in_connection(
    connection: sqlite3.Connection,
    *,
    email: str,
    display_name: str,
    password: str,
) -> dict[str, str]:
    email = email.strip().lower()
    display_name = display_name.strip()
    if "@" not in email or len(email) > 254:
        raise ValueError("El correo no es válido")
    if not 2 <= len(display_name) <= 100:
        raise ValueError("El nombre visible debe tener entre 2 y 100 caracteres")

    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    existing = connection.execute(
        "SELECT id FROM users WHERE email = ? COLLATE NOCASE", (email,)
    ).fetchone()
    if existing:
        raise ValueError("Ya existe un usuario con ese correo")

    organization_id = secrets.token_hex(16)
    team_id = secrets.token_hex(16)
    user_id = secrets.token_hex(16)
    connection.execute(
        "INSERT INTO organizations(id, name, synthetic_only, created_at) VALUES (?, ?, 1, ?)",
        (organization_id, "WardOS — Piloto ficticio", now),
    )
    connection.execute(
        """
        INSERT INTO care_teams(id, organization_id, name, service, created_at)
        VALUES (?, ?, ?, 'Cirugía', ?)
        """,
        (team_id, organization_id, "Censo individual", now),
    )
    connection.execute(
        """
        INSERT INTO users(
            id, email, display_name, password_hash, professional_type,
            created_at, updated_at
        ) VALUES (?, ?, ?, ?, 'médico', ?, ?)
        """,
        (user_id, email, display_name, hash_password(password), now, now),
    )
    connection.execute(
        """
        INSERT INTO team_memberships(
            id, team_id, user_id, capabilities_json, created_at
        ) VALUES (?, ?, ?, ?, ?)
        """,
        (
            secrets.token_hex(16),
            team_id,
            user_id,
            json.dumps(DEFAULT_CAPABILITIES, separators=(",", ":")),
            now,
        ),
    )
    return {"organization_id": organization_id, "team_id": team_id, "user_id": user_id}
