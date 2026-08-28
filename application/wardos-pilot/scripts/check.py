from pathlib import Path
import platform
import sqlite3
import sys


PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.config import AppConfig, load_env_file  # noqa: E402
from wardos.database import Database  # noqa: E402


def main() -> None:
    print("WardOS 0.9.0 — verificación del entorno")
    print(f"Python: {platform.python_version()}")
    print(f"SQLite: {sqlite3.sqlite_version}")
    if sys.version_info[:2] != (3, 12):
        raise SystemExit("ERROR: se requiere Python 3.12.x para reproducir este piloto")
    load_env_file(PROJECT_ROOT / ".env")
    config = AppConfig.from_environment(PROJECT_ROOT)
    database = Database(config.database_path)
    database.migrate(config.migrations_dir)
    with database.connect() as connection:
        migration_count = connection.execute(
            "SELECT COUNT(*) FROM schema_migrations"
        ).fetchone()[0]
        integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
    print(f"Entorno: {config.environment}")
    print(f"Base de datos: {config.database_path}")
    print(f"Migraciones: {migration_count}")
    print(f"Integridad SQLite: {integrity}")
    print("Política de datos: SOLO FICTICIOS")
    if integrity != "ok":
        raise SystemExit("ERROR: SQLite no superó PRAGMA integrity_check")
    print("Resultado: entorno preparado")


if __name__ == "__main__":
    main()
