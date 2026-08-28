from pathlib import Path
import tempfile
import sys
import unittest


PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.bootstrap import bootstrap_individual_pilot  # noqa: E402
from wardos.database import Database  # noqa: E402
from wardos.perioperative import (  # noqa: E402
    create_perioperative_record,
    get_perioperative_bundle,
    get_perioperative_history,
    update_perioperative_record,
)
from wardos.repository import ConflictError, create_episode  # noqa: E402
from wardos.security import SessionPrincipal  # noqa: E402


def principal_for(database: Database, email: str) -> SessionPrincipal:
    with database.connect() as connection:
        row = connection.execute(
            """
            SELECT u.id AS user_id, u.email, u.display_name,
                   'perioperative-csrf' AS csrf_token,
                   ct.id AS team_id, ct.name AS team_name
            FROM users u
            JOIN team_memberships tm ON tm.user_id = u.id AND tm.active = 1
            JOIN care_teams ct ON ct.id = tm.team_id
            WHERE u.email = ?
            """,
            (email,),
        ).fetchone()
    return SessionPrincipal(**dict(row))


class PerioperativeDomainTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tempdir = tempfile.TemporaryDirectory()
        self.database = Database(Path(self.tempdir.name) / "perioperative.sqlite3")
        self.database.migrate(PROJECT_ROOT / "migrations")
        bootstrap_individual_pilot(
            self.database,
            email="perioperative-a@example.test",
            display_name="Cirujano ficticio A",
            password="perioperative-a-password",
        )
        bootstrap_individual_pilot(
            self.database,
            email="perioperative-b@example.test",
            display_name="Cirujano ficticio B",
            password="perioperative-b-password",
        )
        self.user_a = principal_for(self.database, "perioperative-a@example.test")
        self.user_b = principal_for(self.database, "perioperative-b@example.test")
        with self.database.transaction() as connection:
            self.episode = create_episode(
                connection,
                self.user_a,
                {
                    "displayAlias": "Caso perioperatorio ficticio A",
                    "carePathway": "URGENT",
                    "fictionalConfirmed": True,
                },
                "perioperative-setup",
            )

    def tearDown(self) -> None:
        self.tempdir.cleanup()

    def test_progressive_record_is_versioned_and_never_invents_readiness(self) -> None:
        with self.database.transaction() as connection:
            record = create_perioperative_record(
                connection,
                self.user_a,
                self.episode["id"],
                {"plannedProcedure": "Procedimiento abdominal completamente ficticio"},
                "perioperative-create",
            )
        self.assertEqual("PLANNED", record["status"])
        self.assertEqual("NOT_RECORDED", record["urgency"])
        self.assertIsNone(record["scheduled_at"])
        self.assertIsNone(record["consent_status"])
        self.assertIsNone(record["safety_checklist_status"])

        with self.database.transaction() as connection:
            ready = update_perioperative_record(
                connection,
                self.user_a,
                record["id"],
                {
                    "expectedVersion": record["version"],
                    "status": "READY",
                    "urgency": "URGENT",
                    "surgicalSite": "Abdomen ficticio",
                    "scheduledAt": "2026-08-28T14:00:00-04:00",
                    "anesthesiaAssessmentStatus": "REPORTED_COMPLETE",
                    "consentStatus": "REPORTED_COMPLETE",
                    "safetyChecklistStatus": "PENDING",
                    "fastingPlan": "Plan de ayuno ficticio registrado",
                    "antithromboticPlan": "Plan antitrombótico ficticio registrado",
                    "antimicrobialProphylaxisPlan": "Plan antimicrobiano ficticio registrado",
                    "vteProphylaxisPlan": "Plan TEV ficticio registrado",
                    "bloodPreparationPlan": "No se anticipa preparación en este caso ficticio",
                    "riskAssessment": "Herramienta y resultado ficticios documentados",
                    "readinessBlockers": "Sin bloqueos informados por el profesional",
                    "nextMilestone": "Traslado ficticio a pabellón",
                },
                "perioperative-ready",
            )
        self.assertEqual(2, ready["version"])
        self.assertEqual("PREOPERATIVE", ready["phase"])
        self.assertEqual("READY", ready["status"])

        with self.database.connect() as connection:
            history = get_perioperative_history(connection, self.user_a, record["id"])
        self.assertEqual([1, 2], [item["version"] for item in history["revisions"]])
        self.assertEqual("PLANNED", history["revisions"][0]["snapshot"]["status"])

    def test_completion_requires_actual_procedure_and_time_and_stale_write_is_rejected(self) -> None:
        with self.database.transaction() as connection:
            record = create_perioperative_record(
                connection,
                self.user_a,
                self.episode["id"],
                {"plannedProcedure": "Resección ficticia planificada"},
                "perioperative-create-completion",
            )
        with self.assertRaises(ValueError):
            with self.database.transaction() as connection:
                update_perioperative_record(
                    connection,
                    self.user_a,
                    record["id"],
                    {"expectedVersion": 1, "status": "COMPLETED"},
                    "perioperative-invalid-completion",
                )
        with self.database.transaction() as connection:
            completed = update_perioperative_record(
                connection,
                self.user_a,
                record["id"],
                {
                    "expectedVersion": 1,
                    "status": "COMPLETED",
                    "actualProcedure": "Resección ficticia realizada",
                    "performedAt": "2026-08-28T15:00:00-04:00",
                    "endedAt": "2026-08-28T16:20:00-04:00",
                    "operativeFindings": "Hallazgos operatorios totalmente ficticios",
                    "intraoperativeEvents": "Sin eventos informados",
                    "estimatedBloodLossMl": 80,
                    "specimens": "Muestra ficticia enviada según registro",
                    "drains": "Drenaje ficticio registrado",
                    "postoperativeDestination": "Sala ficticia",
                    "postoperativeInstructions": "Indicaciones posoperatorias escritas por el profesional",
                    "nextMilestone": "Reevaluación ficticia mañana",
                },
                "perioperative-complete",
            )
        self.assertEqual("POSTOPERATIVE", completed["phase"])
        self.assertEqual(2, completed["version"])
        with self.assertRaises(ConflictError):
            with self.database.transaction() as connection:
                update_perioperative_record(
                    connection,
                    self.user_a,
                    record["id"],
                    {"expectedVersion": 1, "nextMilestone": "Escritura obsoleta"},
                    "perioperative-stale",
                )

    def test_cancellation_requires_reason_and_records_do_not_cross_episodes_or_teams(self) -> None:
        with self.database.transaction() as connection:
            record = create_perioperative_record(
                connection,
                self.user_a,
                self.episode["id"],
                {"plannedProcedure": "Procedimiento ficticio cancelable"},
                "perioperative-create-cancel",
            )
        with self.assertRaises(ValueError):
            with self.database.transaction() as connection:
                update_perioperative_record(
                    connection,
                    self.user_a,
                    record["id"],
                    {"expectedVersion": 1, "status": "CANCELLED"},
                    "perioperative-cancel-without-reason",
                )
        with self.database.transaction() as connection:
            cancelled = update_perioperative_record(
                connection,
                self.user_a,
                record["id"],
                {"expectedVersion": 1, "status": "CANCELLED", "cancellationReason": "Motivo ficticio documentado"},
                "perioperative-cancel",
            )
            second_episode = create_episode(
                connection,
                self.user_a,
                {"displayAlias": "Caso perioperatorio ficticio B", "fictionalConfirmed": True},
                "perioperative-second-episode",
            )
        self.assertEqual("CANCELLED", cancelled["status"])
        with self.database.connect() as connection:
            second_bundle = get_perioperative_bundle(connection, self.user_a, second_episode["id"])
            foreign_bundle = get_perioperative_bundle(connection, self.user_b, self.episode["id"])
        self.assertEqual([], second_bundle["items"])
        self.assertIsNone(foreign_bundle)


if __name__ == "__main__":
    unittest.main()
