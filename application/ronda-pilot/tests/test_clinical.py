from datetime import datetime
from pathlib import Path
import tempfile
import sys
import unittest


PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.bootstrap import bootstrap_individual_pilot  # noqa: E402
from wardos.clinical import (  # noqa: E402
    confirm_encounter,
    confirm_panel_draft,
    confirm_text_extraction_draft,
    correct_encounter,
    correct_lab_result,
    create_encounter,
    create_lab_result,
    create_panel_draft,
    create_text_extraction_draft,
    get_clinical_bundle,
    get_encounter_history,
    save_analyte_unit_preferences,
    save_encounter_draft,
    save_panel_draft,
)
from wardos.database import Database  # noqa: E402
from wardos.repository import ConflictError, create_episode  # noqa: E402
from wardos.security import SessionPrincipal  # noqa: E402


def principal_for(database: Database, email: str) -> SessionPrincipal:
    with database.connect() as connection:
        row = connection.execute(
            """
            SELECT u.id AS user_id, u.email, u.display_name,
                   'clinical-csrf' AS csrf_token,
                   ct.id AS team_id, ct.name AS team_name,
                   tm.capabilities_json
            FROM users u
            JOIN team_memberships tm ON tm.user_id = u.id
            JOIN care_teams ct ON ct.id = tm.team_id
            WHERE u.email = ?
            """,
            (email,),
        ).fetchone()
    item = dict(row)
    item.pop("capabilities_json")
    return SessionPrincipal(**item)


class ClinicalI3Tests(unittest.TestCase):
    def setUp(self) -> None:
        self.tempdir = tempfile.TemporaryDirectory()
        self.database = Database(Path(self.tempdir.name) / "clinical.sqlite3")
        self.database.migrate(PROJECT_ROOT / "migrations")
        bootstrap_individual_pilot(
            self.database,
            email="clinical-a@example.test",
            display_name="Médico ficticio clínico A",
            password="clinical-a-password",
        )
        bootstrap_individual_pilot(
            self.database,
            email="clinical-b@example.test",
            display_name="Médico ficticio clínico B",
            password="clinical-b-password",
        )
        self.user_a = principal_for(self.database, "clinical-a@example.test")
        self.user_b = principal_for(self.database, "clinical-b@example.test")
        with self.database.transaction() as connection:
            self.episode = create_episode(
                connection,
                self.user_a,
                {
                    "displayAlias": "Caso clínico I3 ficticio",
                    "carePathway": "URGENT",
                    "fictionalConfirmed": True,
                },
                "clinical-setup",
            )

    def tearDown(self) -> None:
        self.tempdir.cleanup()

    def create_encounter(self, start="2026-08-09T08:00:00+00:00", end="2026-08-09T10:00:00+00:00"):
        with self.database.transaction() as connection:
            return create_encounter(
                connection,
                self.user_a,
                self.episode["id"],
                {"encounterType": "DAILY", "periodStart": start, "periodEnd": end},
                "create-encounter",
            )

    def test_previous_physical_exam_is_reference_only_and_never_prefilled(self) -> None:
        first = self.create_encounter()
        previous_exam = {
            "general": {"state": "RECORDED", "value": "Hallazgo ficticio previo"},
            "abdomen": {"state": "RECORDED", "value": "Examen abdominal ficticio previo"},
        }
        with self.database.transaction() as connection:
            first = save_encounter_draft(
                connection,
                self.user_a,
                first["id"],
                {
                    "expectedVersion": 1,
                    "components": {
                        "PHYSICAL_EXAM": {"state": "RECORDED", "content": previous_exam}
                    },
                },
                "save-previous-exam",
            )
            first = confirm_encounter(
                connection,
                self.user_a,
                first["id"],
                {"expectedVersion": first["version"]},
                "confirm-previous-exam",
            )
        second = self.create_encounter(
            "2026-08-10T08:00:00+00:00", "2026-08-10T10:00:00+00:00"
        )
        self.assertEqual({}, second["components"])
        with self.database.connect() as connection:
            bundle = get_clinical_bundle(connection, self.user_a, self.episode["id"])
        current = next(item for item in bundle["encounters"] if item["id"] == second["id"])
        self.assertNotIn("PHYSICAL_EXAM", current["components"])
        self.assertEqual(previous_exam, current["previousPhysicalExamReference"]["content"])
        self.assertTrue(bundle["contracts"]["previousExamNeverPrefilled"])

    def test_draft_persists_and_confirmed_encounter_correction_keeps_versions(self) -> None:
        encounter = self.create_encounter()
        with self.database.transaction() as connection:
            draft = save_encounter_draft(
                connection,
                self.user_a,
                encounter["id"],
                {
                    "expectedVersion": 1,
                    "components": {
                        "SUBJECTIVE": {
                            "state": "RECORDED",
                            "content": {"narrative": {"state": "RECORDED", "value": "Relato ficticio"}},
                        },
                        "PHYSICAL_EXAM": {
                            "state": "NOT_EVALUATED",
                            "content": {"general": {"state": "NOT_EVALUATED", "value": None}},
                        },
                    },
                },
                "save-persistent-draft",
            )
        with self.database.connect() as connection:
            reopened_bundle = get_clinical_bundle(connection, self.user_a, self.episode["id"])
        reopened = next(item for item in reopened_bundle["encounters"] if item["id"] == encounter["id"])
        self.assertEqual("DRAFT", reopened["status"])
        self.assertEqual("Relato ficticio", reopened["components"]["SUBJECTIVE"]["content"]["narrative"]["value"])
        with self.database.transaction() as connection:
            confirmed = confirm_encounter(
                connection,
                self.user_a,
                encounter["id"],
                {"expectedVersion": draft["version"]},
                "confirm-persistent-draft",
            )
            with self.assertRaisesRegex(ValueError, "corrección"):
                save_encounter_draft(
                    connection,
                    self.user_a,
                    encounter["id"],
                    {"expectedVersion": confirmed["version"], "components": {}},
                    "forbidden-overwrite",
                )
            corrected = correct_encounter(
                connection,
                self.user_a,
                encounter["id"],
                {
                    "expectedVersion": confirmed["version"],
                    "correctionReason": "Corregir relato ficticio",
                    "components": {
                        "SUBJECTIVE": {
                            "state": "RECORDED",
                            "content": {"narrative": {"state": "RECORDED", "value": "Relato ficticio corregido"}},
                        }
                    },
                },
                "correct-confirmed-encounter",
            )
        self.assertEqual("CORRECTED", corrected["status"])
        self.assertEqual(confirmed["version"], corrected["corrects_version"])
        with self.database.connect() as connection:
            history = get_encounter_history(connection, self.user_a, encounter["id"])
        self.assertEqual([4, 3, 2, 1], [item["version"] for item in history["revisions"]])
        old = next(item for item in history["revisions"] if item["version"] == confirmed["version"])
        self.assertEqual("Relato ficticio", old["snapshot"]["components"]["SUBJECTIVE"]["content"]["narrative"]["value"])

    def test_lab_trends_split_incomparable_units_and_never_infer_clinical_assessment(self) -> None:
        values = [
            (100, "mg/L", "2026-08-08T08:00:00+00:00"),
            (70, "mg/L", "2026-08-09T08:00:00+00:00"),
            (7, "mg/dL", "2026-08-10T08:00:00+00:00"),
        ]
        with self.database.transaction() as connection:
            for index, (value, unit, sample) in enumerate(values):
                create_lab_result(
                    connection,
                    self.user_a,
                    self.episode["id"],
                    {
                        "analyteId": "analyte-crp",
                        "valueNumeric": value,
                        "unit": unit,
                        "sampleDatetime": sample,
                        "humanConfirmed": True,
                    },
                    f"create-crp-{index}",
                )
        with self.database.connect() as connection:
            bundle = get_clinical_bundle(connection, self.user_a, self.episode["id"])
        crp_trends = [item for item in bundle["trends"] if item["analyteId"] == "analyte-crp"]
        self.assertEqual(2, len(crp_trends))
        mg_l = next(item for item in crp_trends if item["unit"] == "mg/L")
        self.assertEqual(-30.0, mg_l["points"][-1]["delta"])
        self.assertEqual(-30.0, mg_l["points"][-1]["percentDelta"])
        self.assertEqual("DECREASED", mg_l["points"][-1]["direction"])
        self.assertIsNone(mg_l["points"][-1]["humanTrendAssessment"])
        self.assertIsNone(mg_l["automaticClinicalAssessment"])

    def test_text_extraction_never_creates_results_before_explicit_confirmation(self) -> None:
        with self.database.transaction() as connection:
            draft = create_text_extraction_draft(
                connection,
                self.user_a,
                self.episode["id"],
                {"rawText": "PCR: 120 mg/L\nlínea clínica ambigua\nCreatinina = 1,2 mg/dL"},
                "extract-text",
            )
            count_before = connection.execute(
                "SELECT COUNT(*) FROM lab_results WHERE episode_id = ?",
                (self.episode["id"],),
            ).fetchone()[0]
        self.assertEqual(0, count_before)
        self.assertEqual(2, len(draft["proposed"]))
        self.assertEqual(1, len(draft["unrecognized"]))
        self.assertIn("no se adivinó", draft["unrecognized"][0]["reason"])
        with self.database.transaction() as connection:
            with self.assertRaisesRegex(ValueError, "confirmar explícitamente"):
                confirm_text_extraction_draft(
                    connection,
                    self.user_a,
                    draft["id"],
                    {"expectedVersion": 1, "confirmedIndexes": [0]},
                    "confirm-without-human",
                )
            confirmed = confirm_text_extraction_draft(
                connection,
                self.user_a,
                draft["id"],
                {"expectedVersion": 1, "confirmedIndexes": [0], "humanConfirmed": True},
                "confirm-one-line",
            )
        self.assertEqual(1, len(confirmed["results"]))
        self.assertEqual("PASTED_TEXT", confirmed["results"][0]["source_method"])

    def test_lab_correction_can_change_the_selected_exam_and_sample_time(self) -> None:
        with self.database.transaction() as connection:
            original = create_lab_result(
                connection,
                self.user_a,
                self.episode["id"],
                {
                    "analyteId": "analyte-glucose",
                    "valueNumeric": 2.4,
                    "unit": "mg/dL",
                    "humanConfirmed": True,
                },
                "create-wrong-exam",
            )
            corrected = correct_lab_result(
                connection,
                self.user_a,
                original["id"],
                {
                    "expectedVersion": original["version"],
                    "analyteId": "analyte-creatinine",
                    "valueNumeric": 2.4,
                    "unit": "mg/dL",
                    "sampleDatetime": "2026-08-11T08:30:00+00:00",
                    "correctionReason": "Corregir examen seleccionado",
                },
                "correct-wrong-exam",
            )
        self.assertEqual("analyte-creatinine", corrected["analyte_id"])
        self.assertEqual("Creatinina", corrected["analyte_name"])
        self.assertEqual("Creatinina", corrected["original_name"])
        self.assertEqual(2, corrected["version"])
        self.assertTrue(corrected["sample_datetime"].startswith("2026-08-11T08:30:00"))

    def test_personal_default_unit_overrides_catalog_without_changing_other_users(self) -> None:
        with self.database.transaction() as connection:
            saved = save_analyte_unit_preferences(
                connection,
                self.user_a,
                {"entries": [{"analyteId": "analyte-crp", "defaultUnit": "mg/dL", "expectedVersion": 0}]},
                "save-unit-preference",
            )
            result = create_lab_result(
                connection,
                self.user_a,
                self.episode["id"],
                {"analyteId": "analyte-crp", "valueNumeric": 12, "humanConfirmed": True},
                "create-with-default-unit",
            )
        self.assertEqual(1, saved[0]["version"])
        with self.database.connect() as connection:
            bundle_a = get_clinical_bundle(connection, self.user_a, self.episode["id"])
            catalog_unit = connection.execute(
                "SELECT default_unit FROM analyte_catalog WHERE id = 'analyte-crp'"
            ).fetchone()[0]
        crp_a = next(item for item in bundle_a["analytes"] if item["id"] == "analyte-crp")
        self.assertEqual("mg/dL", crp_a["default_unit"])
        self.assertEqual(1, crp_a["preference_version"])
        self.assertEqual("mg/L", catalog_unit)
        self.assertEqual("mg/dL", result["unit"])
        self.assertEqual(datetime.now().astimezone().date().isoformat(), result["sample_datetime"])

    def test_panel_draft_persists_before_confirmation_and_then_creates_individual_results(self) -> None:
        with self.database.transaction() as connection:
            draft = create_panel_draft(
                connection,
                self.user_a,
                self.episode["id"],
                {"panelId": "panel-hemogram", "sampleDatetime": "2026-08-10T07:00:00+00:00"},
                "create-panel-draft",
            )
            entries = draft["entries"]
            entries[0]["valueNumeric"] = 12.3
            entries[0]["unit"] = "g/dL"
            saved = save_panel_draft(
                connection,
                self.user_a,
                draft["id"],
                {"expectedVersion": 1, "entries": entries},
                "save-panel-draft",
            )
        with self.database.connect() as connection:
            bundle = get_clinical_bundle(connection, self.user_a, self.episode["id"])
            result_count = connection.execute(
                "SELECT COUNT(*) FROM lab_results WHERE episode_id = ?",
                (self.episode["id"],),
            ).fetchone()[0]
        self.assertEqual(0, result_count)
        self.assertEqual(saved["id"], bundle["panelDrafts"][0]["id"])
        with self.database.transaction() as connection:
            confirmed = confirm_panel_draft(
                connection,
                self.user_a,
                draft["id"],
                {"expectedVersion": saved["version"], "humanConfirmed": True},
                "confirm-panel-draft",
            )
        self.assertEqual(1, len(confirmed["results"]))
        self.assertEqual("PANEL", confirmed["results"][0]["source_method"])

    def test_fluid_profile_records_only_what_the_report_brought(self) -> None:
        """Un perfil de líquido lista todo lo que el informe *puede* traer, no lo que trae.

        Se llena lo que llegó y lo demás queda vacío: un campo sin valor no se registra ni
        aparece después como resultado. La muestra pareada de sangre se guarda como el
        examen de sangre que es, no como un valor del líquido.
        """
        with self.database.transaction() as connection:
            draft = create_panel_draft(
                connection, self.user_a, self.episode["id"],
                {"panelId": "panel-fluid-pleural", "sampleDatetime": "2026-09-11T09:00:00+00:00"},
                "panel-pleural",
            )
        entries = draft["entries"]
        self.assertGreaterEqual(len(entries), 18)
        por_examen = {entry["analyteId"]: entry for entry in entries}
        por_examen["analyte-fluid-protein"]["valueNumeric"] = 4.2
        por_examen["analyte-fluid-ldh"]["valueNumeric"] = 320
        por_examen["analyte-total-protein"]["valueNumeric"] = 6.8
        por_examen["analyte-ldh"]["valueNumeric"] = 210
        por_examen["analyte-fluid-appearance"]["valueText"] = "Turbio, amarillo"
        with self.database.transaction() as connection:
            confirmed = confirm_panel_draft(connection, self.user_a, draft["id"], {
                "expectedVersion": 1, "humanConfirmed": True, "entries": entries,
            }, "panel-pleural-confirm")
        registrados = {item["analyte_id"]: item for item in confirmed["results"]}
        self.assertEqual(5, len(confirmed["results"]))
        self.assertEqual(4.2, registrados["analyte-fluid-protein"]["value_numeric"])
        self.assertEqual(6.8, registrados["analyte-total-protein"]["value_numeric"])
        self.assertEqual("Turbio, amarillo", registrados["analyte-fluid-appearance"]["value_text"])
        # Lo que no llegó en el informe no existe como resultado.
        self.assertNotIn("analyte-fluid-ph", registrados)
        self.assertNotIn("analyte-fluid-cytology", registrados)
        # Ronda no concluye exudado ni trasudado: guarda los cuatro números y nada más.
        for item in confirmed["results"]:
            self.assertNotIn("exudado", str(item).lower())
            self.assertNotIn("trasudado", str(item).lower())

    def test_fluid_calculations_divide_and_subtract_without_concluding(self) -> None:
        """Ronda calcula las razones y el gradiente; no dice exudado ni trasudado.

        Cada cálculo viaja con los dos valores que lo formaron y sus fechas, porque un
        número solo no se puede auditar. Si las unidades no coinciden no se calcula: una
        división entre unidades distintas produce una cifra falsa.
        """
        with self.database.transaction() as connection:
            for analyte_id, value, unit in (
                ("analyte-fluid-protein", 4.2, "g/dL"),
                ("analyte-total-protein", 6.8, "g/dL"),
                ("analyte-fluid-ldh", 320, "U/L"),
                ("analyte-ldh", 210, "U/L"),
                ("analyte-fluid-albumin", 1.4, "g/dL"),
                ("analyte-albumin", 3.1, "g/dL"),
            ):
                create_lab_result(connection, self.user_a, self.episode["id"], {
                    "analyteId": analyte_id, "valueNumeric": value, "unit": unit,
                    "sampleDatetime": "2026-09-11T08:00:00+00:00", "humanConfirmed": True,
                }, f"calc-{analyte_id}")
        with self.database.connect() as connection:
            bundle = get_clinical_bundle(connection, self.user_a, self.episode["id"])
        calculos = {item["id"]: item for item in bundle["fluidCalculations"]}
        self.assertEqual({"pleural-protein-ratio", "pleural-ldh-ratio", "albumin-gradient"}, set(calculos))
        self.assertEqual(0.62, calculos["pleural-protein-ratio"]["value"])
        self.assertEqual(1.52, calculos["pleural-ldh-ratio"]["value"])
        self.assertEqual(1.7, calculos["albumin-gradient"]["value"])
        self.assertEqual("g/dL", calculos["albumin-gradient"]["unit"])
        # Cada número carga sus dos orígenes y la muestra pareada queda declarada.
        origen = calculos["pleural-protein-ratio"]
        self.assertEqual(4.2, origen["fluidResult"]["value"])
        self.assertEqual(6.8, origen["bloodResult"]["value"])
        self.assertTrue(origen["pairedSample"])
        self.assertEqual(0.0, origen["hoursApart"])
        # Ninguna conclusión clínica: ni el veredicto ni una evaluación automática.
        for item in bundle["fluidCalculations"]:
            self.assertIsNone(item["automaticClinicalAssessment"])
            self.assertNotIn("exudado", str(item["label"]).lower())

    def test_fluid_calculation_refuses_mismatched_units_and_distant_samples(self) -> None:
        with self.database.transaction() as connection:
            create_lab_result(connection, self.user_a, self.episode["id"], {
                "analyteId": "analyte-fluid-glucose", "valueNumeric": 45, "unit": "mg/dL",
                "sampleDatetime": "2026-09-11T08:00:00+00:00", "humanConfirmed": True,
            }, "calc-csf-glucose")
            create_lab_result(connection, self.user_a, self.episode["id"], {
                "analyteId": "analyte-glucose", "valueNumeric": 5.0, "unit": "mmol/L",
                "sampleDatetime": "2026-09-11T08:00:00+00:00", "humanConfirmed": True,
            }, "calc-blood-glucose")
        with self.database.connect() as connection:
            bundle = get_clinical_bundle(connection, self.user_a, self.episode["id"])
        self.assertEqual([], bundle["fluidCalculations"])
        # Con la misma unidad sí se calcula, y una muestra lejana queda advertida. Ronda
        # usa siempre el resultado más reciente de cada examen: no busca uno más antiguo
        # con la unidad que le sirva, porque eso emparejaría un valor vencido en silencio.
        with self.database.transaction() as connection:
            create_lab_result(connection, self.user_a, self.episode["id"], {
                "analyteId": "analyte-glucose", "valueNumeric": 90, "unit": "mg/dL",
                "sampleDatetime": "2026-09-13T08:00:00+00:00", "humanConfirmed": True,
            }, "calc-blood-glucose-2")
        with self.database.connect() as connection:
            bundle = get_clinical_bundle(connection, self.user_a, self.episode["id"])
        razon = bundle["fluidCalculations"][0]
        self.assertEqual(0.5, razon["value"])
        self.assertFalse(razon["pairedSample"])
        self.assertEqual(48.0, razon["hoursApart"])

    def test_panel_confirm_saves_current_fields_in_one_transaction(self) -> None:
        with self.database.transaction() as connection:
            draft = create_panel_draft(connection, self.user_a, self.episode["id"],
                                       {"panelId": "panel-hemogram"}, "panel-current")
        entries = draft["entries"]
        entries[0]["valueNumeric"] = "13.7"
        with self.database.transaction() as connection:
            confirmed = confirm_panel_draft(connection, self.user_a, draft["id"], {
                "expectedVersion": 1, "humanConfirmed": True, "entries": entries,
                "sampleDatetime": "2026-09-09",
            }, "panel-confirm-current")
        self.assertEqual(13.7, confirmed["results"][0]["value_numeric"])
        self.assertEqual("2026-09-09", confirmed["results"][0]["sample_datetime"])
        self.assertEqual(3, confirmed["draft"]["version"])
        with self.database.transaction() as connection:
            with self.assertRaises(ConflictError):
                confirm_panel_draft(connection, self.user_a, draft["id"], {
                    "expectedVersion": 1, "humanConfirmed": True, "entries": entries,
                }, "panel-retry-stale")
        with self.database.connect() as connection:
            self.assertEqual(1, len(get_clinical_bundle(connection, self.user_a, self.episode["id"])["results"]))

    def test_invalid_panel_confirmation_rolls_back_all_rows_and_draft(self) -> None:
        with self.database.transaction() as connection:
            draft = create_panel_draft(connection, self.user_a, self.episode["id"],
                                       {"panelId": "panel-hemogram"}, "panel-atomic")
        entries = draft["entries"]
        entries[0]["valueNumeric"] = 13.7
        entries[1]["valueNumeric"] = "no es un número"
        with self.assertRaises(ValueError):
            with self.database.transaction() as connection:
                confirm_panel_draft(connection, self.user_a, draft["id"], {
                    "expectedVersion": 1, "humanConfirmed": True, "entries": entries,
                }, "panel-invalid")
        with self.database.connect() as connection:
            bundle = get_clinical_bundle(connection, self.user_a, self.episode["id"])
        self.assertEqual([], bundle["results"])
        self.assertEqual(1, bundle["panelDrafts"][0]["version"])
        self.assertIsNone(bundle["panelDrafts"][0]["entries"][0]["valueNumeric"])

    def test_encounter_and_lab_are_team_isolated_and_conflicts_reject_overwrite(self) -> None:
        encounter = self.create_encounter()
        with self.database.transaction() as connection:
            saved = save_encounter_draft(
                connection,
                self.user_a,
                encounter["id"],
                {"expectedVersion": 1, "components": {"MOBILITY": {"state": "RECORDED", "content": {"level": {"state": "RECORDED", "value": "Deambulación ficticia"}}}}},
                "save-for-conflict",
            )
            with self.assertRaises(ConflictError):
                save_encounter_draft(
                    connection,
                    self.user_a,
                    encounter["id"],
                    {"expectedVersion": 1, "components": {}},
                    "stale-encounter",
                )
            with self.assertRaisesRegex(LookupError, "Episodio"):
                get_clinical_bundle(connection, self.user_b, self.episode["id"])
            with self.assertRaisesRegex(LookupError, "Encuentro"):
                save_encounter_draft(
                    connection,
                    self.user_b,
                    encounter["id"],
                    {"expectedVersion": saved["version"], "components": {}},
                    "cross-team-encounter",
                )


if __name__ == "__main__":
    unittest.main()
