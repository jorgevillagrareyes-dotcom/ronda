from pathlib import Path
import tempfile
import sys
import unittest


PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.bootstrap import bootstrap_individual_pilot  # noqa: E402
from wardos.database import Database  # noqa: E402
from wardos.management import (  # noqa: E402
    CONSULTATION_TRANSITIONS,
    OBJECTIVE_TRANSITIONS,
    PROBLEM_TRANSITIONS,
    TASK_TRANSITIONS,
    add_task_dependency,
    create_consultation,
    create_objective,
    create_plan_entry,
    create_problem,
    create_task,
    get_management_bundle,
    get_task_history,
    list_tasks,
    transition_consultation,
    transition_objective,
    transition_problem,
    transition_task,
    update_plan_entry,
    update_problem,
    update_task,
    validate_open_task_reconciliation,
)
from wardos.repository import (  # noqa: E402
    ConflictError,
    create_episode,
    get_episode,
    transition_episode,
)
from wardos.security import SessionPrincipal  # noqa: E402


def principal_for(database: Database, email: str) -> SessionPrincipal:
    with database.connect() as connection:
        row = connection.execute(
            """
            SELECT u.id AS user_id, u.email, u.display_name,
                   'test-csrf' AS csrf_token,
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


class ManagementDomainTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tempdir = tempfile.TemporaryDirectory()
        self.database = Database(Path(self.tempdir.name) / "management.sqlite3")
        self.database.migrate(PROJECT_ROOT / "migrations")
        bootstrap_individual_pilot(
            self.database,
            email="manager-a@example.test",
            display_name="Médico ficticio A",
            password="manager-a-password",
        )
        bootstrap_individual_pilot(
            self.database,
            email="manager-b@example.test",
            display_name="Médico ficticio B",
            password="manager-b-password",
        )
        self.user_a = principal_for(self.database, "manager-a@example.test")
        self.user_b = principal_for(self.database, "manager-b@example.test")
        with self.database.transaction() as connection:
            self.episode = create_episode(
                connection,
                self.user_a,
                {
                    "displayAlias": "Caso I2 ficticio",
                    "ageYears": None,
                    "carePathway": "URGENT",
                    "reasonForAdmission": "Dolor abdominal ficticio",
                    "fictionalConfirmed": True,
                },
                "setup-episode",
            )

    def tearDown(self) -> None:
        self.tempdir.cleanup()

    def create_problem(self):
        with self.database.transaction() as connection:
            return create_problem(
                connection,
                self.user_a,
                self.episode["id"],
                {
                    "title": "Problema abdominal en evaluación",
                    "problemType": "PRIMARY",
                    "currentSummary": "Resumen escrito con datos ficticios",
                },
                "create-problem",
            )

    def create_task(self, title="Revisar resultado ficticio", priority="ROUTINE"):
        with self.database.transaction() as connection:
            return create_task(
                connection,
                self.user_a,
                self.episode["id"],
                {
                    "title": title,
                    "ownerUserId": self.user_a.user_id,
                    "priority": priority,
                    "priorityReason": "Riesgo ficticio visible" if priority in {"CRITICAL", "HIGH"} else None,
                },
                "create-task",
            )

    def test_problem_objective_plan_task_and_visit_bundle(self) -> None:
        problem = self.create_problem()
        self.assertEqual("EVALUATING", problem["status"])
        with self.database.transaction() as connection:
            active = transition_problem(
                connection,
                self.user_a,
                problem["id"],
                {"expectedVersion": 1, "targetStatus": "ACTIVE", "changeReason": "Diagnóstico ficticio confirmado por usuario"},
                "activate-problem",
            )
            updated_problem = update_problem(
                connection,
                self.user_a,
                problem["id"],
                {"expectedVersion": 2, "currentSummary": "Evolución ficticia estable según usuario", "changeReason": "Actualizar evaluación humana"},
                "update-problem",
            )
            objective = create_objective(
                connection,
                self.user_a,
                self.episode["id"],
                {
                    "problemId": problem["id"],
                    "formulation": "Definir conducta ficticia durante la jornada",
                    "observableCriteria": "Decisión humana registrada",
                },
                "create-objective",
            )
            objective = transition_objective(
                connection,
                self.user_a,
                objective["id"],
                {"expectedVersion": 1, "targetState": "ACTIVE", "changeReason": "Objetivo adoptado por el usuario"},
                "activate-objective",
            )
            plan = create_plan_entry(
                connection,
                self.user_a,
                self.episode["id"],
                {
                    "problemId": problem["id"],
                    "text": "Revisar resultado ficticio y registrar decisión humana",
                    "actionType": "DIAGNOSTIC",
                },
                "create-plan",
            )
            plan = update_plan_entry(
                connection,
                self.user_a,
                plan["id"],
                {"expectedVersion": 1, "text": "Revisar resultado ficticio, interpretarlo y registrar decisión humana", "changeReason": "Precisar el plan humano"},
                "update-plan",
            )
            task = create_task(
                connection,
                self.user_a,
                self.episode["id"],
                {
                    "problemId": problem["id"],
                    "planEntryId": plan["id"],
                    "title": "Revisar resultado ficticio",
                    "ownerUserId": self.user_a.user_id,
                    "priority": "HIGH",
                    "priorityReason": "Puede modificar el plan ficticio del turno",
                    "source": "HUMAN_PLAN",
                },
                "create-linked-task",
            )
            task = transition_task(
                connection,
                self.user_a,
                task["id"],
                {"expectedVersion": 1, "targetStatus": "PENDING", "reason": "Tarea confirmada por el usuario"},
                "activate-task",
            )
        self.assertEqual("ACTIVE", active["status"])
        self.assertEqual(3, updated_problem["version"])
        self.assertEqual("ACTIVE", objective["state"])
        self.assertEqual(2, plan["version"])
        self.assertEqual("PENDING", task["status"])
        with self.database.connect() as connection:
            bundle = get_management_bundle(connection, self.user_a, self.episode["id"])
            audit_count = connection.execute(
                "SELECT COUNT(*) FROM audit_events WHERE team_id = ? AND entity_type IN ('ClinicalProblem','DailyObjective','HumanPlanEntry','ClinicalTask')",
                (self.user_a.team_id,),
            ).fetchone()[0]
        self.assertEqual(1, bundle["counts"]["activeProblems"])
        self.assertEqual(1, bundle["counts"]["activeObjectives"])
        self.assertEqual(1, bundle["counts"]["openTasks"])
        self.assertEqual("NOT_RECORDED", bundle["visitSummary"]["historyAndTrajectory"]["state"])
        self.assertEqual("NOT_RECORDED", bundle["visitSummary"]["resultsAndTrends"]["state"])
        self.assertGreaterEqual(audit_count, 8)

    def test_task_close_accepts_optional_note_and_can_reopen_without_confirmation(self) -> None:
        task = self.create_task(priority="CRITICAL")
        with self.database.transaction() as connection:
            task = transition_task(
                connection,
                self.user_a,
                task["id"],
                {"expectedVersion": 1, "targetStatus": "PENDING", "reason": "Tarea crítica ficticia activada"},
                "activate-critical",
            )
        with self.database.transaction() as connection:
            completed = transition_task(
                connection,
                self.user_a,
                task["id"],
                {"expectedVersion": 2, "targetStatus": "COMPLETED", "closureNote": "Resultado ficticio revisado y decisión registrada"},
                "close-critical",
            )
            reopened = transition_task(
                connection,
                self.user_a,
                task["id"],
                {"expectedVersion": 3, "targetStatus": "PENDING", "reason": "El resultado ficticio fue insuficiente"},
                "reopen-critical",
            )
        self.assertEqual("COMPLETED", completed["status"])
        self.assertEqual("Resultado ficticio revisado y decisión registrada", completed["closure_note"])
        self.assertEqual("Cierre explícito de tarea", completed["status_reason"])
        self.assertEqual("PENDING", reopened["status"])
        self.assertIsNone(reopened["closure_note"])
        with self.database.connect() as connection:
            history = get_task_history(connection, self.user_a, task["id"])
        self.assertEqual(4, len(history["revisions"]))
        self.assertEqual(4, len(history["transitions"]))

    def test_stale_task_conflict_and_cross_team_isolation(self) -> None:
        task = self.create_task()
        with self.database.transaction() as connection:
            updated = update_task(
                connection,
                self.user_a,
                task["id"],
                {"expectedVersion": 1, "description": "Contexto ficticio actualizado", "changeReason": "Agregar contexto"},
                "update-task",
            )
        self.assertEqual(2, updated["version"])
        with self.database.transaction() as connection:
            with self.assertRaises(ConflictError):
                update_task(
                    connection,
                    self.user_a,
                    task["id"],
                    {"expectedVersion": 1, "description": "Sobrescritura prohibida", "changeReason": "Copia antigua"},
                    "stale-task",
                )
            with self.assertRaisesRegex(LookupError, "no encontrada"):
                update_task(
                    connection,
                    self.user_b,
                    task["id"],
                    {"expectedVersion": 2, "description": "Cruce prohibido", "changeReason": "Otro equipo"},
                    "cross-team-task",
                )
        with self.database.connect() as connection:
            with self.assertRaisesRegex(LookupError, "Episodio"):
                get_management_bundle(connection, self.user_b, self.episode["id"])
            current = get_task_history(connection, self.user_a, task["id"])["task"]
        self.assertEqual("Contexto ficticio actualizado", current["description"])

    def test_dependencies_never_complete_dependents_and_cycles_are_rejected(self) -> None:
        first = self.create_task("Obtener resultado ficticio")
        second = self.create_task("Tomar decisión humana posterior")
        with self.database.transaction() as connection:
            dependency = add_task_dependency(
                connection,
                self.user_a,
                second["id"],
                {"dependsOnTaskId": first["id"], "relationship": "WAITS_FOR_RESULT"},
                "add-dependency",
            )
            with self.assertRaisesRegex(ValueError, "ciclo"):
                add_task_dependency(
                    connection,
                    self.user_a,
                    first["id"],
                    {"dependsOnTaskId": second["id"], "relationship": "BLOCKED_BY"},
                    "cycle-dependency",
                )
            first = transition_task(
                connection,
                self.user_a,
                first["id"],
                {"expectedVersion": 1, "targetStatus": "PENDING", "reason": "Tarea precedente activada"},
                "activate-first",
            )
            first = transition_task(
                connection,
                self.user_a,
                first["id"],
                {"expectedVersion": 2, "targetStatus": "COMPLETED", "reason": "Resultado ficticio revisado", "closureNote": "Revisión humana ficticia registrada"},
                "complete-first",
            )
        self.assertTrue(dependency["active"])
        self.assertEqual("COMPLETED", first["status"])
        with self.database.connect() as connection:
            second_current = get_task_history(connection, self.user_a, second["id"])["task"]
        self.assertEqual("DRAFT", second_current["status"])

    def test_paper_consultation_never_equates_delivery_with_response(self) -> None:
        with self.database.transaction() as connection:
            consult = create_consultation(
                connection,
                self.user_a,
                self.episode["id"],
                {
                    "specialty": "Especialidad ficticia",
                    "questionText": "Evaluar pregunta clínica completamente ficticia",
                    "ownerUserId": self.user_a.user_id,
                    "priority": "ROUTINE",
                },
                "create-consultation",
            )
            consult = transition_consultation(
                connection,
                self.user_a,
                consult["id"],
                {"expectedVersion": 1, "expectedTaskVersion": 1, "targetStatus": "PAPER_READY", "reason": "Papel ficticio preparado"},
                "paper-ready",
            )
            consult = transition_consultation(
                connection,
                self.user_a,
                consult["id"],
                {"expectedVersion": 2, "expectedTaskVersion": 2, "targetStatus": "DELIVERED", "reason": "Papel ficticio entregado"},
                "delivered",
            )
        self.assertEqual("DELIVERED", consult["consultation"]["paper_status"])
        self.assertEqual("WAITING", consult["status"])
        self.assertIsNone(consult["consultation"]["response_summary"])
        with self.database.transaction() as connection:
            versions = [(3, "RECEIVED"), (4, "AWAITING_EVALUATION"), (5, "RESPONSE_AVAILABLE")]
            for version, target in versions:
                consult = transition_consultation(
                    connection,
                    self.user_a,
                    consult["id"],
                    {"expectedVersion": version, "expectedTaskVersion": 3, "targetStatus": target, "reason": f"Avance ficticio {target}"},
                    f"consult-{target}",
                )
            consult = transition_consultation(
                connection,
                self.user_a,
                consult["id"],
                {"expectedVersion": 6, "expectedTaskVersion": 3, "targetStatus": "RESPONSE_REVIEWED", "reason": "Respuesta ficticia revisada", "responseSummary": "Síntesis ficticia transcrita y revisada"},
                "response-reviewed",
            )
            consult = transition_consultation(
                connection,
                self.user_a,
                consult["id"],
                {"expectedVersion": 7, "expectedTaskVersion": 4, "targetStatus": "CLOSED", "reason": "Decisión humana ficticia registrada", "closureNote": "Respuesta revisada y decisión ficticia documentada"},
                "close-consultation",
            )
        self.assertEqual("CLOSED", consult["consultation"]["paper_status"])
        self.assertEqual("COMPLETED", consult["status"])
        with self.database.connect() as connection:
            history = get_task_history(connection, self.user_a, consult["id"])
        self.assertEqual(8, len(history["consultationRevisions"]))
        self.assertEqual("CLOSED", history["consultationRevisions"][0]["snapshot"]["paper_status"])
        self.assertIn("Síntesis ficticia", history["consultationRevisions"][0]["snapshot"]["response_summary"])

    def test_itemized_reconciliation_is_complete_and_non_destructive(self) -> None:
        first = self.create_task("Mantener pendiente ficticio")
        second = self.create_task("Cancelar pendiente ficticio")
        with self.database.transaction() as connection:
            active = transition_episode(
                connection,
                self.user_a,
                self.episode["id"],
                {"expectedVersion": 1, "targetStatus": "ACTIVE", "reason": "Ingreso ficticio revisado"},
                "activate-episode",
            )
        with self.database.transaction() as connection:
            with self.assertRaisesRegex(ValueError, "exactamente todas"):
                transition_episode(
                    connection,
                    self.user_a,
                    self.episode["id"],
                    {
                        "expectedVersion": active["version"],
                        "targetStatus": "DISCHARGED",
                        "reason": "Alta ficticia incompleta",
                        "workReconciliation": {
                            "summary": "Falta una tarea a propósito",
                            "items": [{"taskId": first["id"], "action": "RETAINED_WITH_OWNER", "note": "Mantener responsable ficticio"}],
                        },
                    },
                    "incomplete-reconciliation",
                )
        with self.database.connect() as connection:
            still_active = get_episode(connection, self.user_a, self.episode["id"])
        self.assertEqual("ACTIVE", still_active["status"])
        with self.database.transaction() as connection:
            discharged = transition_episode(
                connection,
                self.user_a,
                self.episode["id"],
                {
                    "expectedVersion": active["version"],
                    "targetStatus": "DISCHARGED",
                    "reason": "Alta ficticia reconciliada",
                    "workReconciliation": {
                        "summary": "Dos tareas ficticias reconciliadas individualmente",
                        "items": [
                            {"taskId": first["id"], "action": "RETAINED_WITH_OWNER", "note": "Seguimiento ficticio continúa con responsable"},
                            {"taskId": second["id"], "action": "CANCELLED_WITH_REASON", "note": "Tarea ficticia dejó de ser necesaria"},
                        ],
                    },
                },
                "complete-reconciliation",
            )
        self.assertEqual("DISCHARGED", discharged["status"])
        with self.database.connect() as connection:
            rows = connection.execute(
                "SELECT id, status FROM clinical_tasks WHERE episode_id = ? ORDER BY id",
                (self.episode["id"],),
            ).fetchall()
            reconciliations = connection.execute(
                "SELECT COUNT(*) FROM episode_task_reconciliations WHERE episode_id = ?",
                (self.episode["id"],),
            ).fetchone()[0]
        self.assertEqual(2, len(rows))
        self.assertEqual({"DRAFT", "CANCELLED"}, {row["status"] for row in rows})
        self.assertEqual(2, reconciliations)

    def test_reconciliation_rejects_duplicate_task_entries(self) -> None:
        task = self.create_task()
        entry = {"taskId": task["id"], "action": "RETAINED_WITH_OWNER", "note": "Nota sintética"}
        with self.database.connect() as connection:
            with self.assertRaisesRegex(ValueError, "repetidas"):
                validate_open_task_reconciliation(connection, self.user_a, self.episode["id"], {
                    "summary": "Una tarea no puede tener dos destinos",
                    "items": [entry, {**entry, "action": "CANCELLED_WITH_REASON"}],
                })

    def test_critical_reconciliation_requires_explicit_confirmation(self) -> None:
        task = self.create_task(priority="CRITICAL")
        reconciliation = {"summary": "Cancelación sintética controlada", "items": [{
            "taskId": task["id"], "action": "CANCELLED_WITH_REASON", "note": "Motivo ficticio",
        }]}
        with self.database.connect() as connection:
            with self.assertRaisesRegex(ValueError, "confirmación reforzada"):
                validate_open_task_reconciliation(connection, self.user_a, self.episode["id"], reconciliation)
            reconciliation["items"][0]["confirmCritical"] = True
            count, _ = validate_open_task_reconciliation(connection, self.user_a, self.episode["id"], reconciliation)
        self.assertEqual(1, count)

    def test_suggestion_never_creates_task_without_explicit_human_action(self) -> None:
        with self.database.transaction() as connection:
            with self.assertRaisesRegex(ValueError, "acción humana explícita"):
                create_task(
                    connection,
                    self.user_a,
                    self.episode["id"],
                    {
                        "title": "Propuesta ficticia no confirmada",
                        "source": "SUGGESTION_EXPLICIT",
                    },
                    "suggestion-not-explicit",
                )
            task = create_task(
                connection,
                self.user_a,
                self.episode["id"],
                {
                    "title": "Propuesta ficticia convertida por usuario",
                    "source": "SUGGESTION_EXPLICIT",
                    "explicitHumanAction": True,
                },
                "suggestion-explicit",
            )
        self.assertEqual("DRAFT", task["status"])
        self.assertEqual("SUGGESTION_EXPLICIT", task["source"])

    def test_retired_task_fields_are_rejected_instead_of_silently_discarded(self) -> None:
        with self.database.transaction() as connection:
            with self.assertRaisesRegex(ValueError, "retirados"):
                create_task(
                    connection,
                    self.user_a,
                    self.episode["id"],
                    {"title": "Tarea con contrato antiguo", "closeCriterion": "ACTION_EXECUTED"},
                    "retired-task-field",
                )
            with self.assertRaisesRegex(ValueError, "retirados"):
                create_plan_entry(
                    connection,
                    self.user_a,
                    self.episode["id"],
                    {"text": "Plan con campo antiguo", "horizon": "Hoy"},
                    "retired-plan-field",
                )

    def test_task_center_filters_and_exposes_definition_of_new(self) -> None:
        self.create_task("Tarea crítica ficticia", priority="CRITICAL")
        self.create_task("Tarea habitual ficticia")
        with self.database.transaction() as connection:
            unassigned_task = create_task(
                connection,
                self.user_a,
                self.episode["id"],
                {"title": "Tarea ficticia sin asignación"},
                "create-unassigned-task",
            )
        with self.database.connect() as connection:
            critical = list_tasks(connection, self.user_a, view="CRITICAL")
            unassigned = list_tasks(connection, self.user_a, view="UNASSIGNED")
            new = list_tasks(connection, self.user_a, view="NEW")
        self.assertEqual(1, len(critical["items"]))
        self.assertEqual([unassigned_task["id"]], [item["id"] for item in unassigned["items"]])
        self.assertEqual(3, len(new["items"]))
        self.assertIn("definición temporal", new["newDefinition"])

    def test_transition_graphs_match_domain_and_contain_no_approval_state(self) -> None:
        self.assertEqual(
            {"ACTIVE", "RESOLVED", "INACTIVE_ERROR"},
            set(PROBLEM_TRANSITIONS["EVALUATING"]),
        )
        self.assertEqual(
            {"MET", "NOT_MET", "REFRAMED", "CANCELLED"},
            set(OBJECTIVE_TRANSITIONS["ACTIVE"]),
        )
        self.assertEqual(
            {"IN_PROGRESS", "WAITING", "COMPLETED", "CANCELLED", "NOT_DONE"},
            set(TASK_TRANSITIONS["PENDING"]),
        )
        self.assertEqual(
            {"RECEIVED", "REJECTED", "NOT_DONE", "CANCELLED"},
            set(CONSULTATION_TRANSITIONS["DELIVERED"]),
        )
        all_states = {
            state
            for graph in (PROBLEM_TRANSITIONS, OBJECTIVE_TRANSITIONS, TASK_TRANSITIONS, CONSULTATION_TRANSITIONS)
            for source, targets in graph.items()
            for state in (source, *targets)
        }
        self.assertFalse({"APPROVED", "READY_FOR_REVIEW", "SUPERVISED"} & all_states)

    def test_plan_to_task_duplicate_is_rejected_without_silent_copy(self) -> None:
        problem = self.create_problem()
        with self.database.transaction() as connection:
            plan = create_plan_entry(
                connection,
                self.user_a,
                self.episode["id"],
                {
                    "problemId": problem["id"],
                    "text": "Plan humano ficticio para conversión explícita",
                    "actionType": "MONITORING",
                },
                "plan-for-duplicate",
            )
            first = create_task(
                connection,
                self.user_a,
                self.episode["id"],
                {
                    "planEntryId": plan["id"],
                    "title": "Verificar condición ficticia",
                    "source": "HUMAN_PLAN",
                },
                "first-plan-task",
            )
            with self.assertRaisesRegex(ValueError, "Ya existe"):
                create_task(
                    connection,
                    self.user_a,
                    self.episode["id"],
                    {
                        "planEntryId": plan["id"],
                        "title": "Verificar condición ficticia",
                        "source": "HUMAN_PLAN",
                    },
                    "duplicate-plan-task",
                )
        self.assertEqual("DRAFT", first["status"])


if __name__ == "__main__":
    unittest.main()
