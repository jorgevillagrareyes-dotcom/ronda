from datetime import datetime, timedelta, timezone
from pathlib import Path
import tempfile
import sys
import unittest


PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.bootstrap import bootstrap_individual_pilot  # noqa: E402
from wardos.composition import create_hospital_treatment  # noqa: E402
from wardos.contingency import complete_visit_preparation, get_contingency_bundle, render_round_sheet, start_visit_preparation  # noqa: E402
from wardos.database import Database  # noqa: E402
from wardos.management import create_plan_entry, create_problem, create_task  # noqa: E402
from wardos.perioperative import create_perioperative_record  # noqa: E402
from wardos.repository import create_episode  # noqa: E402
from wardos.security import SessionPrincipal  # noqa: E402


def principal_for(database: Database) -> SessionPrincipal:
    with database.connect() as connection:
        row = connection.execute(
            """
            SELECT u.id AS user_id, u.email, u.display_name, 'i6-csrf' AS csrf_token,
                   ct.id AS team_id, ct.name AS team_name
            FROM users u JOIN team_memberships tm ON tm.user_id=u.id
            JOIN care_teams ct ON ct.id=tm.team_id WHERE u.email='i6@example.test'
            """
        ).fetchone()
    return SessionPrincipal(**dict(row))


class ContingencyI6Tests(unittest.TestCase):
    def setUp(self) -> None:
        self.tempdir = tempfile.TemporaryDirectory()
        self.database = Database(Path(self.tempdir.name) / "i6.sqlite3")
        self.database.migrate(PROJECT_ROOT / "migrations")
        bootstrap_individual_pilot(
            self.database, email="i6@example.test", display_name="Profesional ficticio I6",
            password="i6-fictitious-password",
        )
        self.principal = principal_for(self.database)
        with self.database.transaction() as connection:
            self.episode = create_episode(
                connection, self.principal,
                {"displayAlias": "Paciente imprimible ficticio", "fictionalConfirmed": True},
                "i6-create",
            )

    def tearDown(self) -> None:
        self.tempdir.cleanup()

    def test_printable_sheet_has_timestamp_version_and_explicit_missing_values(self) -> None:
        with self.database.connect() as connection:
            document = render_round_sheet(connection, self.principal, self.episode["id"], version="0.7.0")
        self.assertIn("Paciente imprimible ficticio", document)
        self.assertIn("Exportado", document)
        self.assertIn("Ronda 0.7.0 · episodio v1", document)
        self.assertGreaterEqual(document.count("Sin registrar"), 8)
        self.assertIn("no es ficha clínica oficial", document.lower())
        self.assertIn("@media print", document)

    def test_printed_sheet_carries_treatment_procedures_and_the_human_plan(self) -> None:
        """H4: la hoja debe ser el equivalente impreso de la visita, no una versión antigua."""
        with self.database.transaction() as connection:
            create_hospital_treatment(
                connection, self.principal, self.episode["id"],
                {
                    "name": "Ceftriaxona ficticia", "dose": "1 g", "route": "EV",
                    "frequency": "cada 24 h", "treatmentKind": "MEDICATION",
                },
                "i6-treatment",
            )
            create_perioperative_record(
                connection, self.principal, self.episode["id"],
                {"plannedProcedure": "Colecistectomía ficticia", "urgency": "ELECTIVE"},
                "i6-procedure",
            )
            problem = create_problem(
                connection, self.principal, self.episode["id"],
                {"title": "Problema ficticio imprimible", "problemType": "PRIMARY"},
                "i6-problem",
            )
            create_plan_entry(
                connection, self.principal, self.episode["id"],
                {
                    "problemId": problem["id"], "actionType": "TREATMENT",
                    "text": "Plan profesional ficticio para la hoja impresa.",
                },
                "i6-plan",
            )
        with self.database.connect() as connection:
            document = render_round_sheet(connection, self.principal, self.episode["id"], version="0.9.0")
        self.assertIn("5 · Tratamiento y procedimientos", document)
        self.assertIn("6 · Acción", document)
        self.assertIn("Ceftriaxona ficticia", document)
        self.assertIn("Colecistectomía ficticia", document)
        self.assertIn("Plan escrito por el profesional", document)
        self.assertIn("Plan profesional ficticio para la hoja impresa.", document)
        # La hoja transcribe; no concluye ni mezcla sugerencias con el plan humano.
        self.assertIn("no mezcladas con el plan humano", document)
        self.assertIn("Ronda no concluye mejoría ni deterioro", document)

    def test_local_metrics_count_overdue_open_work_and_visit_preparation_time(self) -> None:
        overdue = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat(timespec="seconds")
        with self.database.transaction() as connection:
            create_task(
                connection, self.principal, self.episode["id"],
                {"title": "Pendiente ficticio olvidado", "ownerUserId": self.principal.user_id, "dueAt": overdue},
                "i6-overdue",
            )
            started = start_visit_preparation(connection, self.principal, self.episode["id"], "i6-start")
            completed = complete_visit_preparation(
                connection, self.principal, self.episode["id"],
                {"correlationId": started["correlationId"]}, "i6-complete",
            )
        self.assertGreaterEqual(completed["valueSeconds"], 0)
        with self.database.connect() as connection:
            bundle = get_contingency_bundle(connection, self.principal, self.episode["id"])
        self.assertEqual(1, bundle["metrics"]["forgottenOverdueOpenTasks"])
        self.assertEqual(1, bundle["metrics"]["teamVisitPreparationSamples"])
        self.assertIsNone(bundle["activeVisitPreparation"])


if __name__ == "__main__":
    unittest.main()
