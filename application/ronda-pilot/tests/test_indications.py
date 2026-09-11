from pathlib import Path
import sys
import tempfile
import unittest


PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.bootstrap import bootstrap_individual_pilot  # noqa: E402
from wardos.database import Database  # noqa: E402
from wardos.indications import (  # noqa: E402
    INDICATION_SECTIONS,
    get_indication_sheet,
    list_indication_revisions,
    save_indication_entry,
)
from wardos.repository import ConflictError, create_episode  # noqa: E402
from wardos.security import SessionPrincipal  # noqa: E402


def principal_for(database: Database) -> SessionPrincipal:
    with database.connect() as connection:
        row = connection.execute(
            """
            SELECT u.id AS user_id, u.email, u.display_name, 'ind-csrf' AS csrf_token,
                   ct.id AS team_id, ct.name AS team_name
            FROM users u JOIN team_memberships tm ON tm.user_id = u.id
            JOIN care_teams ct ON ct.id = tm.team_id WHERE u.email = 'ind@example.test'
            """
        ).fetchone()
    return SessionPrincipal(**dict(row))


class IndicationSheetTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tempdir = tempfile.TemporaryDirectory()
        self.database = Database(Path(self.tempdir.name) / "indicaciones.sqlite3")
        self.database.migrate(PROJECT_ROOT / "migrations")
        bootstrap_individual_pilot(
            self.database, email="ind@example.test", display_name="Profesional ficticio",
            password="indicaciones-ficticias",
        )
        self.principal = principal_for(self.database)
        with self.database.transaction() as connection:
            self.episode = create_episode(
                connection, self.principal,
                {"displayAlias": "IND-DEMO-1", "fictionalConfirmed": True},
                "ind-create",
            )

    def tearDown(self) -> None:
        self.tempdir.cleanup()

    def test_order_is_fixed_and_starts_with_the_order_jorge_dictates(self) -> None:
        """El orden es la decisión: no se reordena desde la interfaz ni desde los datos."""
        codigos = [code for code, _, _ in INDICATION_SECTIONS]
        self.assertEqual(
            ["REST", "DIET", "OXYGEN", "FLUIDS", "ANTIBIOTICS", "ANALGESIA", "CHRONIC",
             "THROMBOPROPHYLAXIS", "MONITORING", "STOCKINGS"],
            codigos[:10],
        )
        self.assertEqual("OTHER", codigos[-1])
        with self.database.connect() as connection:
            hoja = get_indication_sheet(connection, self.principal, self.episode["id"])
        self.assertEqual(codigos, [section["code"] for section in hoja["sections"]])
        self.assertEqual([], hoja["entries"])
        self.assertFalse(hoja["contracts"]["copiedFromPreviousDay"])

    def test_only_written_sections_appear_and_keep_the_fixed_order(self) -> None:
        with self.database.transaction() as connection:
            # Se escriben desordenadas a propósito.
            save_indication_entry(connection, self.principal, self.episode["id"], {
                "sectionCode": "ANTIBIOTICS", "text": "Piperacilina/tazobactam 4,5 g EV cada 8 h · día 3",
            }, "ind-atb")
            save_indication_entry(connection, self.principal, self.episode["id"], {
                "sectionCode": "REST", "text": "Reposo relativo, levantar asistido",
            }, "ind-rest")
            save_indication_entry(connection, self.principal, self.episode["id"], {
                "sectionCode": "DIET", "text": "Régimen líquido",
            }, "ind-diet")
        with self.database.connect() as connection:
            hoja = get_indication_sheet(connection, self.principal, self.episode["id"])
        self.assertEqual(["REST", "DIET", "ANTIBIOTICS"], [item["section_code"] for item in hoja["entries"]])
        self.assertEqual(3, hoja["writtenCount"])
        # Las catorce secciones siguen ofreciéndose para escribir; solo tres están escritas.
        self.assertEqual(len(INDICATION_SECTIONS), len(hoja["sections"]))

    def test_correcting_keeps_the_previous_text_and_refuses_a_stale_version(self) -> None:
        with self.database.transaction() as connection:
            primera = save_indication_entry(connection, self.principal, self.episode["id"], {
                "sectionCode": "FLUIDS", "text": "Suero fisiológico 1.000 mL cada 12 h",
            }, "ind-fluids")
        with self.database.transaction() as connection:
            segunda = save_indication_entry(connection, self.principal, self.episode["id"], {
                "sectionCode": "FLUIDS", "text": "Suero fisiológico 500 mL cada 12 h",
                "expectedVersion": primera["version"],
            }, "ind-fluids-2")
        self.assertEqual(2, segunda["version"])
        with self.database.connect() as connection:
            historial = list_indication_revisions(connection, self.principal, primera["id"])
        self.assertEqual(1, len(historial))
        self.assertEqual("Suero fisiológico 1.000 mL cada 12 h", historial[0]["text"])
        # Guardar con una versión vieja no pisa el cambio de otra sesión.
        with self.database.transaction() as connection:
            with self.assertRaises(ConflictError):
                save_indication_entry(connection, self.principal, self.episode["id"], {
                    "sectionCode": "FLUIDS", "text": "Ringer lactato",
                    "expectedVersion": 1,
                }, "ind-fluids-stale")

    def test_emptying_a_section_removes_it_and_leaves_the_previous_text_in_history(self) -> None:
        """Vaciar es una acción explícita; el texto anterior no desaparece del historial."""
        with self.database.transaction() as connection:
            entrada = save_indication_entry(connection, self.principal, self.episode["id"], {
                "sectionCode": "STOCKINGS", "text": "Medias antiembólicas mientras esté en cama",
            }, "ind-stockings")
        with self.database.transaction() as connection:
            borrada = save_indication_entry(connection, self.principal, self.episode["id"], {
                "sectionCode": "STOCKINGS", "text": "   ",
            }, "ind-stockings-clear")
        self.assertTrue(borrada["removed"])
        with self.database.connect() as connection:
            hoja = get_indication_sheet(connection, self.principal, self.episode["id"])
            historial = list_indication_revisions(connection, self.principal, entrada["id"])
        self.assertEqual([], hoja["entries"])
        self.assertEqual("Medias antiembólicas mientras esté en cama", historial[0]["text"])

    def test_another_team_can_neither_read_nor_write_this_sheet(self) -> None:
        """Aislamiento por equipo, igual que el resto de la ficha: ni leer ni escribir."""
        bootstrap_individual_pilot(
            self.database, email="otro@example.test", display_name="Profesional de otro equipo",
            password="otro-equipo-ficticio",
        )
        with self.database.connect() as connection:
            fila = connection.execute(
                """
                SELECT u.id AS user_id, u.email, u.display_name, 'otro-csrf' AS csrf_token,
                       ct.id AS team_id, ct.name AS team_name
                FROM users u JOIN team_memberships tm ON tm.user_id = u.id
                JOIN care_teams ct ON ct.id = tm.team_id WHERE u.email = 'otro@example.test'
                """
            ).fetchone()
        ajeno = SessionPrincipal(**dict(fila))
        self.assertNotEqual(self.principal.team_id, ajeno.team_id)
        with self.database.transaction() as connection:
            save_indication_entry(connection, self.principal, self.episode["id"], {
                "sectionCode": "DIET", "text": "Régimen cero",
            }, "ind-aislamiento")
        with self.database.connect() as connection:
            with self.assertRaises(LookupError):
                get_indication_sheet(connection, ajeno, self.episode["id"])
        with self.database.transaction() as connection:
            with self.assertRaises(LookupError):
                save_indication_entry(connection, ajeno, self.episode["id"], {
                    "sectionCode": "DIET", "text": "Régimen libre",
                }, "ind-aislamiento-escritura")
        # Lo del equipo dueño quedó intacto.
        with self.database.connect() as connection:
            hoja = get_indication_sheet(connection, self.principal, self.episode["id"])
        self.assertEqual("Régimen cero", hoja["entries"][0]["text"])

    def test_unknown_section_is_refused(self) -> None:
        with self.database.transaction() as connection:
            with self.assertRaises(ValueError):
                save_indication_entry(connection, self.principal, self.episode["id"], {
                    "sectionCode": "INVENTADA", "text": "Cualquier cosa",
                }, "ind-invalid")

    def test_the_sheet_belongs_to_one_episode_and_never_leaks_to_another(self) -> None:
        with self.database.transaction() as connection:
            otro = create_episode(
                connection, self.principal,
                {"displayAlias": "IND-DEMO-2", "fictionalConfirmed": True},
                "ind-create-2",
            )
            save_indication_entry(connection, self.principal, self.episode["id"], {
                "sectionCode": "DIET", "text": "Régimen cero",
            }, "ind-diet-1")
        with self.database.connect() as connection:
            segunda = get_indication_sheet(connection, self.principal, otro["id"])
        self.assertEqual([], segunda["entries"])


if __name__ == "__main__":
    unittest.main()
