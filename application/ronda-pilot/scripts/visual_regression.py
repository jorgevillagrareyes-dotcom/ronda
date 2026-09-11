"""Compara cada pantalla contra su referencia visual guardada.

    py -3.12 scripts/visual_regression.py              compara
    py -3.12 scripts/visual_regression.py --aceptar    guarda lo actual como referencia

Aceptar una referencia es una decisión: se hace cuando el cambio visual es el que se
quería. Por eso hay que pedirlo, y nunca ocurre solo.

La instancia es efímera y el censo sintético es siempre el mismo, así que dos ejecuciones
seguidas producen la misma pantalla salvo que el código cambie.
"""
from __future__ import annotations

import argparse
import os
import shutil
import subprocess
import sys
import tempfile
import threading
from dataclasses import replace
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))
sys.path.insert(0, str(PROJECT_ROOT / "scripts"))

from design_review import seed_census
from print_preview import principal_for, seed_case
from wardos.bootstrap import bootstrap_individual_pilot
from wardos.config import AppConfig
from wardos.server import RondaApplication, RondaHTTPServer


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--aceptar", action="store_true", help="guarda lo actual como referencia")
    argumentos = parser.parse_args()
    node = os.environ.get("WARDOS_TEST_NODE") or shutil.which("node")
    if not node:
        raise SystemExit("Se requiere Node.js para la comparación visual.")
    with tempfile.TemporaryDirectory(prefix="ronda-visual-") as temp:
        app = RondaApplication(AppConfig(
            project_root=PROJECT_ROOT, environment="test", host="127.0.0.1", port=0,
            database_path=Path(temp) / "visual.sqlite3", session_hours=1, cookie_secure=False,
        ))
        user = bootstrap_individual_pilot(
            app.database, email="visual@example.test",
            display_name="Revisor ficticio visual", password="clave-solo-simulacion",
        )
        app.config = replace(app.config, local_pilot_user_id=user["user_id"])
        principal = principal_for(app.database)
        episode_id = seed_case(app.database, principal)
        seed_census(app.database, principal)
        server = RondaHTTPServer(("127.0.0.1", 0), app.handler_class())
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            entorno = {
                **os.environ,
                "WARDOS_TEST_URL": f"http://127.0.0.1:{server.server_port}",
                "RONDA_VISUAL_EPISODE": episode_id,
            }
            if argumentos.aceptar:
                entorno["RONDA_VISUAL_UPDATE"] = "1"
            return subprocess.run(
                [node, str(PROJECT_ROOT / "tests/browser/visual-regression.cjs")],
                env=entorno, cwd=PROJECT_ROOT, timeout=900,
            ).returncode
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=5)


if __name__ == "__main__":
    raise SystemExit(main())
