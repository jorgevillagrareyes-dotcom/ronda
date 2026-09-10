from pathlib import Path
import tempfile
import sys
import unittest


PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.bootstrap import bootstrap_individual_pilot  # noqa: E402
from wardos.database import Database  # noqa: E402
from wardos.repository import (  # noqa: E402
    ConflictError,
    create_episode,
    get_episode,
    get_episode_history,
    list_activity,
    list_episodes,
    transition_episode,
    update_episode,
    update_priority,
)
from wardos.security import SessionPrincipal  # noqa: E402
from wardos.management import create_task  # noqa: E402


def principal_for(database: Database, email: str) -> SessionPrincipal:
    with database.connect() as connection:
        row = connection.execute(
            """
            SELECT
                u.id AS user_id, u.email, u.display_name,
                'test-csrf' AS csrf_token,
                ct.id AS team_id, ct.name AS team_name
            FROM users u
            JOIN team_memberships tm ON tm.user_id = u.id
            JOIN care_teams ct ON ct.id = tm.team_id
            WHERE u.email = ?
            """,
            (email,),
        ).fetchone()
    return SessionPrincipal(**dict(row))


class EpisodeIsolationTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tempdir = tempfile.TemporaryDirectory()
        self.database = Database(Path(self.tempdir.name) / "test.sqlite3")
        self.database.migrate(PROJECT_ROOT / "migrations")
        bootstrap_individual_pilot(
            self.database,
            email="a@example.test",
            display_name="Usuario A",
            password="password-for-user-a",
        )
        bootstrap_individual_pilot(
            self.database,
            email="b@example.test",
            display_name="Usuario B",
            password="password-for-user-b",
        )
        self.user_a = principal_for(self.database, "a@example.test")
        self.user_b = principal_for(self.database, "b@example.test")

    def tearDown(self) -> None:
        self.tempdir.cleanup()

    def create_for_a(self, alias: str, reason: str | None = None):
        with self.database.transaction() as connection:
            return create_episode(
                connection,
                self.user_a,
                {
                    "displayAlias": alias,
                    "ageYears": None,
                    "carePathway": "URGENT",
                    "admissionDate": None,
                    "reasonForAdmission": reason,
                    "location": None,
                    "fictionalConfirmed": True,
                },
                f"request-{alias}",
            )

    def test_episode_is_visible_only_inside_its_team(self) -> None:
        episode = self.create_for_a("Caso ficticio A")
        with self.database.connect() as connection:
            self.assertEqual(1, len(list_episodes(connection, self.user_a)))
            self.assertEqual([], list_episodes(connection, self.user_b))
            self.assertIsNone(get_episode(connection, self.user_b, episode["id"]))

    def test_new_patient_never_inherits_previous_clinical_fields(self) -> None:
        first = self.create_for_a("Caso previo", "Apendicitis ficticia")
        second = self.create_for_a("Caso nuevo")
        self.assertEqual("Apendicitis ficticia", first["reason_for_admission"])
        self.assertIsNone(second["reason_for_admission"])
        self.assertIsNone(second["location"])
        self.assertIsNone(second["admission_date"])
        self.assertIsNone(second["age_years"])
        self.assertNotEqual(first["patient_id"], second["patient_id"])
        second_states = {
            item["field_key"]: item["state"] for item in second["intake_items"]
        }
        for key in (
            "remote_history", "social_functional_context",
            "admission_vitals", "admission_stability",
        ):
            self.assertEqual("MISSING", second_states[key])

    def test_complete_admission_is_episode_stable_versioned_and_not_inherited(self) -> None:
        episode = self.create_for_a("Ingreso quirúrgico ficticio", "Dolor abdominal ficticio")
        with self.database.transaction() as connection:
            completed = update_episode(
                connection,
                self.user_a,
                episode["id"],
                {
                    "expectedVersion": episode["version"],
                    "presentIllnessHistory": "Cuadro ficticio de 24 horas de evolución.",
                    "prehospitalManagement": "Analgesia ficticia previa.",
                    "medicalHistory": "Antecedente médico ficticio controlado.",
                    "surgicalHistory": "Sin cirugías ficticias previas.",
                    "allergiesWithReactions": "Alergia ficticia con exantema.",
                    "regularMedications": "Medicamento ficticio 1 vez al día.",
                    "antithromboticTherapy": "Anticoagulante ficticio.",
                    "antithromboticLastDoseAt": "2026-08-10T20:30",
                    "tobaccoHistory": "No fuma en este caso ficticio.",
                    "livingSituation": "Vive en domicilio ficticio.",
                    "baselineFunction": "Autovalente en el caso ficticio.",
                    "supportNetwork": "Red familiar ficticia disponible.",
                    "admissionTemperatureC": 37.4,
                    "admissionHeartRateBpm": 92,
                    "admissionSystolicBp": 118,
                    "admissionDiastolicBp": 72,
                    "admissionRespiratoryRate": 18,
                    "admissionOxygenSaturationPct": 97,
                    "admissionOxygenSupport": "Aire ambiente.",
                    "admissionPhysicalExam": "Examen abdominal ficticio dirigido.",
                    "admissionHemodynamicStatus": "Estable en el caso ficticio.",
                    "admissionRespiratoryStatus": "Sin dificultad respiratoria ficticia.",
                    "admissionNeurologicStatus": "Vigil en el caso ficticio.",
                    "changeReason": "Completar anamnesis de ingreso ficticia",
                },
                "request-complete-admission",
            )
        self.assertEqual(2, completed["version"])
        self.assertEqual(37.4, completed["admission_temperature_c"])
        self.assertEqual(
            "Cuadro ficticio de 24 horas de evolución.",
            completed["admission_profile"]["presentIllnessHistory"],
        )
        states = {item["field_key"]: item["state"] for item in completed["intake_items"]}
        self.assertEqual("RECORDED", states["present_illness_history"])
        self.assertEqual("RECORDED", states["remote_history"])
        self.assertEqual("RECORDED", states["admission_vitals"])
        self.assertEqual("RECORDED", states["admission_stability"])

        with self.database.connect() as connection:
            history = get_episode_history(connection, self.user_a, episode["id"])
        self.assertEqual(
            "Examen abdominal ficticio dirigido.",
            history["revisions"][0]["snapshot"]["admissionProfile"]["admissionPhysicalExam"],
        )

        new_episode = self.create_for_a("Reingreso ficticio separado")
        self.assertTrue(
            all(value is None for value in new_episode["admission_profile"].values())
        )

    def test_admission_numbers_receive_only_broad_technical_validation(self) -> None:
        episode = self.create_for_a("Validación ficticia")
        with self.database.transaction() as connection:
            with self.assertRaisesRegex(ValueError, "saturación.*rango"):
                update_episode(
                    connection,
                    self.user_a,
                    episode["id"],
                    {
                        "expectedVersion": episode["version"],
                        "admissionOxygenSaturationPct": 120,
                        "changeReason": "Probar validación técnica",
                    },
                    "request-invalid-admission-value",
                )

    def test_creation_and_priority_are_audited_in_same_scope(self) -> None:
        self.create_for_a("Caso auditable")
        with self.database.connect() as connection:
            events = list_activity(connection, self.user_a)
            other_events = list_activity(connection, self.user_b)
        self.assertEqual("EPISODE_CREATED", events[0]["action"])
        self.assertEqual([], other_events)

    def test_real_patient_confirmation_is_mandatory(self) -> None:
        with self.database.transaction() as connection:
            with self.assertRaisesRegex(ValueError, "completamente ficticio"):
                create_episode(
                    connection,
                    self.user_a,
                    {
                        "displayAlias": "No permitido",
                        "carePathway": "ELECTIVE",
                        "fictionalConfirmed": False,
                    },
                    "request-denied",
                )

    def test_invalid_transition_is_rejected_by_domain(self) -> None:
        episode = self.create_for_a("Transición inválida")
        with self.database.transaction() as connection:
            with self.assertRaisesRegex(ValueError, "No se permite"):
                transition_episode(
                    connection,
                    self.user_a,
                    episode["id"],
                    {
                        "expectedVersion": episode["version"],
                        "targetStatus": "DISCHARGED",
                        "reason": "No corresponde desde borrador",
                    },
                    "request-invalid-transition",
                )
        with self.database.connect() as connection:
            current = get_episode(connection, self.user_a, episode["id"])
        self.assertEqual("DRAFT", current["status"])
        self.assertEqual(1, current["version"])

    def test_stale_episode_version_never_overwrites_newer_content(self) -> None:
        episode = self.create_for_a("Versión inicial")
        with self.database.transaction() as connection:
            updated = update_episode(
                connection,
                self.user_a,
                episode["id"],
                {
                    "expectedVersion": 1,
                    "displayAlias": "Versión vigente",
                    "changeReason": "Completar identificación ficticia",
                },
                "request-first-edit",
            )
        self.assertEqual(2, updated["version"])
        with self.database.transaction() as connection:
            with self.assertRaisesRegex(ConflictError, "versión"):
                update_episode(
                    connection,
                    self.user_a,
                    episode["id"],
                    {
                        "expectedVersion": 1,
                        "displayAlias": "Sobrescritura prohibida",
                        "changeReason": "Intento con copia antigua",
                    },
                    "request-stale-edit",
                )
        with self.database.connect() as connection:
            current = get_episode(connection, self.user_a, episode["id"])
        self.assertEqual("Versión vigente", current["display_alias"])
        self.assertEqual(2, current["version"])

    def test_other_team_cannot_mutate_episode_or_read_history(self) -> None:
        episode = self.create_for_a("Ámbito protegido")
        with self.database.transaction() as connection:
            with self.assertRaisesRegex(LookupError, "no encontrado"):
                update_episode(
                    connection,
                    self.user_b,
                    episode["id"],
                    {
                        "expectedVersion": 1,
                        "location": "Ubicación ajena",
                        "changeReason": "Mutación fuera de ámbito",
                    },
                    "request-cross-team-update",
                )
        with self.database.connect() as connection:
            with self.assertRaisesRegex(LookupError, "no encontrado"):
                get_episode_history(connection, self.user_b, episode["id"])

    def test_transfer_preserves_open_work_and_complete_history(self) -> None:
        episode = self.create_for_a("Traslado con pendiente")
        with self.database.transaction() as connection:
            active = transition_episode(
                connection,
                self.user_a,
                episode["id"],
                {
                    "expectedVersion": 1,
                    "targetStatus": "ACTIVE",
                    "reason": "Ingreso mínimo revisado por el usuario",
                },
                "request-activate",
            )
            task = create_task(
                connection,
                self.user_a,
                episode["id"],
                {
                    "title": "Revisar resultado ficticio",
                    "ownerUserId": self.user_a.user_id,
                    "priority": "ROUTINE",
                },
                "request-create-task-for-transfer",
            )
        with self.database.transaction() as connection:
            transferred = transition_episode(
                connection,
                self.user_a,
                episode["id"],
                {
                    "expectedVersion": active["version"],
                    "targetStatus": "TRANSFER",
                    "reason": "Traslado ficticio a otra unidad",
                    "workReconciliation": {
                        "summary": "Continuidad ficticia reconciliada tarea por tarea",
                        "items": [
                            {
                                "taskId": task["id"],
                                "action": "RETAINED_WITH_OWNER",
                                "note": "El mismo usuario conserva seguimiento del pendiente ficticio",
                            }
                        ],
                    },
                },
                "request-transfer",
            )
        with self.database.connect() as connection:
            task_count = connection.execute(
                "SELECT COUNT(*) FROM clinical_tasks WHERE id = ?",
                (task["id"],),
            ).fetchone()[0]
            history = get_episode_history(connection, self.user_a, episode["id"])
        self.assertEqual("TRANSFER", transferred["status"])
        self.assertEqual(1, task_count)
        self.assertEqual(3, len(history["revisions"]))
        self.assertEqual(3, len(history["transitions"]))
        self.assertEqual(1, history["transitions"][0]["open_work_count"])
        self.assertEqual(1, len(history["transitions"][0]["task_reconciliations"]))

    def test_explicit_unknown_state_is_not_converted_to_normal(self) -> None:
        episode = self.create_for_a("Ingreso progresivo")
        with self.database.transaction() as connection:
            updated = update_episode(
                connection,
                self.user_a,
                episode["id"],
                {
                    "expectedVersion": 1,
                    "ageYears": None,
                    "absenceStates": {"age_years": "UNKNOWN"},
                    "changeReason": "Edad ficticia declarada desconocida",
                },
                "request-unknown-age",
            )
        age_item = next(
            item for item in updated["intake_items"] if item["field_key"] == "age_years"
        )
        self.assertEqual("UNKNOWN", age_item["state"])
        self.assertIsNone(updated["age_years"])

    def test_census_search_filters_and_priority_version_conflict(self) -> None:
        target = self.create_for_a("Caso buscable", "Colecistitis ficticia")
        self.create_for_a("Caso diferente", "Hernia ficticia")
        with self.database.transaction() as connection:
            prioritized = update_priority(
                connection,
                self.user_a,
                target["id"],
                {
                    "expectedPriorityVersion": 0,
                    "priority": "HIGH",
                    "reason": "Evaluación temprana del caso ficticio",
                },
                "request-priority",
            )
        self.assertEqual(1, prioritized["priority_version"])
        self.assertIsNone(prioritized["priority_reason"])
        with self.database.connect() as connection:
            filtered = list_episodes(
                connection, self.user_a, query="colecistitis", priority="HIGH"
            )
        self.assertEqual([target["id"]], [item["id"] for item in filtered])
        with self.database.transaction() as connection:
            with self.assertRaises(ConflictError):
                update_priority(
                    connection,
                    self.user_a,
                    target["id"],
                    {
                        "expectedPriorityVersion": 0,
                        "priority": "LOW",
                        "reason": None,
                    },
                    "request-stale-priority",
                )

    def test_round_priority_uses_three_levels_one_step_and_explicit_sorting(self) -> None:
        low = self.create_for_a("A caso baja")
        high = self.create_for_a("C caso alta")
        medium = self.create_for_a("B caso media")
        with self.database.transaction() as connection:
            low = update_priority(
                connection, self.user_a, low["id"],
                {"expectedPriorityVersion": 0, "priority": "LOW"},
                "priority-low",
            )
            high = update_priority(
                connection, self.user_a, high["id"],
                {"expectedPriorityVersion": 0, "priority": "HIGH"},
                "priority-high-without-reason",
            )
            medium = update_priority(
                connection, self.user_a, medium["id"],
                {"expectedPriorityVersion": 0, "priority": "MEDIUM"},
                "priority-medium",
            )
        self.assertIsNone(high["priority_reason"])
        with self.database.connect() as connection:
            by_priority = list_episodes(connection, self.user_a)
            by_name = list_episodes(connection, self.user_a, sort="NAME")
        self.assertEqual(
            [high["id"], medium["id"], low["id"]],
            [item["id"] for item in by_priority],
        )
        self.assertEqual(
            [low["id"], medium["id"], high["id"]],
            [item["id"] for item in by_name],
        )


if __name__ == "__main__":
    unittest.main()
