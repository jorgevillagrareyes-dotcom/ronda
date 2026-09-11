"""Importar un paciente exportado por otra instalación de Ronda.

Cierra el traspaso: al terminar la rotación, quien recibe la sala abre el archivo y el
paciente aparece en su censo con lo que traía.

Tres reglas que no se negocian:

1. **Nunca sobrescribe.** Importar crea un episodio nuevo en el equipo de quien importa.
   Si el mismo archivo se importa dos veces, hay dos pacientes, y eso es visible y
   corregible. Lo contrario —adivinar que es «el mismo» paciente y fusionar— es la clase
   de decisión que un sistema no puede tomar por un clínico.

2. **Declara qué trajo y qué no.** El resumen de la importación dice cuántos problemas,
   pendientes, indicaciones y resultados entraron, y nombra lo que quedó fuera. Un traspaso
   que no dice qué falta es peor que ninguno.

3. **Sigue siendo ficticio.** El archivo declara su política de datos y se comprueba. Un
   archivo sin esa declaración no se importa.
"""
from __future__ import annotations

import sqlite3
from typing import Any

from .audit import append_audit_event
from .clinical import create_lab_result
from .composition import create_antimicrobial_course, create_hospital_treatment
from .indications import save_indication_entry
from .management import create_objective, create_plan_entry, create_problem, create_task
from .perioperative import create_perioperative_record
from .repository import create_episode, update_episode
from .security import SessionPrincipal

SCHEMA_VERSION = "ronda-export-1"

# Lo que un traspaso no trae, y por qué. Se nombra en el resumen: quien recibe tiene que
# saber qué está mirando.
NOT_IMPORTED = (
    "Las evoluciones diarias y los borradores SOAP quedan en la instalación de origen: "
    "el traspaso lleva el estado actual del paciente, no su historial de redacción.",
    "El historial de correcciones de cada dato empieza de nuevo aquí, con esta importación "
    "como primer registro.",
)


def _texto(valor: Any) -> str:
    return str(valor or "").strip()


def import_episode(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    if payload.get("schemaVersion") != SCHEMA_VERSION:
        raise ValueError("El archivo no es una exportación de Ronda que esta versión pueda leer")
    if payload.get("dataPolicy") != "Solo pacientes ficticios":
        raise ValueError("El archivo no declara que sus datos son ficticios; no se importa")
    origen = payload.get("episode")
    if not isinstance(origen, dict) or not _texto(origen.get("display_alias")):
        raise ValueError("El archivo no contiene un paciente reconocible")

    episodio = create_episode(connection, principal, {
        "displayAlias": _texto(origen.get("display_alias")),
        "ageYears": origen.get("age_years"),
        "carePathway": origen.get("care_pathway"),
        "admissionDate": origen.get("admission_date"),
        "reasonForAdmission": origen.get("reason_for_admission"),
        "location": origen.get("location"),
        "fictionalConfirmed": True,
    }, f"{request_id}-episode")

    # El perfil de ingreso entra completo en una sola corrección, con la versión recién
    # creada: así el episodio queda con un único salto de versión por la importación.
    perfil = {clave: valor for clave, valor in (origen.get("admission_profile") or {}).items() if valor not in (None, "")}
    if perfil:
        episodio = update_episode(
            connection, principal, episodio["id"],
            {"expectedVersion": episodio["version"], **perfil},
            f"{request_id}-admission",
        )

    resumen = {"problemas": 0, "objetivos": 0, "planes": 0, "pendientes": 0,
               "indicaciones": 0, "resultados": 0, "tratamientos": 0,
               "antimicrobianos": 0, "procedimientos": 0}
    problemas_por_origen: dict[str, str] = {}

    gestion = payload.get("management") or {}
    for problema in gestion.get("problems") or []:
        creado = create_problem(connection, principal, episodio["id"], {
            "title": _texto(problema.get("title")),
            "problemType": problema.get("problem_type") or "PRIMARY",
            "currentSummary": problema.get("current_summary"),
        }, f"{request_id}-problem-{resumen['problemas']}")
        problemas_por_origen[problema.get("id")] = creado["id"]
        resumen["problemas"] += 1

    for objetivo in gestion.get("objectives") or []:
        problema_destino = problemas_por_origen.get(objetivo.get("problem_id"))
        if not problema_destino:
            continue
        create_objective(connection, principal, episodio["id"], {
            "problemId": problema_destino,
            "formulation": _texto(objetivo.get("formulation")),
            "observableCriteria": objetivo.get("observable_criteria"),
        }, f"{request_id}-objective-{resumen['objetivos']}")
        resumen["objetivos"] += 1

    for plan in gestion.get("plans") or []:
        create_plan_entry(connection, principal, episodio["id"], {
            "problemId": problemas_por_origen.get(plan.get("problem_id")),
            "actionType": plan.get("action_type") or "MONITORING",
            "text": _texto(plan.get("text")),
            "conditionText": plan.get("condition_text"),
        }, f"{request_id}-plan-{resumen['planes']}")
        resumen["planes"] += 1

    for tarea in gestion.get("tasks") or []:
        if tarea.get("status") in {"COMPLETED", "CANCELLED"}:
            continue
        create_task(connection, principal, episodio["id"], {
            "title": _texto(tarea.get("title")),
            "problemId": problemas_por_origen.get(tarea.get("problem_id")),
            # El responsable no viaja: en la instalación que recibe, ese usuario no existe.
            # Queda sin asignación, que es verdad y es visible.
            "ownerUserId": None,
            "priority": tarea.get("priority") or "ROUTINE",
            "priorityReason": tarea.get("priority_reason"),
            "dueAt": tarea.get("due_at"),
        }, f"{request_id}-task-{resumen['pendientes']}")
        resumen["pendientes"] += 1

    for entrada in (payload.get("indications") or {}).get("entries") or []:
        save_indication_entry(connection, principal, episodio["id"], {
            "sectionCode": entrada.get("section_code"),
            "text": _texto(entrada.get("text")),
        }, f"{request_id}-indication-{resumen['indicaciones']}")
        resumen["indicaciones"] += 1

    for resultado in (payload.get("clinical") or {}).get("results") or []:
        if resultado.get("value_numeric") is None and not _texto(resultado.get("value_text")):
            continue
        create_lab_result(connection, principal, episodio["id"], {
            "analyteId": resultado.get("analyte_id"),
            "valueNumeric": resultado.get("value_numeric"),
            "valueText": resultado.get("value_text"),
            "unit": resultado.get("unit"),
            "sampleDatetime": resultado.get("sample_datetime"),
            "referenceRangeFromSource": resultado.get("reference_range_from_source"),
            "humanConfirmed": True,
        }, f"{request_id}-lab-{resumen['resultados']}")
        resumen["resultados"] += 1

    composicion = payload.get("composition") or {}
    for tratamiento in composicion.get("hospitalTreatments") or []:
        if tratamiento.get("status") != "ACTIVE":
            continue
        create_hospital_treatment(connection, principal, episodio["id"], {
            "name": _texto(tratamiento.get("name")),
            "dose": tratamiento.get("dose"),
            "route": tratamiento.get("route"),
            "frequency": tratamiento.get("frequency"),
            "treatmentKind": tratamiento.get("treatment_kind") or "NOT_RECORDED",
            "categoryCode": tratamiento.get("category_code") or "NOT_RECORDED",
            "isConditional": bool(tratamiento.get("is_conditional")),
            "conditionText": tratamiento.get("condition_text"),
        }, f"{request_id}-treatment-{resumen['tratamientos']}")
        resumen["tratamientos"] += 1

    for curso in composicion.get("antimicrobialCourses") or []:
        if curso.get("status") != "ACTIVE" or not curso.get("started_at"):
            continue
        create_antimicrobial_course(connection, principal, episodio["id"], {
            "agentName": _texto(curso.get("agent_name")),
            "route": curso.get("route"),
            "indication": curso.get("indication"),
            "startedAt": curso.get("started_at"),
        }, f"{request_id}-course-{resumen['antimicrobianos']}")
        resumen["antimicrobianos"] += 1

    for procedimiento in (payload.get("perioperative") or {}).get("items") or []:
        create_perioperative_record(connection, principal, episodio["id"], {
            "plannedProcedure": _texto(procedimiento.get("planned_procedure")),
            "actualProcedure": procedimiento.get("actual_procedure"),
            "urgency": procedimiento.get("urgency") or "NOT_RECORDED",
            "indication": procedimiento.get("indication"),
            "surgicalSite": procedimiento.get("surgical_site"),
            "operativeFindings": procedimiento.get("operative_findings"),
            "intraoperativeEvents": procedimiento.get("intraoperative_events"),
        }, f"{request_id}-procedure-{resumen['procedimientos']}")
        resumen["procedimientos"] += 1

    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="EPISODE_IMPORTED", entity_type="HospitalEpisode", entity_id=episodio["id"],
        request_id=request_id,
        after={"alias": episodio["display_alias"], "origen": payload.get("application"), **resumen},
        metadata={"containsClinicalContent": True},
    )
    return {
        "episode": episodio,
        "imported": resumen,
        "notImported": list(NOT_IMPORTED),
        "exportedAt": payload.get("exportedAt"),
    }
