from pathlib import Path
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
sys.path.insert(0, str(ROOT / "scripts"))
from reset_password import reset_local_password
from wardos.bootstrap import bootstrap_individual_pilot
from wardos.database import Database
from wardos.security import create_session, verify_password


class LocalRecoveryTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.db = Database(Path(self.temp.name) / "synthetic.sqlite3")
        self.db.migrate(ROOT / "migrations")
        for email in ("one@example.test", "two@example.test"):
            user = bootstrap_individual_pilot(self.db, email=email, display_name="Usuario ficticio",
                                              password="anterior-solo-ficticia")
            with self.db.transaction() as con:
                create_session(con, user_id=user["user_id"], hours=1, user_agent="synthetic")

    def snapshots(self):
        with self.db.connect() as con:
            names = [row[0] for row in con.execute("SELECT name FROM sqlite_master WHERE type='table'")]
            return {name: [tuple(row) for row in con.execute(f'SELECT * FROM "{name}"')]
                    for name in names if name not in {"users", "sessions", "audit_events"}}

    def test_resets_only_target_revokes_sessions_and_keeps_all_other_tables(self):
        before = self.snapshots()
        reset_local_password(self.db, " ONE@example.test ", "nueva-solo-ficticia")
        self.assertEqual(before, self.snapshots())
        with self.db.connect() as con:
            users = {row["email"]: row for row in con.execute("SELECT * FROM users")}
            self.assertTrue(verify_password("nueva-solo-ficticia", users["one@example.test"]["password_hash"]))
            self.assertFalse(verify_password("anterior-solo-ficticia", users["one@example.test"]["password_hash"]))
            self.assertTrue(verify_password("anterior-solo-ficticia", users["two@example.test"]["password_hash"]))
            sessions = {row["user_id"]: row for row in con.execute("SELECT * FROM sessions")}
            self.assertIsNotNone(sessions[users["one@example.test"]["id"]]["revoked_at"])
            self.assertIsNone(sessions[users["two@example.test"]["id"]]["revoked_at"])
            audit = str([tuple(row) for row in con.execute("SELECT * FROM audit_events WHERE action='LOCAL_PASSWORD_RESET'")])
            self.assertIn("LOCAL_PASSWORD_RESET", audit)
            self.assertNotIn("nueva-solo-ficticia", audit)
            self.assertNotIn("scrypt", audit)

    def test_invalid_password_and_missing_account_do_not_change_credentials(self):
        with self.db.connect() as con:
            before = [tuple(row) for row in con.execute("SELECT * FROM users")]
        for email, password in (("one@example.test", "corta"), ("missing@example.test", "nueva-solo-ficticia")):
            with self.assertRaises(ValueError):
                reset_local_password(self.db, email, password)
        with self.db.connect() as con:
            self.assertEqual(before, [tuple(row) for row in con.execute("SELECT * FROM users")])
            self.assertEqual(0, con.execute("SELECT COUNT(*) FROM sessions WHERE revoked_at IS NOT NULL").fetchone()[0])


if __name__ == "__main__":
    unittest.main()
