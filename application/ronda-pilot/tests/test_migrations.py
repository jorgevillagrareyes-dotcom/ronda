import sys
import tempfile
import unittest
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.bootstrap import bootstrap_individual_pilot
from wardos.database import Database


class MigrationTests(unittest.TestCase):
    def test_hospital_treatment_migration_is_reversible_and_reapplicable(self) -> None:
        """015 era la única migración productiva sin reversa de desarrollo."""
        with tempfile.TemporaryDirectory() as tempdir:
            database = Database(Path(tempdir) / "hospital-treatments.sqlite3")
            database.migrate(PROJECT_ROOT / "migrations")
            versions = [
                "020_conditional_treatments.sql",
                "019_treatment_suspensions.sql",
                "018_medication_reconciliation.sql",
                "017_treatment_categories.sql",
                "015_current_hospital_treatments.sql",
            ]
            with database.connect() as connection:
                for version in versions:
                    rollback = (
                        PROJECT_ROOT / "migrations" / "rollback" / version.replace(".sql", ".down.sql")
                    ).read_text(encoding="utf-8")
                    connection.executescript(rollback)
                    # Solo algunas reversas borran su propia fila; el borrado es idempotente.
                    connection.execute("DELETE FROM schema_migrations WHERE version = ?", (version,))
                tables = {
                    row[0] for row in connection.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()
                }
                applied = {
                    row[0] for row in connection.execute("SELECT version FROM schema_migrations").fetchall()
                }
                integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
            self.assertNotIn("hospital_treatments", tables)
            self.assertNotIn("hospital_treatment_revisions", tables)
            self.assertNotIn("015_current_hospital_treatments.sql", applied)
            self.assertEqual("ok", integrity)

            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                tables = {
                    row[0] for row in connection.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()
                }
                columns = {
                    row[1] for row in connection.execute("PRAGMA table_info(hospital_treatments)").fetchall()
                }
                treatment_rows = connection.execute("SELECT COUNT(*) FROM hospital_treatments").fetchone()[0]
            self.assertIn("hospital_treatments", tables)
            self.assertIn("hospital_treatment_revisions", tables)
            self.assertTrue({"treatment_kind", "category_code", "is_conditional", "condition_text"} <= columns)
            self.assertEqual(0, treatment_rows)

    def test_expanded_lab_catalog_is_available_to_every_team_and_reversible(self) -> None:
        """El catálogo ampliado son nombres y unidades, no recomendaciones clínicas."""
        with tempfile.TemporaryDirectory() as tempdir:
            database = Database(Path(tempdir) / "catalogo.sqlite3")
            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                total = connection.execute("SELECT COUNT(*) FROM analyte_catalog").fetchone()[0]
                sin_equipo = connection.execute(
                    "SELECT COUNT(*) FROM analyte_catalog WHERE team_id IS NULL AND active = 1"
                ).fetchone()[0]
                paneles = connection.execute("SELECT COUNT(*) FROM lab_panel_templates").fetchone()[0]
                nombres = {row[0] for row in connection.execute("SELECT name FROM analyte_catalog")}
                huerfanos = connection.execute(
                    """
                    SELECT COUNT(*) FROM lab_panel_template_items i
                    LEFT JOIN analyte_catalog a ON a.id = i.analyte_id
                    WHERE a.id IS NULL
                    """
                ).fetchone()[0]
                duplicados = connection.execute(
                    """
                    SELECT COUNT(*) FROM (
                        SELECT normalized_name FROM analyte_catalog WHERE team_id IS NULL
                        GROUP BY normalized_name HAVING COUNT(*) > 1
                    )
                    """
                ).fetchone()[0]
            self.assertGreaterEqual(total, 90)
            self.assertEqual(total, sin_equipo)
            self.assertGreaterEqual(paneles, 13)
            self.assertEqual(0, huerfanos)
            self.assertEqual(0, duplicados)
            for esperado in (
                "Urocultivo", "LDH", "Creatina quinasa", "Lactato",
                "Hemoglobina glicosilada A1c", "Estudio citológico de líquido",
                "TTPA", "Sedimento urinario",
            ):
                self.assertIn(esperado, nombres)

            rollback = (
                PROJECT_ROOT / "migrations" / "rollback" / "023_expanded_lab_catalog.down.sql"
            ).read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(rollback)
                restante = connection.execute("SELECT COUNT(*) FROM analyte_catalog").fetchone()[0]
                integridad = connection.execute("PRAGMA integrity_check").fetchone()[0]
            self.assertEqual(22, restante)
            self.assertEqual("ok", integridad)

    def test_fluid_capture_profiles_include_the_paired_blood_sample(self) -> None:
        """Los perfiles de líquido son listas de captura, no indicaciones clínicas.

        Lo que se comprueba aquí es la propiedad que hace útil al perfil: incluye el examen
        de sangre que se toma junto a la punción. Sin proteínas y LDH séricas no se pueden
        aplicar después los criterios de Light; sin albúmina sérica no hay gradiente; sin
        glucemia no hay razón LCR/sangre. Olvidarlos obliga a repetir el procedimiento.
        """
        with tempfile.TemporaryDirectory() as tempdir:
            database = Database(Path(tempdir) / "liquidos.sqlite3")
            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                def perfil(panel_id: str) -> list[str]:
                    return [row[0] for row in connection.execute(
                        """
                        SELECT analyte_id FROM lab_panel_template_items
                        WHERE panel_id = ? ORDER BY display_order
                        """,
                        (panel_id,),
                    ).fetchall()]

                pleural, ascitico, lcr = perfil("panel-fluid-pleural"), perfil("panel-fluid-ascitic"), perfil("panel-fluid-csf")
                nombres = {row[0] for row in connection.execute(
                    "SELECT name FROM lab_panel_templates WHERE id LIKE 'panel-fluid-%'"
                ).fetchall()}
                huerfanos = connection.execute(
                    """
                    SELECT COUNT(*) FROM lab_panel_template_items i
                    LEFT JOIN analyte_catalog a ON a.id = i.analyte_id
                    WHERE a.id IS NULL
                    """
                ).fetchone()[0]

            self.assertEqual(0, huerfanos)
            self.assertTrue({"Líquido pleural", "Líquido ascítico", "Líquido cefalorraquídeo"} <= nombres)
            # Muestra pareada de sangre, que es el olvido caro de cada procedimiento.
            self.assertIn("analyte-total-protein", pleural)
            self.assertIn("analyte-ldh", pleural)
            self.assertIn("analyte-albumin", ascitico)
            self.assertIn("analyte-glucose", lcr)
            # Contenido mínimo de cada informe, según las guías citadas en la migración.
            self.assertTrue({"analyte-fluid-protein", "analyte-fluid-ldh", "analyte-fluid-glucose",
                             "analyte-fluid-ph", "analyte-fluid-cytology"} <= set(pleural))
            self.assertTrue({"analyte-fluid-pmn-abs", "analyte-fluid-albumin",
                             "analyte-fluid-culture"} <= set(ascitico))
            self.assertTrue({"analyte-fluid-rbc", "analyte-fluid-gram", "analyte-fluid-culture",
                             "analyte-fluid-pcr", "analyte-fluid-lactate"} <= set(lcr))
            # El recuento de neutrófilos del líquido ascítico se informa en valor absoluto.
            self.assertNotIn("analyte-fluid-pmn-pct", ascitico)

            rollback = (
                PROJECT_ROOT / "migrations" / "rollback" / "024_fluid_capture_profiles.down.sql"
            ).read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(rollback)
                paneles = connection.execute(
                    "SELECT COUNT(*) FROM lab_panel_templates WHERE id LIKE 'panel-fluid-%'"
                ).fetchone()[0]
                integridad = connection.execute("PRAGMA integrity_check").fetchone()[0]
            # Queda el panel genérico «Estudio de líquido» de la migración 023.
            self.assertEqual(1, paneles)
            self.assertEqual("ok", integridad)

    def test_indication_sheet_migration_is_reversible_and_starts_empty(self) -> None:
        with tempfile.TemporaryDirectory() as tempdir:
            database = Database(Path(tempdir) / "indicaciones.sqlite3")
            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                tablas = {row[0] for row in connection.execute(
                    "SELECT name FROM sqlite_master WHERE type='table'"
                ).fetchall()}
                filas = connection.execute("SELECT COUNT(*) FROM indication_entries").fetchone()[0]
            self.assertIn("indication_entries", tablas)
            self.assertIn("indication_entry_revisions", tablas)
            self.assertEqual(0, filas)

            rollback = (
                PROJECT_ROOT / "migrations" / "rollback" / "026_indication_sheet.down.sql"
            ).read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(rollback)
                restantes = {row[0] for row in connection.execute(
                    "SELECT name FROM sqlite_master WHERE type='table'"
                ).fetchall()}
                integridad = connection.execute("PRAGMA integrity_check").fetchone()[0]
            self.assertNotIn("indication_entries", restantes)
            self.assertEqual("ok", integridad)

    def test_idle_and_lockout_migration_is_reversible_and_keeps_open_sessions(self) -> None:
        """Las sesiones abiertas antes de la migración no se expulsan por un campo nuevo."""
        with tempfile.TemporaryDirectory() as tempdir:
            database = Database(Path(tempdir) / "inactividad.sqlite3")
            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                columnas = {row[1] for row in connection.execute("PRAGMA table_info(sessions)")}
                tablas = {row[0] for row in connection.execute(
                    "SELECT name FROM sqlite_master WHERE type='table'"
                )}
                sin_marca = connection.execute(
                    "SELECT COUNT(*) FROM sessions WHERE last_seen_at IS NULL"
                ).fetchone()[0]
            self.assertIn("last_seen_at", columnas)
            self.assertIn("login_attempts", tablas)
            self.assertEqual(0, sin_marca)

            rollback = (
                PROJECT_ROOT / "migrations" / "rollback" / "027_session_idle_and_login_attempts.down.sql"
            ).read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(rollback)
                restantes = {row[1] for row in connection.execute("PRAGMA table_info(sessions)")}
                integridad = connection.execute("PRAGMA integrity_check").fetchone()[0]
            self.assertNotIn("last_seen_at", restantes)
            self.assertEqual("ok", integridad)

    def test_every_productive_migration_except_the_initial_one_has_a_rollback(self) -> None:
        migrations = sorted(p.name for p in (PROJECT_ROOT / "migrations").glob("*.sql"))
        rollbacks = {p.name for p in (PROJECT_ROOT / "migrations" / "rollback").glob("*.down.sql")}
        missing = [
            name for name in migrations
            if name != "001_initial.sql" and name.replace(".sql", ".down.sql") not in rollbacks
        ]
        self.assertEqual([], missing)

    def test_treatment_refinement_migrations_are_reversible_empty_and_reapplicable(self) -> None:
        with tempfile.TemporaryDirectory() as tempdir:
            database = Database(Path(tempdir) / "treatment-refinement.sqlite3")
            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                columns = {
                    row[1] for row in connection.execute("PRAGMA table_info(hospital_treatments)").fetchall()
                }
                tables = {
                    row[0] for row in connection.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()
                }
                patient_rows = connection.execute("SELECT COUNT(*) FROM patients").fetchone()[0]
            self.assertTrue({"treatment_kind", "category_code", "is_conditional", "condition_text"} <= columns)
            self.assertTrue({
                "medication_reconciliations", "medication_reconciliation_revisions",
                "hospital_treatment_suspensions", "hospital_treatment_suspension_revisions",
            } <= tables)
            self.assertEqual(0, patient_rows)

            versions = [
                "020_conditional_treatments.sql",
                "019_treatment_suspensions.sql",
                "018_medication_reconciliation.sql",
                "017_treatment_categories.sql",
            ]
            with database.connect() as connection:
                for version in versions:
                    rollback = (
                        PROJECT_ROOT / "migrations" / "rollback" / version.replace(".sql", ".down.sql")
                    ).read_text(encoding="utf-8")
                    connection.executescript(rollback)
                    connection.execute("DELETE FROM schema_migrations WHERE version = ?", (version,))
                columns = {
                    row[1] for row in connection.execute("PRAGMA table_info(hospital_treatments)").fetchall()
                }
                tables = {
                    row[0] for row in connection.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()
                }
                integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
            self.assertFalse({"treatment_kind", "category_code", "is_conditional", "condition_text"} & columns)
            self.assertNotIn("medication_reconciliations", tables)
            self.assertNotIn("hospital_treatment_suspensions", tables)
            self.assertEqual("ok", integrity)

            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                applied = connection.execute(
                    "SELECT COUNT(*) FROM schema_migrations WHERE version IN (?,?,?,?)",
                    tuple(reversed(versions)),
                ).fetchone()[0]
                integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
            self.assertEqual(4, applied)
            self.assertEqual("ok", integrity)

    def test_perioperative_migration_is_reversible_empty_and_grants_scoped_capabilities(self) -> None:
        with tempfile.TemporaryDirectory() as tempdir:
            database = Database(Path(tempdir) / "perioperative-migration.sqlite3")
            database.migrate(PROJECT_ROOT / "migrations")
            bootstrap_individual_pilot(
                database,
                email="migration-perioperative@example.test",
                display_name="Profesional perioperatorio ficticio",
                password="migration-perioperative-password",
            )
            with database.connect() as connection:
                tables = {row[0] for row in connection.execute(
                    "SELECT name FROM sqlite_master WHERE type='table'"
                ).fetchall()}
                rows = connection.execute("SELECT COUNT(*) FROM perioperative_records").fetchone()[0]
                capabilities = {row[0] for row in connection.execute(
                    """
                    SELECT value FROM team_memberships tm, json_each(tm.capabilities_json)
                    WHERE value LIKE 'perioperative:%'
                    """
                ).fetchall()}
            self.assertIn("perioperative_records", tables)
            self.assertIn("perioperative_record_revisions", tables)
            self.assertEqual(0, rows)
            self.assertEqual({"perioperative:read", "perioperative:write"}, capabilities)

            rollback = (PROJECT_ROOT / "migrations" / "rollback" / "016_perioperative_module.down.sql").read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(rollback)
                tables = {row[0] for row in connection.execute(
                    "SELECT name FROM sqlite_master WHERE type='table'"
                ).fetchall()}
                capabilities = connection.execute(
                    """
                    SELECT COUNT(*) FROM team_memberships tm, json_each(tm.capabilities_json)
                    WHERE value LIKE 'perioperative:%'
                    """
                ).fetchone()[0]
                integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
            self.assertNotIn("perioperative_records", tables)
            self.assertNotIn("perioperative_record_revisions", tables)
            self.assertEqual(0, capabilities)
            self.assertEqual("ok", integrity)

            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                applied = connection.execute(
                    "SELECT COUNT(*) FROM schema_migrations WHERE version='016_perioperative_module.sql'"
                ).fetchone()[0]
            self.assertEqual(1, applied)

    def test_evolution_edit_recovery_migration_is_reversible_and_empty(self) -> None:
        with tempfile.TemporaryDirectory() as tempdir:
            database = Database(Path(tempdir) / "evolution-edit-recovery.sqlite3")
            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                tables = {row[0] for row in connection.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
                rows = connection.execute("SELECT COUNT(*) FROM evolution_edit_buffers").fetchone()[0]
            self.assertIn("evolution_edit_buffers", tables)
            self.assertEqual(0, rows)

            rollback = (PROJECT_ROOT / "migrations" / "rollback" / "014_evolution_edit_recovery.down.sql").read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(rollback)
                tables = {row[0] for row in connection.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
            self.assertNotIn("evolution_edit_buffers", tables)

            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                tables = {row[0] for row in connection.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()}
            self.assertIn("evolution_edit_buffers", tables)

    def test_round_priority_three_levels_migration_is_reversible(self) -> None:
        with tempfile.TemporaryDirectory() as tempdir:
            database = Database(Path(tempdir) / "round-priority-three-levels.sqlite3")
            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                schema = connection.execute(
                    "SELECT sql FROM sqlite_master WHERE type='table' AND name='round_priorities'"
                ).fetchone()[0]
            self.assertIn("'MEDIUM'", schema)
            self.assertNotIn("'CRITICAL'", schema)

            rollback = (
                PROJECT_ROOT / "migrations" / "rollback" / "013_round_priority_three_levels.down.sql"
            ).read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(rollback)
                connection.execute(
                    "DELETE FROM schema_migrations WHERE version = ?",
                    ("013_round_priority_three_levels.sql",),
                )
                schema = connection.execute(
                    "SELECT sql FROM sqlite_master WHERE type='table' AND name='round_priorities'"
                ).fetchone()[0]
                integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
            self.assertIn("'CRITICAL'", schema)
            self.assertIn("'ROUTINE'", schema)
            self.assertEqual("ok", integrity)

            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                schema = connection.execute(
                    "SELECT sql FROM sqlite_master WHERE type='table' AND name='round_priorities'"
                ).fetchone()[0]
            self.assertIn("'MEDIUM'", schema)

    def test_imaging_capture_safety_migration_is_reversible_and_empty(self) -> None:
        with tempfile.TemporaryDirectory() as tempdir:
            database = Database(Path(tempdir) / "imaging-capture-safety.sqlite3")
            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                tables = {
                    row[0]
                    for row in connection.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()
                }
                columns = {
                    row[1]
                    for row in connection.execute("PRAGMA table_info(imaging_records)").fetchall()
                }
                drafts = connection.execute("SELECT COUNT(*) FROM imaging_capture_drafts").fetchone()[0]
            self.assertIn("imaging_capture_drafts", tables)
            self.assertTrue({"workflow_status", "relevant_finding"} <= columns)
            self.assertEqual(0, drafts)

            rollback = (
                PROJECT_ROOT / "migrations" / "rollback" / "012_imaging_capture_safety.down.sql"
            ).read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(rollback)
                connection.execute(
                    "DELETE FROM schema_migrations WHERE version = ?",
                    ("012_imaging_capture_safety.sql",),
                )
                columns = {
                    row[1]
                    for row in connection.execute("PRAGMA table_info(imaging_records)").fetchall()
                }
                tables = {
                    row[0]
                    for row in connection.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()
                }
                integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
            self.assertNotIn("imaging_capture_drafts", tables)
            self.assertFalse({"workflow_status", "relevant_finding"} & columns)
            self.assertEqual("ok", integrity)

            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                columns = {
                    row[1]
                    for row in connection.execute("PRAGMA table_info(imaging_records)").fetchall()
                }
            self.assertTrue({"workflow_status", "relevant_finding"} <= columns)

    def test_complete_admission_migration_is_reversible_and_empty(self) -> None:
        with tempfile.TemporaryDirectory() as tempdir:
            database = Database(Path(tempdir) / "complete-admission.sqlite3")
            database.migrate(PROJECT_ROOT / "migrations")
            expected_columns = {
                "present_illness_history",
                "allergies_with_reactions",
                "admission_temperature_c",
                "admission_physical_exam",
                "admission_neurologic_status",
            }
            with database.connect() as connection:
                columns = {
                    row[1]
                    for row in connection.execute("PRAGMA table_info(hospital_episodes)").fetchall()
                }
                patient_rows = connection.execute("SELECT COUNT(*) FROM patients").fetchone()[0]
            self.assertTrue(expected_columns <= columns)
            self.assertEqual(0, patient_rows)

            rollback = (
                PROJECT_ROOT / "migrations" / "rollback" / "011_complete_admission_history.down.sql"
            ).read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(rollback)
                connection.execute(
                    "DELETE FROM schema_migrations WHERE version = ?",
                    ("011_complete_admission_history.sql",),
                )
                columns = {
                    row[1]
                    for row in connection.execute("PRAGMA table_info(hospital_episodes)").fetchall()
                }
                integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
            self.assertFalse(expected_columns & columns)
            self.assertEqual("ok", integrity)

            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                columns = {
                    row[1]
                    for row in connection.execute("PRAGMA table_info(hospital_episodes)").fetchall()
                }
            self.assertTrue(expected_columns <= columns)

    def test_lab_entry_preferences_migration_is_reversible_and_empty(self) -> None:
        with tempfile.TemporaryDirectory() as tempdir:
            database = Database(Path(tempdir) / "lab-preferences.sqlite3")
            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                exists = connection.execute(
                    "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='user_analyte_preferences'"
                ).fetchone()[0]
                rows = connection.execute("SELECT COUNT(*) FROM user_analyte_preferences").fetchone()[0]
            self.assertEqual(1, exists)
            self.assertEqual(0, rows)
            rollback = (PROJECT_ROOT / "migrations" / "rollback" / "010_lab_entry_preferences.down.sql").read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(rollback)
                exists = connection.execute(
                    "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='user_analyte_preferences'"
                ).fetchone()[0]
                integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
            self.assertEqual(0, exists)
            self.assertEqual("ok", integrity)

    def test_i1_migration_applies_from_zero_and_has_tested_rollback(self) -> None:
        with tempfile.TemporaryDirectory() as tempdir:
            database = Database(Path(tempdir) / "migration.sqlite3")
            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                tables = {
                    row[0]
                    for row in connection.execute(
                        "SELECT name FROM sqlite_master WHERE type = 'table'"
                    ).fetchall()
                }
            self.assertIn("episode_revisions", tables)
            self.assertIn("episode_intake_items", tables)
            self.assertIn("episode_state_transitions", tables)

            rollback = (
                PROJECT_ROOT
                / "migrations"
                / "rollback"
                / "002_i1_episode_lifecycle.down.sql"
            ).read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(rollback)
            with database.connect() as connection:
                remaining = {
                    row[0]
                    for row in connection.execute(
                        "SELECT name FROM sqlite_master WHERE type = 'table'"
                    ).fetchall()
                }
            self.assertNotIn("episode_revisions", remaining)
            self.assertNotIn("episode_intake_items", remaining)
            self.assertNotIn("episode_state_transitions", remaining)

            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                reapplied = connection.execute(
                    "SELECT COUNT(*) FROM schema_migrations WHERE version = ?",
                    ("002_i1_episode_lifecycle.sql",),
                ).fetchone()[0]
            self.assertEqual(1, reapplied)

    def test_i2_migration_applies_rolls_back_and_reapplies_on_synthetic_database(self) -> None:
        with tempfile.TemporaryDirectory() as tempdir:
            database = Database(Path(tempdir) / "i2-migration.sqlite3")
            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                tables = {
                    row[0]
                    for row in connection.execute(
                        "SELECT name FROM sqlite_master WHERE type = 'table'"
                    ).fetchall()
                }
                integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
                task_columns = {
                    row[1] for row in connection.execute("PRAGMA table_info(clinical_tasks)").fetchall()
                }
                objective_columns = {
                    row[1] for row in connection.execute("PRAGMA table_info(daily_objectives)").fetchall()
                }
            self.assertEqual("ok", integrity)
            self.assertIn("clinical_problems", tables)
            self.assertIn("daily_objectives", tables)
            self.assertIn("human_plan_entries", tables)
            self.assertIn("clinical_tasks", tables)
            self.assertIn("consultation_task_details", tables)
            self.assertIn("closure_note", task_columns)
            self.assertNotIn("close_evidence", task_columns)
            self.assertFalse({"executor_label", "reevaluate_when", "close_criterion"} & task_columns)
            self.assertNotIn("horizon", objective_columns)

            i6_rollback = (PROJECT_ROOT / "migrations" / "rollback" / "008_i6_contingency_metrics.down.sql").read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(i6_rollback)
            i5_rollback = (
                PROJECT_ROOT / "migrations" / "rollback" / "007_i5_continuity.down.sql"
            ).read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(i5_rollback)

            i4_rollback = (
                PROJECT_ROOT / "migrations" / "rollback" / "006_i4_visit_evolution.down.sql"
            ).read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(i4_rollback)

            i3_rollback = (
                PROJECT_ROOT / "migrations" / "rollback" / "005_i3_clinical_encounters_labs.down.sql"
            ).read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(i3_rollback)

            simplification_rollback = (
                PROJECT_ROOT / "migrations" / "rollback" / "004_simplify_task_model.down.sql"
            ).read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(simplification_rollback)
                restored_task_columns = {
                    row[1] for row in connection.execute("PRAGMA table_info(clinical_tasks)").fetchall()
                }
                restored_objective_columns = {
                    row[1] for row in connection.execute("PRAGMA table_info(daily_objectives)").fetchall()
                }
            self.assertIn("close_evidence", restored_task_columns)
            self.assertTrue({"executor_label", "reevaluate_when", "close_criterion"} <= restored_task_columns)
            self.assertIn("horizon", restored_objective_columns)

            rollback = (
                PROJECT_ROOT / "migrations" / "rollback" / "003_i2_management.down.sql"
            ).read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(rollback)
            with database.connect() as connection:
                remaining = {
                    row[0]
                    for row in connection.execute(
                        "SELECT name FROM sqlite_master WHERE type = 'table'"
                    ).fetchall()
                }
                transition_table = connection.execute(
                    "SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name = 'episode_state_transitions'"
                ).fetchone()[0]
            self.assertNotIn("clinical_tasks", remaining)
            self.assertNotIn("clinical_problems", remaining)
            self.assertEqual(1, transition_table)

            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                reapplied = connection.execute(
                    "SELECT COUNT(*) FROM schema_migrations WHERE version = ?",
                    ("003_i2_management.sql",),
                ).fetchone()[0]
                simplification_reapplied = connection.execute(
                    "SELECT COUNT(*) FROM schema_migrations WHERE version = ?",
                    ("004_simplify_task_model.sql",),
                ).fetchone()[0]
                integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
            self.assertEqual(1, reapplied)
            self.assertEqual(1, simplification_reapplied)
            self.assertEqual("ok", integrity)

    def test_i3_migration_has_catalogs_tested_rollback_and_reapplication(self) -> None:
        with tempfile.TemporaryDirectory() as tempdir:
            database = Database(Path(tempdir) / "i3-migration.sqlite3")
            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                tables = {
                    row[0]
                    for row in connection.execute(
                        "SELECT name FROM sqlite_master WHERE type = 'table'"
                    ).fetchall()
                }
                analytes = connection.execute("SELECT COUNT(*) FROM analyte_catalog").fetchone()[0]
                panels = connection.execute("SELECT COUNT(*) FROM lab_panel_templates").fetchone()[0]
                patient_rows = connection.execute("SELECT COUNT(*) FROM patients").fetchone()[0]
            for table in (
                "clinical_encounters",
                "clinical_encounter_components",
                "clinical_devices",
                "lab_results",
                "lab_panel_drafts",
                "lab_text_extraction_drafts",
            ):
                self.assertIn(table, tables)
            self.assertGreaterEqual(analytes, 20)
            self.assertGreaterEqual(panels, 5)
            self.assertEqual(0, patient_rows)

            i6_rollback = (PROJECT_ROOT / "migrations" / "rollback" / "008_i6_contingency_metrics.down.sql").read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(i6_rollback)
            i5_rollback = (
                PROJECT_ROOT / "migrations" / "rollback" / "007_i5_continuity.down.sql"
            ).read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(i5_rollback)

            i4_rollback = (
                PROJECT_ROOT / "migrations" / "rollback" / "006_i4_visit_evolution.down.sql"
            ).read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(i4_rollback)

            rollback = (
                PROJECT_ROOT / "migrations" / "rollback" / "005_i3_clinical_encounters_labs.down.sql"
            ).read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(rollback)
                remaining = {
                    row[0]
                    for row in connection.execute(
                        "SELECT name FROM sqlite_master WHERE type = 'table'"
                    ).fetchall()
                }
                capability_count = connection.execute(
                    """
                    SELECT COUNT(*) FROM team_memberships tm, json_each(tm.capabilities_json)
                    WHERE value IN ('clinical:read','encounter:write','lab:write')
                    """
                ).fetchone()[0]
                integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
            self.assertNotIn("clinical_encounters", remaining)
            self.assertNotIn("lab_results", remaining)
            self.assertEqual(0, capability_count)
            self.assertEqual("ok", integrity)

            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                reapplied = connection.execute(
                    "SELECT COUNT(*) FROM schema_migrations WHERE version = ?",
                    ("005_i3_clinical_encounters_labs.sql",),
                ).fetchone()[0]
                integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
            self.assertEqual(1, reapplied)
            self.assertEqual("ok", integrity)

    def test_i4_migration_rolls_back_and_reapplies_without_patient_content(self) -> None:
        with tempfile.TemporaryDirectory() as tempdir:
            database = Database(Path(tempdir) / "i4-migration.sqlite3")
            database.migrate(PROJECT_ROOT / "migrations")
            expected_tables = {
                "antimicrobial_courses",
                "imaging_records",
                "evolution_drafts",
                "evolution_copy_events",
            }
            with database.connect() as connection:
                tables = {row[0] for row in connection.execute(
                    "SELECT name FROM sqlite_master WHERE type = 'table'"
                ).fetchall()}
                patient_rows = connection.execute("SELECT COUNT(*) FROM patients").fetchone()[0]
            self.assertTrue(expected_tables <= tables)
            self.assertEqual(0, patient_rows)

            i6_rollback = (PROJECT_ROOT / "migrations" / "rollback" / "008_i6_contingency_metrics.down.sql").read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(i6_rollback)
            i5_rollback = (
                PROJECT_ROOT / "migrations" / "rollback" / "007_i5_continuity.down.sql"
            ).read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(i5_rollback)

            rollback = (
                PROJECT_ROOT / "migrations" / "rollback" / "006_i4_visit_evolution.down.sql"
            ).read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(rollback)
                remaining = {row[0] for row in connection.execute(
                    "SELECT name FROM sqlite_master WHERE type = 'table'"
                ).fetchall()}
                integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
            self.assertFalse(expected_tables & remaining)
            self.assertEqual("ok", integrity)

            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                applied = connection.execute(
                    "SELECT COUNT(*) FROM schema_migrations WHERE version = '006_i4_visit_evolution.sql'"
                ).fetchone()[0]
                integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
            self.assertEqual(1, applied)
            self.assertEqual("ok", integrity)

    def test_i5_migration_rolls_back_and_reapplies_without_clinical_mutation(self) -> None:
        with tempfile.TemporaryDirectory() as tempdir:
            database = Database(Path(tempdir) / "i5-migration.sqlite3")
            database.migrate(PROJECT_ROOT / "migrations")
            expected = {"episode_user_reviews", "episode_handoffs"}
            with database.connect() as connection:
                tables = {row[0] for row in connection.execute(
                    "SELECT name FROM sqlite_master WHERE type = 'table'"
                ).fetchall()}
                columns = {row[1] for row in connection.execute(
                    "PRAGMA table_info(hospital_episodes)"
                ).fetchall()}
            self.assertTrue(expected <= tables)
            self.assertTrue({"responsible_user_id", "responsibility_version"} <= columns)

            i6_rollback = (PROJECT_ROOT / "migrations" / "rollback" / "008_i6_contingency_metrics.down.sql").read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(i6_rollback)

            rollback = (PROJECT_ROOT / "migrations" / "rollback" / "007_i5_continuity.down.sql").read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(rollback)
                remaining = {row[0] for row in connection.execute(
                    "SELECT name FROM sqlite_master WHERE type = 'table'"
                ).fetchall()}
                columns = {row[1] for row in connection.execute(
                    "PRAGMA table_info(hospital_episodes)"
                ).fetchall()}
                integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
            self.assertFalse(expected & remaining)
            self.assertFalse({"responsible_user_id", "responsibility_version"} & columns)
            self.assertEqual("ok", integrity)

            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                applied = connection.execute(
                    "SELECT COUNT(*) FROM schema_migrations WHERE version = '007_i5_continuity.sql'"
                ).fetchone()[0]
                integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
            self.assertEqual(1, applied)
            self.assertEqual("ok", integrity)

    def test_i6_metrics_migration_is_reversible_and_contains_no_patient_rows(self) -> None:
        with tempfile.TemporaryDirectory() as tempdir:
            database = Database(Path(tempdir) / "i6-migration.sqlite3")
            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                exists = connection.execute(
                    "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='workflow_metric_events'"
                ).fetchone()[0]
                rows = connection.execute("SELECT COUNT(*) FROM workflow_metric_events").fetchone()[0]
            self.assertEqual(1, exists)
            self.assertEqual(0, rows)
            rollback = (PROJECT_ROOT / "migrations" / "rollback" / "008_i6_contingency_metrics.down.sql").read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(rollback)
                exists = connection.execute(
                    "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='workflow_metric_events'"
                ).fetchone()[0]
                integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
            self.assertEqual(0, exists)
            self.assertEqual("ok", integrity)
            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                applied = connection.execute(
                    "SELECT COUNT(*) FROM schema_migrations WHERE version='008_i6_contingency_metrics.sql'"
                ).fetchone()[0]
            self.assertEqual(1, applied)

    def test_i7_evidence_migration_is_versioned_reversible_and_empty_of_patient_content(self) -> None:
        with tempfile.TemporaryDirectory() as tempdir:
            database = Database(Path(tempdir) / "i7-migration.sqlite3")
            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                entries = connection.execute("SELECT COUNT(*) FROM evidence_library_entries").fetchone()[0]
                evaluations = connection.execute("SELECT COUNT(*) FROM clinical_suggestion_evaluations").fetchone()[0]
                entry = connection.execute(
                    "SELECT card_version, card_revision_date, committee_status, content_sha256 FROM evidence_library_entries"
                ).fetchone()
            self.assertEqual(1, entries)
            self.assertEqual(0, evaluations)
            self.assertEqual("0.3", entry["card_version"])
            self.assertEqual("2026-08-09", entry["card_revision_date"])
            self.assertEqual("DRAFT", entry["committee_status"])
            self.assertEqual(64, len(entry["content_sha256"]))

            rollback = (PROJECT_ROOT / "migrations" / "rollback" / "009_i7_silent_evidence.down.sql").read_text(encoding="utf-8")
            with database.connect() as connection:
                connection.executescript(rollback)
                tables = {row[0] for row in connection.execute(
                    "SELECT name FROM sqlite_master WHERE type='table'"
                ).fetchall()}
                capability_count = connection.execute(
                    """
                    SELECT COUNT(*) FROM team_memberships tm, json_each(tm.capabilities_json)
                    WHERE value IN ('evidence:read','evidence:evaluate','evidence:configure')
                    """
                ).fetchone()[0]
                integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
            self.assertNotIn("evidence_library_entries", tables)
            self.assertNotIn("clinical_suggestion_evaluations", tables)
            self.assertEqual(0, capability_count)
            self.assertEqual("ok", integrity)

            database.migrate(PROJECT_ROOT / "migrations")
            with database.connect() as connection:
                applied = connection.execute(
                    "SELECT COUNT(*) FROM schema_migrations WHERE version='009_i7_silent_evidence.sql'"
                ).fetchone()[0]
            self.assertEqual(1, applied)


if __name__ == "__main__":
    unittest.main()
