"""Mide la aplicación con el volumen que tendría una sala real, no con el del piloto.

    py -3.12 scripts/performance_scenario.py [--pacientes 30] [--resultados 200]

Lo que se mide es lo que se hace todos los días: abrir el censo, preparar la visita de un
paciente e imprimir el censo completo. Los umbrales son de percepción, no de máquina.
"""
from __future__ import annotations

import argparse
import json
import sys
import tempfile
from pathlib import Path
from time import perf_counter

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.bootstrap import bootstrap_individual_pilot
from wardos.clinical import confirm_encounter, create_encounter, create_lab_result, save_encounter_draft
from wardos.composition import get_composition_bundle
from wardos.contingency import render_round_sheet
from wardos.database import Database
from wardos.indications import save_indication_entry
from wardos.repository import create_episode, list_episodes
from wardos.security import SessionPrincipal


def principal_for(database: Database) -> SessionPrincipal:
    with database.connect() as connection:
        row = connection.execute(
            """
            SELECT u.id AS user_id,u.email,u.display_name,'performance-csrf' AS csrf_token,
                   ct.id AS team_id,ct.name AS team_name
            FROM users u JOIN team_memberships tm ON tm.user_id=u.id
            JOIN care_teams ct ON ct.id=tm.team_id WHERE u.email='performance@example.test'
            """
        ).fetchone()
    return SessionPrincipal(**dict(row))


def main() -> None:
    # El escenario anterior medía 30 pacientes con 3 resultados cada uno: 90 filas en
    # total, que no es volumen. Una sala real acumula cientos de resultados por paciente en
    # una hospitalización larga, y es ahí donde una consulta sin índice se nota. Ahora el
    # volumen se pide por parámetro y el valor por omisión es el que dolía.
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pacientes", type=int, default=30)
    parser.add_argument("--resultados", type=int, default=200, help="resultados de laboratorio por paciente")
    argumentos = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="wardos-performance-") as tempdir:
        database = Database(Path(tempdir) / "performance.sqlite3")
        database.migrate(PROJECT_ROOT / "migrations")
        bootstrap_individual_pilot(
            database, email="performance@example.test", display_name="Profesional ficticio rendimiento",
            password="performance-fictitious-password",
        )
        principal = principal_for(database)
        episode_ids = []
        for index in range(argumentos.pacientes):
            with database.transaction() as connection:
                episode = create_episode(connection, principal, {
                    "displayAlias": f"Caso rendimiento ficticio {index + 1:02d}",
                    "ageYears": 30 + index, "carePathway": "URGENT" if index % 2 == 0 else "ELECTIVE",
                    "admissionDate": "2026-08-08", "reasonForAdmission": "Escenario sintético de rendimiento",
                    "fictionalConfirmed": True,
                }, f"performance-episode-{index}")
            episode_ids.append(episode["id"])
            for day in range(3):
                with database.transaction() as connection:
                    encounter = create_encounter(connection, principal, episode["id"], {
                        "encounterType": "DAILY",
                        "periodStart": f"2026-08-{8 + day:02d}T08:00:00+00:00",
                        "periodEnd": f"2026-08-{8 + day:02d}T10:00:00+00:00",
                    }, f"performance-encounter-{index}-{day}")
                    encounter = save_encounter_draft(connection, principal, encounter["id"], {
                        "expectedVersion": 1,
                        "components": {"SUBJECTIVE": {"state": "RECORDED", "content": {"narrative": {"state": "RECORDED", "value": "Relato sintético de rendimiento"}}}},
                    }, f"performance-save-{index}-{day}")
                    confirm_encounter(connection, principal, encounter["id"], {"expectedVersion": encounter["version"]}, f"performance-confirm-{index}-{day}")
            # El volumen de resultados va aparte del de encuentros: una hospitalización
            # larga acumula cientos de exámenes repartidos entre pocos días de evolución.
            analitos = ["analyte-crp", "analyte-hb", "analyte-wbc", "analyte-creatinine", "analyte-bun"]
            with database.transaction() as connection:
                for numero in range(argumentos.resultados):
                    create_lab_result(connection, principal, episode["id"], {
                        "analyteId": analitos[numero % len(analitos)],
                        "valueNumeric": 50 + (numero % 40),
                        "unit": {"analyte-crp": "mg/L", "analyte-hb": "g/dL", "analyte-wbc": "10^3/µL"}.get(
                            analitos[numero % len(analitos)], "mg/dL"
                        ),
                        "sampleDatetime": f"2026-08-{8 + (numero % 20):02d}T07:00:00+00:00",
                        "humanConfirmed": True,
                    }, f"performance-lab-{index}-{numero}")
            # Una hoja de indicaciones llena, que es lo que la visita y el papel leen.
            with database.transaction() as connection:
                for codigo, texto in (
                    ("REST", "Reposo relativo"), ("DIET", "Régimen liviano"),
                    ("FLUIDS", "Suero fisiológico 1.000 mL cada 12 h"),
                    ("ANTIBIOTICS", "Antimicrobiano sintético EV cada 8 h"),
                    ("ANALGESIA", "Analgesia sintética cada 8 h"),
                    ("THROMBOPROPHYLAXIS", "Profilaxis sintética cada 24 h"),
                ):
                    save_indication_entry(connection, principal, episode["id"], {
                        "sectionCode": codigo, "text": texto,
                    }, f"performance-ind-{index}-{codigo}")

        with database.connect() as connection:
            started = perf_counter()
            census = list_episodes(connection, principal)
            census_seconds = perf_counter() - started
            started = perf_counter()
            summary = get_composition_bundle(connection, principal, episode_ids[0])
            summary_seconds = perf_counter() - started
            started = perf_counter()
            printable = render_round_sheet(connection, principal, version="0.9.0")
            printable_seconds = perf_counter() - started
            integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
        report = {
            "patients": len(census),
            "encounters": argumentos.pacientes * 3,
            "laboratoryResults": argumentos.pacientes * argumentos.resultados,
            "censusSeconds": round(census_seconds, 4),
            "singleVisitSummarySeconds": round(summary_seconds, 4),
            "fullCensusPrintSeconds": round(printable_seconds, 4),
            "printBytes": len(printable.encode("utf-8")),
            "summaryHasFiveBlocks": all(key in summary["summary"] for key in (
                "identificationAndTime", "clinicalContext", "historyAndTrajectory", "resultsAndTrends", "action"
            )),
            "integrity": integrity,
        }
        report["thresholdsPassed"] = census_seconds < 1.0 and summary_seconds < 1.0 and printable_seconds < 5.0
        report_path = PROJECT_ROOT / "data" / "performance-i6-30-patients.json"
        report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(json.dumps(report, ensure_ascii=False, indent=2))
        if not report["thresholdsPassed"] or integrity != "ok":
            raise SystemExit("El escenario de rendimiento superó los umbrales definidos")


if __name__ == "__main__":
    main()
