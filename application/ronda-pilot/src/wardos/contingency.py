from __future__ import annotations

import json
import secrets
import sqlite3
from datetime import datetime, timezone
from html import escape
from typing import Any

from .audit import append_audit_event
from .composition import get_composition_bundle
from .indications import get_indication_sheet
from .repository import get_episode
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


def _fecha(value: Any, *, con_hora: bool = True) -> str:
    """Las marcas ISO son para máquinas; en papel se lee 14-08-2026 06:30.

    Si el texto no es una fecha reconocible se imprime tal cual: la hoja transcribe lo
    registrado y nunca descarta un dato por no poder darle formato.
    """
    text = str(value or "").strip()
    if not text:
        return ""
    try:
        parsed = datetime.fromisoformat(text.replace("Z", "+00:00"))
    except ValueError:
        return text
    return parsed.strftime("%d-%m-%Y %H:%M") if con_hora else parsed.strftime("%d-%m-%Y")


def _allergy_band(value: Any) -> str:
    """Las alergias encabezan la hoja igual que encabezan la ficha.

    Rojo solo cuando hay una alergia conocida. «Sin registrar» es ausencia de dato, se
    imprime en gris y sigue siendo visible: nunca se omite ni se interpreta como negada.
    El valor viene del perfil de ingreso del episodio, que es lo mismo que muestra la
    pantalla: antes se leía de un campo que el resumen no trae, así que la hoja decía
    «Sin registrar» incluso con una alergia documentada.
    """
    value = str(value or "").strip()
    if not value:
        return '<div class="allergy allergy--unknown"><strong>Alergias</strong><span>Sin registrar</span></div>'
    if value.lower().startswith("niega alergias"):
        return f'<div class="allergy allergy--none"><strong>Alergias</strong><span>{escape(value)}</span></div>'
    return f'<div class="allergy allergy--known"><strong>ALERGIA CONOCIDA</strong><span>{escape(value)}</span></div>'


LAB_GROUPS = (
    ("HEMOGRAMA", "Hemograma"),
    ("ELECTROLITOS", "Electrolitos"),
    ("INFLAMACION", "Parámetros inflamatorios"),
    ("HEPATICO", "Perfil hepático"),
    ("RENAL", "Perfil renal"),
    ("OTHER", "Otros"),
)


def _lab_table(items: list[Any]) -> str:
    """Los resultados se leen mejor en columnas alineadas que en una lista corrida.

    El orden por grupo clínico es el mismo de Modo visita: quien lee la hoja ya sabe
    dónde está cada examen porque lo busca en el mismo sitio que en pantalla.
    """
    if not items:
        return '<p class="missing">Laboratorio: Sin registrar</p>'
    conocidos = {category for category, _ in LAB_GROUPS}
    cuerpos = []
    for category, label in LAB_GROUPS:
        grupo = [
            item for item in items
            if (item.get("category") if item.get("category") in conocidos else "OTHER") == category
        ]
        if not grupo:
            continue
        filas = "".join(
            "<tr>"
            f"<td>{escape(item['analyte_name'])}</td>"
            f"<td class=\"num\">{_missing(item['value_numeric'] if item['value_numeric'] is not None else item['value_text'])}</td>"
            f"<td class=\"unit\">{escape(item['unit'] or '')}</td>"
            f"<td class=\"date\">{escape(_fecha(item.get('sample_datetime')))}</td>"
            "</tr>"
            for item in grupo
        )
        cuerpos.append(
            f'<tbody><tr class="group"><th colspan="4">{escape(label)}</th></tr>{filas}</tbody>'
        )
    return (
        '<table class="lab"><thead><tr><th>Examen</th><th class="num">Valor</th>'
        '<th class="unit">Unidad</th><th class="date">Muestra</th></tr></thead>'
        f"{''.join(cuerpos)}</table>"
    )


# Detalle del ingreso en el papel. Solo lo escrito: un ingreso a medio llenar imprime lo
# que tiene, no veinte filas diciendo «Sin registrar». Las alergias no se repiten aquí
# porque encabezan la hoja en su propia banda.
ADMISSION_PRINT_FIELDS: tuple[tuple[str, str], ...] = (
    ("presentIllnessHistory", "Enfermedad actual"),
    ("prehospitalManagement", "Manejo previo al ingreso"),
    ("medicalHistory", "Antecedentes médicos"),
    ("surgicalHistory", "Antecedentes quirúrgicos"),
    ("regularMedications", "Medicamentos habituales"),
    ("antithromboticTherapy", "Terapia antitrombótica"),
    ("antithromboticLastDoseAt", "Última dosis antitrombótica"),
    ("tobaccoHistory", "Tabaco"),
    ("alcoholHistory", "Alcohol"),
    ("substanceUseHistory", "Otras sustancias"),
    ("gyneObHistory", "Gineco-obstétricos"),
    ("lastMenstrualPeriod", "Última menstruación"),
    ("familyHistory", "Antecedentes familiares"),
    ("relevantImmunizations", "Inmunizaciones"),
    ("livingSituation", "Situación habitacional"),
    ("baselineFunction", "Funcionalidad basal"),
    ("supportNetwork", "Red de apoyo"),
    ("admissionPhysicalExam", "Examen físico de ingreso"),
    ("admissionHemodynamicStatus", "Estado hemodinámico"),
    ("admissionRespiratoryStatus", "Estado respiratorio"),
    ("admissionNeurologicStatus", "Estado neurológico"),
    ("attendingName", "Tratante"),
)
ADMISSION_PRINT_VITALS: tuple[tuple[str, str, str], ...] = (
    ("admissionTemperatureC", "T°", " °C"),
    ("admissionHeartRateBpm", "FC", " lpm"),
    ("admissionSystolicBp", "PAS", " mmHg"),
    ("admissionDiastolicBp", "PAD", " mmHg"),
    ("admissionRespiratoryRate", "FR", " rpm"),
    ("admissionOxygenSaturationPct", "SatO₂", " %"),
)


def _admission_detail(profile: dict[str, Any]) -> str:
    filas = []
    vitales = " · ".join(
        f"{label} {profile[key]}{unit}"
        for key, label, unit in ADMISSION_PRINT_VITALS
        if profile.get(key) not in (None, "")
    )
    soporte = str(profile.get("admissionOxygenSupport") or "").strip()
    if vitales or soporte:
        detalle = " · ".join(part for part in (vitales, soporte) if part)
        filas.append(f"<tr><th>Signos vitales de ingreso</th><td>{escape(detalle)}</td></tr>")
    for key, label in ADMISSION_PRINT_FIELDS:
        value = str(profile.get(key) or "").strip()
        if not value:
            continue
        if key == "antithromboticLastDoseAt" or key == "lastMenstrualPeriod":
            value = _fecha(value, con_hora=key == "antithromboticLastDoseAt")
        filas.append(f"<tr><th>{escape(label)}</th><td>{escape(value)}</td></tr>")
    if not filas:
        return '<p class="missing">Detalle del ingreso: Sin registrar</p>'
    return f'<table class="admission">{"".join(filas)}</table>'


def _antibiotic_line(entries: list[Any]) -> str:
    """El antibiótico y su día, tomados de la hoja de indicaciones.

    Sin fecha de inicio no hay día: se imprime la indicación sin número, porque inventar
    un «día 1» a partir de cuándo se escribió la línea sería un dato falso con aire de dato.
    """
    entry = next((item for item in entries if item["section_code"] == "ANTIBIOTICS"), None)
    if entry is None:
        return '<p class="missing">Antibióticos: Sin registrar</p>'
    dia = entry.get("dayOfTreatment")
    sufijo = f" · día {escape(str(dia))}" if dia else ""
    return f"<p>{escape(entry['text'])}{sufijo}</p>"


def _indication_list(entries: list[Any]) -> str:
    """Las indicaciones del día, en su orden fijo. Lo no escrito no se imprime."""
    if not entries:
        return '<p class="missing">Indicaciones: Sin registrar</p>'
    def fila(entry: Any) -> str:
        dia = entry.get("dayOfTreatment")
        sufijo = f" · día {escape(str(dia))}" if dia else ""
        return f'<tr><th>{escape(entry["sectionLabel"])}</th><td>{escape(entry["text"])}{sufijo}</td></tr>'

    return f'<table class="indications">{"".join(fila(entry) for entry in entries)}</table>'


def _fluid_calculation_list(items: list[Any]) -> str:
    """Los cálculos pareados van impresos junto a sus dos orígenes.

    El número solo, sin los dos valores que lo formaron ni sus fechas, no se puede
    auditar en papel. Ronda calcula; no concluye.
    """
    if not items:
        return ""
    filas = []
    for item in items:
        valor = f"{item['value']:.2f}".replace(".", ",")
        unidad = f" {escape(item['unit'])}" if item.get("unit") else ""
        aviso = "" if item.get("pairedSample") else ' <em class="warn">muestras separadas</em>'
        filas.append(
            f"<li><strong>{escape(item['label'])}: {valor}{unidad}</strong>{aviso}"
            f"<br><span class=\"source\">{escape(item['fluidResult']['analyteName'])} "
            f"{item['fluidResult']['value']} {escape(item['fluidResult']['unit'] or '')} "
            f"({escape(_fecha(item['fluidResult']['sampleAt']))}) · "
            f"{escape(item['bloodResult']['analyteName'])} {item['bloodResult']['value']} "
            f"{escape(item['bloodResult']['unit'] or '')} ({escape(_fecha(item['bloodResult']['sampleAt']))})"
            f"</span></li>"
        )
    return f'<h3>Cálculos pareados</h3><ul class="calculations">{"".join(filas)}</ul>'


def _task_list(items: list[Any]) -> str:
    """Un pendiente crítico o vencido se marca; el resto queda en tinta normal."""
    if not items:
        return '<p class="missing">Pendientes: Sin registrar</p>'
    filas = []
    for item in items:
        urgente = str(item.get("priority") or "").upper() in {"CRITICAL", "HIGH"}
        marca = ' class="urgent"' if urgente else ""
        plazo = f" · vence {escape(_fecha(item['due_at']))}" if item.get("due_at") else ""
        filas.append(
            f"<li{marca}><strong>{escape(item['title'])}</strong>"
            f"<span>{escape(item['owner_name'] or 'Sin asignación')}{plazo}</span></li>"
        )
    return f'<ul class="tasks">{"".join(filas)}</ul>'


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
        # H4: la hoja se deriva del mismo bundle que la visita en pantalla. Antes omitía
        # tratamiento, procedimientos y el plan profesional, así que no era su equivalente
        # impreso. Nada se interpreta aquí: se transcribe lo registrado.
        #
        # Los medicamentos ya no vienen de `hospital_treatments`: desde el 11-09-2026 se
        # escriben una sola vez, en la hoja de indicaciones, y de ahí salen también al papel.
        procedures = bundle["perioperativeRecords"]
        episode = get_episode(connection, principal, current_id) or {}
        indications = get_indication_sheet(connection, principal, current_id)["entries"]
        allergies = _allergy_band((episode.get("admission_profile") or {}).get("allergiesWithReactions"))
        # La hoja es una tabla porque el navegador solo repite en cada página impresa un
        # thead y un tfoot. Así el alias del paciente y la advertencia viajan en todas las
        # hojas: sobre la mesa las páginas se separan, y una hoja 2 sin identificación es
        # un riesgo, no un detalle de maquetación.
        pages.append(f"""
        <article class="patient-page">
        <table class="sheet">
          <thead><tr><th>
            <div class="masthead">
              <div class="masthead__brand">
                <svg viewBox="0 0 64 64" width="17" height="17" aria-hidden="true"><path d="M32 8a24 24 0 1 1-17 7" fill="none" stroke="#0b2b47" stroke-width="9" stroke-linecap="round"/><circle cx="32" cy="8" r="7" fill="#0b2b47"/></svg>
                <span>Ronda</span>
                <span class="masthead__kind">Hoja de visita · caso ficticio</span>
                <span class="masthead__alias">{escape(one['displayAlias'])}</span>
              </div>
              <div class="stamp">Exportado {escape(_fecha(exported_at))}<br>Ronda {escape(version)} · episodio v{episode_row['version']}<br>Datos actualizados {escape(_fecha(episode_row['updated_at']))}</div>
            </div>
          </th></tr></thead>

          <tfoot><tr><td>
            <footer>
              <span>Solo simulación · No usar datos reales · Esta hoja no es ficha clínica oficial.</span>
              <span class="footer__alias">{escape(one['displayAlias'])}</span>
            </footer>
          </td></tr></tfoot>

          <tbody><tr><td>
          <div class="identity">
            <h1>{escape(one['displayAlias'])}</h1>
            <p class="identity__meta">{_missing(one['ageYears'], ' años')} · {_missing(one['hospitalDays'], ' días')} de hospitalización · {_missing(two['reasonForAdmission'])}</p>
          </div>

          {allergies}

          <section class="brief"><h2>Presentación breve</h2>{_list(summary['briefPresentation'], lambda item: escape(item))}</section>

          <div class="blocks">
            <section><h2>1 · Identificación y tiempo</h2><h3>Antibióticos</h3>{_antibiotic_line(indications)}</section>
            <section><h2>2 · Contexto clínico</h2><h3>Problemas de hospitalización</h3>{_list(two['hospitalizationProblems'], lambda item: escape(item['title']))}<h3>Patologías de base</h3>{_list(two['basePathologies'], lambda item: escape(item['title']))}</section>
            <section class="span"><h2>3 · Historia y trayectoria</h2><p>Ingreso: {_missing(three['admissionContext'])}</p><h3>Detalle del ingreso</h3>{_admission_detail(episode.get('admission_profile') or {})}<h3>Evolución</h3>{_list(three['encounters'], lambda item: f"<span class=\"date\">{escape(_fecha(item['periodStart']))}</span> {_missing(item['subjective'])}", 'Evolución confirmada: Sin registrar')}</section>
            <section class="span"><h2>4 · Resultados y tendencias</h2><h3>Laboratorio</h3>{_lab_table(four['laboratory'])}{_fluid_calculation_list(four.get('fluidCalculations') or [])}<h3>Imágenes</h3>{_list(four['imaging'], lambda item: f"<strong>{escape(item['study_type'])}</strong>: {_missing(item['human_summary'] or item['report_text'])}", 'Imágenes: Sin registrar')}<p class="notice">La tendencia es numérica; Ronda no concluye mejoría ni deterioro.</p></section>
            <section class="span"><h2>5 · Indicaciones y procedimientos</h2><h3>Indicaciones del día</h3>{_indication_list(indications)}<h3>Procedimientos</h3>{_list(procedures, _procedure_line, 'Procedimientos: Sin registrar')}</section>
            <section class="span"><h2>6 · Acción</h2><h3>Plan escrito por el profesional</h3><div class="human-plan">{_list(five['humanPlans'], _plan_line, 'Plan profesional: Sin registrar')}</div><h3>Pendientes</h3>{_task_list(five['openTasks'])}<h3>Objetivos</h3>{_list(five['activeObjectives'], lambda item: escape(item['formulation']), 'Objetivos: Sin registrar')}<div class="suggestions"><strong>Sugerencias Ronda</strong> · Biblioteca desactivada; no mezcladas con el plan humano.</div></section>
          </div>
          </td></tr></tbody>
        </table>
        </article>
        """)
    if not pages:
        pages.append('<article class="patient-page"><h1>Censo sin episodios activos</h1><p class="missing">Sin registrar</p></article>')
    # La hoja enlaza public/print.css en vez de llevar un <style> incrustado: la política
    # de seguridad declara style-src 'self', que bloquea el estilo en línea sin avisar. Así
    # se imprimió sin ningún formato desde que se escribió, y las pruebas de texto no
    # podían verlo. El enlace satisface la política sin debilitarla para el resto de la
    # aplicación.
    return f"""<!doctype html><html lang="es-CL"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Ronda · Hoja de ronda</title><link rel="stylesheet" href="/print.css"></head><body>{''.join(pages)}</body></html>"""
