from pathlib import Path
import json
import tempfile
import sys
import unittest


PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.bootstrap import bootstrap_individual_pilot  # noqa: E402
from wardos.clinical import (  # noqa: E402
    confirm_encounter,
    create_encounter,
    create_lab_result,
    save_encounter_draft,
)
from wardos.composition import (  # noqa: E402
    compose_evolution_draft,
    copy_evolution,
    correct_evolution,
    create_antimicrobial_course,
    create_imaging_record,
    correct_imaging_record,
    get_composition_bundle,
    get_evolution_history,
    get_imaging_history,
    register_evolution_internal,
    save_evolution_edit_buffer,
    save_imaging_capture_draft,
    save_evolution_draft,
    suspend_hospital_treatment,
    transition_imaging_record,
    update_antimicrobial_course,
    create_hospital_treatment,
    update_hospital_treatment,
)
from wardos.database import Database  # noqa: E402
from wardos.management import create_plan_entry, create_problem, create_task  # noqa: E402
from wardos.repository import ConflictError, create_episode  # noqa: E402
from wardos.security import SessionPrincipal  # noqa: E402
from wardos.perioperative import create_perioperative_record, update_perioperative_record  # noqa: E402


def principal_for(database: Database, email: str) -> SessionPrincipal:
    with database.connect() as connection:
        row = connection.execute(
            """
            SELECT u.id AS user_id, u.email, u.display_name,
                   'composition-csrf' AS csrf_token,
                   ct.id AS team_id, ct.name AS team_name,
                   tm.capabilities_json
            FROM users u
            JOIN team_memberships tm ON tm.user_id = u.id AND tm.active = 1
            JOIN care_teams ct ON ct.id = tm.team_id
            WHERE u.email = ?
            """,
            (email,),
        ).fetchone()
    item = dict(row)
    item.pop("capabilities_json")
    return SessionPrincipal(**item)


class CompositionI4Tests(unittest.TestCase):
    def setUp(self) -> None:
        self.tempdir = tempfile.TemporaryDirectory()
        self.database = Database(Path(self.tempdir.name) / "composition.sqlite3")
        self.database.migrate(PROJECT_ROOT / "migrations")
        bootstrap_individual_pilot(
            self.database,
            email="composition-a@example.test",
            display_name="Profesional ficticio A",
            password="composition-a-password",
        )
        bootstrap_individual_pilot(
            self.database,
            email="composition-b@example.test",
            display_name="Profesional ficticio B",
            password="composition-b-password",
        )
        self.user_a = principal_for(self.database, "composition-a@example.test")
        self.user_b = principal_for(self.database, "composition-b@example.test")
        with self.database.transaction() as connection:
            self.episode = create_episode(
                connection,
                self.user_a,
                {
                    "displayAlias": "Caso I4 ficticio",
                    "ageYears": 52,
                    "carePathway": "URGENT",
                    "reasonForAdmission": "Patología quirúrgica ficticia",
                    "admissionDate": "2026-08-08",
                    "fictionalConfirmed": True,
                },
                "i4-setup",
            )

    def tearDown(self) -> None:
        self.tempdir.cleanup()

    def confirmed_encounter(self, *, physical: bool = True):
        with self.database.transaction() as connection:
            encounter = create_encounter(
                connection,
                self.user_a,
                self.episode["id"],
                {
                    "encounterType": "DAILY",
                    "periodStart": "2026-08-10T08:00:00-04:00",
                    "periodEnd": "2026-08-10T10:00:00-04:00",
                },
                "i4-encounter-create",
            )
            components = {
                "SUBJECTIVE": {
                    "state": "RECORDED",
                    "content": {"narrative": {"state": "RECORDED", "value": "Paciente ficticio refiere dolor controlado."}},
                },
                "VITAL_SIGNS": {
                    "state": "RECORDED",
                    "content": {"items": {"heartRate": {"state": "RECORDED", "value": 82, "unit": "lpm"}}},
                },
                "PHYSICAL_EXAM": {
                    "state": "RECORDED" if physical else "NOT_EVALUATED",
                    "content": {"systems": {"abdominal": {"state": "RECORDED", "value": "Abdomen ficticio blando"}}} if physical else {"systems": {"abdominal": {"state": "NOT_EVALUATED", "value": None}}},
                },
            }
            saved = save_encounter_draft(
                connection, self.user_a, encounter["id"],
                {"expectedVersion": 1, "components": components}, "i4-encounter-save",
            )
            return confirm_encounter(
                connection, self.user_a, encounter["id"],
                {"expectedVersion": saved["version"]}, "i4-encounter-confirm",
            )

    def reviewed_draft(self, connection, draft):
        edited = {
            key: draft["content"]["sections"][key]["editedText"]
            for key in ("S", "O", "A", "P")
        }
        return save_evolution_draft(
            connection,
            self.user_a,
            draft["id"],
            {"expectedVersion": draft["version"], "editedTexts": edited},
            "review-all-soap-sections",
        )

    def test_five_block_summary_keeps_antibiotics_missing_until_a_course_exists(self) -> None:
        with self.database.connect() as connection:
            initial = get_composition_bundle(connection, self.user_a, self.episode["id"])
        identification = initial["summary"]["identificationAndTime"]
        self.assertEqual("MISSING", identification["antibioticDaysState"])
        self.assertEqual([], identification["antimicrobialCourses"])

        with self.database.transaction() as connection:
            course = create_antimicrobial_course(
                connection, self.user_a, self.episode["id"],
                {"agentName": "Antimicrobiano ficticio", "startedAt": "2026-08-08T08:00:00-04:00", "route": "IV", "indication": "Indicación ficticia"},
                "course-create",
            )
            update_antimicrobial_course(
                connection, self.user_a, course["id"],
                {"expectedVersion": 1, "status": "COMPLETED", "endedAt": "2026-08-10T08:00:00-04:00", "changeReason": "Curso ficticio completado"},
                "course-complete",
            )
        with self.database.connect() as connection:
            bundle = get_composition_bundle(connection, self.user_a, self.episode["id"])
        identification = bundle["summary"]["identificationAndTime"]
        self.assertEqual("RECORDED", identification["antibioticDaysState"])
        self.assertEqual(3, identification["antimicrobialCourses"][0]["dayCount"])
        self.assertEqual("IV", identification["antimicrobialCourses"][0]["route"])
        self.assertEqual("Indicación ficticia", identification["antimicrobialCourses"][0]["indication"])

    def test_composer_rejects_unconfirmed_encounter_and_uses_registered_labs_without_second_review(self) -> None:
        with self.database.transaction() as connection:
            draft_encounter = create_encounter(
                connection, self.user_a, self.episode["id"],
                {"encounterType": "DAILY", "periodStart": "2026-08-10T11:00:00-04:00", "periodEnd": "2026-08-10T12:00:00-04:00"},
                "draft-only",
            )
            with self.assertRaisesRegex(ValueError, "confirmado"):
                compose_evolution_draft(
                    connection, self.user_a, self.episode["id"],
                    {"encounterId": draft_encounter["id"], "format": "COMPLETE"}, "compose-forbidden",
                )
        encounter = self.confirmed_encounter(physical=False)
        with self.database.transaction() as connection:
            lab = create_lab_result(
                connection, self.user_a, self.episode["id"],
                {"analyteId": "analyte-crp", "valueNumeric": 88, "unit": "mg/L", "humanConfirmed": True},
                "available-lab",
            )
            draft = compose_evolution_draft(
                connection, self.user_a, self.episode["id"],
                {"encounterId": encounter["id"], "format": "COMPLETE"}, "compose-with-available",
            )
        objective = draft["content"]["sections"]["O"]["editedText"]
        self.assertIn("Proteína C reactiva", objective)
        self.assertFalse(any(item["code"] == "REGISTERED_LABS_MISSING" for item in draft["warnings"]))
        self.assertTrue(any(item["code"] == "PHYSICAL_EXAM_MISSING" for item in draft["warnings"]))
        self.assertEqual("REVIEWED", lab["status"])

    def test_each_generated_sentence_has_sources_and_user_edit_persists(self) -> None:
        encounter = self.confirmed_encounter()
        with self.database.transaction() as connection:
            problem = create_problem(
                connection, self.user_a, self.episode["id"],
                {"title": "Problema ficticio", "problemType": "PRIMARY", "currentSummary": "Evaluación humana ficticia"},
                "problem-create",
            )
            create_plan_entry(
                connection, self.user_a, self.episode["id"],
                {"problemId": problem["id"], "text": "Plan humano ficticio", "actionType": "MONITORING"},
                "plan-create",
            )
            lab = create_lab_result(
                connection, self.user_a, self.episode["id"],
                {"analyteId": "analyte-crp", "valueNumeric": 70, "unit": "mg/L", "humanConfirmed": True},
                "lab-create",
            )
            draft = compose_evolution_draft(
                connection, self.user_a, self.episode["id"],
                {"encounterId": encounter["id"], "format": "COMPLETE"}, "compose-complete",
            )
            for section in draft["content"]["sections"].values():
                for sentence in section["generatedSentences"]:
                    self.assertTrue(sentence["sourceRefs"])
                    self.assertEqual("CONFIRMED_DATA", sentence["origin"])
            saved = save_evolution_draft(
                connection, self.user_a, draft["id"],
                {"expectedVersion": 1, "editedTexts": {"A": "Análisis editado por profesional ficticio."}},
                "save-edited",
            )
        self.assertEqual("Análisis editado por profesional ficticio.", saved["content"]["sections"]["A"]["editedText"])
        with self.database.connect() as connection:
            reopened = get_composition_bundle(connection, self.user_a, self.episode["id"])
        persisted = next(item for item in reopened["evolutionDrafts"] if item["id"] == draft["id"])
        self.assertEqual(2, persisted["version"])
        self.assertEqual("REVIEWED", lab["status"])

    def test_perioperative_record_is_visible_in_visit_and_soap_without_generating_advice(self) -> None:
        encounter = self.confirmed_encounter()
        with self.database.transaction() as connection:
            record = create_perioperative_record(
                connection,
                self.user_a,
                self.episode["id"],
                {
                    "plannedProcedure": "Procedimiento digestivo ficticio",
                    "indication": "Indicación quirúrgica escrita por el profesional",
                },
                "perioperative-composition-create",
            )
            completed = update_perioperative_record(
                connection,
                self.user_a,
                record["id"],
                {
                    "expectedVersion": record["version"],
                    "status": "COMPLETED",
                    "actualProcedure": "Procedimiento digestivo ficticio realizado",
                    "performedAt": "2026-08-10T12:00:00-04:00",
                    "operativeFindings": "Hallazgo operatorio ficticio registrado",
                    "intraoperativeEvents": "Sin eventos informados por el profesional",
                    "estimatedBloodLossMl": 50,
                    "drains": "Drenaje ficticio registrado",
                    "postoperativeDestination": "Sala ficticia",
                    "postoperativeInstructions": "Indicaciones posoperatorias humanas ficticias",
                    "nextMilestone": "Reevaluación ficticia al día siguiente",
                },
                "perioperative-composition-complete",
            )
            draft = compose_evolution_draft(
                connection,
                self.user_a,
                self.episode["id"],
                {"encounterId": encounter["id"], "format": "COMPLETE"},
                "perioperative-compose-soap",
            )
        objective = draft["content"]["sections"]["O"]["editedText"]
        plan = draft["content"]["sections"]["P"]["editedText"]
        self.assertIn("Procedimiento digestivo ficticio realizado", objective)
        self.assertIn("Hallazgo operatorio ficticio registrado", objective)
        self.assertIn("50 ml", objective)
        self.assertIn("Indicaciones posoperatorias humanas ficticias", plan)
        self.assertIn("Reevaluación ficticia al día siguiente", plan)
        source_types = {
            ref["entityType"]
            for section in draft["content"]["sections"].values()
            for sentence in section["generatedSentences"]
            for ref in sentence["sourceRefs"]
        }
        self.assertIn("PerioperativeRecord", source_types)
        with self.database.connect() as connection:
            bundle = get_composition_bundle(connection, self.user_a, self.episode["id"])
        self.assertEqual(completed["id"], bundle["perioperativeRecords"][0]["id"])
        self.assertEqual("POSTOPERATIVE", bundle["summary"]["perioperative"][0]["phase"])
        self.assertNotIn("recommendation", json.dumps(bundle["summary"]["perioperative"]).lower())

    def test_soap_edit_buffer_recovers_exact_text_and_is_deleted_after_verified_save(self) -> None:
        encounter = self.confirmed_encounter()
        with self.database.transaction() as connection:
            draft = compose_evolution_draft(
                connection, self.user_a, self.episode["id"],
                {"encounterId": encounter["id"], "format": "COMPLETE"}, "compose-recovery",
            )
            exact = {
                "S": "  Subjetivo con espacios finales  ",
                "O": "Objetivo\ncon dos líneas",
                "A": "Análisis clínico ficticio",
                "P": "Plan humano ficticio",
            }
            buffer = save_evolution_edit_buffer(
                connection, self.user_a, draft["id"],
                {"expectedVersion": 0, "draftVersion": draft["version"], "editedTexts": exact},
            )
        self.assertEqual(exact, buffer["editedTexts"])

        with self.database.connect() as connection:
            bundle = get_composition_bundle(connection, self.user_a, self.episode["id"])
        recovered = next(item for item in bundle["evolutionDrafts"] if item["id"] == draft["id"])
        self.assertEqual(exact, recovered["editBuffer"]["editedTexts"])

        with self.database.transaction() as connection:
            saved = save_evolution_draft(
                connection, self.user_a, draft["id"],
                {"expectedVersion": draft["version"], "editedTexts": exact}, "verified-recovery-save",
            )
        self.assertEqual(exact["S"], saved["content"]["sections"]["S"]["editedText"])
        with self.database.connect() as connection:
            bundle = get_composition_bundle(connection, self.user_a, self.episode["id"])
        persisted = next(item for item in bundle["evolutionDrafts"] if item["id"] == draft["id"])
        self.assertIsNone(persisted["editBuffer"])

    def test_live_visit_updates_from_confirmed_encounter_and_soap_has_one_general_analysis(self) -> None:
        encounter = self.confirmed_encounter()
        with self.database.transaction() as connection:
            first_problem = create_problem(
                connection, self.user_a, self.episode["id"],
                {"title": "Postoperatorio ficticio", "problemType": "PRIMARY", "currentSummary": "Evolución humana estable"},
                "problem-one",
            )
            create_problem(
                connection, self.user_a, self.episode["id"],
                {"title": "Comorbilidad ficticia", "problemType": "COMORBIDITY", "currentSummary": "Control registrado por el usuario"},
                "problem-two",
            )
            plan = create_plan_entry(
                connection, self.user_a, self.episode["id"],
                {"problemId": first_problem["id"], "text": "Plan humano visible en visita", "actionType": "MONITORING"},
                "visit-plan",
            )
            task = create_task(
                connection, self.user_a, self.episode["id"],
                {"problemId": first_problem["id"], "title": "Pendiente visible en visita", "priority": "ROUTINE"},
                "visit-task",
            )
            draft = compose_evolution_draft(
                connection, self.user_a, self.episode["id"],
                {"encounterId": encounter["id"], "format": "COMPLETE"},
                "single-general-analysis",
            )
            bundle = get_composition_bundle(connection, self.user_a, self.episode["id"])

        analysis_sentences = draft["content"]["sections"]["A"]["generatedSentences"]
        self.assertEqual(1, len(analysis_sentences))
        self.assertEqual(2, len(analysis_sentences[0]["sourceRefs"]))
        self.assertIn("Postoperatorio ficticio", analysis_sentences[0]["text"])
        self.assertIn("Comorbilidad ficticia", analysis_sentences[0]["text"])
        self.assertEqual(encounter["id"], bundle["summary"]["currentState"]["encounter"]["id"])
        self.assertEqual(plan["id"], bundle["summary"]["action"]["humanPlans"][0]["id"])
        self.assertEqual(task["id"], bundle["summary"]["action"]["openTasks"][0]["id"])

    def test_visit_trajectory_is_chronological_and_uses_only_confirmed_content(self) -> None:
        first = self.confirmed_encounter()
        with self.database.transaction() as connection:
            second = create_encounter(
                connection, self.user_a, self.episode["id"],
                {"encounterType": "DAILY", "periodStart": "2026-08-11T08:00:00-04:00", "periodEnd": "2026-08-11T09:00:00-04:00"},
                "trajectory-second-create",
            )
            saved = save_encounter_draft(
                connection, self.user_a, second["id"],
                {
                    "expectedVersion": second["version"],
                    "components": {
                        "SUBJECTIVE": {"state": "RECORDED", "content": {"narrative": {"state": "RECORDED", "value": "Segundo relato ficticio confirmado."}}},
                        "PHYSICAL_EXAM": {"state": "RECORDED", "content": {"systems": {"abdominal": {"state": "RECORDED", "value": "Segundo examen ficticio confirmado."}}}},
                    },
                },
                "trajectory-second-save",
            )
            confirm_encounter(
                connection, self.user_a, second["id"],
                {"expectedVersion": saved["version"]}, "trajectory-second-confirm",
            )
            unconfirmed = create_encounter(
                connection, self.user_a, self.episode["id"],
                {"encounterType": "DAILY", "periodStart": "2026-08-12T08:00:00-04:00", "periodEnd": "2026-08-12T09:00:00-04:00"},
                "trajectory-unconfirmed",
            )
            bundle = get_composition_bundle(connection, self.user_a, self.episode["id"])

        trajectory = bundle["summary"]["historyAndTrajectory"]["encounters"]
        self.assertEqual([first["id"], second["id"]], [item["encounterId"] for item in trajectory])
        self.assertNotIn(unconfirmed["id"], [item["encounterId"] for item in trajectory])
        self.assertEqual("Paciente ficticio refiere dolor controlado.", trajectory[0]["subjective"])
        self.assertEqual(["Abdomen ficticio blando"], trajectory[0]["physicalExam"])
        self.assertEqual("Segundo relato ficticio confirmado.", trajectory[1]["subjective"])
        self.assertEqual(["Segundo examen ficticio confirmado."], trajectory[1]["physicalExam"])

    def test_copy_is_audited_but_never_claims_official_registration(self) -> None:
        encounter = self.confirmed_encounter()
        with self.database.transaction() as connection:
            draft = compose_evolution_draft(
                connection, self.user_a, self.episode["id"],
                {"encounterId": encounter["id"], "format": "VISIT"}, "compose-copy",
            )
            draft = self.reviewed_draft(connection, draft)
            registered = register_evolution_internal(
                connection, self.user_a, draft["id"], {"expectedVersion": draft["version"]}, "register-internal",
            )
            copied = copy_evolution(
                connection, self.user_a, draft["id"],
                {"expectedVersion": registered["version"]}, "copy-evolution",
            )
        self.assertEqual("COPIED", copied["item"]["status"])
        self.assertFalse(copied["officialRegistration"])
        self.assertIn("no registrado", copied["message"].lower())
        with self.database.connect() as connection:
            history = get_evolution_history(connection, self.user_a, draft["id"])
        self.assertEqual(1, len(history["copyEvents"]))
        self.assertEqual(0, history["copyEvents"][0]["official_registration"])

    def test_automatic_soap_requires_human_review_before_register_or_copy(self) -> None:
        encounter = self.confirmed_encounter()
        with self.database.transaction() as connection:
            draft = compose_evolution_draft(
                connection, self.user_a, self.episode["id"],
                {"encounterId": encounter["id"], "format": "COMPLETE"},
                "automatic-draft-needs-review",
            )
            with self.assertRaisesRegex(ValueError, "revisar"):
                register_evolution_internal(
                    connection, self.user_a, draft["id"],
                    {"expectedVersion": draft["version"]}, "register-without-review",
                )
            with self.assertRaisesRegex(ValueError, "revisar"):
                copy_evolution(
                    connection, self.user_a, draft["id"],
                    {"expectedVersion": draft["version"]}, "copy-without-review",
                )

    def test_corrections_conflicts_imaging_and_team_isolation(self) -> None:
        encounter = self.confirmed_encounter()
        with self.database.transaction() as connection:
            imaging = create_imaging_record(
                connection, self.user_a, self.episode["id"],
                {"studyType": "TC ficticio", "bodyRegion": "Abdomen", "reportText": "Informe ficticio"},
                "imaging-create",
            )
            imaging = transition_imaging_record(
                connection, self.user_a, imaging["id"],
                {"expectedVersion": 1, "targetStatus": "REVIEWED", "reason": "Revisión humana ficticia"},
                "imaging-review",
            )
            draft = compose_evolution_draft(
                connection, self.user_a, self.episode["id"],
                {"encounterId": encounter["id"], "format": "BRIEF"}, "compose-correct",
            )
            draft = self.reviewed_draft(connection, draft)
            registered = register_evolution_internal(
                connection, self.user_a, draft["id"], {"expectedVersion": draft["version"]}, "register-before-correction",
            )
            corrected = correct_evolution(
                connection, self.user_a, draft["id"],
                {"expectedVersion": registered["version"], "correctionReason": "Corrección humana ficticia", "editedTexts": {"P": "Plan corregido por usuario."}},
                "correct-evolution",
            )
            with self.assertRaises(ConflictError):
                correct_evolution(
                    connection, self.user_a, draft["id"],
                    {"expectedVersion": registered["version"], "correctionReason": "Versión obsoleta", "editedTexts": {"P": "No guardar"}},
                    "stale-correction",
                )
        self.assertEqual("CORRECTED", corrected["status"])
        self.assertEqual("REVIEWED", imaging["status"])
        with self.database.connect() as connection:
            bundle = get_composition_bundle(connection, self.user_a, self.episode["id"])
            with self.assertRaises(LookupError):
                get_composition_bundle(connection, self.user_b, self.episode["id"])
        self.assertEqual(1, len(bundle["summary"]["resultsAndTrends"]["imaging"]))
        visit_image = bundle["summary"]["currentState"]["imaging"][0]
        self.assertEqual("TC ficticio", visit_image["study_type"])
        self.assertEqual("Informe ficticio", visit_image["report_text"])
        self.assertEqual("REVIEWED", visit_image["status"])

    def test_imaging_draft_is_recoverable_confirmation_clears_it_and_correction_is_versioned(self) -> None:
        with self.database.transaction() as connection:
            draft = save_imaging_capture_draft(
                connection,
                self.user_a,
                self.episode["id"],
                {
                    "expectedVersion": 0,
                    "studyType": "Ecografía ficticia",
                    "studyDatetime": "2026-08-11T08:30",
                    "workflowStatus": "RESULT_AVAILABLE",
                    "resultText": "Resultado ficticio inicialmente incompleto.",
                    "relevantFinding": True,
                },
            )
        self.assertEqual(1, draft["version"])
        with self.database.connect() as connection:
            bundle = get_composition_bundle(connection, self.user_a, self.episode["id"])
        self.assertEqual("Ecografía ficticia", bundle["imagingDraft"]["content"]["studyType"])

        with self.database.transaction() as connection:
            imaging = create_imaging_record(
                connection,
                self.user_a,
                self.episode["id"],
                {
                    "studyType": "Ecografía ficticia",
                    "studyDatetime": "2026-08-11T08:30",
                    "workflowStatus": "RESULT_AVAILABLE",
                    "resultText": "Resultado ficticio inicialmente incompleto.",
                    "relevantFinding": True,
                },
                "confirm-imaging-draft",
            )
            corrected = correct_imaging_record(
                connection,
                self.user_a,
                imaging["id"],
                {
                    "expectedVersion": imaging["version"],
                    "studyType": "Ecografía abdominal ficticia",
                    "resultText": "Resultado ficticio corregido y completo.",
                    "workflowStatus": "RESULT_AVAILABLE",
                    "relevantFinding": False,
                },
                "correct-confirmed-imaging",
            )
        self.assertEqual(2, corrected["version"])
        self.assertEqual("Ecografía abdominal ficticia", corrected["study_type"])
        self.assertEqual(0, corrected["relevant_finding"])
        with self.database.connect() as connection:
            bundle = get_composition_bundle(connection, self.user_a, self.episode["id"])
            history = get_imaging_history(connection, self.user_a, imaging["id"])
        self.assertIsNone(bundle["imagingDraft"])
        self.assertEqual([2, 1], [item["version"] for item in history["revisions"]])
        self.assertEqual(
            "Resultado ficticio inicialmente incompleto.",
            history["revisions"][1]["snapshot"]["report_text"],
        )

    def test_hospital_treatment_is_explicit_versioned_and_visible_in_bundle(self) -> None:
        with self.database.transaction() as connection:
            treatment = create_hospital_treatment(
                connection,
                self.user_a,
                self.episode["id"],
                {
                    "name": "Analgesia ficticia",
                    "dose": "1 g",
                    "route": "intravenosa",
                    "frequency": "cada 8 horas",
                    "indication": "Dolor ficticio",
                },
                "create-hospital-treatment",
            )
        self.assertEqual("ACTIVE", treatment["status"])
        with self.database.connect() as connection:
            bundle = get_composition_bundle(connection, self.user_a, self.episode["id"])
        self.assertEqual("Analgesia ficticia", bundle["hospitalTreatments"][0]["name"])

        with self.database.transaction() as connection:
            completed = update_hospital_treatment(
                connection,
                self.user_a,
                treatment["id"],
                {"expectedVersion": 1, "status": "COMPLETED"},
                "complete-hospital-treatment",
            )
        self.assertEqual(2, completed["version"])
        self.assertEqual("COMPLETED", completed["status"])
        self.assertIsNotNone(completed["ended_at"])
        with self.database.connect() as connection:
            revisions = connection.execute(
                "SELECT version FROM hospital_treatment_revisions WHERE treatment_id = ? ORDER BY version",
                (treatment["id"],),
            ).fetchall()
        self.assertEqual([1, 2], [row["version"] for row in revisions])

    def test_conditional_and_temporarily_suspended_treatment_is_explicit_in_soap(self) -> None:
        encounter = self.confirmed_encounter()
        with self.database.transaction() as connection:
            treatment = create_hospital_treatment(
                connection,
                self.user_a,
                self.episode["id"],
                {
                    "name": "Tratamiento condicional SOAP ficticio",
                    "treatmentKind": "MEDICATION",
                    "categoryCode": "OTHER_MEDICATION",
                    "isConditional": True,
                    "conditionText": "Administrar ante condición SOAP ficticia",
                },
                "conditional-soap-create",
            )
            suspended = suspend_hospital_treatment(
                connection,
                self.user_a,
                treatment["id"],
                {
                    "expectedVersion": treatment["version"],
                    "reason": "Suspensión SOAP ficticia registrada",
                    "suspendedAt": "2026-08-28T10:00:00-04:00",
                },
                "conditional-soap-suspend",
            )
            draft = compose_evolution_draft(
                connection,
                self.user_a,
                self.episode["id"],
                {"encounterId": encounter["id"], "format": "COMPLETE"},
                "conditional-soap-compose",
            )
        objective = draft["content"]["sections"]["O"]["editedText"]
        self.assertIn("Tratamiento condicional SOAP ficticio", objective)
        self.assertIn("condicional: Administrar ante condición SOAP ficticia", objective)
        self.assertIn("suspendido temporalmente", objective)
        self.assertIn("Suspensión SOAP ficticia registrada", objective)
        self.assertEqual("TEMPORARILY_PAUSED", suspended["effective_status"])
        suspension = suspended["active_suspension"]
        key = f"HospitalTreatmentSuspension:{suspension['id']}"
        self.assertEqual(suspension["reason"], draft["sourceSnapshot"][key]["reason"])


if __name__ == "__main__":
    unittest.main()
