from pathlib import Path
import json
import secrets
import tempfile
import sys
import unittest


PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.bootstrap import DEFAULT_CAPABILITIES, bootstrap_individual_pilot  # noqa: E402
from wardos.continuity import get_continuity_bundle, handoff_episode, mark_episode_reviewed  # noqa: E402
from wardos.database import Database  # noqa: E402
from wardos.management import create_task  # noqa: E402
from wardos.repository import ConflictError, create_episode, utc_iso  # noqa: E402
from wardos.security import SessionPrincipal  # noqa: E402


def principal_for(database: Database, email: str) -> SessionPrincipal:
    with database.connect() as connection:
        row = connection.execute(
            """
            SELECT u.id AS user_id, u.email, u.display_name,
                   'continuity-csrf' AS csrf_token,
                   ct.id AS team_id, ct.name AS team_name,
                   tm.capabilities_json
            FROM users u JOIN team_memberships tm ON tm.user_id = u.id
            JOIN care_teams ct ON ct.id = tm.team_id
            WHERE u.email = ?
            """,
            (email,),
        ).fetchone()
    item = dict(row)
    item.pop("capabilities_json")
    return SessionPrincipal(**item)


class ContinuityI5Tests(unittest.TestCase):
    def setUp(self) -> None:
        self.tempdir = tempfile.TemporaryDirectory()
        self.database = Database(Path(self.tempdir.name) / "continuity.sqlite3")
        self.database.migrate(PROJECT_ROOT / "migrations")
        bootstrap_individual_pilot(
            self.database,
            email="continuity-a@example.test",
            display_name="Profesional ficticio A",
            password="continuity-a-password",
        )
        self.user_a = principal_for(self.database, "continuity-a@example.test")
        now = utc_iso()
        self.user_b_id = secrets.token_hex(16)
        with self.database.transaction() as connection:
            connection.execute(
                "INSERT INTO users(id,email,display_name,password_hash,created_at,updated_at) VALUES (?,?,?,?,?,?)",
                (self.user_b_id, "continuity-b@example.test", "Profesional ficticio B", "not-used", now, now),
            )
            connection.execute(
                "INSERT INTO team_memberships(id,team_id,user_id,capabilities_json,created_at) VALUES (?,?,?,?,?)",
                (secrets.token_hex(16), self.user_a.team_id, self.user_b_id, json.dumps(DEFAULT_CAPABILITIES), now),
            )
            self.episode = create_episode(
                connection, self.user_a,
                {"displayAlias": "Paciente I5 ficticio", "fictionalConfirmed": True},
                "continuity-create",
            )

    def tearDown(self) -> None:
        self.tempdir.cleanup()

    def _create_task(self, connection, title: str = "Pendiente ficticio") -> dict:
        return create_task(
            connection, self.user_a, self.episode["id"],
            {"title": title, "priority": "ROUTINE", "ownerUserId": self.user_a.user_id},
            "continuity-task",
        )

    def test_activity_since_review_uses_event_boundary_and_does_not_hide_later_changes(self) -> None:
        with self.database.connect() as connection:
            initial = get_continuity_bundle(connection, self.user_a, self.episode["id"])
        self.assertGreater(len(initial["activitySinceReview"]), 0)
        with self.database.transaction() as connection:
            review = mark_episode_reviewed(
                connection, self.user_a, self.episode["id"],
                {"expectedVersion": 0, "lastSeenAuditEventId": initial["latestRelevantEventId"]},
                "continuity-review",
            )
        self.assertEqual(1, review["version"])
        with self.database.connect() as connection:
            after_review = get_continuity_bundle(connection, self.user_a, self.episode["id"])
        self.assertEqual([], after_review["activitySinceReview"])

        with self.database.transaction() as connection:
            self._create_task(connection, "Nueva tarea posterior a revisión")
        with self.database.connect() as connection:
            changed = get_continuity_bundle(connection, self.user_a, self.episode["id"])
        self.assertEqual(1, changed["counts"]["TASK"])
        self.assertTrue(changed["staleWarning"])
        self.assertIn("CLINICAL_TASK_CREATED", {item["action"] for item in changed["activitySinceReview"]})

    def test_handoff_audits_people_time_and_open_tasks_without_changing_clinical_content(self) -> None:
        with self.database.transaction() as connection:
            task = self._create_task(connection, "Coordinar control ficticio")
        with self.database.connect() as connection:
            before = {
                "problems": connection.execute("SELECT COUNT(*) FROM clinical_problems WHERE episode_id = ?", (self.episode["id"],)).fetchone()[0],
                "encounters": connection.execute("SELECT COUNT(*) FROM clinical_encounters WHERE episode_id = ?", (self.episode["id"],)).fetchone()[0],
                "labs": connection.execute("SELECT COUNT(*) FROM lab_results WHERE episode_id = ?", (self.episode["id"],)).fetchone()[0],
            }
        with self.database.transaction() as connection:
            handoff = handoff_episode(
                connection, self.user_a, self.episode["id"],
                {"expectedResponsibilityVersion": 1, "toUserId": self.user_b_id, "summary": "Continuar pendiente ficticio durante el siguiente turno."},
                "continuity-handoff",
            )
        self.assertEqual(self.user_a.user_id, handoff["fromUserId"])
        self.assertEqual(self.user_b_id, handoff["toUserId"])
        self.assertEqual(task["id"], handoff["openTasksSnapshot"][0]["id"])
        with self.database.connect() as connection:
            after = {
                "problems": connection.execute("SELECT COUNT(*) FROM clinical_problems WHERE episode_id = ?", (self.episode["id"],)).fetchone()[0],
                "encounters": connection.execute("SELECT COUNT(*) FROM clinical_encounters WHERE episode_id = ?", (self.episode["id"],)).fetchone()[0],
                "labs": connection.execute("SELECT COUNT(*) FROM lab_results WHERE episode_id = ?", (self.episode["id"],)).fetchone()[0],
            }
            event = connection.execute(
                "SELECT occurred_at, before_json, after_json, metadata_json FROM audit_events WHERE action = 'EPISODE_RESPONSIBILITY_HANDED_OFF'"
            ).fetchone()
        self.assertEqual(before, after)
        self.assertIsNotNone(event["occurred_at"])
        self.assertEqual(False, json.loads(event["metadata_json"])["clinicalDataChanged"])
        self.assertEqual(self.user_a.user_id, json.loads(event["before_json"])["responsibleUserId"])
        self.assertEqual(self.user_b_id, json.loads(event["after_json"])["toUserId"])

    def test_stale_responsibility_version_is_rejected_without_overwrite(self) -> None:
        with self.database.transaction() as connection:
            handoff_episode(
                connection, self.user_a, self.episode["id"],
                {"expectedResponsibilityVersion": 1, "toUserId": self.user_b_id, "summary": "Primer traspaso ficticio válido."},
                "continuity-handoff-1",
            )
        with self.assertRaises(ConflictError):
            with self.database.transaction() as connection:
                handoff_episode(
                    connection, self.user_a, self.episode["id"],
                    {"expectedResponsibilityVersion": 1, "toUserId": self.user_a.user_id, "summary": "Intento con versión obsoleta."},
                    "continuity-handoff-stale",
                )
        with self.database.connect() as connection:
            episode = connection.execute(
                "SELECT responsible_user_id, responsibility_version FROM hospital_episodes WHERE id = ?",
                (self.episode["id"],),
            ).fetchone()
        self.assertEqual(self.user_b_id, episode["responsible_user_id"])
        self.assertEqual(2, episode["responsibility_version"])


if __name__ == "__main__":
    unittest.main()
