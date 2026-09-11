"""Local operator recovery only. Never expose this operation through HTTP."""
import sys
import warnings
from getpass import GetPassWarning, getpass
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.audit import append_audit_event
from wardos.config import AppConfig, load_env_file
from wardos.database import Database
from wardos.security import hash_password, to_iso, utc_now


def reset_local_password(database, email, password):
    """Keep user identity, teams and clinical data; revoke this user's sessions."""
    encoded = hash_password(password)
    with database.transaction() as connection:
        user = connection.execute(
            "SELECT id, active FROM users WHERE email = ? COLLATE NOCASE",
            (email.strip(),),
        ).fetchone()
        if not user or not user["active"]:
            raise ValueError("No se encontró una cuenta activa con ese correo.")
        now = to_iso(utc_now())
        connection.execute("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?",
                           (encoded, now, user["id"]))
        connection.execute("UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL",
                           (now, user["id"]))
        # This was authorized by the local operator, not an authenticated app session.
        append_audit_event(connection, actor_user_id=None, team_id=None,
                           action="LOCAL_PASSWORD_RESET", entity_type="User", entity_id=user["id"],
                           request_id="local-password-recovery",
                           metadata={"method": "local-console", "sessionsRevoked": True})


def main():
    if not sys.stdin.isatty():
        raise SystemExit("Abre el recuperador en una consola interactiva; no admite contraseñas por redirección.")
    warnings.simplefilter('error', GetPassWarning)
    load_env_file(PROJECT_ROOT / ".env")
    config = AppConfig.from_environment(PROJECT_ROOT)
    if not config.database_path.is_file():
        raise SystemExit("No existe la base del piloto. No se creó ni modificó ninguna base.")
    database = Database(config.database_path)
    print("Ronda: recuperación LOCAL de acceso al piloto ficticio.")
    print("Solo para el propietario/operador autorizado de este computador.")
    print("No borra pacientes ni registros. No envía correos ni datos a Internet.")
    email = input("Correo de la cuenta: ").strip()
    with database.connect() as connection:
        found = connection.execute("SELECT id FROM users WHERE email = ? COLLATE NOCASE AND active = 1",
                                   (email,)).fetchone()
    if not found:
        raise SystemExit("No se encontró una cuenta activa. No se cambió nada.")
    print("La contraseña no se mostrará mientras escribes; es normal.")
    password = getpass("Contraseña NUEVA (mínimo 12 caracteres): ")
    confirmation = getpass("Repite la contraseña nueva: ")
    if password != confirmation:
        raise SystemExit("Las contraseñas no coinciden. No se cambió nada.")
    if input("Se cerrarán las sesiones anteriores. Escribe CAMBIAR para continuar: ").strip() != "CAMBIAR":
        raise SystemExit("Operación cancelada. No se cambió nada.")
    try:
        reset_local_password(database, email, password)
    except ValueError as error:
        raise SystemExit(str(error)) from error
    print("Contraseña cambiada. Vuelve a Ronda e ingresa con la contraseña nueva.")
    print("Tus pacientes y registros se conservaron.")


if __name__ == "__main__":
    try:
        main()
    except (KeyboardInterrupt, EOFError) as interrupcion:
        raise SystemExit("Recuperación interrumpida.") from interrupcion
    except GetPassWarning as aviso:
        raise SystemExit(
            "No se pudo ocultar la contraseña. Operación cancelada; utiliza una consola local."
        ) from aviso
