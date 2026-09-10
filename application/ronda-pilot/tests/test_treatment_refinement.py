from pathlib import Path
import tempfile
import sys
import unittest


PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.bootstrap import bootstrap_individual_pilot  # noqa: E402
from wardos.composition import (  # noqa: E402
    PossibleTreatmentDuplicateError,
    create_hospital_treatment,
    create_medication_reconciliation,
    find_possible_treatment_duplicates,
    get_composition_bundle,
    get_hospital_treatment_history,
    get_medication_reconciliation_history,
    resume_hospital_treatment,
    suspend_hospital_treatment,
    update_hospital_treatment,
    update_medication_reconciliation,
)
from wardos.database import Database  # noqa: E402
from wardos.repository import ConflictError, create_episode  # noqa: E402
from wardos.security import SessionPrincipal  # noqa: E402


def principal_for(database: Database, email: str) -> SessionPrincipal:
    with database.connect() as connection:
        row = connection.execute(
            """
            SELECT u.id AS user_id, u.email, u.display_name,
                   'treatment-refinement-csrf' AS csrf_token,
                   ct.id AS team_id, ct.name AS team_name
            FROM users u
            JOIN team_memberships tm ON tm.user_id = u.id AND tm.active = 1
            JOIN care_teams ct ON ct.id = tm.team_id
            WHERE u.email = ?
            """,
            (email,),
        ).fetchone()
    return SessionPrincipal(**dict(row))


class TreatmentRefinementDomainTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tempdir = tempfile.TemporaryDirectory()
        self.database = Database(Path(self.tempdir.name) / "treatment-refinement.sqlite3")
        self.database.migrate(PROJECT_ROOT / "migrations")
        bootstrap_individual_pilot(
            self.database,
            email="treatment-a@example.test",
            display_name="Profesional tratamiento ficticio A",
            password="treatment-a-password",
        )
        bootstrap_individual_pilot(
            self.database,
            email="treatment-b@example.test",
            display_name="Profesional tratamiento ficticio B",
            password="treatment-b-password",
        )
        self.user_a = principal_for(self.database, "treatment-a@example.test")
        self.user_b = principal_for(self.database, "treatment-b@example.test")
        with self.database.transaction() as connection:
            self.episode = create_episode(
                connection,
                self.user_a,
                {"displayAlias": "Caso tratamiento refinado ficticio", "fictionalConfirmed": True},
                "treatment-refinement-setup",
            )

    def tearDown(self) -> None:
        self.tempdir.cleanup()

    def treatment(self, **overrides):
        payload = {
            "name": "Analgesia ficticia",
            "dose": "1 unidad ficticia",
            "route": "intravenosa",
            "frequency": "cada 8 horas",
            "treatmentKind": "MEDICATION",
            "categoryCode": "ANALGESIA",
        }
        payload.update(overrides)
        with self.database.transaction() as connection:
            return create_hospital_treatment(
                connection, self.user_a, self.episode["id"], payload,
                "treatment-refinement-create",
            )

    def test_categories_are_explicit_compatible_and_versioned(self) -> None:
        treatment = self.treatment()
        self.assertEqual("MEDICATION", treatment["treatment_kind"])
        self.assertEqual("ANALGESIA", treatment["category_code"])
        with self.assertRaises(ValueError):
            self.treatment(
                name="Movilización ficticia",
                treatmentKind="NON_PHARMACOLOGICAL",
                categoryCode="ANALGESIA",
            )
        with self.database.transaction() as connection:
            updated = update_hospital_treatment(
                connection,
                self.user_a,
                treatment["id"],
                {
                    "expectedVersion": treatment["version"],
                    "treatmentKind": "NON_PHARMACOLOGICAL",
                    "categoryCode": "MOBILIZATION_REHABILITATION",
                    "name": "Movilización asistida ficticia",
                },
                "treatment-category-update",
            )
        self.assertEqual(2, updated["version"])
        self.assertEqual("NON_PHARMACOLOGICAL", updated["treatment_kind"])

    def test_reactivation_clears_current_end_but_preserves_closed_revision(self) -> None:
        treatment = self.treatment(startedAt="2026-08-10T09:00:00-04:00")
        with self.database.transaction() as connection:
            update_hospital_treatment(connection, self.user_a, treatment["id"], {
                "expectedVersion": 1, "status": "COMPLETED", "endedAt": "2026-08-15T09:00:00-04:00",
            }, "complete-synthetic")
            active = update_hospital_treatment(connection, self.user_a, treatment["id"], {
                "expectedVersion": 2, "status": "ACTIVE",
            }, "correct-synthetic-status")
            history = get_hospital_treatment_history(connection, self.user_a, treatment["id"])
        self.assertIsNone(active["ended_at"])
        self.assertEqual("2026-08-15T09:00:00-04:00", history["revisions"][1]["snapshot"]["ended_at"])

    def test_correcting_both_dates_validates_new_start_before_database_write(self) -> None:
        treatment = self.treatment(startedAt="2026-08-10T09:00:00-04:00")
        with self.assertRaisesRegex(ValueError, "término no puede preceder"):
            with self.database.transaction() as connection:
                update_hospital_treatment(connection, self.user_a, treatment["id"], {
                    "expectedVersion": 1, "status": "COMPLETED",
                    "startedAt": "2026-08-20T09:00:00-04:00", "endedAt": "2026-08-15T09:00:00-04:00",
                }, "invalid-date-correction")
        with self.database.connect() as connection:
            history = get_hospital_treatment_history(connection, self.user_a, treatment["id"])
        self.assertEqual(1, len(history["revisions"]))

    def test_other_team_cannot_read_or_mutate_treatment_and_reconciliation(self) -> None:
        treatment = self.treatment()
        with self.database.transaction() as connection:
            item = create_medication_reconciliation(connection, self.user_a, self.episode["id"], {
                "medicationName": "Habitual ficticio",
            }, "reconciliation-isolation")
        operations = [
            lambda c: get_hospital_treatment_history(c, self.user_b, treatment["id"]),
            lambda c: suspend_hospital_treatment(c, self.user_b, treatment["id"], {"expectedVersion": 1, "reason": "Ficticio"}, "isolation"),
            lambda c: get_medication_reconciliation_history(c, self.user_b, item["id"]),
            lambda c: update_medication_reconciliation(c, self.user_b, item["id"], {"expectedVersion": 1, "decision": "CONTINUED"}, "isolation"),
        ]
        for operation in operations:
            with self.subTest(operation=operation), self.assertRaises(LookupError):
                with self.database.transaction() as connection:
                    operation(connection)

    def test_reconciliation_is_itemized_versioned_and_never_creates_treatment(self) -> None:
        with self.database.transaction() as connection:
            item = create_medication_reconciliation(
                connection,
                self.user_a,
                self.episode["id"],
                {
                    "medicationName": "Medicamento habitual ficticio",
                    "homeDose": "dosis ficticia",
                    "decision": "PENDING_REVIEW",
                },
                "reconciliation-create",
            )
        self.assertEqual("PENDING_REVIEW", item["decision"])
        with self.assertRaises(ValueError):
            with self.database.transaction() as connection:
                update_medication_reconciliation(
                    connection,
                    self.user_a,
                    item["id"],
                    {"expectedVersion": 1, "decision": "STOPPED"},
                    "reconciliation-stop-without-reason",
                )
        with self.database.transaction() as connection:
            updated = update_medication_reconciliation(
                connection,
                self.user_a,
                item["id"],
                {
                    "expectedVersion": 1,
                    "decision": "TEMPORARILY_HELD",
                    "decisionReason": "Motivo ficticio escrito por el profesional",
                },
                "reconciliation-hold",
            )
        self.assertEqual(2, updated["version"])
        with self.database.connect() as connection:
            history = get_medication_reconciliation_history(connection, self.user_a, item["id"])
            treatment_count = connection.execute(
                "SELECT COUNT(*) FROM hospital_treatments WHERE episode_id = ?",
                (self.episode["id"],),
            ).fetchone()[0]
            bundle = get_composition_bundle(connection, self.user_a, self.episode["id"])
        self.assertEqual([2, 1], [revision["version"] for revision in history["revisions"]])
        self.assertEqual(0, treatment_count)
        self.assertEqual("TEMPORARILY_HELD", bundle["medicationReconciliations"][0]["decision"])
        self.assertFalse(bundle["treatmentContracts"]["reconciliationCreatesTreatmentAutomatically"])

    def test_temporary_suspension_and_resume_preserve_history_and_conflicts(self) -> None:
        treatment = self.treatment(name="Terapia suspendible ficticia")
        with self.database.transaction() as connection:
            paused = suspend_hospital_treatment(
                connection,
                self.user_a,
                treatment["id"],
                {
                    "expectedVersion": 1,
                    "reason": "Motivo temporal completamente ficticio",
                    "suspendedAt": "2026-08-28T10:00:00-04:00",
                    "plannedResumeAt": "2026-08-29T10:00:00-04:00",
                },
                "treatment-pause",
            )
        self.assertEqual("ACTIVE", paused["status"])
        self.assertEqual("TEMPORARILY_PAUSED", paused["effective_status"])
        self.assertEqual(2, paused["version"])
        with self.assertRaises(ValueError):
            with self.database.transaction() as connection:
                update_hospital_treatment(
                    connection, self.user_a, treatment["id"],
                    {"expectedVersion": 2, "status": "COMPLETED"},
                    "complete-paused-treatment",
                )
        with self.database.transaction() as connection:
            resumed = resume_hospital_treatment(
                connection,
                self.user_a,
                treatment["id"],
                {
                    "expectedVersion": 2,
                    "resumedAt": "2026-08-28T18:00:00-04:00",
                    "resumeNote": "Reanudación ficticia registrada",
                },
                "treatment-resume",
            )
        self.assertEqual("ACTIVE", resumed["effective_status"])
        self.assertEqual(3, resumed["version"])
        with self.assertRaises(ConflictError):
            with self.database.transaction() as connection:
                suspend_hospital_treatment(
                    connection, self.user_a, treatment["id"],
                    {"expectedVersion": 1, "reason": "Escritura obsoleta ficticia"},
                    "treatment-stale-pause",
                )
        with self.database.connect() as connection:
            history = get_hospital_treatment_history(connection, self.user_a, treatment["id"])
        self.assertEqual([3, 2, 1], [revision["version"] for revision in history["revisions"]])
        self.assertEqual(2, len(history["suspensionRevisions"]))

    def test_conditional_treatment_requires_human_condition_and_remains_explicit(self) -> None:
        with self.assertRaises(ValueError):
            self.treatment(name="Tratamiento condicional inválido", isConditional=True)
        conditional = self.treatment(
            name="Tratamiento condicional ficticio",
            isConditional=True,
            conditionText="Administrar solo si ocurre una condición ficticia documentada",
        )
        self.assertEqual(1, conditional["is_conditional"])
        self.assertIn("solo si", conditional["condition_text"])
        with self.database.connect() as connection:
            bundle = get_composition_bundle(connection, self.user_a, self.episode["id"])
        recorded = next(item for item in bundle["hospitalTreatments"] if item["id"] == conditional["id"])
        self.assertEqual(1, recorded["is_conditional"])
        self.assertFalse(bundle["treatmentContracts"]["deducedFromPlan"])

    def test_possible_duplicate_uses_exact_normalized_name_warns_and_can_be_acknowledged(self) -> None:
        original = self.treatment(name="Analgésico fictício")
        with self.database.connect() as connection:
            matches = find_possible_treatment_duplicates(
                connection, self.user_a, self.episode["id"], "analgesico-ficticio", "MEDICATION"
            )
        self.assertEqual([original["id"]], [item["id"] for item in matches])
        with self.assertRaises(PossibleTreatmentDuplicateError):
            self.treatment(name="ANALGESICO FICTICIO")
        acknowledged = self.treatment(
            name="ANALGESICO FICTICIO",
            duplicateAcknowledged=True,
        )
        self.assertNotEqual(original["id"], acknowledged["id"])
        different_kind = self.treatment(
            name="ANALGESICO FICTICIO",
            treatmentKind="NON_PHARMACOLOGICAL",
            categoryCode="OTHER_NON_PHARMACOLOGICAL",
        )
        self.assertEqual("NON_PHARMACOLOGICAL", different_kind["treatment_kind"])


if __name__ == "__main__":
    unittest.main()
