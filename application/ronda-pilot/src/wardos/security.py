from __future__ import annotations

import hashlib
import hmac
import json
import secrets
import sqlite3
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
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


# Minutos de inactividad tras los que la sesión deja de resolver. Un equipo de sala queda
# desatendido entre paciente y paciente: quien pase después no debe encontrar una ficha
# abierta. No borra nada; el usuario vuelve a entrar y todo sigue ahí.
IDLE_TIMEOUT_MINUTES = 30
# Intentos fallidos seguidos antes de bloquear, y cuánto dura el bloqueo. Es una
# aplicación local: el objetivo es encarecer la prueba de contraseñas, no dejar al dueño
# fuera de su propia base.
MAX_FAILED_LOGINS = 5
LOCKOUT_MINUTES = 15


def resolve_session(
    connection: sqlite3.Connection,
    raw_token: str | None,
    *,
    touch: bool = False,
    idle_minutes: int = IDLE_TIMEOUT_MINUTES,
) -> SessionPrincipal | None:
    """Resuelve la sesión y, si `touch`, marca la actividad.

    `touch` es explícito a propósito: solo las peticiones reales del usuario cuentan como
    actividad. Si cualquier lectura interna renovara el reloj, el bloqueo por inactividad
    no se activaría nunca.
    """
    if not raw_token:
        return None
    ahora = utc_now()
    limite_inactividad = to_iso(ahora - timedelta(minutes=idle_minutes))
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
          AND COALESCE(s.last_seen_at, s.created_at) > ?
        ORDER BY tm.created_at ASC
        LIMIT 1
        """,
        (token_digest(raw_token), to_iso(ahora), limite_inactividad),
    ).fetchone()
    if not row:
        return None
    if touch:
        connection.execute(
            "UPDATE sessions SET last_seen_at = ? WHERE token_hash = ?",
            (to_iso(ahora), token_digest(raw_token)),
        )
    values = dict(row)
    try:
        capabilities = frozenset(json.loads(values.pop("capabilities_json")))
    except (json.JSONDecodeError, TypeError):
        return None
    if not all(isinstance(item, str) for item in capabilities):
        return None
    return SessionPrincipal(**values, capabilities=capabilities)


def login_lockout_remaining(connection: sqlite3.Connection, email: str) -> int:
    """Minutos que faltan para poder volver a intentar, o 0 si no hay bloqueo."""
    fila = connection.execute(
        "SELECT locked_until FROM login_attempts WHERE email = ?", (email.strip().lower(),)
    ).fetchone()
    if not fila or not fila["locked_until"]:
        return 0
    restante = (datetime.fromisoformat(fila["locked_until"]) - utc_now()).total_seconds()
    return max(0, int(restante // 60) + (1 if restante % 60 else 0))


def register_failed_login(
    connection: sqlite3.Connection,
    email: str,
    *,
    maximum: int = MAX_FAILED_LOGINS,
    lockout_minutes: int = LOCKOUT_MINUTES,
) -> int:
    """Cuenta un intento fallido y bloquea al llegar al máximo. Devuelve los fallidos."""
    clave = email.strip().lower()
    ahora = utc_now()
    fila = connection.execute(
        "SELECT failed_count, first_failure_at FROM login_attempts WHERE email = ?", (clave,)
    ).fetchone()
    fallidos = (fila["failed_count"] if fila else 0) + 1
    bloqueo = to_iso(ahora + timedelta(minutes=lockout_minutes)) if fallidos >= maximum else None
    connection.execute(
        """
        INSERT INTO login_attempts(email, failed_count, first_failure_at, locked_until)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(email) DO UPDATE SET
            failed_count = excluded.failed_count,
            locked_until = excluded.locked_until
        """,
        (clave, fallidos, (fila["first_failure_at"] if fila else None) or to_iso(ahora), bloqueo),
    )
    return fallidos


def clear_failed_logins(connection: sqlite3.Connection, email: str) -> None:
    """Entrar bien borra la cuenta de intentos: el bloqueo castiga fallos seguidos."""
    connection.execute("DELETE FROM login_attempts WHERE email = ?", (email.strip().lower(),))
