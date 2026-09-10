"""Recorrido manual reproducible I1–I2 sobre una base temporal ficticia.

No lee ni modifica ``data/wardos.sqlite3``. Falla ante cualquier herencia,
transición inválida o pérdida de trazabilidad detectada por el guion.
"""

from pathlib import Path
import json
import sys
import tempfile


PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.bootstrap import bootstrap_individual_pilot  # noqa: E402
from wardos.database import Database  # noqa: E402
from wardos.management import create_problem, create_task, get_management_bundle, transition_task  # noqa: E402
from wardos.repository import (  # noqa: E402
    create_episode,
    get_episode,
    get_episode_history,
    list_episodes,
    transition_episode,
    update_episode,
    update_priority,
)
from wardos.security import SessionPrincipal  # noqa: E402


def principal(database: Database) -> SessionPrincipal:
    with database.connect() as connection:
        row = connection.execute(
            """
            SELECT u.id AS user_id, u.email, u.display_name,
                   'validation-csrf' AS csrf_token,
                   ct.id AS team_id, ct.name AS team_name
            FROM users u
            JOIN team_memberships tm ON tm.user_id = u.id
            JOIN care_teams ct ON ct.id = tm.team_id
            LIMIT 1
            """
        ).fetchone()
    return SessionPrincipal(**dict(row))


def main() -> None:
    with tempfile.TemporaryDirectory(prefix="wardos-synthetic-validation-") as tempdir:
        database = Database(Path(tempdir) / "validation.sqlite3")
        database.migrate(PROJECT_ROOT / "migrations")
        bootstrap_individual_pilot(
            database,
            email="validation@example.test",
            display_name="Validador ficticio",
            password="validation-password",
        )
        user = principal(database)

        with database.transaction() as connection:
            first = create_episode(
                connection,
                user,
                {
                    "displayAlias": "Caso ficticio urgente Alfa",
                    "ageYears": 45,
                    "carePathway": "URGENT",
                    "reasonForAdmission": "Dolor abdominal enteramente ficticio",
                    "location": "Cama ficticia A",
                    "fictionalConfirmed": True,
                },
                "manual-first",
            )
            second = create_episode(
                connection,
                user,
                {
                    "displayAlias": "Caso ficticio electivo Beta",
                    "fictionalConfirmed": True,
                },
                "manual-second",
            )

        assert first["patient_id"] != second["patient_id"]
        assert second["age_years"] is None
        assert second["care_pathway"] is None
        assert second["reason_for_admission"] is None
        assert second["location"] is None

        with database.transaction() as connection:
            first = update_episode(
                connection,
                user,
                first["id"],
                {
                    "expectedVersion": first["version"],
                    "reasonForAdmission": "Dolor abdominal ficticio, ampliado por el usuario",
                    "changeReason": "Completar contexto de simulación",
                },
                "manual-edit",
            )
            first = update_priority(
                connection,
                user,
                first["id"],
                {
                    "expectedPriorityVersion": first["priority_version"],
                    "priority": "HIGH",
                    "reason": "Requiere evaluación ficticia temprana",
                },
                "manual-priority",
            )
            first = transition_episode(
                connection,
                user,
                first["id"],
                {
                    "expectedVersion": first["version"],
                    "targetStatus": "ACTIVE",
                    "reason": "Ingreso ficticio revisado",
                },
                "manual-activate",
            )
            problem = create_problem(
                connection,
                user,
                first["id"],
                {
                    "title": "Problema abdominal ficticio",
                    "problemType": "PRIMARY",
                    "currentSummary": "Evaluación humana ficticia",
                },
                "manual-problem",
            )
            task = create_task(
                connection,
                user,
                first["id"],
                {
                    "problemId": problem["id"],
                    "title": "Revisar resultado ficticio",
                    "ownerUserId": user.user_id,
                    "priority": "HIGH",
                    "priorityReason": "Resultado ficticio puede cambiar el plan",
                    "closeCriterion": "RESULT_REVIEWED",
                },
                "manual-task",
            )
            task = transition_task(
                connection,
                user,
                task["id"],
                {
                    "expectedVersion": task["version"],
                    "targetStatus": "PENDING",
                    "reason": "Tarea ficticia confirmada por usuario",
                },
                "manual-task-active",
            )

        with database.connect() as connection:
            search = list_episodes(connection, user, query="ampliado", priority="HIGH")
        assert [item["id"] for item in search] == [first["id"]]

        with database.transaction() as connection:
            first = transition_episode(
                connection,
                user,
                first["id"],
                {
                    "expectedVersion": first["version"],
                    "targetStatus": "TRANSFER",
                    "reason": "Traslado ficticio controlado",
                    "workReconciliation": {
                        "summary": "Trabajo ficticio reconciliado",
                        "items": [
                            {
                                "taskId": task["id"],
                                "action": "RETAINED_WITH_OWNER",
                                "note": "El responsable ficticio mantiene seguimiento",
                            }
                        ],
                    },
                },
                "manual-transfer",
            )
            first = transition_episode(
                connection,
                user,
                first["id"],
                {
                    "expectedVersion": first["version"],
                    "targetStatus": "ACTIVE",
                    "reason": "Recepción ficticia del traslado",
                },
                "manual-receive",
            )
            first = transition_episode(
                connection,
                user,
                first["id"],
                {
                    "expectedVersion": first["version"],
                    "targetStatus": "DISCHARGED",
                    "reason": "Alta ficticia controlada",
                    "workReconciliation": {
                        "summary": "Trabajo ficticio cerrado sin eliminación",
                        "items": [
                            {
                                "taskId": task["id"],
                                "action": "CANCELLED_WITH_REASON",
                                "note": "La tarea ficticia dejó de ser necesaria al alta",
                            }
                        ],
                    },
                },
                "manual-discharge",
            )

        with database.connect() as connection:
            current_second = get_episode(connection, user, second["id"])
            history = get_episode_history(connection, user, first["id"])
            management = get_management_bundle(connection, user, first["id"])
            integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
        assert current_second["reason_for_admission"] is None
        assert management["tasks"][0]["status"] == "CANCELLED"
        assert len(history["transitions"]) == 5
        assert integrity == "ok"

        print(
            json.dumps(
                {
                    "result": "ok",
                    "dataPolicy": "synthetic-only",
                    "episodesCreated": 2,
                    "inheritanceDetected": False,
                    "finalFirstStatus": first["status"],
                    "secondEpisodeReasonState": "MISSING",
                    "episodeTransitions": len(history["transitions"]),
                    "taskFinalStatus": management["tasks"][0]["status"],
                    "integrity": integrity,
                },
                ensure_ascii=False,
            )
        )


if __name__ == "__main__":
    main()
