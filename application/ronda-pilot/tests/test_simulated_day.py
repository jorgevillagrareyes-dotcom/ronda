from pathlib import Path
import tempfile
import sys
import unittest


PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.bootstrap import bootstrap_individual_pilot  # noqa: E402
from wardos.clinical import confirm_encounter, create_encounter, create_lab_result, save_encounter_draft  # noqa: E402
from wardos.composition import compose_evolution_draft  # noqa: E402
from wardos.database import Database  # noqa: E402
from wardos.management import create_plan_entry, create_problem, create_task, transition_problem, transition_task  # noqa: E402
from wardos.repository import create_episode, get_episode, transition_episode  # noqa: E402
from wardos.security import SessionPrincipal  # noqa: E402


def principal_for(database: Database) -> SessionPrincipal:
    with database.connect() as connection:
        row = connection.execute(
            """
            SELECT u.id AS user_id,u.email,u.display_name,'e2e-csrf' AS csrf_token,
                   ct.id AS team_id,ct.name AS team_name
            FROM users u JOIN team_memberships tm ON tm.user_id=u.id
            JOIN care_teams ct ON ct.id=tm.team_id WHERE u.email='e2e@example.test'
            """
        ).fetchone()
    return SessionPrincipal(**dict(row))


class SimulatedSurgicalDayI6Tests(unittest.TestCase):
    def test_urgent_and_elective_multiday_flow_has_no_cross_patient_inheritance(self) -> None:
        with tempfile.TemporaryDirectory() as tempdir:
            database = Database(Path(tempdir) / "simulated-day.sqlite3")
            database.migrate(PROJECT_ROOT / "migrations")
            bootstrap_individual_pilot(
                database, email="e2e@example.test", display_name="Residente ficticio E2E",
                password="e2e-fictitious-password",
            )
            principal = principal_for(database)
            with database.transaction() as connection:
                urgent = create_episode(connection, principal, {
                    "displayAlias": "Caso urgente ficticio", "ageYears": 44, "carePathway": "URGENT",
                    "admissionDate": "2026-08-08", "reasonForAdmission": "Dolor abdominal ficticio",
                    "fictionalConfirmed": True,
                }, "e2e-urgent")
                elective = create_episode(connection, principal, {
                    "displayAlias": "Caso electivo ficticio", "ageYears": 61, "carePathway": "ELECTIVE",
                    "admissionDate": "2026-08-08", "reasonForAdmission": "Cirugía electiva ficticia",
                    "fictionalConfirmed": True,
                }, "e2e-elective")
                urgent = transition_episode(connection, principal, urgent["id"], {"expectedVersion": 1, "targetStatus": "ACTIVE", "reason": "Ingreso urgente ficticio revisado"}, "e2e-activate-u")
                elective = transition_episode(connection, principal, elective["id"], {"expectedVersion": 1, "targetStatus": "ACTIVE", "reason": "Ingreso electivo ficticio revisado"}, "e2e-activate-e")

            last_encounters = {}
            for episode, prefix in ((urgent, "urgente"), (elective, "electivo")):
                previous_id = None
                for day in (9, 10):
                    with database.transaction() as connection:
                        encounter = create_encounter(connection, principal, episode["id"], {
                            "encounterType": "DAILY",
                            "periodStart": f"2026-08-{day:02d}T08:00:00+00:00",
                            "periodEnd": f"2026-08-{day:02d}T10:00:00+00:00",
                        }, f"e2e-{prefix}-encounter-{day}")
                        self.assertEqual({}, encounter["components"], "Un encuentro nuevo heredó componentes")
                        encounter = save_encounter_draft(connection, principal, encounter["id"], {
                            "expectedVersion": 1,
                            "components": {
                                "SUBJECTIVE": {"state": "RECORDED", "content": {"narrative": {"state": "RECORDED", "value": f"Relato {prefix} ficticio día {day}"}}},
                                "PHYSICAL_EXAM": {"state": "RECORDED", "content": {"general": {"state": "RECORDED", "value": f"Examen {prefix} ficticio día {day}"}}},
                            },
                        }, f"e2e-{prefix}-save-{day}")
                        encounter = confirm_encounter(connection, principal, encounter["id"], {"expectedVersion": encounter["version"]}, f"e2e-{prefix}-confirm-{day}")
                        lab = create_lab_result(connection, principal, episode["id"], {
                            "analyteId": "analyte-crp", "valueNumeric": 100 - day,
                            "unit": "mg/L", "sampleDatetime": f"2026-08-{day:02d}T07:00:00+00:00",
                            "humanConfirmed": True,
                        }, f"e2e-{prefix}-lab-{day}")
                        self.assertEqual("REVIEWED", lab["status"])
                    previous_id = encounter["id"]
                last_encounters[episode["id"]] = previous_id

            for episode, final_status in ((urgent, "TRANSFER"), (elective, "DISCHARGED")):
                with database.transaction() as connection:
                    problem = create_problem(connection, principal, episode["id"], {"title": "Problema quirúrgico ficticio", "problemType": "PRIMARY", "currentSummary": "Análisis humano ficticio"}, "e2e-problem")
                    problem = transition_problem(connection, principal, problem["id"], {"expectedVersion": 1, "targetStatus": "ACTIVE", "changeReason": "Problema confirmado ficticio"}, "e2e-problem-active")
                    create_plan_entry(connection, principal, episode["id"], {"problemId": problem["id"], "text": "Plan humano ficticio", "actionType": "MONITORING"}, "e2e-plan")
                    task = create_task(connection, principal, episode["id"], {"title": "Pendiente ficticio del día", "ownerUserId": principal.user_id}, "e2e-task")
                    task = transition_task(connection, principal, task["id"], {"expectedVersion": 1, "targetStatus": "PENDING", "reason": "Pendiente confirmado por usuario"}, "e2e-task-pending")
                    task = transition_task(connection, principal, task["id"], {"expectedVersion": task["version"], "targetStatus": "COMPLETED", "closureNote": "Completado en simulación"}, "e2e-task-close")
                    draft = compose_evolution_draft(connection, principal, episode["id"], {"encounterId": last_encounters[episode["id"]], "format": "COMPLETE"}, "e2e-compose")
                    current = get_episode(connection, principal, episode["id"])
                    final = transition_episode(connection, principal, episode["id"], {"expectedVersion": current["version"], "targetStatus": final_status, "reason": f"{final_status} ficticio al cierre"}, "e2e-final")
                self.assertEqual(final_status, final["status"])
                self.assertTrue(draft["content"]["sections"]["S"]["editedText"])
                self.assertIn("Plan humano ficticio", draft["content"]["sections"]["P"]["editedText"])

            with database.connect() as connection:
                patient_ids = [row[0] for row in connection.execute("SELECT patient_id FROM hospital_episodes ORDER BY id").fetchall()]
                encounter_episode_pairs = connection.execute("SELECT episode_id, COUNT(*) FROM clinical_encounters GROUP BY episode_id").fetchall()
                integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
            self.assertEqual(2, len(set(patient_ids)))
            self.assertEqual([2, 2], sorted(row[1] for row in encounter_episode_pairs))
            self.assertEqual("ok", integrity)


if __name__ == "__main__":
    unittest.main()
