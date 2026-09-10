from __future__ import annotations

import argparse
from pathlib import Path
import sys


PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.clinical import (  # noqa: E402
    confirm_encounter,
    create_encounter,
    create_lab_result,
    save_encounter_draft,
)
from wardos.database import Database  # noqa: E402
from wardos.composition import (  # noqa: E402
    compose_evolution_draft,
    create_antimicrobial_course,
    save_evolution_draft,
)
from wardos.management import (  # noqa: E402
    create_objective,
    create_plan_entry,
    create_problem,
    create_task,
    transition_task,
)
from wardos.security import SessionPrincipal  # noqa: E402
from wardos.repository import get_episode, update_episode  # noqa: E402


FIXTURE_PERIOD = "2026-08-13T08:00:00-04:00"
FIXTURE_SAMPLE = "2026-08-13"


def principal_for_first_user(database: Database) -> SessionPrincipal:
    with database.connect() as connection:
        row = connection.execute(
            """
            SELECT u.id AS user_id, u.email, u.display_name,
                   'visit-mode-qa-csrf' AS csrf_token,
                   ct.id AS team_id, ct.name AS team_name
            FROM users u
            JOIN team_memberships tm ON tm.user_id = u.id AND tm.active = 1
            JOIN care_teams ct ON ct.id = tm.team_id
            ORDER BY u.created_at
            LIMIT 1
            """
        ).fetchone()
    if not row:
        raise RuntimeError("La base aislada no tiene un usuario para la validación visual")
    return SessionPrincipal(**dict(row))


def seed(database_path: Path, alias: str) -> None:
    database = Database(database_path)
    principal = principal_for_first_user(database)
    with database.transaction() as connection:
        episode = connection.execute(
            """
            SELECT e.id
            FROM hospital_episodes e
            JOIN patients p ON p.id = e.patient_id AND p.team_id = e.team_id
            WHERE e.team_id = ? AND p.display_alias = ?
            """,
            (principal.team_id, alias),
        ).fetchone()
        if not episode:
            raise RuntimeError(f"No existe el episodio sintético {alias!r}")
        episode_id = episode["id"]

        episode_record = get_episode(connection, principal, episode_id)
        if episode_record and not episode_record["admission_profile"].get("regularMedications"):
            update_episode(
                connection,
                principal,
                episode_id,
                {
                    "expectedVersion": episode_record["version"],
                    "regularMedications": "Losartán ficticio 50 mg por vía oral cada 24 horas",
                    "changeReason": "Dato sintético para validar tratamiento habitual",
                },
                "visit-mode-qa-regular-medication",
            )

        existing = connection.execute(
            """
            SELECT id FROM clinical_encounters
            WHERE episode_id = ? AND period_start = ?
            """,
            (episode_id, FIXTURE_PERIOD),
        ).fetchone()
        if not existing:
            encounter = create_encounter(
                connection,
                principal,
                episode_id,
                {
                    "encounterType": "DAILY",
                    "periodStart": FIXTURE_PERIOD,
                    "periodEnd": FIXTURE_PERIOD,
                },
                "visit-mode-qa-encounter-create",
            )
            saved = save_encounter_draft(
                connection,
                principal,
                encounter["id"],
                {
                    "expectedVersion": encounter["version"],
                    "components": {
                        "SUBJECTIVE": {
                            "state": "RECORDED",
                            "content": {
                                "narrative": {
                                    "state": "RECORDED",
                                    "value": "Caso ficticio estable durante la mañana.",
                                }
                            },
                        },
                        "VITAL_SIGNS": {
                            "state": "RECORDED",
                            "content": {
                                "items": {
                                    "heartRate": {"state": "RECORDED", "value": 92, "unit": "lpm"},
                                    "systolic": {"state": "RECORDED", "value": 118, "unit": "mmHg"},
                                    "diastolic": {"state": "RECORDED", "value": 72, "unit": "mmHg"},
                                    "temperature": {"state": "RECORDED", "value": 37.2, "unit": "°C"},
                                    "oxygenSaturation": {"state": "RECORDED", "value": 97, "unit": "%"},
                                }
                            },
                        },
                        "PHYSICAL_EXAM": {
                            "state": "RECORDED",
                            "content": {
                                "systems": {
                                    "abdominal": {
                                        "state": "RECORDED",
                                        "value": "Abdomen ficticio blando, sin irritación peritoneal.",
                                    }
                                }
                            },
                        },
                    },
                },
                "visit-mode-qa-encounter-save",
            )
            confirm_encounter(
                connection,
                principal,
                encounter["id"],
                {"expectedVersion": saved["version"]},
                "visit-mode-qa-encounter-confirm",
            )

        laboratory = (
            ("analyte-wbc", 15.2, "10^3/µL"),
            ("analyte-sodium", 138, "mmol/L"),
            ("analyte-crp", 205, "mg/L"),
            ("analyte-bilirubin-total", 4.8, "mg/dL"),
            ("analyte-creatinine", 1.1, "mg/dL"),
            ("analyte-glucose", 104, None),
        )
        for analyte_id, value, unit in laboratory:
            already_seeded = connection.execute(
                """
                SELECT 1 FROM lab_results
                WHERE episode_id = ? AND analyte_id = ? AND sample_datetime = ?
                """,
                (episode_id, analyte_id, FIXTURE_SAMPLE),
            ).fetchone()
            if already_seeded:
                continue
            create_lab_result(
                connection,
                principal,
                episode_id,
                {
                    "analyteId": analyte_id,
                    "valueNumeric": value,
                    "unit": unit,
                    "sampleDatetime": FIXTURE_SAMPLE,
                    "humanConfirmed": True,
                },
                f"visit-mode-qa-lab-{analyte_id}",
            )

        problem_row = connection.execute(
            "SELECT id FROM clinical_problems WHERE episode_id = ? AND title = ?",
            (episode_id, "Problema abdominal ficticio de QA"),
        ).fetchone()
        if problem_row:
            problem_id = problem_row["id"]
        else:
            problem_id = create_problem(
                connection,
                principal,
                episode_id,
                {
                    "title": "Problema abdominal ficticio de QA",
                    "problemType": "PRIMARY",
                    "currentSummary": "Problema sintético para validar Modo visita.",
                },
                "visit-mode-qa-problem",
            )["id"]

        objective_text = "Mantener estabilidad clínica ficticia durante la jornada"
        if not connection.execute(
            "SELECT 1 FROM daily_objectives WHERE episode_id = ? AND formulation = ?",
            (episode_id, objective_text),
        ).fetchone():
            create_objective(
                connection,
                principal,
                episode_id,
                {"problemId": problem_id, "formulation": objective_text},
                "visit-mode-qa-objective",
            )

        plan_text = "Continuar monitorización ficticia indicada por el clínico"
        if not connection.execute(
            "SELECT 1 FROM human_plan_entries WHERE episode_id = ? AND text = ?",
            (episode_id, plan_text),
        ).fetchone():
            create_plan_entry(
                connection,
                principal,
                episode_id,
                {"problemId": problem_id, "text": plan_text, "actionType": "MONITORING"},
                "visit-mode-qa-plan",
            )

        task_title = "Revisar resultado ficticio antes de la visita"
        existing_task = connection.execute(
            "SELECT id FROM clinical_tasks WHERE episode_id = ? AND title = ?",
            (episode_id, task_title),
        ).fetchone()
        if not existing_task:
            task = create_task(
                connection,
                principal,
                episode_id,
                {
                    "problemId": problem_id,
                    "title": task_title,
                    "ownerUserId": principal.user_id,
                    "priority": "HIGH",
                    "priorityReason": "Prioridad ficticia para validar la visualización",
                    "dueAt": "2026-08-18T10:00:00-04:00",
                },
                "visit-mode-qa-task",
            )
            transition_task(
                connection,
                principal,
                task["id"],
                {
                    "expectedVersion": task["version"],
                    "targetStatus": "PENDING",
                    "reason": "Pendiente ficticio confirmado para QA",
                },
                "visit-mode-qa-task-pending",
            )

        if not connection.execute(
            "SELECT 1 FROM evolution_drafts WHERE episode_id = ?",
            (episode_id,),
        ).fetchone():
            latest_encounter = connection.execute(
                """
                SELECT id FROM clinical_encounters
                WHERE episode_id = ? AND status IN ('CONFIRMED', 'CORRECTED')
                ORDER BY period_start DESC
                LIMIT 1
                """,
                (episode_id,),
            ).fetchone()
            if latest_encounter:
                draft = compose_evolution_draft(
                    connection,
                    principal,
                    episode_id,
                    {"encounterId": latest_encounter["id"], "format": "COMPLETE"},
                    "visit-mode-qa-soap-compose",
                )
                edited = {
                    key: draft["content"]["sections"][key]["editedText"]
                    for key in ("S", "O", "A", "P")
                }
                save_evolution_draft(
                    connection,
                    principal,
                    draft["id"],
                    {"expectedVersion": draft["version"], "editedTexts": edited},
                    "visit-mode-qa-soap-save",
                )

        if not connection.execute(
            "SELECT 1 FROM antimicrobial_courses WHERE episode_id = ? AND status = 'ACTIVE'",
            (episode_id,),
        ).fetchone():
            create_antimicrobial_course(
                connection,
                principal,
                episode_id,
                {
                    "agentName": "Ceftriaxona ficticia",
                    "startedAt": "2026-08-10T08:00:00-04:00",
                    "route": "intravenosa",
                    "indication": "Indicación abdominal ficticia",
                },
                "visit-mode-qa-antimicrobial",
            )


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Agrega datos sintéticos idempotentes para validar visualmente Modo visita."
    )
    parser.add_argument("--database", required=True, type=Path)
    parser.add_argument("--alias", default="PIL-TRAY-01")
    args = parser.parse_args()
    seed(args.database.resolve(), args.alias)
    print("Fixture sintético de Modo visita disponible.")


if __name__ == "__main__":
    main()
