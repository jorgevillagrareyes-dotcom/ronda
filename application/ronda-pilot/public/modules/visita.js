import { encounterTypeLabels, evolutionStatusLabels, imagingWorkflowStatusLabels, objectiveStateLabels, perioperativeStatusLabels, perioperativeUrgencyLabels, taskPriorityLabels, taskStatusLabels } from "./etiquetas.js";
import { escapeHtml, formatDateTime, formatSampleMoment, isTaskOverdue, relativeTime, state } from "./nucleo.js";

// Cálculos pareados de líquido. Ronda divide o resta dos valores que registró el usuario y
// muestra el número junto a sus dos orígenes con su fecha; el umbral se cita como
// referencia de la guía, nunca como conclusión. Quien interpreta es el médico tratante.
export function renderFluidCalculations(items) {
  if (!items?.length) return "";
  const cards = items.map((item) => {
    const valor = Number(item.value).toFixed(2).replace(".", ",");
    const unidad = item.unit ? ` ${escapeHtml(item.unit)}` : "";
    const origen = (side) => `${escapeHtml(side.analyteName)} ${escapeHtml(side.value)} ${escapeHtml(side.unit || "")} · ${escapeHtml(formatSampleMoment(side.sampleAt))}`;
    const aviso = item.pairedSample
      ? ""
      : `<p class="fluid-calculation__warn">Las muestras están separadas por ${escapeHtml(item.hoursApart ?? "?")} h. El número se calcula igual; la comparación pierde valor.</p>`;
    return `<article class="fluid-calculation"><header><strong>${escapeHtml(item.label)}</strong><span class="fluid-calculation__value">${valor}${unidad}</span></header><p class="fluid-calculation__sources">${origen(item.fluidResult)}<br>${origen(item.bloodResult)}</p>${aviso}<p class="fluid-calculation__reference">${escapeHtml(item.reference)}</p></article>`;
  }).join("");
  return `<div class="fluid-calculations"><p class="eyebrow">Cálculos pareados</p>${cards}<p class="form-help">Ronda calcula desde los valores que registraste y cita el umbral de la guía. No concluye el diagnóstico.</p></div>`;
}

export function renderVisitList(items, formatter, emptyText = "Sin registrar", showMissing = true) {
  if (!items?.length) return showMissing ? `<p class="missing">${escapeHtml(emptyText)}</p>` : "";
  return `<ul class="visit-fact-list">${items.map((item) => `<li>${formatter(item)}</li>`).join("")}</ul>`;
}

export function renderVisitImagingResults(items) {
  if (!items?.length) return "";
  return `<div class="visit-imaging-list">${items.map((item) => {
    const result = item.human_summary || item.report_text;
    const moment = item.study_datetime ? formatDateTime(item.study_datetime) : "Fecha sin registrar";
    const status = imagingWorkflowStatusLabels[item.workflow_status] || item.workflow_status;
    return `<article class="visit-imaging-result" data-relevant="${Boolean(item.relevant_finding)}"><header><strong>${escapeHtml(item.study_type)}</strong><span>${escapeHtml(moment)} · ${escapeHtml(status)}</span></header><p>${result ? escapeHtml(result) : '<span class="missing">Resultado sin registrar</span>'}</p>${item.relevant_finding ? '<small>Hallazgo relevante marcado por el profesional</small>' : ""}</article>`;
  }).join("")}</div>`;
}

export function renderVisitPerioperative(items) {
  if (!items?.length) return "";
  return `<article class="visit-perioperative"><strong>Situación perioperatoria</strong><div class="visit-perioperative-list">${items.map((item) => {
    const procedure = item.actual_procedure || item.planned_procedure;
    const timing = item.performed_at
      ? `${formatDateTime(item.performed_at)}${item.postoperative_day == null ? "" : ` · día posoperatorio ${item.postoperative_day}`}`
      : (item.scheduled_at ? `Programada ${formatDateTime(item.scheduled_at)}` : "Fecha sin registrar");
    return `<section><header><b>${escapeHtml(procedure)}</b><span>${escapeHtml(perioperativeStatusLabels[item.status] || item.status)}</span></header><p>${escapeHtml(timing)} · ${escapeHtml(perioperativeUrgencyLabels[item.urgency] || item.urgency)}</p>${item.surgical_site ? `<p><strong>Sitio/lateralidad:</strong> ${escapeHtml(item.surgical_site)}</p>` : ""}${item.readiness_blockers ? `<p><strong>Bloqueos:</strong> ${escapeHtml(item.readiness_blockers)}</p>` : ""}${item.next_milestone ? `<p><strong>Próximo hito:</strong> ${escapeHtml(item.next_milestone)}</p>` : ""}</section>`;
  }).join("")}</div></article>`;
}

export function renderVisitTrajectory(items) {
  if (!items?.length) return "";
  return `<section class="visit-trajectory"><h4>Trayectoria desde el ingreso</h4><ol>${items.map((item, index) => {
    const subjective = item.subjective ? `<p>${escapeHtml(item.subjective)}</p>` : "";
    const physical = item.physicalExam?.length ? `<p><strong>Examen:</strong> ${escapeHtml(item.physicalExam.join(" · "))}</p>` : "";
    const empty = !subjective && !physical ? '<p class="missing">Encuentro confirmado sin relato breve registrado.</p>' : "";
    const currentLabel = index === items.length - 1 ? '<span class="visit-trajectory__current">Más reciente</span>' : "";
    return `<li><article><header><div><time>${escapeHtml(formatDateTime(item.periodStart))}</time><strong>${escapeHtml(encounterTypeLabels[item.type] || item.type)}</strong></div>${currentLabel}</header>${subjective}${physical}${empty}</article></li>`;
  }).join("")}</ol><small>Orden cronológico; Ronda no interpreta mejoría ni deterioro.</small></section>`;
}

export function renderAdmissionProfileForVisit(episode) {
  const profile = episode.admission_profile || {};
  const facts = [
    ["Enfermedad actual", profile.presentIllnessHistory],
    ["Manejo previo", profile.prehospitalManagement],
    ["Antecedentes médicos", profile.medicalHistory],
    ["Antecedentes quirúrgicos", profile.surgicalHistory],
    ["Alergias y reacciones", profile.allergiesWithReactions],
    ["Contexto social", profile.livingSituation],
    ["Funcionalidad basal", profile.baselineFunction],
    ["Red de apoyo", profile.supportNetwork],
    ["Examen físico de ingreso", profile.admissionPhysicalExam],
    ["Estado hemodinámico inicial", profile.admissionHemodynamicStatus],
    ["Estado respiratorio inicial", profile.admissionRespiratoryStatus],
    ["Estado neurológico inicial", profile.admissionNeurologicStatus],
  ].filter(([, value]) => value !== null && value !== undefined && value !== "");
  const regularTreatment = [
    ["Medicamentos habituales", profile.regularMedications],
    ["Antiagregación / anticoagulación", profile.antithromboticTherapy],
  ].filter(([, value]) => value !== null && value !== undefined && value !== "");
  const vitals = [
    profile.admissionTemperatureC == null ? null : `T ${profile.admissionTemperatureC} °C`,
    profile.admissionHeartRateBpm == null ? null : `FC ${profile.admissionHeartRateBpm} lpm`,
    profile.admissionSystolicBp == null && profile.admissionDiastolicBp == null ? null : `PA ${profile.admissionSystolicBp ?? "?"}/${profile.admissionDiastolicBp ?? "?"} mmHg`,
    profile.admissionRespiratoryRate == null ? null : `FR ${profile.admissionRespiratoryRate} rpm`,
    profile.admissionOxygenSaturationPct == null ? null : `SpO₂ ${profile.admissionOxygenSaturationPct} %`,
    profile.admissionOxygenSupport || null,
  ].filter(Boolean);
  const condition = !vitals.length && !facts.length ? "" : `<section class="visit-context-block"><h4>Condición al ingreso</h4>${vitals.length ? `<p><strong>Signos vitales:</strong> ${escapeHtml(vitals.join(" · "))}</p>` : ""}${renderVisitList(facts, ([label, value]) => `<strong>${escapeHtml(label)}:</strong> ${escapeHtml(value)}`, "", false)}</section>`;
  const treatment = regularTreatment.length ? `<section class="visit-context-block visit-regular-treatment"><h4>Tratamiento habitual</h4>${renderVisitList(regularTreatment, ([label, value]) => `<strong>${escapeHtml(label)}:</strong> ${escapeHtml(value)}`, "", false)}</section>` : "";
  return `${condition}${treatment}`;
}

export function renderVisitObjective(item) {
  const stateLabel = item.state === "PROPOSED" ? "" : ` · ${escapeHtml(objectiveStateLabels[item.state] || item.state)}`;
  return `Objetivo: ${escapeHtml(item.formulation)}${stateLabel}`;
}

export function renderVisitCurrentTreatment(treatments, courses) {
  const activeTreatments = (treatments || []).filter((item) => item.status === "ACTIVE");
  const activeCourses = (courses || []).filter((course) => course.status === "ACTIVE");
  if (!activeTreatments.length && !activeCourses.length) return "";
  const treatmentItems = activeTreatments.map((item) => {
    const effectiveStatus = item.effective_status || item.status;
    const details = [
      item.dose, item.route ? `Vía ${item.route}` : null, item.frequency, item.indication,
      item.is_conditional ? `Condicional: ${item.condition_text}` : null,
      effectiveStatus === "TEMPORARILY_PAUSED" ? "SUSPENDIDO TEMPORALMENTE" : null,
    ].filter(Boolean).map(escapeHtml).join(" · ");
    return `<li data-effective-status="${escapeHtml(effectiveStatus)}"><strong>${escapeHtml(item.name)}</strong>${details ? `<span>${details}</span>` : ""}</li>`;
  }).join("");
  const antimicrobialItems = activeCourses.map((course) => {
    const agentName = course.agentName || course.agent_name;
    const dayCount = course.dayCount ?? course.day_count;
    const details = [
      `Día ${dayCount}`,
      course.route ? `Vía ${course.route}` : null,
      course.indication || null,
    ].filter(Boolean).map(escapeHtml).join(" · ");
    return `<li><strong>${escapeHtml(agentName)}</strong><span>${details}</span></li>`;
  }).join("");
  return `<section class="visit-current-treatment"><h4>Tratamiento actual</h4>${treatmentItems ? `<ul>${treatmentItems}</ul>` : ""}${antimicrobialItems ? `<h5>Antimicrobianos</h5><ul>${antimicrobialItems}</ul>` : ""}<small>Solo tratamientos consignados explícitamente en Ronda; no se deducen del plan.</small></section>`;
}

export function renderVisitTasks(items) {
  if (!items?.length) return '<p class="visit-none">Sin pendientes abiertos.</p>';
  const priorityOrder = { CRITICAL: 0, HIGH: 1, ROUTINE: 2, LOW: 3 };
  const sorted = [...items].sort((left, right) => {
    const priorityDifference = (priorityOrder[left.priority] ?? 4) - (priorityOrder[right.priority] ?? 4);
    if (priorityDifference) return priorityDifference;
    if (left.due_at && right.due_at) return String(left.due_at).localeCompare(String(right.due_at));
    return left.due_at ? -1 : right.due_at ? 1 : String(left.title).localeCompare(String(right.title), "es");
  });
  return `<ol class="visit-task-list">${sorted.map((item) => {
    const overdue = item.due_at && isTaskOverdue(item);
    const deadline = item.due_at ? `${overdue ? "Vencida" : "Plazo"}: ${formatDateTime(item.due_at)}` : "Sin plazo registrado";
    return `<li data-priority="${escapeHtml(item.priority || "ROUTINE")}"${overdue ? ' data-overdue="true"' : ""}><div><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(taskPriorityLabels[item.priority] || item.priority || "Habitual")}</span></div><small>${escapeHtml(item.owner_name || "Sin asignación")} · ${escapeHtml(taskStatusLabels[item.status] || item.status)} · ${escapeHtml(deadline)}</small></li>`;
  }).join("")}</ol>`;
}

export function renderVisitSoap(drafts) {
  if (!drafts?.length) return "";
  const draft = drafts[0];
  const sections = draft.content?.sections || {};
  const labels = { S: "Subjetivo", O: "Objetivo", A: "Análisis", P: "Plan" };
  const reviewed = ["S", "O", "A", "P"].every((key) => sections[key]?.editedByUser === true);
  const status = reviewed ? "Revisado y guardado" : evolutionStatusLabels[draft.status] || draft.status;
  const sectionCards = Object.entries(labels).map(([key, label]) => {
    const text = sections[key]?.editedText;
    return `<article><h5>${escapeHtml(label)}</h5>${text ? `<p>${escapeHtml(text)}</p>` : '<p class="missing">Sin registrar</p>'}</article>`;
  }).join("");
  const unsavedWarning = draft.editBuffer ? '<p class="visit-soap-warning">Hay cambios sin guardar en Evolucionar; aquí se muestra la última versión guardada.</p>' : "";
  return `<details class="visit-soap-disclosure"><summary><span>SOAP más reciente</span><small>${escapeHtml(status)} · desplegar</small></summary><div class="visit-soap-content"><header><span>${escapeHtml(draft.author_name)}</span><time>Actualizado ${escapeHtml(relativeTime(draft.updated_at))} · v${escapeHtml(draft.version)}</time></header>${unsavedWarning}<div class="visit-soap-sections">${sectionCards}</div><p class="visit-soap-contract">Vista de lectura. Edita y guarda el SOAP desde Evolucionar; Ronda no lo registra en la ficha hospitalaria.</p></div></details>`;
}

export function renderVisitEssentialMissing({ episode, one, two, current, action, drafts }) {
  const missing = [];
  const profile = episode.admission_profile || {};
  if (one.ageYears == null) missing.push("Edad");
  if (one.hospitalDays == null) missing.push("Días hospitalizado");
  if (!two.reasonForAdmission) missing.push("Motivo de hospitalización");
  if (!String(profile.allergiesWithReactions || "").trim()) missing.push("Alergias");
  if (!current.encounter) {
    missing.push("Evolución de hoy", "Signos vitales de hoy", "Examen físico de hoy");
  } else {
    const components = current.encounter.components || {};
    if (components.VITAL_SIGNS?.data_state !== "RECORDED") missing.push("Signos vitales de hoy");
    if (components.PHYSICAL_EXAM?.data_state !== "RECORDED") missing.push("Examen físico de hoy");
  }
  if (!(current.laboratory || []).length) missing.push("Laboratorio actual");
  if (!(action.humanPlans || []).length) missing.push("Plan");
  if (current.encounter && !drafts.length) missing.push("SOAP");
  if (!missing.length) return "";
  return `<section class="visit-essential-missing" role="status"><strong>Información importante pendiente</strong><span>${missing.map(escapeHtml).join(" · ")}</span></section>`;
}

