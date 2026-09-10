from __future__ import annotations

from datetime import datetime, timezone
from html import escape
import json
import secrets
import sqlite3
from typing import Any

from .audit import append_audit_event
from .composition import get_composition_bundle
from .security import SessionPrincipal


def _id() -> str:
    return secrets.token_hex(16)


def _now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def _episode_exists(connection: sqlite3.Connection, principal: SessionPrincipal, episode_id: str) -> None:
    row = connection.execute(
        """
        SELECT 1 FROM hospital_episodes e JOIN team_memberships tm ON tm.team_id = e.team_id
        WHERE e.id = ? AND e.team_id = ? AND tm.user_id = ? AND tm.active = 1
        """,
        (episode_id, principal.team_id, principal.user_id),
    ).fetchone()
    if not row:
        raise LookupError("Episodio no encontrado")


def get_contingency_bundle(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
) -> dict[str, Any]:
    _episode_exists(connection, principal, episode_id)
    active = connection.execute(
        """
        SELECT started.id, started.correlation_id, started.occurred_at
        FROM workflow_metric_events started
        WHERE started.episode_id = ? AND started.team_id = ? AND started.user_id = ?
          AND started.metric_type = 'VISIT_PREPARATION_STARTED'
          AND NOT EXISTS (
              SELECT 1 FROM workflow_metric_events completed
              WHERE completed.correlation_id = started.correlation_id
                AND completed.metric_type = 'VISIT_PREPARATION_COMPLETED'
          )
        ORDER BY started.occurred_at DESC LIMIT 1
        """,
        (episode_id, principal.team_id, principal.user_id),
    ).fetchone()
    overdue = connection.execute(
        """
        SELECT COUNT(*) FROM clinical_tasks
        WHERE team_id = ? AND due_at IS NOT NULL
          AND status IN ('DRAFT','PENDING','IN_PROGRESS','WAITING')
          AND datetime(due_at) < datetime('now')
        """,
        (principal.team_id,),
    ).fetchone()[0]
    stats = connection.execute(
        """
        SELECT COUNT(*) AS completed_count, AVG(value_seconds) AS average_seconds
        FROM workflow_metric_events
        WHERE team_id = ? AND metric_type = 'VISIT_PREPARATION_COMPLETED'
        """,
        (principal.team_id,),
    ).fetchone()
    episode_stats = connection.execute(
        """
        SELECT COUNT(*) AS completed_count, AVG(value_seconds) AS average_seconds
        FROM workflow_metric_events
        WHERE team_id = ? AND episode_id = ?
          AND metric_type = 'VISIT_PREPARATION_COMPLETED'
        """,
        (principal.team_id, episode_id),
    ).fetchone()
    return {
        "activeVisitPreparation": dict(active) if active else None,
        "metrics": {
            "forgottenOverdueOpenTasks": overdue,
            "teamVisitPreparationSamples": stats["completed_count"],
            "teamAverageVisitPreparationSeconds": round(stats["average_seconds"] or 0),
            "episodeVisitPreparationSamples": episode_stats["completed_count"],
            "episodeAverageVisitPreparationSeconds": round(episode_stats["average_seconds"] or 0),
        },
        "print": {
            "episodeUrl": f"/api/episodes/{episode_id}/round-sheet",
            "censusUrl": "/api/round-sheet",
            "missingValuesRemainVisible": True,
        },
    }


def start_visit_preparation(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    request_id: str,
) -> dict[str, Any]:
    _episode_exists(connection, principal, episode_id)
    current = get_contingency_bundle(connection, principal, episode_id)["activeVisitPreparation"]
    if current:
        raise ValueError("Ya existe una preparación de visita en curso para este paciente")
    event_id = _id()
    correlation = _id()
    now = _now()
    connection.execute(
        """
        INSERT INTO workflow_metric_events(
            id, episode_id, team_id, user_id, metric_type,
            correlation_id, metadata_json, occurred_at
        ) VALUES (?, ?, ?, ?, 'VISIT_PREPARATION_STARTED', ?, ?, ?)
        """,
        (event_id, episode_id, principal.team_id, principal.user_id, correlation, '{"syntheticPilot":true}', now),
    )
    item = {"id": event_id, "episodeId": episode_id, "correlationId": correlation, "occurredAt": now}
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="VISIT_PREPARATION_STARTED", entity_type="WorkflowMetricEvent", entity_id=event_id,
        request_id=request_id, after=item, metadata={"containsClinicalContent": False},
    )
    return item


def complete_visit_preparation(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str,
    payload: dict[str, Any],
    request_id: str,
) -> dict[str, Any]:
    _episode_exists(connection, principal, episode_id)
    correlation = str(payload.get("correlationId", "")).strip()
    start = connection.execute(
        """
        SELECT * FROM workflow_metric_events
        WHERE correlation_id = ? AND episode_id = ? AND team_id = ? AND user_id = ?
          AND metric_type = 'VISIT_PREPARATION_STARTED'
        """,
        (correlation, episode_id, principal.team_id, principal.user_id),
    ).fetchone()
    if not start:
        raise ValueError("La preparación en curso no corresponde a este usuario y episodio")
    duplicate = connection.execute(
        "SELECT 1 FROM workflow_metric_events WHERE correlation_id = ? AND metric_type = 'VISIT_PREPARATION_COMPLETED'",
        (correlation,),
    ).fetchone()
    if duplicate:
        raise ValueError("Esta preparación ya fue completada")
    now = _now()
    elapsed = max(0, int((datetime.fromisoformat(now) - datetime.fromisoformat(start["occurred_at"])).total_seconds()))
    event_id = _id()
    connection.execute(
        """
        INSERT INTO workflow_metric_events(
            id, episode_id, team_id, user_id, metric_type,
            correlation_id, value_seconds, metadata_json, occurred_at
        ) VALUES (?, ?, ?, ?, 'VISIT_PREPARATION_COMPLETED', ?, ?, ?, ?)
        """,
        (event_id, episode_id, principal.team_id, principal.user_id, correlation, elapsed, '{"syntheticPilot":true}', now),
    )
    item = {"id": event_id, "episodeId": episode_id, "correlationId": correlation, "valueSeconds": elapsed, "occurredAt": now}
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="VISIT_PREPARATION_COMPLETED", entity_type="WorkflowMetricEvent", entity_id=event_id,
        request_id=request_id, after=item, metadata={"containsClinicalContent": False},
    )
    return item


def record_round_sheet_export(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str | None,
    request_id: str,
) -> dict[str, Any]:
    if episode_id:
        _episode_exists(connection, principal, episode_id)
    event_id = _id()
    now = _now()
    metadata = {"scope": "EPISODE" if episode_id else "CENSUS", "syntheticPilot": True}
    connection.execute(
        """
        INSERT INTO workflow_metric_events(
            id, episode_id, team_id, user_id, metric_type, metadata_json, occurred_at
        ) VALUES (?, ?, ?, ?, 'ROUND_SHEET_EXPORTED', ?, ?)
        """,
        (event_id, episode_id, principal.team_id, principal.user_id, json.dumps(metadata, separators=(",", ":")), now),
    )
    item = {"id": event_id, "episodeId": episode_id, "occurredAt": now, **metadata}
    append_audit_event(
        connection, actor_user_id=principal.user_id, team_id=principal.team_id,
        action="ROUND_SHEET_EXPORTED", entity_type="WorkflowMetricEvent", entity_id=event_id,
        request_id=request_id, after=item, metadata={"containsClinicalContent": False},
    )
    return item


def _missing(value: Any, suffix: str = "") -> str:
    if value is None or value == "":
        return '<span class="missing">Sin registrar</span>'
    return escape(str(value)) + escape(suffix)


def _list(items: list[Any], formatter, empty: str = "Sin registrar") -> str:
    if not items:
        return f'<p class="missing">{escape(empty)}</p>'
    return "<ul>" + "".join(f"<li>{formatter(item)}</li>" for item in items) + "</ul>"


def _treatment_line(item: dict[str, Any]) -> str:
    detail = " · ".join(
        escape(str(value)) for value in (item.get("dose"), item.get("route"), item.get("frequency")) if value
    )
    condition = ""
    if item.get("is_conditional"):
        condition = f" <em>Condicional: {_missing(item.get('condition_text'))}</em>"
    return f"<strong>{escape(item['name'])}</strong>{': ' + detail if detail else ''}{condition}"


def _procedure_line(item: dict[str, Any]) -> str:
    name = item.get("actual_procedure") or item.get("planned_procedure")
    day = item.get("postoperative_day")
    marker = f" · día {escape(str(day))} posoperatorio" if day is not None else ""
    events = item.get("intraoperative_events")
    events_text = f"<br>Eventos informados: {escape(str(events))}" if events else ""
    return f"<strong>{escape(str(name))}</strong>{marker}{events_text}"


def _plan_line(item: dict[str, Any]) -> str:
    condition = item.get("condition_text")
    suffix = f" <em>Condición: {escape(str(condition))}</em>" if condition else ""
    return f"{escape(str(item.get('text') or ''))}{suffix}"


def render_round_sheet(
    connection: sqlite3.Connection,
    principal: SessionPrincipal,
    episode_id: str | None = None,
    *,
    version: str,
) -> str:
    if episode_id:
        _episode_exists(connection, principal, episode_id)
        episode_ids = [episode_id]
    else:
        episode_ids = [row["id"] for row in connection.execute(
            """
            SELECT e.id FROM hospital_episodes e JOIN team_memberships tm ON tm.team_id = e.team_id
            WHERE e.team_id = ? AND tm.user_id = ? AND tm.active = 1
              AND e.status IN ('DRAFT','ACTIVE','TRANSFER')
            ORDER BY e.updated_at DESC
            """,
            (principal.team_id, principal.user_id),
        ).fetchall()]
    exported_at = _now()
    pages = []
    for current_id in episode_ids:
        bundle = get_composition_bundle(connection, principal, current_id)
        summary = bundle["summary"]
        one, two = summary["identificationAndTime"], summary["clinicalContext"]
        three, four, five = summary["historyAndTrajectory"], summary["resultsAndTrends"], summary["action"]
        episode_row = connection.execute("SELECT version, updated_at FROM hospital_episodes WHERE id = ?", (current_id,)).fetchone()
        courses = one["antimicrobialCourses"]
        # H4: la hoja se deriva del mismo bundle que la visita en pantalla. Antes omitía
        # tratamiento, procedimientos y el plan profesional, así que no era su equivalente
        # impreso. Nada se interpreta aquí: se transcribe lo registrado.
        treatments = [item for item in bundle["hospitalTreatments"] if item["status"] == "ACTIVE"]
        procedures = bundle["perioperativeRecords"]
        pages.append(f"""
        <article class="patient-page">
          <header><div><p>RONDA · HOJA DE CONTINGENCIA FICTICIA</p><h1>{escape(one['displayAlias'])}</h1></div><div class="stamp">Exportado {escape(exported_at)}<br>Ronda {escape(version)} · episodio v{episode_row['version']}<br>Datos actualizados {escape(episode_row['updated_at'])}</div></header>
          <section class="brief"><h2>Presentación breve</h2>{_list(summary['briefPresentation'], lambda item: escape(item))}</section>
          <div class="blocks">
            <section><h2>1 · Identificación y tiempo</h2><p>Edad: {_missing(one['ageYears'], ' años')} · Hospitalización: {_missing(one['hospitalDays'], ' días')}</p><h3>Antimicrobianos</h3>{_list(courses, lambda item: f"{escape(item['agentName'])}: día {escape(str(item['dayCount']))}", 'Días de antimicrobiano: Sin registrar')}</section>
            <section><h2>2 · Contexto clínico</h2><p>Causa: {_missing(two['reasonForAdmission'])}</p><h3>Problemas de hospitalización</h3>{_list(two['hospitalizationProblems'], lambda item: escape(item['title']))}<h3>Patologías de base</h3>{_list(two['basePathologies'], lambda item: escape(item['title']))}</section>
            <section><h2>3 · Historia y trayectoria</h2><p>Ingreso: {_missing(three['admissionContext'])}</p>{_list(three['encounters'], lambda item: f"{escape(item['periodStart'])}: {_missing(item['subjective'])}", 'Evolución confirmada: Sin registrar')}</section>
            <section><h2>4 · Resultados y tendencias</h2><h3>Laboratorio</h3>{_list(four['laboratory'], lambda item: f"{escape(item['analyte_name'])}: {_missing(item['value_numeric'] if item['value_numeric'] is not None else item['value_text'])} {escape(item['unit'] or '')}", 'Laboratorio: Sin registrar')}<h3>Imágenes</h3>{_list(four['imaging'], lambda item: f"{escape(item['study_type'])}: {_missing(item['human_summary'] or item['report_text'])}", 'Imágenes: Sin registrar')}<p class="notice">La tendencia es numérica; Ronda no concluye mejoría ni deterioro.</p></section>
            <section><h2>5 · Tratamiento y procedimientos</h2><h3>Tratamiento hospitalario</h3>{_list(treatments, _treatment_line, 'Tratamiento hospitalario: Sin registrar')}<h3>Procedimientos</h3>{_list(procedures, _procedure_line, 'Procedimientos: Sin registrar')}</section>
            <section><h2>6 · Acción</h2><h3>Plan escrito por el profesional</h3>{_list(five['humanPlans'], _plan_line, 'Plan profesional: Sin registrar')}<h3>Pendientes</h3>{_list(five['openTasks'], lambda item: f"{escape(item['title'])} · {escape(item['owner_name'] or 'Sin asignación')}", 'Pendientes: Sin registrar')}<h3>Objetivos</h3>{_list(five['activeObjectives'], lambda item: escape(item['formulation']), 'Objetivos: Sin registrar')}<div class="suggestions"><strong>Sugerencias Ronda</strong><br>Biblioteca desactivada; no mezcladas con el plan humano.</div></section>
          </div>
          <footer>Solo simulación · No usar datos reales · Esta hoja no es ficha clínica oficial.</footer>
        </article>
        """)
    if not pages:
        pages.append('<article class="patient-page"><h1>Censo sin episodios activos</h1><p class="missing">Sin registrar</p></article>')
    return f"""<!doctype html><html lang="es-CL"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Ronda · Hoja de ronda</title><style>
    *{{box-sizing:border-box}} body{{margin:0;color:#10161f;background:#f5f7f9;font:12px/1.45 Arial,sans-serif}} .patient-page{{width:210mm;min-height:297mm;margin:10mm auto;padding:12mm;background:white;page-break-after:always}} header{{display:flex;justify-content:space-between;gap:15px;border-bottom:2px solid #0b2b47}} header p{{margin:0;color:#0a6ba8;font-weight:bold;letter-spacing:.08em}} h1{{margin:4px 0 10px;font-size:25px}} h2{{margin:0 0 7px;color:#0b2b47;font-size:14px}} h3{{margin:8px 0 3px;font-size:11px;color:#56657a;text-transform:uppercase;letter-spacing:.05em}} .stamp{{font-size:9px;text-align:right}} .brief{{margin:10px 0;padding:9px 11px;background:#eef4fa;border:1px solid #d9e9f6}} .blocks{{display:grid;grid-template-columns:1fr 1fr;gap:8px}} .blocks section{{padding:9px;border:1px solid #dce3ea;border-radius:5px}} .blocks section:last-child{{grid-column:1/-1}} ul{{margin:4px 0;padding-left:17px}} p{{margin:4px 0}} em{{color:#56657a;font-style:normal}} .missing{{color:#56657a}} .notice,.suggestions{{margin-top:7px;padding:6px;background:#f5f7f9;border-left:3px solid #dce3ea}} footer{{margin-top:10px;padding-top:8px;border-top:1px solid #dce3ea;font-size:9px;text-align:center}} @media print{{body{{background:white}}.patient-page{{margin:0;box-shadow:none}}}} @page{{size:A4;margin:0}}
    </style></head><body>{''.join(pages)}</body></html>"""
