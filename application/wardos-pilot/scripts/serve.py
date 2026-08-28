"""Inicia WardOS sin abrir una pestaña; útil para pruebas y reinicios controlados."""

from pathlib import Path
import sys


PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.config import AppConfig, load_env_file  # noqa: E402
from wardos.server import run_server  # noqa: E402


if __name__ == "__main__":
    load_env_file(PROJECT_ROOT / ".env")
    run_server(AppConfig.from_environment(PROJECT_ROOT))
