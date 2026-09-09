"""Run real-browser checks against an ephemeral, synthetic-only WardOS instance."""
from pathlib import Path
from dataclasses import replace
import os
import shutil
import subprocess
import sys
import tempfile
import threading

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
from wardos.bootstrap import bootstrap_individual_pilot
from wardos.config import AppConfig
from wardos.server import WardOSApplication, WardOSHTTPServer


def main():
    node = os.environ.get("WARDOS_TEST_NODE") or shutil.which("node")
    if not node:
        raise SystemExit("Se requiere Node.js para las pruebas de navegador.")
    with tempfile.TemporaryDirectory(prefix="wardos-browser-synthetic-") as temp:
        app = WardOSApplication(AppConfig(
            project_root=ROOT, environment="test", host="127.0.0.1", port=0,
            database_path=Path(temp) / "browser.sqlite3", session_hours=1, cookie_secure=False,
        ))
        user = bootstrap_individual_pilot(app.database, email="browser@example.test",
                                  display_name="Evaluador ficticio", password="clave-solo-simulacion")
        local_access = "--local-access" in sys.argv
        if local_access:
            app.config = replace(app.config, local_pilot_user_id=user["user_id"])
        server = WardOSHTTPServer(("127.0.0.1", 0), app.handler_class())
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            env = {**os.environ, "WARDOS_TEST_URL": f"http://127.0.0.1:{server.server_port}"}
            script = "local-access.cjs" if local_access else "workflow.cjs"
            result = subprocess.run([node, str(ROOT / "tests/browser" / script)],
                                    env=env, cwd=ROOT, timeout=600)
            with app.database.connect() as connection:
                integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
                if integrity != "ok":
                    raise RuntimeError(f"Integridad: {integrity}")
            return result.returncode
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=5)


if __name__ == "__main__":
    raise SystemExit(main())
