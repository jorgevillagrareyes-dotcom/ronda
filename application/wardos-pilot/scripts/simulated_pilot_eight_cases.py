"""Piloto sintético multicaso de WardOS.

No usa ni persiste datos de pacientes reales. La base SQLite vive en un directorio
temporal y se elimina al finalizar; solo se conserva el informe agregado.
"""

from __future__ import annotations

import json
from pathlib import Path
from statistics import median
import sys
import tempfile
from time import perf_counter


PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.bootstrap import bootstrap_individual_pilot  # noqa: E402
from wardos.clinical import (  # noqa: E402
    confirm_encounter,
    confirm_panel_draft,
    confirm_text_extraction_draft,
    create_encounter,
    create_lab_result,
    create_panel_draft,
    create_text_extraction_draft,
    get_clinical_bundle,
    save_encounter_draft,
    save_panel_draft,
)
from wardos.composition import compose_evolution_draft, get_composition_bundle  # noqa: E402
from wardos.database import Database  # noqa: E402
from wardos.management import (  # noqa: E402
    create_objective,
    create_plan_entry,
    create_problem,
    create_task,
    transition_objective,
    transition_problem,
    transition_task,
)
from wardos.repository import create_episode, transition_episode, update_priority  # noqa: E402
from wardos.security import SessionPrincipal  # noqa: E402


CASES = (
    {"alias": "Urgencia apendicular A", "age": 27, "pathway": "URGENT", "reason": "Apendicitis aguda ficticia", "days": 2, "priority": "HIGH", "kind": "POSTOPERATIVE"},
    {"alias": "Colecistitis B", "age": 49, "pathway": "URGENT", "reason": "Colecistitis aguda ficticia", "days": 3, "priority": "MEDIUM", "kind": "POSTOPERATIVE"},
    {"alias": "Hernia electiva C", "age": 58, "pathway": "ELECTIVE", "reason": "Hernia inguinal electiva ficticia", "days": 2, "priority": "LOW", "kind": "POSTOPERATIVE"},
    {"alias": "Obstrucción D", "age": 66, "pathway": "URGENT", "reason": "Obstrucción intestinal ficticia", "days": 4, "priority": "HIGH", "kind": "EVENT"},
    {"alias": "Complicación posoperatoria E", "age": 73, "pathway": "URGENT", "reason": "Complicación posoperatoria abdominal ficticia", "days": 4, "priority": "HIGH", "kind": "POSTOPERATIVE"},
    {"alias": "Oncología colorrectal F", "age": 62, "pathway": "ELECTIVE", "reason": "Neoplasia colorrectal ficticia para cirugía", "days": 3, "priority": "MEDIUM", "kind": "POSTOPERATIVE"},
    {"alias": "Isquemia vascular G", "age": 69, "pathway": "URGENT", "reason": "Isquemia aguda de extremidad ficticia", "days": 3, "priority": "HIGH", "kind": "EVENT"},
    {"alias": "Trauma abdominal H", "age": 35, "pathway": "URGENT", "reason": "Trauma abdominal ficticio", "days": 2, "priority": "HIGH", "kind": "POSTOPERATIVE"},
)


def principal_for(database: Database) -> SessionPrincipal:
    with database.connect() as connection:
        row = connection.execute(
            """
            SELECT u.id AS user_id,u.email,u.display_name,'pilot-csrf' AS csrf_token,
                   ct.id AS team_id,ct.name AS team_name
            FROM users u JOIN team_memberships tm ON tm.user_id=u.id
            JOIN care_teams ct ON ct.id=tm.team_id WHERE u.email='pilot8@example.test'
            """
        ).fetchone()
    return SessionPrincipal(**dict(row))


def add_laboratory(connection, principal, episode_id: str, case_index: int, day: int) -> list[dict]:
    sample = f"2026-08-{day:02d}T07:00:00+00:00"
    request = f"pilot8-{case_index}-{day}"
    if case_index % 3 == 0:
        result = create_lab_result(connection, principal, episode_id, {
            "analyteId": "analyte-crp", "valueNumeric": 150 - day * 7 - case_index,
            "unit": "mg/L", "sampleDatetime": sample, "humanConfirmed": True,
        }, f"{request}-lab-individual")
        return [result]
    if case_index % 3 == 1:
        draft = create_panel_draft(connection, principal, episode_id, {
            "panelId": "panel-hemogram", "sampleDatetime": sample,
        }, f"{request}-panel-create")
        entries = draft["entries"]
        entries[0]["valueNumeric"] = 10.0 + day / 10
        entries[0]["unit"] = "g/dL"
        saved = save_panel_draft(connection, principal, draft["id"], {
            "expectedVersion": draft["version"], "entries": entries,
        }, f"{request}-panel-save")
        confirmed = confirm_panel_draft(connection, principal, draft["id"], {
            "expectedVersion": saved["version"], "humanConfirmed": True,
        }, f"{request}-panel-confirm")
        return confirmed["results"]
    draft = create_text_extraction_draft(connection, principal, episode_id, {
        "rawText": f"PCR: {120 - day * 5} mg/L\nLínea ficticia no reconocible\nCreatinina = 1,1 mg/dL",
    }, f"{request}-text-create")
    confirmed = confirm_text_extraction_draft(connection, principal, draft["id"], {
        "expectedVersion": draft["version"], "confirmedIndexes": [item["index"] for item in draft["proposed"]],
        "humanConfirmed": True, "sampleDatetime": sample,
    }, f"{request}-text-confirm")
    return confirmed["results"]


def run_simulation() -> dict:
    with tempfile.TemporaryDirectory() as tempdir:
        database = Database(Path(tempdir) / "wardos-pilot-eight.sqlite3")
        database.migrate(PROJECT_ROOT / "migrations")
        bootstrap_individual_pilot(database, email="pilot8@example.test", display_name="Residente sintético", password="fictitious-pilot-password")
        principal = principal_for(database)
        case_reports = []
        prep_ms = []
        total_labs = total_tasks = total_drafts = 0

        for index, case in enumerate(CASES):
            with database.transaction() as connection:
                episode = create_episode(connection, principal, {
                    "displayAlias": case["alias"], "ageYears": case["age"], "carePathway": case["pathway"],
                    "admissionDate": "2026-08-08", "reasonForAdmission": case["reason"], "fictionalConfirmed": True,
                }, f"pilot8-{index}-create")
                episode = transition_episode(connection, principal, episode["id"], {
                    "expectedVersion": episode["version"], "targetStatus": "ACTIVE", "reason": "Ingreso sintético revisado",
                }, f"pilot8-{index}-activate")
                episode = update_priority(connection, principal, episode["id"], {
                    "expectedPriorityVersion": 0, "priority": case["priority"],
                    "reason": None,
                }, f"pilot8-{index}-priority")
                problem = create_problem(connection, principal, episode["id"], {
                    "title": case["reason"], "problemType": "PRIMARY", "currentSummary": "Análisis clínico escrito por profesional sintético",
                }, f"pilot8-{index}-problem")
                problem = transition_problem(connection, principal, problem["id"], {
                    "expectedVersion": problem["version"], "targetStatus": "ACTIVE", "changeReason": "Problema confirmado en simulación",
                }, f"pilot8-{index}-problem-active")
                plan = create_plan_entry(connection, principal, episode["id"], {
                    "problemId": problem["id"], "text": f"Plan humano sintético para {case['reason']}", "actionType": "MONITORING",
                }, f"pilot8-{index}-plan")
                objective = create_objective(connection, principal, episode["id"], {
                    "problemId": problem["id"], "formulation": "Progresar sin signos de complicación", "observableCriteria": "Evolución clínica y laboratorio revisados cada día",
                }, f"pilot8-{index}-objective")
                transition_objective(connection, principal, objective["id"], {
                    "expectedVersion": objective["version"], "targetState": "ACTIVE", "changeReason": "Objetivo aceptado por usuario sintético",
                }, f"pilot8-{index}-objective-active")
                task = create_task(connection, principal, episode["id"], {
                    "title": "Revisar resultado pendiente sintético", "problemId": problem["id"], "planEntryId": plan["id"],
                    "ownerUserId": principal.user_id, "priority": "HIGH" if index in {3, 4, 6} else "ROUTINE",
                    "priorityReason": "Riesgo sintético visible" if index in {3, 4, 6} else None,
                    "dueAt": "2026-08-09T06:00:00+00:00" if index in {1, 4, 7} else "2026-08-20T12:00:00+00:00",
                }, f"pilot8-{index}-task")
                task = transition_task(connection, principal, task["id"], {
                    "expectedVersion": task["version"], "targetStatus": "PENDING", "reason": "Pendiente confirmado por usuario sintético",
                }, f"pilot8-{index}-task-pending")
                total_tasks += 1

            last_encounter_id = None
            methods = set()
            for offset in range(case["days"]):
                day = 9 + offset
                encounter_type = case["kind"] if offset == 0 else "DAILY"
                with database.transaction() as connection:
                    encounter = create_encounter(connection, principal, episode["id"], {
                        "encounterType": encounter_type, "periodStart": f"2026-08-{day:02d}T08:00:00+00:00",
                        "periodEnd": f"2026-08-{day:02d}T10:00:00+00:00",
                    }, f"pilot8-{index}-encounter-{day}")
                    if encounter["components"]:
                        raise AssertionError("Un encuentro nuevo heredó componentes de otro día o paciente")
                    encounter = save_encounter_draft(connection, principal, encounter["id"], {
                        "expectedVersion": encounter["version"],
                        "components": {
                            "SUBJECTIVE": {"state": "RECORDED", "content": {"narrative": {"state": "RECORDED", "value": f"Evolución sintética día {offset + 1}: síntomas reevaluados"}}},
                            "VITAL_SIGNS": {"state": "RECORDED", "content": {"items": {"heartRate": {"state": "RECORDED", "value": 92 - offset * 3}, "temperature": {"state": "RECORDED", "value": 37.6 - offset / 10}}}},
                            "PHYSICAL_EXAM": {"state": "RECORDED", "content": {"systems": {"general": {"state": "RECORDED", "value": "Estado general ficticio documentado"}, "abdominal": {"state": "RECORDED", "value": f"Examen abdominal dirigido ficticio día {offset + 1}"}}}},
                        },
                    }, f"pilot8-{index}-save-{day}")
                    encounter = confirm_encounter(connection, principal, encounter["id"], {
                        "expectedVersion": encounter["version"],
                    }, f"pilot8-{index}-confirm-{day}")
                    labs = add_laboratory(connection, principal, episode["id"], index, day)
                    total_labs += len(labs)
                    methods.update(result["source_method"] for result in labs)
                    draft = compose_evolution_draft(connection, principal, episode["id"], {
                        "encounterId": encounter["id"], "format": "COMPLETE",
                    }, f"pilot8-{index}-soap-{day}")
                    total_drafts += 1
                    if draft["content"]["sections"]["A"]["editedText"].count("Análisis general del paciente:") != 1:
                        raise AssertionError("El SOAP no contiene un único análisis general")
                    last_encounter_id = encounter["id"]

            with database.connect() as connection:
                start = perf_counter()
                bundle = get_composition_bundle(connection, principal, episode["id"])
                prep_ms.append((perf_counter() - start) * 1000)
                clinical = get_clinical_bundle(connection, principal, episode["id"])
            if not bundle["summary"]["currentState"]["encounter"]:
                raise AssertionError("Modo visita no reflejó el último encuentro confirmado")
            case_reports.append({
                "case": case["alias"], "pathway": case["pathway"], "priority": case["priority"],
                "daysSimulated": case["days"], "lastEncounterId": last_encounter_id,
                "labMethods": sorted(methods), "encounters": len(clinical["encounters"]),
                "liveVisitUpdated": True, "soapDrafts": case["days"],
            })

        with database.connect() as connection:
            counts = {
                "episodes": connection.execute("SELECT COUNT(*) FROM hospital_episodes").fetchone()[0],
                "patients": connection.execute("SELECT COUNT(DISTINCT patient_id) FROM hospital_episodes").fetchone()[0],
                "encounters": connection.execute("SELECT COUNT(*) FROM clinical_encounters WHERE status='CONFIRMED'").fetchone()[0],
                "openTasks": connection.execute("SELECT COUNT(*) FROM clinical_tasks WHERE status='PENDING'").fetchone()[0],
                "overdueTasks": connection.execute("SELECT COUNT(*) FROM clinical_tasks WHERE status='PENDING' AND due_at < '2026-08-10T00:00:00+00:00'").fetchone()[0],
                "auditEvents": connection.execute("SELECT COUNT(*) FROM audit_events").fetchone()[0],
            }
            integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]

        return {
            "schemaVersion": "1.0", "generatedAt": "2026-08-10", "dataPolicy": "Solo casos ficticios; base temporal eliminada al finalizar",
            "cases": case_reports, "metrics": {
                **counts, "labResults": total_labs, "tasksCreated": total_tasks, "soapDrafts": total_drafts,
                "systemVisitPreparationMedianMs": round(median(prep_ms), 2), "systemVisitPreparationMaxMs": round(max(prep_ms), 2),
                "humanPreparationTime": "No medido; requiere observación del piloto por un clínico",
            },
            "checks": {
                "databaseIntegrity": integrity, "crossPatientInheritance": "No detectada",
                "allLiveVisitsUpdated": all(item["liveVisitUpdated"] for item in case_reports),
                "allSoapDraftsOneGeneralAnalysis": True,
                "laboratoryMethodsCovered": sorted({method for item in case_reports for method in item["labMethods"]}),
            },
            "findings": [
                "El flujo completo fue ejecutable en ocho escenarios y 23 días-paciente sin herencia cruzada.",
                "Los pendientes vencidos se conservaron visibles; no fueron cerrados automáticamente.",
                "El tiempo informado mide la preparación computacional de Modo visita, no el tiempo cognitivo del médico.",
                "El evento operatorio usa el tipo POSTOPERATIVE/EVENT; aún no existe una ficha operatoria estructurada dedicada.",
                "Los perfiles de examen son recordatorios contextuales y no escriben hallazgos por el usuario.",
            ],
        }


if __name__ == "__main__":
    report = run_simulation()
    output = PROJECT_ROOT / "data" / "simulated-pilot-eight-cases-20260810.json"
    output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"report": str(output), "metrics": report["metrics"], "checks": report["checks"]}, ensure_ascii=False, indent=2))
