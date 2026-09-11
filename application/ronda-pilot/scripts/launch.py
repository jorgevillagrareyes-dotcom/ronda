from pathlib import Path
import sys
import threading
import webbrowser


PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.config import AppConfig, load_env_file, resolve_env_file  # noqa: E402
from wardos.server import run_server  # noqa: E402


if __name__ == "__main__":
    load_env_file(resolve_env_file(PROJECT_ROOT / ".env"))
    config = AppConfig.from_environment(PROJECT_ROOT)
    url = f"http://{config.host}:{config.port}/"
    threading.Timer(1.0, lambda: webbrowser.open(url)).start()
    run_server(config)

