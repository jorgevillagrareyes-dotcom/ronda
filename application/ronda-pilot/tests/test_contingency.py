import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.bootstrap import bootstrap_individual_pilot
from wardos.contingency import complete_visit_preparation, get_contingency_bundle, render_round_sheet, start_visit_preparation
from wardos.database import Database
from wardos.indications import save_indication_entry
from wardos.management import create_plan_entry, create_problem, create_task
from wardos.perioperative import create_perioperative_record
from wardos.repository import create_episode, get_episode, update_episode
from wardos.security import SessionPrincipal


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

    def test_printed_sheet_styles_survive_the_security_policy(self) -> None:
        """La hoja se imprimía sin ningún formato y ninguna prueba de texto lo veía.

        La política declara style-src 'self': un <style> incrustado se bloquea en silencio
        y el documento sale como texto plano. El estilo tiene que venir de un archivo
        servido, así que aquí se comprueban las dos mitades: que la hoja lo enlace sin
        llevar estilo en línea, y que ese archivo exista con las reglas de papel.
        """
        with self.database.connect() as connection:
            document = render_round_sheet(connection, self.principal, self.episode["id"], version="0.9.0")
        self.assertIn('<link rel="stylesheet" href="/print.css">', document)
        self.assertNotIn("<style", document)
        self.assertNotIn("style=", document.split("<body", 1)[1])
        hoja = (PROJECT_ROOT / "public" / "print.css").read_text(encoding="utf-8")
        self.assertIn("@media print", hoja)
        self.assertIn("@page", hoja)
        self.assertIn("size: A4", hoja)
        for selector in (".patient-page", ".masthead", ".allergy--known", "table.lab", "ul.tasks"):
            self.assertIn(selector, hoja, msg=f"La hoja usa {selector} pero print.css no lo define")

    def test_every_printed_page_identifies_the_patient(self) -> None:
        """Las hojas se separan sobre la mesa: una página sin alias no se puede devolver."""
        with self.database.connect() as connection:
            document = render_round_sheet(connection, self.principal, self.episode["id"], version="0.9.0")
        # El navegador solo repite en cada página un thead y un tfoot de tabla.
        self.assertIn('<table class="sheet">', document)
        self.assertIn('<thead><tr><th>', document)
        self.assertIn('<tfoot><tr><td>', document)
        self.assertIn('class="masthead__alias">Paciente imprimible ficticio', document)
        hoja = (PROJECT_ROOT / "public" / "print.css").read_text(encoding="utf-8")
        self.assertIn("table.sheet > thead { display: table-header-group; }", hoja)
        self.assertIn("table.sheet > tfoot { display: table-footer-group; }", hoja)

    def test_printed_dates_are_readable_and_allergies_come_from_the_record(self) -> None:
        """Una marca ISO no es una fecha para quien lee en papel, y la alergia debe salir."""
        with self.database.transaction() as connection:
            episode = get_episode(connection, self.principal, self.episode["id"])
            update_episode(connection, self.principal, self.episode["id"], {
                "expectedVersion": episode["version"],
                "allergiesWithReactions": "Penicilina: exantema ficticio documentado.",
            }, "i6-allergy")
            create_task(connection, self.principal, self.episode["id"], {
                "title": "Pendiente ficticio con plazo", "ownerUserId": self.principal.user_id,
                "priority": "CRITICAL", "priorityReason": "Riesgo ficticio visible",
                "dueAt": "2026-08-15T06:00:00+00:00",
            }, "i6-task-due")
        with self.database.connect() as connection:
            document = render_round_sheet(connection, self.principal, self.episode["id"], version="0.9.0")
        self.assertIn("ALERGIA CONOCIDA", document)
        self.assertIn("Penicilina: exantema ficticio documentado.", document)
        self.assertIn("vence 15-08-2026 06:00", document)
        self.assertNotIn("2026-08-15T06:00", document)

    def test_printed_sheet_carries_indications_procedures_and_the_human_plan(self) -> None:
        """H4: la hoja debe ser el equivalente impreso de la visita, no una versión antigua.

        Desde el 11-09-2026 los medicamentos llegan al papel por la hoja de indicaciones,
        que es donde se escriben, y el antibiótico trae su día si se registró el inicio.
        """
        inicio = (datetime.now(timezone.utc).date() - timedelta(days=1)).isoformat()
        with self.database.transaction() as connection:
            save_indication_entry(
                connection, self.principal, self.episode["id"],
                {
                    "sectionCode": "ANTIBIOTICS",
                    "text": "Ceftriaxona ficticia 1 g EV cada 24 h",
                    "startedOn": inicio,
                },
                "i6-indication",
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
        self.assertIn("5 · Indicaciones y procedimientos", document)
        self.assertIn("6 · Acción", document)
        self.assertIn("Ceftriaxona ficticia 1 g EV cada 24 h", document)
        # El día sale de la fecha registrada, no del día en que se escribió la línea.
        self.assertIn("día 2", document)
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
