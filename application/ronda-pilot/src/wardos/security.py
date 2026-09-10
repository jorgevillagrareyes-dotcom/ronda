from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import json
import secrets
import sqlite3
from typing import Final


SCRYPT_N: Final = 2**14
SCRYPT_R: Final = 8
SCRYPT_P: Final = 1
SCRYPT_LENGTH: Final = 64
SESSION_COOKIE: Final = "wardos_session"


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def to_iso(value: datetime) -> str:
    return value.astimezone(timezone.utc).isoformat(timespec="seconds")


def hash_password(password: str) -> str:
    if len(password) < 12:
        raise ValueError("La contraseña debe tener al menos 12 caracteres")
    salt = secrets.token_bytes(16)
    derived = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=SCRYPT_N,
        r=SCRYPT_R,
        p=SCRYPT_P,
        dklen=SCRYPT_LENGTH,
    )
    return "$".join(
        [
            "scrypt",
            str(SCRYPT_N),
            str(SCRYPT_R),
            str(SCRYPT_P),
            salt.hex(),
            derived.hex(),
        ]
    )


def verify_password(password: str, encoded: str) -> bool:
    try:
        algorithm, n, r, p, salt_hex, expected_hex = encoded.split("$")
        if algorithm != "scrypt":
            return False
        expected = bytes.fromhex(expected_hex)
        actual = hashlib.scrypt(
            password.encode("utf-8"),
            salt=bytes.fromhex(salt_hex),
            n=int(n),
            r=int(r),
            p=int(p),
            dklen=len(expected),
        )
        return hmac.compare_digest(actual, expected)
    except (ValueError, TypeError):
        return False


def token_digest(token: str) -> str:
    return hashlib.sha256(token.encode("ascii")).hexdigest()


@dataclass(frozen=True, slots=True)
class SessionPrincipal:
    user_id: str
    email: str
    display_name: str
    csrf_token: str
    team_id: str
    team_name: str
    capabilities: frozenset[str] = frozenset()


def create_session(
    connection: sqlite3.Connection,
    *,
    user_id: str,
    hours: int,
    user_agent: str | None,
) -> tuple[str, str, datetime]:
    raw_token = secrets.token_urlsafe(32)
    csrf_token = secrets.token_urlsafe(24)
    expires_at = utc_now() + timedelta(hours=hours)
    connection.execute(
        """
        INSERT INTO sessions(
            id, user_id, token_hash, csrf_token, created_at, expires_at, user_agent
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (
            secrets.token_hex(16),
            user_id,
            token_digest(raw_token),
            csrf_token,
            to_iso(utc_now()),
            to_iso(expires_at),
            (user_agent or "")[:300],
        ),
    )
    return raw_token, csrf_token, expires_at


def resolve_session(
    connection: sqlite3.Connection, raw_token: str | None
) -> SessionPrincipal | None:
    if not raw_token:
        return None
    row = connection.execute(
        """
        SELECT
            u.id AS user_id,
            u.email,
            u.display_name,
            s.csrf_token,
            ct.id AS team_id,
            ct.name AS team_name,
            tm.capabilities_json
        FROM sessions s
        JOIN users u ON u.id = s.user_id AND u.active = 1
        JOIN team_memberships tm ON tm.user_id = u.id AND tm.active = 1
        JOIN care_teams ct ON ct.id = tm.team_id AND ct.active = 1
        WHERE s.token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > ?
        ORDER BY tm.created_at ASC
        LIMIT 1
        """,
        (token_digest(raw_token), to_iso(utc_now())),
    ).fetchone()
    if not row:
        return None
    values = dict(row)
    try:
        capabilities = frozenset(json.loads(values.pop("capabilities_json")))
    except (json.JSONDecodeError, TypeError):
        return None
    if not all(isinstance(item, str) for item in capabilities):
        return None
    return SessionPrincipal(**values, capabilities=capabilities)
