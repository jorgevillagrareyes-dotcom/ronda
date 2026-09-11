import sys
import unittest
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.security import hash_password, token_digest, verify_password


class PasswordSecurityTests(unittest.TestCase):
    def test_password_round_trip_and_wrong_password(self) -> None:
        encoded = hash_password("correct-horse-battery")
        self.assertTrue(verify_password("correct-horse-battery", encoded))
        self.assertFalse(verify_password("incorrect-password", encoded))
        self.assertTrue(encoded.startswith("scrypt$"))

    def test_short_password_is_rejected(self) -> None:
        with self.assertRaisesRegex(ValueError, "12 caracteres"):
            hash_password("short")

    def test_production_code_never_checks_invariants_with_assert(self) -> None:
        """Python descarta los `assert` con -O y la comprobación desaparece justo donde importa.

        Eran 56 en el código de dominio, casi todos «acabo de escribir esta fila y la
        releo». Con `-O` el valor nulo seguía viaje y el error aparecía mucho más lejos,
        sin relación visible con su causa. Ahora fallan en el sitio con lo que faltaba.
        """
        raiz = Path(__file__).resolve().parents[1] / "src" / "wardos"
        con_assert = [
            f"{ruta.name}:{numero}"
            for ruta in sorted(raiz.glob("*.py"))
            for numero, linea in enumerate(ruta.read_text(encoding="utf-8").splitlines(), 1)
            if linea.strip().startswith("assert ")
        ]
        self.assertEqual([], con_assert, "El dominio no comprueba invariantes con assert")

    def test_an_idle_session_stops_resolving_without_losing_any_data(self) -> None:
        """Un equipo de sala queda desatendido entre paciente y paciente.

        La sesión inactiva deja de resolver, pero no se borra nada: el usuario vuelve a
        entrar y su trabajo sigue ahí. La actividad solo la marca una petición real.
        """
        import tempfile

        from wardos.bootstrap import bootstrap_individual_pilot
        from wardos.database import Database
        from wardos.security import create_session, resolve_session

        with tempfile.TemporaryDirectory() as carpeta:
            database = Database(Path(carpeta) / "inactividad.sqlite3")
            database.migrate(PROJECT_ROOT / "migrations")
            usuario = bootstrap_individual_pilot(
                database, email="inactiva@example.test", display_name="Profesional ficticio",
                password="contrasena-ficticia-larga",
            )
            with database.transaction() as connection:
                token, _csrf, _expira = create_session(
                    connection, user_id=usuario["user_id"], hours=12, user_agent="prueba",
                )
            with database.connect() as connection:
                self.assertIsNotNone(resolve_session(connection, token))
                # Con un límite de inactividad de cero minutos, la sesión ya está vencida.
                self.assertIsNone(resolve_session(connection, token, idle_minutes=0))
            # La sesión sigue existiendo: no se revocó ni se borró nada.
            with database.connect() as connection:
                viva = connection.execute(
                    "SELECT COUNT(*) FROM sessions WHERE revoked_at IS NULL"
                ).fetchone()[0]
            self.assertEqual(1, viva)

    def test_the_only_interpolated_table_name_is_restricted_to_a_whitelist(self) -> None:
        """Único sitio del proyecto donde se interpola un nombre de tabla en SQL.

        Hoy se llama con dos literales, pero la lista blanca deja la garantía en el código
        y no en la confianza de que nadie lo llame con algo calculado.
        """
        import sqlite3

        from wardos.clinical import CATALOG_TABLES, _catalog_item
        from wardos.security import SessionPrincipal

        self.assertEqual({"analyte_catalog", "device_type_catalog"}, set(CATALOG_TABLES))
        principal = SessionPrincipal(
            user_id="u", email="x@example.test", display_name="X",
            csrf_token="c", team_id="t", team_name="T",
        )
        with self.assertRaises(ValueError) as fallo:
            _catalog_item(sqlite3.connect(":memory:"), "users; DROP TABLE users", principal, "1")
        self.assertIn("no permitida", str(fallo.exception))

    def test_transaction_invariant_failure_is_loud_and_named(self) -> None:
        from wardos.repository import TransactionInvariantError, ensure_present

        self.assertEqual({"id": 1}, ensure_present({"id": 1}, "El episodio"))
        with self.assertRaises(TransactionInvariantError) as fallo:
            ensure_present(None, "El episodio")
        self.assertIn("El episodio", str(fallo.exception))

    def test_session_tokens_are_stored_as_digests(self) -> None:
        raw = "never-store-this-token"
        digest = token_digest(raw)
        self.assertNotEqual(raw, digest)
        self.assertEqual(64, len(digest))


if __name__ == "__main__":
    unittest.main()

