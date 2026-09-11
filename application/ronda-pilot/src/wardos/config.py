from __future__ import annotations

import os
import sys
from dataclasses import dataclass
from pathlib import Path


def resolve_env_file(default: Path) -> Path | None:
    """Elige qué archivo de entorno cargar.

    `WARDOS_ENV_FILE=none` no carga ninguno: es la forma de arrancar una instancia que
    no debe heredar la configuración del censo habitual —por ejemplo la base de
    demostración del piloto, donde el acceso directo tiene que quedar desactivado—.
    Vaciar la variable en un `.cmd` no bastaba: al borrarla, `.env` volvía a definirla.
    """
    override = os.getenv("WARDOS_ENV_FILE", "").strip()
    if override.lower() == "none":
        return None
    return Path(override) if override else default


def load_env_file(path: Path | None) -> None:
    """Carga un archivo .env simple sin reemplazar variables ya definidas."""
    if path is None or not path.exists():
        return
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key:
            os.environ.setdefault(key, value)


def _as_bool(value: str, *, name: str) -> bool:
    normalized = value.strip().lower()
    if normalized in {"1", "true", "yes", "on"}:
        return True
    if normalized in {"0", "false", "no", "off"}:
        return False
    raise ValueError(f"{name} debe ser true o false")


def bundled_root() -> Path | None:
    """Dónde viven `public/` y `migrations/` cuando Ronda corre como ejecutable.

    PyInstaller descomprime los archivos incluidos en una carpeta temporal y deja su ruta
    en `sys._MEIPASS`. Esa carpeta desaparece al cerrar, así que sirve para lo que no
    cambia —la interfaz y las migraciones— y nunca para la base de datos.
    """
    empaquetado = getattr(sys, "_MEIPASS", None)
    return Path(empaquetado) if empaquetado else None


def user_data_root() -> Path:
    """Dónde vive la base cuando Ronda corre como ejecutable.

    Junto al .exe, no dentro: lo de dentro se borra al cerrar. Que esté al lado también
    hace evidente qué archivo hay que respaldar y cuál hay que cifrar.
    """
    return Path(sys.executable).resolve().parent


@dataclass(frozen=True, slots=True)
class AppConfig:
    project_root: Path
    environment: str
    host: str
    port: int
    database_path: Path
    session_hours: int
    cookie_secure: bool
    local_pilot_user_id: str | None = None

    def __post_init__(self):
        if self.local_pilot_user_id and (self.host not in {"127.0.0.1", "::1"} or self.environment not in {"development", "test"}):
            raise ValueError("El acceso directo de simulación solo admite un servidor local en loopback")

    @classmethod
    def from_environment(cls, project_root: Path | None = None) -> "AppConfig":
        # Como ejecutable, la interfaz y las migraciones salen del paquete; la base, no.
        root = (project_root or bundled_root() or Path(__file__).resolve().parents[2]).resolve()
        datos = user_data_root() if bundled_root() else root
        environment = os.getenv("WARDOS_ENV", "development").strip().lower()
        if environment not in {"development", "test"}:
            raise ValueError(
                "I0 solo admite WARDOS_ENV=development o test; no está autorizado para datos reales"
            )

        database_value = os.getenv(
            "WARDOS_DATABASE_PATH", str(datos / "data" / "wardos.sqlite3")
        )
        database_path = Path(database_value)
        if not database_path.is_absolute():
            database_path = (datos / database_path).resolve()

        port = int(os.getenv("WARDOS_PORT", "8042"))
        session_hours = int(os.getenv("WARDOS_SESSION_HOURS", "8"))
        if not 1 <= port <= 65535:
            raise ValueError("WARDOS_PORT debe estar entre 1 y 65535")
        if not 1 <= session_hours <= 24:
            raise ValueError("WARDOS_SESSION_HOURS debe estar entre 1 y 24")

        return cls(
            project_root=root,
            environment=environment,
            host=os.getenv("WARDOS_HOST", "127.0.0.1").strip(),
            port=port,
            database_path=database_path,
            session_hours=session_hours,
            cookie_secure=_as_bool(
                os.getenv("WARDOS_COOKIE_SECURE", "false"),
                name="WARDOS_COOKIE_SECURE",
            ),
            local_pilot_user_id=os.getenv("WARDOS_LOCAL_PILOT_USER_ID", "").strip() or None,
        )

    @property
    def public_dir(self) -> Path:
        return self.project_root / "public"

    @property
    def migrations_dir(self) -> Path:
        return self.project_root / "migrations"
