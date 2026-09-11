"""Traspaso: exportar un paciente e importarlo en otra instalación.

Lo que se comprueba es el viaje completo, no cada mitad por separado: se arma un paciente
con todo lo que un traspaso debe llevar, se exporta, se importa en un equipo distinto y se
compara lo que llegó contra lo que salió.
"""
import json
import sys
import tempfile
import unittest
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.bootstrap import bootstrap_individual_pilot
from wardos.clinical import create_lab_result, get_clinical_bundle
from wardos.composition import create_antimicrobial_course, create_hospital_treatment, get_composition_bundle
from wardos.database import Database
from wardos.indications import get_indication_sheet, save_indication_entry
from wardos.management import create_plan_entry, create_problem, create_task, get_management_bundle
from wardos.perioperative import create_perioperative_record, get_perioperative_bundle
from wardos.repository import create_episode, get_episode, list_episodes, update_episode
from wardos.security import SessionPrincipal
from wardos.transfer import SCHEMA_VERSION, import_episode


def principal_for(database: Database, email: str) -> SessionPrincipal:
    with database.connect() as connection:
        fila = connection.execute(
            """
            SELECT u.id AS user_id, u.email, u.display_name, 'traspaso-csrf' AS csrf_token,
                   ct.id AS team_id, ct.name AS team_name
            FROM users u JOIN team_memberships tm ON tm.user_id = u.id
            JOIN care_teams ct ON ct.id = tm.team_id WHERE u.email = ?
            """,
            (email,),
        ).fetchone()
    return SessionPrincipal(**dict(fila))


class TransferTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tempdir = tempfile.TemporaryDirectory()
        self.database = Database(Path(self.tempdir.name) / "traspaso.sqlite3")
        self.database.migrate(PROJECT_ROOT / "migrations")
        bootstrap_individual_pilot(
            self.database, email="entrega@example.test",
            display_name="Interno que entrega", password="entrega-ficticia-larga",
        )
        bootstrap_individual_pilot(
            self.database, email="recibe@example.test",
            display_name="Interno que recibe", password="recibe-ficticia-larga",
        )
        self.entrega = principal_for(self.database, "entrega@example.test")
        self.recibe = principal_for(self.database, "recibe@example.test")
        self.assertNotEqual(self.entrega.team_id, self.recibe.team_id)

    def tearDown(self) -> None:
        self.tempdir.cleanup()

    def armar_paciente(self) -> str:
        with self.database.transaction() as connection:
            episodio = create_episode(connection, self.entrega, {
                "displayAlias": "TRA-01", "ageYears": 58, "carePathway": "URGENT",
                "admissionDate": "2026-09-05", "reasonForAdmission": "Colecistitis aguda ficticia",
                "location": "Cirugía 412", "fictionalConfirmed": True,
            }, "tra-create")
            episodio = update_episode(connection, self.entrega, episodio["id"], {
                "expectedVersion": episodio["version"],
                "allergiesWithReactions": "Penicilina: exantema ficticio.",
                "medicalHistory": "Hipertensión arterial ficticia.",
                "attendingName": "Dra. Tratante Ficticia",
            }, "tra-admission")
            problema = create_problem(connection, self.entrega, episodio["id"], {
                "title": "Colecistitis aguda ficticia", "problemType": "PRIMARY",
            }, "tra-problem")
            create_plan_entry(connection, self.entrega, episodio["id"], {
                "problemId": problema["id"], "actionType": "TREATMENT",
                "text": "Mantener antimicrobiano y coordinar pabellón.",
            }, "tra-plan")
            create_task(connection, self.entrega, episodio["id"], {
                "title": "Confirmar hora de pabellón", "problemId": problema["id"],
                "ownerUserId": self.entrega.user_id, "priority": "HIGH",
                "priorityReason": "Riesgo ficticio visible", "dueAt": "2026-09-13T12:00:00+00:00",
            }, "tra-task")
            save_indication_entry(connection, self.entrega, episodio["id"], {
                "sectionCode": "ANTIBIOTICS", "text": "Ceftriaxona 1 g EV cada 24 h",
            }, "tra-ind-atb")
            save_indication_entry(connection, self.entrega, episodio["id"], {
                "sectionCode": "DIET", "text": "Régimen cero",
            }, "tra-ind-diet")
            create_lab_result(connection, self.entrega, episodio["id"], {
                "analyteId": "analyte-crp", "valueNumeric": 182, "unit": "mg/L",
                "sampleDatetime": "2026-09-11T07:00:00+00:00", "humanConfirmed": True,
            }, "tra-lab")
            create_hospital_treatment(connection, self.entrega, episodio["id"], {
                "name": "Ceftriaxona ficticia", "dose": "1 g", "route": "EV",
                "frequency": "cada 24 h", "treatmentKind": "MEDICATION",
            }, "tra-treatment")
            create_antimicrobial_course(connection, self.entrega, episodio["id"], {
                "agentName": "Ceftriaxona ficticia", "route": "EV",
                "startedAt": "2026-09-08T20:00:00+00:00",
            }, "tra-course")
            create_perioperative_record(connection, self.entrega, episodio["id"], {
                "plannedProcedure": "Colecistectomía ficticia", "urgency": "URGENT",
            }, "tra-procedure")
        return episodio["id"]

    def exportar(self, episode_id: str) -> dict:
        with self.database.connect() as connection:
            return {
                "schemaVersion": SCHEMA_VERSION,
                "exportedAt": "2026-09-11T12:00:00+00:00",
                "application": "Ronda 0.9",
                "dataPolicy": "Solo pacientes ficticios",
                "episode": get_episode(connection, self.entrega, episode_id),
                "management": get_management_bundle(connection, self.entrega, episode_id),
                "clinical": get_clinical_bundle(connection, self.entrega, episode_id),
                "composition": get_composition_bundle(connection, self.entrega, episode_id),
                "indications": get_indication_sheet(connection, self.entrega, episode_id),
                "perioperative": get_perioperative_bundle(connection, self.entrega, episode_id),
            }

    def test_a_patient_survives_the_round_trip_with_what_the_handoff_needs(self) -> None:
        origen = self.armar_paciente()
        paquete = self.exportar(origen)
        # El archivo viaja como JSON: si algo no es serializable, el traspaso no existe.
        paquete = json.loads(json.dumps(paquete, ensure_ascii=False))

        with self.database.transaction() as connection:
            resultado = import_episode(connection, self.recibe, paquete, "tra-import")

        destino = resultado["episode"]["id"]
        with self.database.connect() as connection:
            episodio = get_episode(connection, self.recibe, destino)
            gestion = get_management_bundle(connection, self.recibe, destino)
            clinico = get_clinical_bundle(connection, self.recibe, destino)
            indicaciones = get_indication_sheet(connection, self.recibe, destino)
            composicion = get_composition_bundle(connection, self.recibe, destino)
            perioperatorio = get_perioperative_bundle(connection, self.recibe, destino)

        self.assertEqual("TRA-01", episodio["display_alias"])
        self.assertEqual(58, episodio["age_years"])
        self.assertEqual("Cirugía 412", episodio["location"])
        self.assertEqual("Penicilina: exantema ficticio.", episodio["admission_profile"]["allergiesWithReactions"])
        self.assertEqual("Dra. Tratante Ficticia", episodio["admission_profile"]["attendingName"])
        self.assertEqual(1, len(gestion["problems"]))
        self.assertEqual(1, len(gestion["plans"]))
        self.assertEqual("Confirmar hora de pabellón", gestion["tasks"][0]["title"])
        self.assertEqual(2, len(indicaciones["entries"]))
        self.assertEqual(["DIET", "ANTIBIOTICS"], [e["section_code"] for e in indicaciones["entries"]])
        self.assertEqual(182, clinico["results"][0]["value_numeric"])
        self.assertEqual(1, len(composicion["hospitalTreatments"]))
        self.assertEqual(1, len(composicion["antimicrobialCourses"]))
        self.assertEqual(1, len(perioperatorio["items"]))

        # El resumen declara lo que trajo y nombra lo que no.
        self.assertEqual(1, resultado["imported"]["problemas"])
        self.assertEqual(2, resultado["imported"]["indicaciones"])
        self.assertTrue(any("SOAP" in nota for nota in resultado["notImported"]))

    def test_the_owner_does_not_travel_because_that_user_does_not_exist_here(self) -> None:
        """El pendiente llega sin responsable, que es verdad y es visible."""
        paquete = self.exportar(self.armar_paciente())
        with self.database.transaction() as connection:
            resultado = import_episode(connection, self.recibe, paquete, "tra-import-2")
        with self.database.connect() as connection:
            gestion = get_management_bundle(connection, self.recibe, resultado["episode"]["id"])
        self.assertIsNone(gestion["tasks"][0]["owner_user_id"])

    def test_importing_twice_creates_two_patients_and_never_merges(self) -> None:
        """Adivinar que dos archivos son «el mismo paciente» es una decisión clínica."""
        paquete = self.exportar(self.armar_paciente())
        with self.database.transaction() as connection:
            primero = import_episode(connection, self.recibe, paquete, "tra-import-a")
        with self.database.transaction() as connection:
            segundo = import_episode(connection, self.recibe, paquete, "tra-import-b")
        self.assertNotEqual(primero["episode"]["id"], segundo["episode"]["id"])
        with self.database.connect() as connection:
            censo = list_episodes(connection, self.recibe)
        self.assertEqual(2, len(censo))

    def test_a_file_that_does_not_declare_fictitious_data_is_refused(self) -> None:
        paquete = self.exportar(self.armar_paciente())
        paquete["dataPolicy"] = "Datos reales de pacientes"
        with self.database.transaction() as connection, self.assertRaises(ValueError) as fallo:
            import_episode(connection, self.recibe, paquete, "tra-import-real")
        self.assertIn("ficticios", str(fallo.exception))

    def test_an_unknown_schema_is_refused_instead_of_guessed(self) -> None:
        paquete = self.exportar(self.armar_paciente())
        paquete["schemaVersion"] = "ronda-export-99"
        with self.database.transaction() as connection, self.assertRaises(ValueError) as fallo:
            import_episode(connection, self.recibe, paquete, "tra-import-futuro")
        self.assertIn("no es una exportación", str(fallo.exception))

    def test_the_import_is_audited_with_what_it_brought(self) -> None:
        paquete = self.exportar(self.armar_paciente())
        with self.database.transaction() as connection:
            import_episode(connection, self.recibe, paquete, "tra-import-audit")
        with self.database.connect() as connection:
            evento = connection.execute(
                "SELECT after_json FROM audit_events WHERE action = 'EPISODE_IMPORTED' AND team_id = ?",
                (self.recibe.team_id,),
            ).fetchone()
        self.assertIsNotNone(evento)
        registrado = json.loads(evento["after_json"])
        self.assertEqual("TRA-01", registrado["alias"])
        self.assertEqual(1, registrado["problemas"])


if __name__ == "__main__":
    unittest.main()
