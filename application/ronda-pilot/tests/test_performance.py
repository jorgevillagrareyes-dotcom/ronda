"""Rendimiento con volumen, dentro de la suite.

El escenario grande vive en `scripts/performance_scenario.py` —30 pacientes y 6.000
resultados— y se ejecuta a mano. Esta prueba usa un volumen menor para que corra en cada
cambio: lo que vigila no es la cifra exacta, sino que las tres operaciones del día no se
degraden de golpe cuando alguien agregue una consulta sin índice.

Los umbrales son de percepción humana, no de máquina: por debajo de ellos la aplicación
se siente instantánea, y por encima se nota la espera.
"""
import sys
import tempfile
import unittest
from pathlib import Path
from time import perf_counter

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.bootstrap import bootstrap_individual_pilot
from wardos.clinical import create_lab_result
from wardos.composition import get_composition_bundle
from wardos.contingency import render_round_sheet
from wardos.database import Database
from wardos.indications import save_indication_entry
from wardos.repository import create_episode, list_episodes
from wardos.security import SessionPrincipal

PACIENTES = 10
RESULTADOS_POR_PACIENTE = 100
ANALITOS = ("analyte-crp", "analyte-hb", "analyte-wbc", "analyte-creatinine")
UNIDADES = {"analyte-crp": "mg/L", "analyte-hb": "g/dL", "analyte-wbc": "10^3/µL"}


class PerformanceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.tempdir = tempfile.TemporaryDirectory()
        cls.database = Database(Path(cls.tempdir.name) / "rendimiento.sqlite3")
        cls.database.migrate(PROJECT_ROOT / "migrations")
        bootstrap_individual_pilot(
            cls.database, email="rendimiento@example.test",
            display_name="Profesional ficticio de volumen", password="rendimiento-ficticio",
        )
        with cls.database.connect() as connection:
            fila = connection.execute(
                """
                SELECT u.id AS user_id, u.email, u.display_name, 'perf-csrf' AS csrf_token,
                       ct.id AS team_id, ct.name AS team_name
                FROM users u JOIN team_memberships tm ON tm.user_id = u.id
                JOIN care_teams ct ON ct.id = tm.team_id WHERE u.email = 'rendimiento@example.test'
                """
            ).fetchone()
        cls.principal = SessionPrincipal(**dict(fila))
        cls.episodios = []
        for indice in range(PACIENTES):
            with cls.database.transaction() as connection:
                episodio = create_episode(connection, cls.principal, {
                    "displayAlias": f"PERF-{indice:02d}", "ageYears": 40 + indice,
                    "carePathway": "URGENT", "admissionDate": "2026-08-08",
                    "reasonForAdmission": "Escenario sintético de volumen",
                    "fictionalConfirmed": True,
                }, f"perf-{indice}")
                for numero in range(RESULTADOS_POR_PACIENTE):
                    analito = ANALITOS[numero % len(ANALITOS)]
                    create_lab_result(connection, cls.principal, episodio["id"], {
                        "analyteId": analito, "valueNumeric": 40 + (numero % 30),
                        "unit": UNIDADES.get(analito, "mg/dL"),
                        "sampleDatetime": f"2026-08-{8 + (numero % 20):02d}T07:00:00+00:00",
                        "humanConfirmed": True,
                    }, f"perf-lab-{indice}-{numero}")
                save_indication_entry(connection, cls.principal, episodio["id"], {
                    "sectionCode": "ANTIBIOTICS", "text": "Antimicrobiano sintético cada 8 h",
                }, f"perf-ind-{indice}")
            cls.episodios.append(episodio["id"])

    @classmethod
    def tearDownClass(cls) -> None:
        cls.tempdir.cleanup()

    def medir(self, funcion):
        inicio = perf_counter()
        resultado = funcion()
        return resultado, perf_counter() - inicio

    def test_the_census_opens_instantly_with_a_full_ward(self) -> None:
        with self.database.connect() as connection:
            censo, segundos = self.medir(lambda: list_episodes(connection, self.principal))
        self.assertEqual(PACIENTES, len(censo))
        self.assertLess(segundos, 0.5, f"El censo tardó {segundos:.3f} s")

    def test_preparing_one_visit_stays_under_half_a_second(self) -> None:
        with self.database.connect() as connection:
            paquete, segundos = self.medir(
                lambda: get_composition_bundle(connection, self.principal, self.episodios[0])
            )
        self.assertIn("summary", paquete)
        self.assertLess(segundos, 0.5, f"La visita tardó {segundos:.3f} s")

    def test_printing_the_whole_ward_stays_under_three_seconds(self) -> None:
        with self.database.connect() as connection:
            hoja, segundos = self.medir(
                lambda: render_round_sheet(connection, self.principal, version="0.9.0")
            )
        self.assertIn("PERF-00", hoja)
        self.assertLess(segundos, 3.0, f"La impresión del censo tardó {segundos:.3f} s")

    def test_the_database_stays_consistent_under_volume(self) -> None:
        with self.database.connect() as connection:
            resultados = connection.execute("SELECT COUNT(*) FROM lab_results").fetchone()[0]
            integridad = connection.execute("PRAGMA integrity_check").fetchone()[0]
        self.assertEqual(PACIENTES * RESULTADOS_POR_PACIENTE, resultados)
        self.assertEqual("ok", integridad)


if __name__ == "__main__":
    unittest.main()
