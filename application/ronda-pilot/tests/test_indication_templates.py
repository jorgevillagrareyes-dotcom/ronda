"""Indicaciones tipo por patología: material del equipo, aplicado solo a mano.

Jorge, primer día de uso: «indicaciones de base que sean el prototipo donde el clinico
debera modificar para ajustarlo a cada paciente».

Lo que estas pruebas fijan es la regla que las hace seguras: una plantilla la escribe una
persona para una patología, no para este paciente, así que **nunca** pisa una indicación ya
escrita, y siempre declara qué copió y qué dejó como estaba.
"""
import sys
import tempfile
import unittest
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.bootstrap import bootstrap_individual_pilot
from wardos.database import Database
from wardos.indications import (
    apply_indication_template,
    create_indication_template,
    delete_indication_template,
    get_indication_sheet,
    list_indication_templates,
    save_indication_entry,
    update_indication_template,
)
from wardos.repository import ConflictError, create_episode
from wardos.security import SessionPrincipal

COLECISTECTOMIA = {
    "name": "Colecistectomía laparoscópica",
    "notes": "Postoperatorio no complicado",
    "entries": {
        "REST": "Reposo relativo, levantar asistido a las 6 horas",
        "DIET": "Régimen cero 6 horas, luego líquido y progresar",
        "ANALGESIA": "Paracetamol 1 g EV cada 8 h fijo",
        "ANTIEMETICS": "Ondansetrón 4 mg EV cada 8 h condicional a náusea",
        "THROMBOPROPHYLAXIS": "Enoxaparina 40 mg SC cada 24 h",
    },
}


def principal_for(database: Database, email: str) -> SessionPrincipal:
    with database.connect() as connection:
        row = connection.execute(
            """
            SELECT u.id AS user_id, u.email, u.display_name, 'tpl-csrf' AS csrf_token,
                   ct.id AS team_id, ct.name AS team_name
            FROM users u JOIN team_memberships tm ON tm.user_id = u.id
            JOIN care_teams ct ON ct.id = tm.team_id WHERE u.email = ?
            """,
            (email,),
        ).fetchone()
    return SessionPrincipal(**dict(row))


class IndicationTemplateTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tempdir = tempfile.TemporaryDirectory()
        self.database = Database(Path(self.tempdir.name) / "plantillas.sqlite3")
        self.database.migrate(PROJECT_ROOT / "migrations")
        bootstrap_individual_pilot(
            self.database, email="tpl@example.test", display_name="Profesional ficticio",
            password="plantillas-ficticias",
        )
        self.principal = principal_for(self.database, "tpl@example.test")
        with self.database.transaction() as connection:
            self.episode = create_episode(
                connection, self.principal,
                {"displayAlias": "TPL-DEMO-1", "fictionalConfirmed": True},
                "tpl-create",
            )

    def tearDown(self) -> None:
        self.tempdir.cleanup()

    def crear(self, payload=None, request_id="tpl-1"):
        with self.database.transaction() as connection:
            return create_indication_template(
                connection, self.principal, payload or COLECISTECTOMIA, request_id,
            )

    def test_a_template_keeps_the_fixed_order_of_the_sheet(self) -> None:
        """La plantilla no inventa un orden propio: es la misma hoja, con menos filas."""
        self.crear()
        with self.database.connect() as connection:
            data = list_indication_templates(connection, self.principal)
        self.assertEqual(1, len(data["items"]))
        codigos = [entry["sectionCode"] for entry in data["items"][0]["entries"]]
        self.assertEqual(["REST", "DIET", "ANALGESIA", "ANTIEMETICS", "THROMBOPROPHYLAXIS"], codigos)
        self.assertTrue(data["contracts"]["neverOverwritesAWrittenIndication"])

    def test_applying_never_overwrites_an_indication_someone_already_wrote(self) -> None:
        """La regla que hace segura la plantilla, y la única que no se puede relajar."""
        template = self.crear()
        episode_id = self.episode["id"]
        with self.database.transaction() as connection:
            save_indication_entry(connection, self.principal, episode_id, {
                "sectionCode": "ANALGESIA", "text": "Morfina 2 mg EV cada 4 h por dolor severo",
            }, "tpl-escrita")
        with self.database.transaction() as connection:
            resultado = apply_indication_template(
                connection, self.principal, episode_id, {"templateId": template["id"]}, "tpl-aplicar",
            )
        self.assertIn("Analgesia", resultado["kept"])
        self.assertNotIn("Analgesia", resultado["applied"])
        self.assertEqual(
            ["Reposo", "Régimen", "Antieméticos", "Profilaxis tromboembólica"],
            resultado["applied"],
        )
        with self.database.connect() as connection:
            hoja = get_indication_sheet(connection, self.principal, episode_id)
        analgesia = next(item for item in hoja["entries"] if item["section_code"] == "ANALGESIA")
        self.assertEqual("Morfina 2 mg EV cada 4 h por dolor severo", analgesia["text"])
        self.assertEqual(5, hoja["writtenCount"])

    def test_applying_twice_changes_nothing_the_second_time(self) -> None:
        """La segunda vez todo está escrito, así que no queda nada por copiar."""
        template = self.crear()
        episode_id = self.episode["id"]
        with self.database.transaction() as connection:
            apply_indication_template(
                connection, self.principal, episode_id, {"templateId": template["id"]}, "tpl-1a",
            )
        with self.database.transaction() as connection:
            segunda = apply_indication_template(
                connection, self.principal, episode_id, {"templateId": template["id"]}, "tpl-2a",
            )
        self.assertEqual([], segunda["applied"])
        self.assertEqual(5, len(segunda["kept"]))

    def test_a_template_belongs_to_the_team_and_never_leaks(self) -> None:
        """El internado es rotativo: la plantilla es del equipo, pero solo de ese equipo."""
        bootstrap_individual_pilot(
            self.database, email="otro@example.test", display_name="Otro equipo ficticio",
            password="otro-equipo-ficticio",
        )
        otro = principal_for(self.database, "otro@example.test")
        self.crear()
        with self.database.connect() as connection:
            ajeno = list_indication_templates(connection, otro)
        self.assertEqual([], ajeno["items"])

    def test_editing_replaces_the_sections_and_moves_the_version(self) -> None:
        template = self.crear()
        with self.database.transaction() as connection:
            actualizado = update_indication_template(connection, self.principal, template["id"], {
                "name": "Colecistectomía laparoscópica",
                "entries": {"REST": "Reposo relativo", "DIET": "Régimen liviano"},
                "expectedVersion": template["version"],
            }, "tpl-editar")
        self.assertEqual(2, actualizado["version"])
        with self.database.connect() as connection:
            data = list_indication_templates(connection, self.principal)
        self.assertEqual(["REST", "DIET"], [e["sectionCode"] for e in data["items"][0]["entries"]])

    def test_a_stale_version_is_refused(self) -> None:
        template = self.crear()
        with self.database.transaction() as connection:
            update_indication_template(connection, self.principal, template["id"], {
                "name": "Colecistectomía laparoscópica", "entries": {"REST": "Reposo"},
                "expectedVersion": template["version"],
            }, "tpl-v2")
        with self.database.transaction() as connection, self.assertRaises(ConflictError):
            update_indication_template(connection, self.principal, template["id"], {
                "name": "Colecistectomía laparoscópica", "entries": {"REST": "Otra cosa"},
                "expectedVersion": template["version"],
            }, "tpl-v2-otra-vez")

    def test_empty_or_duplicated_templates_are_refused(self) -> None:
        self.crear()
        with self.database.transaction() as connection, self.assertRaises(ValueError):
            create_indication_template(connection, self.principal, {
                "name": "colecistectomía  LAPAROSCÓPICA", "entries": {"REST": "Reposo"},
            }, "tpl-duplicada")
        with self.database.transaction() as connection, self.assertRaises(ValueError):
            create_indication_template(connection, self.principal, {
                "name": "Sin nada", "entries": {},
            }, "tpl-vacia")
        with self.database.transaction() as connection, self.assertRaises(ValueError):
            create_indication_template(connection, self.principal, {
                "name": "Sección inventada", "entries": {"NO_EXISTE": "Algo"},
            }, "tpl-seccion-mala")

    def test_deleting_a_template_leaves_the_patients_untouched(self) -> None:
        """Borrar la plantilla no puede borrar lo que ya se escribió en una ficha."""
        template = self.crear()
        episode_id = self.episode["id"]
        with self.database.transaction() as connection:
            apply_indication_template(
                connection, self.principal, episode_id, {"templateId": template["id"]}, "tpl-aplicada",
            )
        with self.database.transaction() as connection:
            delete_indication_template(connection, self.principal, template["id"], "tpl-borrar")
        with self.database.connect() as connection:
            hoja = get_indication_sheet(connection, self.principal, episode_id)
            data = list_indication_templates(connection, self.principal)
        self.assertEqual(5, hoja["writtenCount"])
        self.assertEqual([], data["items"])


if __name__ == "__main__":
    unittest.main()
