from __future__ import annotations

from pathlib import Path
import json
import sys
import tempfile
from time import perf_counter


PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.bootstrap import bootstrap_individual_pilot  # noqa: E402
from wardos.clinical import confirm_encounter, create_encounter, create_lab_result, save_encounter_draft  # noqa: E402
from wardos.composition import get_composition_bundle  # noqa: E402
from wardos.contingency import render_round_sheet  # noqa: E402
from wardos.database import Database  # noqa: E402
from wardos.repository import create_episode, list_episodes  # noqa: E402
from wardos.security import SessionPrincipal  # noqa: E402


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
    with tempfile.TemporaryDirectory(prefix="wardos-performance-") as tempdir:
        database = Database(Path(tempdir) / "performance.sqlite3")
        database.migrate(PROJECT_ROOT / "migrations")
        bootstrap_individual_pilot(
            database, email="performance@example.test", display_name="Profesional ficticio rendimiento",
            password="performance-fictitious-password",
        )
        principal = principal_for(database)
        episode_ids = []
        for index in range(30):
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
                    create_lab_result(connection, principal, episode["id"], {
                        "analyteId": "analyte-crp", "valueNumeric": 50 + index - day,
                        "unit": "mg/L", "sampleDatetime": f"2026-08-{8 + day:02d}T07:00:00+00:00",
                        "humanConfirmed": True,
                    }, f"performance-lab-{index}-{day}")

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
            "patients": len(census), "encounters": 90, "laboratoryResults": 90,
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
