from pathlib import Path
import tempfile
import json
import sys
import unittest


PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.bootstrap import bootstrap_individual_pilot  # noqa: E402
from wardos.clinical import confirm_encounter, create_encounter, get_clinical_bundle, save_encounter_draft  # noqa: E402
from wardos.composition import get_composition_bundle  # noqa: E402
from wardos.contingency import get_contingency_bundle  # noqa: E402
from wardos.continuity import get_continuity_bundle  # noqa: E402
from wardos.database import Database  # noqa: E402
from wardos.evidence import evaluate_episode, get_evidence_bundle, set_library_enabled  # noqa: E402
from wardos.management import create_plan_entry, create_problem, get_management_bundle, transition_problem  # noqa: E402
from wardos.repository import create_episode  # noqa: E402
from wardos.security import SessionPrincipal  # noqa: E402


def principal_for(database: Database) -> SessionPrincipal:
    with database.connect() as connection:
        row = connection.execute(
            """
            SELECT u.id AS user_id, u.email, u.display_name, 'i7-csrf' AS csrf_token,
                   ct.id AS team_id, ct.name AS team_name
            FROM users u JOIN team_memberships tm ON tm.user_id = u.id
            JOIN care_teams ct ON ct.id = tm.team_id
            WHERE u.email = 'i7@example.test'
            """
        ).fetchone()
    return SessionPrincipal(**dict(row))


class SilentEvidenceI7Tests(unittest.TestCase):
    def setUp(self) -> None:
        self.tempdir = tempfile.TemporaryDirectory()
        self.database = Database(Path(self.tempdir.name) / "i7.sqlite3")
        self.database.migrate(PROJECT_ROOT / "migrations")
        bootstrap_individual_pilot(
            self.database,
            email="i7@example.test",
            display_name="Profesional ficticio I7",
            password="i7-fictitious-password",
        )
        self.principal = principal_for(self.database)
        with self.database.transaction() as connection:
            self.episode = create_episode(
                connection,
                self.principal,
                {"displayAlias": "Caso I7 enteramente ficticio", "fictionalConfirmed": True},
                "i7-create",
            )

    def tearDown(self) -> None:
        self.tempdir.cleanup()

    def enable_library(self) -> None:
        with self.database.transaction() as connection:
            setting = set_library_enabled(
                connection,
                self.principal,
                {"enabled": True, "expectedVersion": 0},
                "i7-enable",
            )
        self.assertTrue(setting["enabled"])

    def create_active_problem(self) -> dict:
        with self.database.transaction() as connection:
            problem = create_problem(
                connection,
                self.principal,
                self.episode["id"],
                {"title": "Apendicitis aguda ficticia", "problemType": "PRIMARY"},
                "i7-problem",
            )
            return transition_problem(
                connection,
                self.principal,
                problem["id"],
                {"expectedVersion": 1, "targetStatus": "ACTIVE", "changeReason": "Confirmación clínica ficticia"},
                "i7-problem-active",
            )

    def test_manager_and_all_i1_i6_bundles_work_with_library_disabled(self) -> None:
        with self.database.connect() as connection:
            evidence = get_evidence_bundle(connection, self.principal, self.episode["id"])
            management = get_management_bundle(connection, self.principal, self.episode["id"])
            clinical = get_clinical_bundle(connection, self.principal, self.episode["id"])
            composition = get_composition_bundle(connection, self.principal, self.episode["id"])
            continuity = get_continuity_bundle(connection, self.principal, self.episode["id"])
            contingency = get_contingency_bundle(connection, self.principal, self.episode["id"])
        self.assertFalse(evidence["setting"]["enabled"])
        self.assertEqual(self.episode["id"], management["episode"]["id"])
        self.assertEqual([], clinical["encounters"])
        self.assertIn("summary", composition)
        self.assertIn("activitySinceReview", continuity)
        self.assertIn("metrics", contingency)
        with self.database.transaction() as connection:
            result = evaluate_episode(connection, self.principal, self.episode["id"], "i7-disabled")
        self.assertEqual("LIBRARY_DISABLED", result["status"])
        self.assertIsNone(result["suggestion"])

    def test_vault_manifest_references_every_discovered_card_without_activating_incomplete_metadata(self) -> None:
        manifest = json.loads(
            (PROJECT_ROOT / "evidence" / "library-intake-manifest.json").read_text(encoding="utf-8")
        )
        self.assertEqual(manifest["cardCount"], len(manifest["cards"]))
        self.assertEqual(len(manifest["cards"]), len({item["vaultReference"] for item in manifest["cards"]}))
        self.assertTrue(all(len(item["contentSha256"]) == 64 for item in manifest["cards"]))
        self.assertTrue(all(
            item["cardVersion"] and item["cardRevisionDate"] and item["declaredState"]
            for item in manifest["cards"] if item["activationEligible"]
        ))
        active = [item for item in manifest["cards"] if item["applicationEntryId"]]
        self.assertEqual(1, len(active))
        self.assertEqual("0.3", active[0]["cardVersion"])
        self.assertEqual("2026-08-09", active[0]["cardRevisionDate"])

    def test_missing_essential_data_is_visible_and_withholds_recommendation(self) -> None:
        self.enable_library()
        self.create_active_problem()
        with self.database.transaction() as connection:
            result = evaluate_episode(connection, self.principal, self.episode["id"], "i7-withheld")
        self.assertEqual("WITHHELD_MISSING_DATA", result["status"])
        self.assertIsNone(result["suggestion"])
        self.assertIsNone(result["withheld"]["recommendation"])
        missing = {item["key"]: item for item in result["withheld"]["missingData"]}
        self.assertTrue(missing["confirmed_current_encounter"]["required"])
        self.assertTrue(missing["human_plan"]["required"])
        used = {item["key"] for item in result["withheld"]["usedData"]}
        self.assertIn("active_appendicitis_problem", used)
        with self.database.connect() as connection:
            stored = connection.execute(
                "SELECT status, recommendation_snapshot FROM clinical_suggestion_evaluations"
            ).fetchone()
        self.assertEqual("WITHHELD_MISSING_DATA", stored["status"])
        self.assertIsNone(stored["recommendation_snapshot"])

    def test_proposal_is_separate_traced_and_never_changes_human_plan_or_tasks(self) -> None:
        self.enable_library()
        problem = self.create_active_problem()
        with self.database.transaction() as connection:
            create_plan_entry(
                connection,
                self.principal,
                self.episode["id"],
                {
                    "problemId": problem["id"],
                    "text": "Plan ficticio escrito por el profesional para prueba I7",
                    "actionType": "MONITORING",
                },
                "i7-plan",
            )
            encounter = create_encounter(
                connection,
                self.principal,
                self.episode["id"],
                {
                    "encounterType": "DAILY",
                    "periodStart": "2026-08-10T08:00:00+00:00",
                    "periodEnd": "2026-08-10T09:00:00+00:00",
                },
                "i7-encounter",
            )
            encounter = save_encounter_draft(
                connection,
                self.principal,
                encounter["id"],
                {
                    "expectedVersion": encounter["version"],
                    "components": {
                        "SUBJECTIVE": {"state": "RECORDED", "content": {"text": "Evolución ficticia"}}
                    },
                },
                "i7-encounter-save",
            )
            confirm_encounter(
                connection,
                self.principal,
                encounter["id"],
                {"expectedVersion": encounter["version"]},
                "i7-encounter-confirm",
            )
        with self.database.connect() as connection:
            before = {
                "plans": connection.execute("SELECT COUNT(*) FROM human_plan_entries").fetchone()[0],
                "tasks": connection.execute("SELECT COUNT(*) FROM clinical_tasks").fetchone()[0],
            }
        with self.database.transaction() as connection:
            result = evaluate_episode(connection, self.principal, self.episode["id"], "i7-propose")
        with self.database.connect() as connection:
            after = {
                "plans": connection.execute("SELECT COUNT(*) FROM human_plan_entries").fetchone()[0],
                "tasks": connection.execute("SELECT COUNT(*) FROM clinical_tasks").fetchone()[0],
            }
        self.assertEqual(before, after)
        self.assertEqual("PROPOSED", result["status"])
        self.assertIsNotNone(result["suggestion"]["recommendation"])
        used = {item["key"] for item in result["suggestion"]["usedData"]}
        self.assertTrue({"active_appendicitis_problem", "confirmed_current_encounter", "human_plan"} <= used)
        optional_missing = {item["key"]: item for item in result["suggestion"]["missingData"]}
        self.assertFalse(optional_missing["reviewed_laboratory"]["required"])
        self.assertEqual("DRAFT", result["suggestion"]["source"]["committeeStatus"])
        self.assertEqual("0.3", result["suggestion"]["source"]["cardVersion"])


if __name__ == "__main__":
    unittest.main()
