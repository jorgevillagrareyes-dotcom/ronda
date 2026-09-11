"""Captura cada vista de Ronda para compararla contra su mesa del lienzo.

El bloque G se trabaja mirando: ningún cambio visual se da por hecho sin una captura
comparada contra `design/*.dc.html`. Esto levanta una instancia efímera con un censo
sintético de cinco casos y guarda las vistas en 1440×1000 y 390×844.

    py -3.12 scripts/design_review.py [--out carpeta]

La base vive en un directorio temporal y se borra al terminar. No toca ninguna base real.
"""
from __future__ import annotations

from dataclasses import replace
from pathlib import Path
import argparse
import os
import shutil
import subprocess
import sys
import tempfile
import threading


PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))
sys.path.insert(0, str(PROJECT_ROOT / "scripts"))

from print_preview import principal_for, seed_case  # noqa: E402
from wardos.bootstrap import bootstrap_individual_pilot  # noqa: E402
from wardos.config import AppConfig  # noqa: E402
from wardos.management import create_problem, create_task, transition_task  # noqa: E402
from wardos.repository import create_episode, transition_episode, update_priority  # noqa: E402
from wardos.server import RondaApplication, RondaHTTPServer  # noqa: E402


# Un censo de uno no sirve para juzgar una lista. Cinco casos con distinta prioridad,
# distinto largo de diagnóstico y distinto número de pendientes: eso es lo que se mira.
CENSUS = (
    ("PRV-DEMO-2", 49, "Pancreatitis aguda ficticia", "LOW", 2),
    ("PRV-DEMO-3", 83, "Neumonía adquirida en la comunidad ficticia, con derrame paraneumónico", "HIGH", 1),
    ("PRV-DEMO-4", 34, "Apendicitis aguda ficticia", "LOW", 0),
    ("PRV-DEMO-5", 67, "Insuficiencia cardíaca descompensada ficticia", "LOW", 1),
)


def seed_census(database, principal) -> None:
    for index, (alias, age, reason, priority, pending) in enumerate(CENSUS):
        with database.transaction() as connection:
            episode = create_episode(connection, principal, {
                "displayAlias": alias, "ageYears": age, "carePathway": "URGENT",
                "admissionDate": "2026-09-05", "reasonForAdmission": reason,
                "fictionalConfirmed": True,
            }, f"dr-{index}-create")
            episode = transition_episode(connection, principal, episode["id"], {
                "expectedVersion": episode["version"], "targetStatus": "ACTIVE",
                "reason": "Censo sintético para revisión de diseño",
            }, f"dr-{index}-activate")
            update_priority(connection, principal, episode["id"], {
                "expectedPriorityVersion": 0, "priority": priority,
                "reason": "Prioridad sintética" if priority != "LOW" else None,
            }, f"dr-{index}-priority")
            problem = create_problem(connection, principal, episode["id"], {
                "title": reason, "problemType": "PRIMARY",
            }, f"dr-{index}-problem")
            for pendiente in range(pending):
                task = create_task(connection, principal, episode["id"], {
                    "title": f"Pendiente sintético {pendiente + 1} de {alias}",
                    "problemId": problem["id"], "ownerUserId": principal.user_id,
                    "priority": "HIGH" if priority == "HIGH" else "LOW",
                    "priorityReason": "Riesgo sintético" if priority == "HIGH" else None,
                    "dueAt": "2026-09-12T12:00:00+00:00",
                }, f"dr-{index}-task-{pendiente}")
                transition_task(connection, principal, task["id"], {
                    "expectedVersion": task["version"], "targetStatus": "PENDING",
                    "reason": "Pendiente confirmado",
                }, f"dr-{index}-task-pending-{pendiente}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=PROJECT_ROOT / "data" / "design-review")
    arguments = parser.parse_args()
    node = os.environ.get("WARDOS_TEST_NODE") or shutil.which("node")
    if not node:
        raise SystemExit("Se requiere Node.js para abrir la aplicación en un navegador real.")
    arguments.out.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="ronda-design-review-") as temp:
        app = RondaApplication(AppConfig(
            project_root=PROJECT_ROOT, environment="test", host="127.0.0.1", port=0,
            database_path=Path(temp) / "design-review.sqlite3", session_hours=1, cookie_secure=False,
        ))
        user = bootstrap_individual_pilot(
            app.database, email="design@example.test",
            display_name="Revisor ficticio de diseño", password="clave-solo-simulacion",
        )
        app.config = replace(app.config, local_pilot_user_id=user["user_id"])
        principal = principal_for(app.database)
        episode_id = seed_case(app.database, principal)
        seed_census(app.database, principal)
        server = RondaHTTPServer(("127.0.0.1", 0), app.handler_class())
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            result = subprocess.run(
                [node, str(PROJECT_ROOT / "tests/browser/design-review.cjs")],
                env={
                    **os.environ,
                    "WARDOS_TEST_URL": f"http://127.0.0.1:{server.server_port}",
                    "RONDA_REVIEW_EPISODE": episode_id,
                    "RONDA_REVIEW_OUT": str(arguments.out),
                },
                cwd=PROJECT_ROOT, timeout=900,
            )
            return result.returncode
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=5)


if __name__ == "__main__":
    raise SystemExit(main())
