"""Recorrido clínico completo sobre una base vacía, hecho todo por la interfaz.

Sirve para juzgar el flujo de trabajo con evidencia en vez de con impresiones: cuántas
interacciones cuesta cada etapa de un día, y cómo se ve la pantalla al terminarla.

    py -3.12 scripts/clinical_walkthrough.py [--out carpeta]

La base vive en un directorio temporal y se borra al terminar. Nada se siembra por detrás:
el paciente se crea, se llena y se evoluciona desde la aplicación, como en el piloto real.
"""
from __future__ import annotations

from dataclasses import replace
from pathlib import Path
import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
import threading


PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.bootstrap import bootstrap_individual_pilot  # noqa: E402
from wardos.config import AppConfig  # noqa: E402
from wardos.server import RondaApplication, RondaHTTPServer  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=PROJECT_ROOT / "data" / "recorrido-clinico")
    arguments = parser.parse_args()
    node = os.environ.get("WARDOS_TEST_NODE") or shutil.which("node")
    if not node:
        raise SystemExit("Se requiere Node.js para el recorrido.")
    arguments.out.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="ronda-walkthrough-") as temp:
        app = RondaApplication(AppConfig(
            project_root=PROJECT_ROOT, environment="test", host="127.0.0.1", port=0,
            database_path=Path(temp) / "recorrido.sqlite3", session_hours=1, cookie_secure=False,
        ))
        user = bootstrap_individual_pilot(
            app.database, email="recorrido@example.test",
            display_name="Interno ficticio", password="clave-solo-simulacion",
        )
        app.config = replace(app.config, local_pilot_user_id=user["user_id"])
        server = RondaHTTPServer(("127.0.0.1", 0), app.handler_class())
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            result = subprocess.run(
                [node, str(PROJECT_ROOT / "tests/browser/clinical-walkthrough.cjs")],
                env={
                    **os.environ,
                    "WARDOS_TEST_URL": f"http://127.0.0.1:{server.server_port}",
                    "RONDA_WALKTHROUGH_OUT": str(arguments.out),
                },
                cwd=PROJECT_ROOT, timeout=900,
            )
            resumen = arguments.out / "recorrido.json"
            if resumen.exists():
                datos = json.loads(resumen.read_text(encoding="utf-8"))
                print(f"\nInteracciones totales: {datos['interaccionesTotales']}")
                for etapa in datos["etapas"]:
                    print(f"  {etapa['interacciones']:>3} · {etapa['segundos']:>5}s · {etapa['etapa']}")
            return result.returncode
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=5)


if __name__ == "__main__":
    raise SystemExit(main())
