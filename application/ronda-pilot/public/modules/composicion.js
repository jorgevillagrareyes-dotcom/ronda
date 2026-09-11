import { antimicrobialStatusLabels, clinicalComponentLabels, encounterTypeLabels, evolutionFormatLabels, evolutionStatusLabels, imagingWorkflowStatusLabels, linkedTreatmentOptions, pathwayLabels, problemTypeLabels, reconciliationDecisionLabels, reconciliationDecisionOptions, revisionKindLabels, treatmentCategoryDefinitions, treatmentCategoryOptions, treatmentEffectiveStatusLabels, treatmentKindLabels, treatmentKindOptions } from "./etiquetas.js";
import { renderIndicationsForVisit } from "./indicaciones.js";
import { renderVisitLaboratory, renderVisitTrends } from "./laboratorio.js";
import { api, cuenta, elements, escapeHtml, formatDateTime, presentOrMissing, relativeTime, renderSourceTrace, setBusy, state, summarizeClinicalContent, toast } from "./nucleo.js";
import { refreshEpisode, setPatientWriteBusy } from "./paciente.js";
import { renderAdmissionProfileForVisit, renderFluidCalculations, renderVisitCurrentTreatment, renderVisitEssentialMissing, renderVisitImagingResults, renderVisitList, renderVisitObjective, renderVisitPerioperative, renderVisitSoap, renderVisitTasks, renderVisitTrajectory } from "./visita.js";

export function renderEvolutionCard(draft) {
  const sections = draft.content?.sections || {};
  const editBuffer = draft.editBuffer || null;
  const bufferedTexts = editBuffer?.editedTexts || null;
  const reviewedByUser = !editBuffer && ["S", "O", "A", "P"].every((key) => sections[key]?.editedByUser === true);
  const warningCards = (draft.warnings || []).map((warning) => `<li><strong>${escapeHtml(warning.section)}</strong><span>${escapeHtml(warning.message)}</span></li>`).join("");
  const sectionLabels = { S: "Subjetivo", O: "Objetivo", A: "Análisis", P: "Plan" };
  const allTraces = [];
  const editors = Object.entries(sectionLabels).map(([key, label]) => {
    const section = sections[key] || { generatedSentences: [], editedText: "" };
    const traces = (section.generatedSentences || []).map(renderSourceTrace).join("");
    if (traces) allTraces.push(`<section><strong>${key} · ${escapeHtml(label)}</strong>${traces}</section>`);
    const visibleText = bufferedTexts ? bufferedTexts[key] : section.editedText;
    return `<section class="soap-section" data-soap-section="${key}"><header><strong>${key} · ${label}</strong><span>${(section.generatedSentences || []).length} frase(s) trazable(s)</span></header>
      <textarea name="soap__${key}" rows="${key === "O" || key === "P" ? 6 : 4}" maxlength="12000">${escapeHtml(visibleText || "")}</textarea></section>`;
  }).join("");
  const editable = draft.status === "DRAFT";
  const bufferStatusText = editBuffer
    ? "Borrador recuperado · falta confirmar el guardado"
    : reviewedByUser
      ? "SOAP guardado y comprobado sección por sección"
      : "El texto se protege automáticamente mientras escribes";
  const bufferStatusClass = reviewedByUser && !editBuffer ? " is-saved" : "";
  const actions = editable
    ? `<button class="button button--secondary" type="submit">Guardar revisión del SOAP</button><button class="button button--ghost" data-evolution-register="${escapeHtml(draft.id)}" data-version="${draft.version}" type="button" ${reviewedByUser ? "" : 'disabled title="Revisa y guarda las cuatro secciones antes de registrar"'}>Registrar internamente</button>`
    : `<details><summary>Crear corrección versionada</summary><label class="field"><span>Motivo obligatorio</span><input name="correctionReason" minlength="3" maxlength="500" /></label><button class="button button--secondary" data-evolution-correct="${escapeHtml(draft.id)}" data-version="${draft.version}" type="button">Guardar corrección</button></details>`;
  return `<article class="evolution-card" data-evolution-card="${escapeHtml(draft.id)}" data-version="${draft.version}">
    <header><div><strong>${escapeHtml(evolutionFormatLabels[draft.format] || draft.format)} · ${escapeHtml(evolutionStatusLabels[draft.status] || draft.status)}</strong><span>v${draft.version} · ${escapeHtml(draft.author_name)} · Actualizado ${escapeHtml(relativeTime(draft.updated_at))}</span></div><span class="status-badge">${escapeHtml(evolutionStatusLabels[draft.status] || draft.status)}</span></header>
    ${warningCards ? `<ul class="composition-warnings">${warningCards}</ul>` : '<p class="contract-ok">Fuentes requeridas disponibles para las secciones generadas.</p>'}
    <form data-evolution-draft="${escapeHtml(draft.id)}" data-version="${draft.version}" data-buffer-version="${editBuffer?.version || 0}"><p class="draft-recovery-status${bufferStatusClass}" data-evolution-buffer-status>${bufferStatusText}</p>${editors}${allTraces.length ? `<details class="soap-trace-disclosure"><summary>Ver trazabilidad de las fuentes</summary><div class="source-trace-list">${allTraces.join("")}</div></details>` : ""}<label class="field"><span>Nota de guardado <small>Opcional</small></span><input name="changeReason" maxlength="500" /></label><p class="form-error" hidden></p><div class="form-actions">${actions}<button class="text-button" data-evolution-history="${escapeHtml(draft.id)}" type="button" aria-expanded="false">Ver historial</button></div><details class="copy-action-disclosure"><summary>Copiar para ficha hospitalaria</summary><p>Copiar solo lleva el texto revisado al portapapeles. No lo registra en la ficha hospitalaria.</p><button class="button button--ghost" data-evolution-copy="${escapeHtml(draft.id)}" data-version="${draft.version}" type="button" ${reviewedByUser ? "" : 'disabled title="Revisa y guarda las cuatro secciones antes de copiar"'}>Copiar texto revisado</button></details></form>
    <div data-evolution-history-output="${escapeHtml(draft.id)}" hidden></div>
  </article>`;
}

export function renderHospitalTreatmentCard(item) {
  const effectiveStatus = item.effective_status || item.status;
  const categoryLabel = treatmentCategoryDefinitions[item.category_code]?.[1] || "Sin categoría específica";
  const details = [item.dose, item.route ? `Vía ${item.route}` : null, item.frequency, item.indication].filter(Boolean).map(escapeHtml).join(" · ");
  const conditional = item.is_conditional
    ? `<p class="conditional-treatment"><strong>Condicional:</strong> ${escapeHtml(item.condition_text)}</p>` : "";
  const pause = item.active_suspension;
  const pauseSummary = pause ? `<aside class="treatment-pause-summary"><strong>Suspendido temporalmente</strong><span>Desde ${escapeHtml(formatDateTime(pause.suspended_at))} · ${escapeHtml(pause.reason)}</span>${pause.planned_resume_at ? `<small>Reanudación prevista: ${escapeHtml(formatDateTime(pause.planned_resume_at))}</small>` : ""}</aside>` : "";
  const pauseAction = effectiveStatus === "ACTIVE" ? `<details class="treatment-secondary-action"><summary>Suspender temporalmente</summary><form data-treatment-suspend="${escapeHtml(item.id)}" data-version="${item.version}" class="compact-form"><label class="field field--wide"><span>Motivo</span><textarea name="reason" minlength="3" maxlength="1000" required></textarea></label><label class="field"><span>Inicio <small>Ahora si se deja vacío</small></span><input name="suspendedAt" type="datetime-local" /></label><label class="field"><span>Reanudación prevista <small>Opcional</small></span><input name="plannedResumeAt" type="datetime-local" /></label><p class="form-error" role="alert" hidden></p><button class="button button--secondary" type="submit">Registrar suspensión temporal</button></form></details>` : "";
  const resumeAction = effectiveStatus === "TEMPORARILY_PAUSED" ? `<details class="treatment-secondary-action"><summary>Reanudar tratamiento</summary><form data-treatment-resume="${escapeHtml(item.id)}" data-version="${item.version}" class="compact-form"><label class="field"><span>Fecha <small>Ahora si se deja vacío</small></span><input name="resumedAt" type="datetime-local" /></label><label class="field field--wide"><span>Nota <small>Opcional</small></span><textarea name="resumeNote" maxlength="1000"></textarea></label><p class="form-error" role="alert" hidden></p><button class="button button--secondary" type="submit">Registrar reanudación</button></form></details>` : "";
  return `<article class="treatment-card treatment-card--refined" data-effective-status="${escapeHtml(effectiveStatus)}"><header><div><strong>${escapeHtml(item.name)}</strong><span>${escapeHtml(treatmentKindLabels[item.treatment_kind] || item.treatment_kind)} · ${escapeHtml(categoryLabel)} · v${item.version}</span></div><span class="status-badge">${escapeHtml(treatmentEffectiveStatusLabels[effectiveStatus] || effectiveStatus)}</span></header>${details ? `<p>${details}</p>` : ""}${conditional}${pauseSummary}<details class="treatment-edit"><summary>Editar tratamiento</summary><form data-hospital-treatment-update="${escapeHtml(item.id)}" data-version="${item.version}" class="compact-form treatment-refinement-form"><label class="field"><span>Tipo</span><select name="treatmentKind">${treatmentKindOptions(item.treatment_kind)}</select></label><label class="field"><span>Categoría</span><select name="categoryCode">${treatmentCategoryOptions(item.treatment_kind, item.category_code)}</select></label><label class="field field--wide"><span>Tratamiento</span><input name="name" minlength="1" maxlength="200" value="${escapeHtml(item.name)}" required /></label><label class="field"><span>Dosis</span><input name="dose" maxlength="120" value="${escapeHtml(item.dose || "")}" /></label><label class="field"><span>Frecuencia</span><input name="frequency" maxlength="120" value="${escapeHtml(item.frequency || "")}" /></label><label class="field"><span>Vía</span><input name="route" maxlength="80" value="${escapeHtml(item.route || "")}" /></label><label class="field"><span>Estado</span><select name="status"><option value="ACTIVE" ${item.status === "ACTIVE" ? "selected" : ""}>Activo</option><option value="COMPLETED" ${item.status === "COMPLETED" ? "selected" : ""}>Completado</option><option value="CANCELLED" ${item.status === "CANCELLED" ? "selected" : ""}>Cancelado</option></select></label><label class="field field--wide"><span>Indicación</span><input name="indication" maxlength="500" value="${escapeHtml(item.indication || "")}" /></label><label class="confirmation-box field--wide"><input name="isConditional" type="checkbox" ${item.is_conditional ? "checked" : ""} /><span>Es un tratamiento condicional</span></label><label class="field field--wide" data-condition-field><span>Condición escrita por el profesional</span><input name="conditionText" minlength="3" maxlength="500" value="${escapeHtml(item.condition_text || "")}" /></label><label class="field field--wide"><span>Nota de cambio <small>Opcional</small></span><input name="changeReason" minlength="3" maxlength="500" /></label><div class="duplicate-warning" data-duplicate-warning hidden></div><p class="form-error" role="alert" hidden></p><div class="form-actions"><button class="button button--secondary" type="submit">Guardar tratamiento</button><button class="text-button" data-treatment-history="${escapeHtml(item.id)}" type="button">Ver historial</button></div></form><div data-treatment-history-output="${escapeHtml(item.id)}" hidden></div></details>${pauseAction}${resumeAction}</article>`;
}

export function renderMedicationReconciliationCard(item, treatments) {
  const homeDetails = [item.home_dose, item.home_route, item.home_frequency].filter(Boolean).map(escapeHtml).join(" · ");
  const reason = item.decision_reason ? `<p><strong>Motivo:</strong> ${escapeHtml(item.decision_reason)}</p>` : "";
  const linked = item.linked_treatment_name ? `<p><strong>Tratamiento hospitalario vinculado:</strong> ${escapeHtml(item.linked_treatment_name)}</p>` : '<p class="missing">Sin tratamiento hospitalario vinculado.</p>';
  return `<article class="reconciliation-card"><header><div><strong>${escapeHtml(item.medication_name)}</strong><span>${homeDetails || "Dosis, vía y frecuencia sin registrar"} · v${item.version}</span></div><span class="status-badge">${escapeHtml(reconciliationDecisionLabels[item.decision] || item.decision)}</span></header>${reason}${linked}<details><summary>Editar conciliación</summary><form data-reconciliation-update="${escapeHtml(item.id)}" data-version="${item.version}" class="compact-form"><label class="field field--wide"><span>Medicamento habitual</span><input name="medicationName" minlength="1" maxlength="200" value="${escapeHtml(item.medication_name)}" required /></label><label class="field"><span>Dosis habitual</span><input name="homeDose" maxlength="120" value="${escapeHtml(item.home_dose || "")}" /></label><label class="field"><span>Vía habitual</span><input name="homeRoute" maxlength="80" value="${escapeHtml(item.home_route || "")}" /></label><label class="field"><span>Frecuencia habitual</span><input name="homeFrequency" maxlength="120" value="${escapeHtml(item.home_frequency || "")}" /></label><label class="field"><span>Decisión</span><select name="decision">${reconciliationDecisionOptions(item.decision)}</select></label><label class="field"><span>Tratamiento vinculado <small>Opcional</small></span><select name="linkedTreatmentId">${linkedTreatmentOptions(treatments, item.linked_treatment_id)}</select></label><label class="field field--wide"><span>Motivo <small>Obligatorio si se suspende, retiene o sustituye</small></span><textarea name="decisionReason" maxlength="1000">${escapeHtml(item.decision_reason || "")}</textarea></label><label class="field field--wide"><span>Nota de cambio <small>Opcional</small></span><input name="changeReason" minlength="3" maxlength="500" /></label><p class="form-error" role="alert" hidden></p><div class="form-actions"><button class="button button--secondary" type="submit">Guardar conciliación</button><button class="text-button" data-reconciliation-history="${escapeHtml(item.id)}" type="button">Ver historial</button></div></form><div data-reconciliation-history-output="${escapeHtml(item.id)}" hidden></div></details></article>`;
}

export function renderCompositionWorkspace(episode, composition, perioperative = state.activePerioperative) {
  if (!composition) return '<section class="workspace-panel"><p class="missing">Resumen de visita no cargado.</p></section>';
  const summary = composition.summary;
  const one = summary.identificationAndTime;
  const two = summary.clinicalContext;
  const three = summary.historyAndTrajectory;
  const current = summary.currentState || summary.resultsAndTrends;
  const action = summary.action;
  // El antibiótico vive en dos sitios: la indicación, que es lo que se dicta, y el curso
  // antimicrobiano, que es lo único que permite contar días desde una fecha registrada.
  // Cuando hay indicación y no hay curso, decirlo es más honesto que «Sin registrar»: el
  // dato existe, lo que falta es la fecha de inicio, que no se puede inferir.
  const indicacionAntibiotico = (state.activeIndications?.entries || [])
    .find((entry) => entry.section_code === "ANTIBIOTICS")?.text;
  const antimicrobial = one.antimicrobialCourses?.length
    ? one.antimicrobialCourses.map((course) => `${escapeHtml(course.agentName)} · día ${escapeHtml(course.dayCount)} (${escapeHtml(antimicrobialStatusLabels[course.status] || course.status)})`).join("<br>")
    : indicacionAntibiotico
      ? `<span class="visit-antimicrobial-gap">Indicado: ${escapeHtml(indicacionAntibiotico)}<br><small>Días sin contar: falta registrar el curso con su fecha de inicio.</small></span>`
      : '<span class="missing">Días de antimicrobiano: Sin registrar</span>';
  const contextItems = [...(two.hospitalizationProblems || []), ...(two.basePathologies || [])];
  const latestLabs = (current.laboratory || []).slice(0, 12);
  const admissionComponents = Object.entries(three.admissionEncounter?.components || {});
  const currentComponents = Object.entries(current.encounter?.components || {});
  const contextProblems = renderVisitList(contextItems, (item) => `${escapeHtml(problemTypeLabels[item.problem_type] || item.problem_type)}: ${escapeHtml(item.title)}`, "", false);
  const admissionEvaluation = renderVisitList(admissionComponents, ([type, item]) => `${escapeHtml(clinicalComponentLabels[type] || type)}: ${escapeHtml(summarizeClinicalContent(item.content))}`, "", false);
  const visitTrends = renderVisitTrends((current.trends || []).slice(0, 6));
  const currentTreatment = renderVisitCurrentTreatment(composition.hospitalTreatments, composition.antimicrobialCourses);
  const treatments = composition.hospitalTreatments || [];
  const hospitalTreatmentCards = treatments.map(renderHospitalTreatmentCard).join("");
  const reconciliationCards = (composition.medicationReconciliations || [])
    .map((item) => renderMedicationReconciliationCard(item, treatments)).join("");
  const courseCards = (composition.antimicrobialCourses || []).map((course) => `<article class="treatment-card"><div><strong>${escapeHtml(course.agent_name)}</strong><span>${escapeHtml(antimicrobialStatusLabels[course.status] || course.status)} · inicio ${escapeHtml(formatDateTime(course.started_at))} · ${course.day_count == null ? "días sin calcular" : `día ${course.day_count}`}</span></div><form data-course-update="${escapeHtml(course.id)}" data-version="${course.version}" class="inline-transition"><select name="status"><option value="ACTIVE" ${course.status === "ACTIVE" ? "selected" : ""}>Activo</option><option value="COMPLETED" ${course.status === "COMPLETED" ? "selected" : ""}>Completado</option><option value="CANCELLED" ${course.status === "CANCELLED" ? "selected" : ""}>Cancelado</option></select><input name="endedAt" type="datetime-local" value="${escapeHtml((course.ended_at || "").slice(0, 16))}" /><input name="changeReason" minlength="3" maxlength="500" placeholder="Motivo obligatorio" required /><button class="button button--ghost" type="submit">Actualizar</button><p class="form-error" hidden></p></form></article>`).join("");
  const imagingCards = (composition.imaging || []).map((item) => {
    const relevant = Boolean(item.relevant_finding);
    return `<article class="imaging-card" data-relevant="${relevant}"><header><div><strong>${escapeHtml(item.study_type)}</strong><span>${item.study_datetime ? escapeHtml(formatDateTime(item.study_datetime)) : "Fecha y hora sin registrar"} · v${item.version}</span></div><span class="status-badge">${escapeHtml(imagingWorkflowStatusLabels[item.workflow_status] || item.workflow_status)}</span></header><p>${item.report_text ? escapeHtml(item.report_text) : '<span class="missing">Resultado aún sin registrar</span>'}</p>${relevant ? '<span class="relevant-finding-badge">Hallazgo relevante marcado por el profesional</span>' : ""}<details class="imaging-edit"><summary>Editar registro confirmado</summary><form data-imaging-correct="${escapeHtml(item.id)}" data-version="${item.version}" class="compact-form"><label class="field"><span>Tipo</span><input name="studyType" minlength="1" maxlength="160" value="${escapeHtml(item.study_type)}" required /></label><label class="field"><span>Fecha y hora</span><input name="studyDatetime" type="datetime-local" value="${escapeHtml(String(item.study_datetime || "").slice(0, 16))}" /></label><label class="field"><span>Estado</span><select name="workflowStatus"><option value="PENDING" ${item.workflow_status === "PENDING" ? "selected" : ""}>Pendiente</option><option value="PERFORMED" ${item.workflow_status === "PERFORMED" ? "selected" : ""}>Realizado</option><option value="RESULT_AVAILABLE" ${item.workflow_status === "RESULT_AVAILABLE" ? "selected" : ""}>Resultado disponible</option></select></label><label class="field field--wide"><span>Resultado</span><textarea name="resultText" rows="4" maxlength="12000">${escapeHtml(item.report_text || "")}</textarea></label><label class="confirmation-box field--wide"><input name="relevantFinding" type="checkbox" ${relevant ? "checked" : ""} /><span>Hallazgo relevante para la visita</span></label><label class="field field--wide"><span>Motivo de corrección <small>Opcional</small></span><input name="correctionReason" minlength="3" maxlength="500" /></label><p class="form-error" hidden></p><div class="form-actions"><button class="button button--secondary" type="submit">Guardar corrección</button><button class="text-button" data-imaging-history="${escapeHtml(item.id)}" type="button">Ver versiones</button></div></form><div data-imaging-history-output="${escapeHtml(item.id)}" hidden></div></details></article>`;
  }).join("");
  const imagingDraft = composition.imagingDraft?.content || {};
  const imagingDraftVersion = composition.imagingDraft?.version || 0;
  const evolutionDraftItems = composition.evolutionDrafts || [];
  const drafts = evolutionDraftItems.map(renderEvolutionCard).join("");
  const visitSoap = renderVisitSoap(evolutionDraftItems);
  const essentialMissing = renderVisitEssentialMissing({ episode, one, two, current, action, drafts: evolutionDraftItems });
  const treatmentManagementHtml = `<div class="composition-treatment-stack">
    <section class="treatment-management-section"><h4>Tratamiento hospitalario actual</h4><p class="form-help">Registra únicamente lo indicado o realizado por el profesional. No es una prescripción y no se deduce del plan.</p>
      <details class="treatment-create"><summary>Agregar tratamiento</summary><form id="hospital-treatment-create-form" class="compact-form treatment-refinement-form"><label class="field"><span>Tipo</span><select name="treatmentKind" required>${treatmentKindOptions("", true)}</select></label><label class="field"><span>Categoría</span><select name="categoryCode" required><option value="">Primero elige el tipo</option></select></label><label class="field field--wide"><span>Tratamiento</span><input name="name" minlength="1" maxlength="200" placeholder="Nombre escrito por el profesional" required /></label><label class="field"><span>Dosis</span><input name="dose" maxlength="120" /></label><label class="field"><span>Frecuencia</span><input name="frequency" maxlength="120" /></label><label class="field"><span>Vía</span><input name="route" maxlength="80" /></label><label class="field field--wide"><span>Indicación</span><input name="indication" maxlength="500" /></label><label class="field"><span>Inicio <small>Opcional</small></span><input name="startedAt" type="datetime-local" /></label><label class="confirmation-box field--wide"><input name="isConditional" type="checkbox" /><span>Es un tratamiento condicional</span></label><label class="field field--wide" data-condition-field hidden><span>Condición escrita por el profesional</span><input name="conditionText" minlength="3" maxlength="500" placeholder="Ej.: administrar si ocurre…" /></label><div class="duplicate-warning field--wide" data-duplicate-warning hidden></div><p class="form-error" role="alert" hidden></p><button class="button button--secondary" type="submit">Registrar tratamiento</button></form></details>
      <div class="treatment-list">${hospitalTreatmentCards || '<p class="missing">Sin tratamientos hospitalarios registrados.</p>'}</div>
    </section>
    <section class="medication-reconciliation-section"><h4>Conciliación de medicamentos habituales</h4><p class="form-help">Registra cada medicamento y la decisión humana. Ronda no extrae medicamentos del ingreso ni crea tratamientos automáticamente.</p><details class="reconciliation-create"><summary>Agregar medicamento a conciliación</summary><form id="medication-reconciliation-create-form" class="compact-form"><label class="field field--wide"><span>Medicamento habitual</span><input name="medicationName" minlength="1" maxlength="200" required /></label><label class="field"><span>Dosis habitual</span><input name="homeDose" maxlength="120" /></label><label class="field"><span>Vía habitual</span><input name="homeRoute" maxlength="80" /></label><label class="field"><span>Frecuencia habitual</span><input name="homeFrequency" maxlength="120" /></label><label class="field"><span>Decisión</span><select name="decision">${reconciliationDecisionOptions("PENDING_REVIEW")}</select></label><label class="field"><span>Tratamiento vinculado <small>Opcional</small></span><select name="linkedTreatmentId">${linkedTreatmentOptions(treatments, null)}</select></label><label class="field field--wide"><span>Motivo <small>Obligatorio si se suspende, retiene o sustituye</small></span><textarea name="decisionReason" maxlength="1000"></textarea></label><p class="form-error" role="alert" hidden></p><button class="button button--secondary" type="submit">Registrar conciliación</button></form></details><div class="reconciliation-list">${reconciliationCards || '<p class="missing">Sin medicamentos conciliados.</p>'}</div></section>
    <section><h4>Cursos antimicrobianos</h4><p class="form-help">Se mantienen separados para calcular días desde una fecha registrada.</p><form id="course-create-form" class="compact-form"><label class="field"><span>Fármaco</span><input name="agentName" minlength="1" maxlength="160" required /></label><label class="field"><span>Inicio confirmado</span><input name="startedAt" type="datetime-local" required /></label><label class="field"><span>Vía</span><input name="route" maxlength="80" /></label><label class="field"><span>Indicación</span><input name="indication" maxlength="500" /></label><p class="form-error" hidden></p><button class="button button--secondary" type="submit">Registrar curso</button></form><div class="treatment-list">${courseCards || '<p class="missing">Sin cursos antimicrobianos registrados.</p>'}</div></section>
  </div>`;
  return `<section class="workspace-panel visit-summary-panel" id="visit-summary"><div class="panel-heading"><div><p class="eyebrow eyebrow--accent">Modo visita · vista en vivo</p><h3>Visita clínica</h3></div><span class="visit-live-stamp">Último dato confirmado</span></div>
    ${essentialMissing}
    <div class="live-visit-grid">
      <article class="visit-identity"><strong>1 · Identificación y tiempo</strong><p>${escapeHtml(one.displayAlias)} · ${one.ageYears == null ? '<span class="missing">Edad sin registrar</span>' : `${escapeHtml(one.ageYears)} años`} · ${one.hospitalDays == null ? '<span class="missing">Días hospitalizado sin registrar</span>' : `día ${escapeHtml(one.hospitalDays)}`}</p><small>${antimicrobial}</small></article>
      <article class="visit-history"><strong>2 · Historia y contexto de ingreso</strong><div class="visit-context-meta"><span>${escapeHtml(pathwayLabels[two.carePathway] || "Tipo de ingreso sin registrar")}</span><time>${two.admissionDate ? escapeHtml(two.admissionDate) : "Fecha de ingreso sin registrar"}</time></div><section class="visit-context-block"><h4>Motivo de hospitalización</h4><p>${presentOrMissing(two.reasonForAdmission, "Sin registrar")}</p></section>${renderAdmissionProfileForVisit(episode)}${contextProblems ? `<section class="visit-context-block"><h4>Antecedentes y problemas</h4>${contextProblems}</section>` : ""}${admissionEvaluation ? `<section class="visit-context-block"><h4>Evaluación clínica de ingreso</h4>${admissionEvaluation}</section>` : ""}${renderVisitTrajectory(three.encounters)}</article>
      <article class="visit-current-state"><strong>3 · Estado actual confirmado</strong>${current.encounter ? `<p><time>${escapeHtml(formatDateTime(current.encounter.period_start))}</time> · ${escapeHtml(encounterTypeLabels[current.encounter.encounter_type] || current.encounter.encounter_type)} · ${escapeHtml(current.encounter.author_name)}</p>` : ""}${renderVisitList(currentComponents, ([type, item]) => `${escapeHtml(clinicalComponentLabels[type] || type)}: ${escapeHtml(summarizeClinicalContent(item.content))}`, "", false)}${renderIndicationsForVisit(state.activeIndications)}${currentTreatment}${renderVisitLaboratory(latestLabs)}${renderFluidCalculations(current.fluidCalculations)}${visitTrends}${renderVisitImagingResults(current.imaging)}</article>
      ${renderVisitPerioperative(perioperative?.items)}
      <article class="visit-action"><strong>4 · Pendientes y plan</strong><p class="visit-action__counts">${cuenta((action.openTasks || []).length, "pendiente", "pendientes")} · ${cuenta((action.activeObjectives || []).length, "objetivo", "objetivos")} · ${cuenta((action.consultations || []).length, "interconsulta", "interconsultas")}</p>${renderVisitTasks(action.openTasks)}${renderVisitList(action.activeObjectives, renderVisitObjective, "", false)}${renderVisitList(action.humanPlans, (item) => `Plan: ${escapeHtml(item.text)}${item.problem_title ? ` · ${escapeHtml(item.problem_title)}` : ""}`, "", false)}<div class="suggestion-separation"><strong>Sugerencias Ronda</strong><span>Biblioteca ${state.activeEvidence?.setting?.enabled ? "activada" : "desactivada"} · separadas del plan clínico</span></div></article>
    </div>
    <p class="visit-live-contract">Esta vista se actualiza al registrar o confirmar datos. Lo pendiente permanece como <strong>Sin registrar</strong>; no existe un botón de generar.</p>
    ${visitSoap}</section>
    <section class="workspace-panel composition-inputs"><div class="panel-heading"><div><p class="eyebrow">Tratamientos y resultados</p><h3>Tratamiento actual, conciliación, antimicrobianos e imágenes</h3></div><span class="metric-pill">Ingreso humano</span></div><div class="composition-two-column">${treatmentManagementHtml}
    <div><h4>Estudios y procedimientos</h4><form id="imaging-create-form" class="compact-form imaging-capture-form" data-version="${imagingDraftVersion}"><p class="draft-recovery-status" data-imaging-draft-status>${composition.imagingDraft ? "Borrador recuperado · guardado automáticamente" : "El borrador se guarda automáticamente mientras escribes"}</p><label class="field"><span>Tipo</span><input name="studyType" minlength="1" maxlength="160" value="${escapeHtml(imagingDraft.studyType || "")}" placeholder="Ej.: ecografía, TC, endoscopía o procedimiento" required /></label><label class="field"><span>Fecha y hora</span><input name="studyDatetime" type="datetime-local" value="${escapeHtml(String(imagingDraft.studyDatetime || "").slice(0, 16))}" /></label><label class="field"><span>Estado</span><select name="workflowStatus"><option value="PENDING" ${imagingDraft.workflowStatus === "PENDING" || !imagingDraft.workflowStatus ? "selected" : ""}>Pendiente</option><option value="PERFORMED" ${imagingDraft.workflowStatus === "PERFORMED" ? "selected" : ""}>Realizado</option><option value="RESULT_AVAILABLE" ${imagingDraft.workflowStatus === "RESULT_AVAILABLE" ? "selected" : ""}>Resultado disponible</option></select></label><label class="field field--wide"><span>Resultado</span><textarea name="resultText" rows="5" maxlength="12000" placeholder="Transcribe o resume el resultado confirmado">${escapeHtml(imagingDraft.resultText || "")}</textarea></label><label class="confirmation-box field--wide"><input name="relevantFinding" type="checkbox" ${imagingDraft.relevantFinding ? "checked" : ""} /><span>Hallazgo relevante para la visita</span></label><p class="form-error" hidden></p><div class="form-actions"><button class="button button--secondary" type="submit">Registrar</button>${composition.imagingDraft ? '<button class="button button--ghost" data-discard-imaging-draft type="button">Descartar borrador</button>' : ""}</div></form><div class="imaging-list">${imagingCards || '<p class="missing">Sin estudios ni procedimientos registrados.</p>'}</div></div></div></section>
    <section class="workspace-panel evolution-workspace"><div class="panel-heading"><div><p class="eyebrow">Resultado de Evolucionar</p><h3>SOAP automático, trazable y editable</h3></div><span class="human-label">BORRADOR MÉDICO</span></div><p class="composition-contract">Al confirmar o corregir el encuentro, Ronda compone automáticamente un único SOAP desde datos confirmados, problemas activos y el plan registrado. El Análisis es un bloque general; los vacíos se advierten y nunca se hereda el examen previo.</p><p class="review-contract"><strong>Antes de copiar o registrar:</strong> revisa las cuatro secciones y guarda el borrador. Ronda no afirma que el texto fue incorporado a la ficha institucional.</p>
    <div class="evolution-list">${drafts || '<p class="missing">SOAP aún no disponible. Completa y confirma la evolución de hoy para generarlo automáticamente.</p>'}</div></section>`;
}

export async function compositionMutation(form, path, method, payload, message, scope = "composition") {
  const submittedFields = form ? treatmentDraftFields(form) : null;
  const error = form?.querySelector(".form-error");
  if (error) error.hidden = true;
  const button = form?.querySelector('button[type="submit"]');
  setBusy(button, true);
  setPatientWriteBusy(true);
  try {
    const response = await api(path, { method, body: JSON.stringify(payload) });
    if (form && submittedFields) treatmentDraftBaselines.set(form, submittedFields);
    await refreshEpisode(state.activeEpisodeId, scope);
    if (message) toast(message);
    return response.item || response;
  } catch (caught) {
    if (error) { error.textContent = caught.message; error.hidden = false; }
    else toast(caught.message, true);
    return null;
  } finally { setPatientWriteBusy(false); setBusy(button, false); }
}

export function evolutionEditedTexts(form) {
  return Object.fromEntries(["S", "O", "A", "P"].map((key) => [key, form.elements[`soap__${key}`]?.value || ""]));
}

export function sameEvolutionTexts(item, expectedTexts) {
  return ["S", "O", "A", "P"].every((key) => item?.content?.sections?.[key]?.editedText === expectedTexts[key]);
}

export function bindEvolutionDraftProtection(form) {
  if (!form || !form.dataset.evolutionDraft) return;
  const fields = Array.from(form.querySelectorAll("textarea[name^='soap__']"));
  const pendingTexts = Object.fromEntries(fields.map((field) => [field.name.slice(6), field.value]));
  const status = form.querySelector("[data-evolution-buffer-status]");
  const errorElement = form.querySelector(".form-error");
  let dirty = Number(form.dataset.bufferVersion || 0) > 0;
  let changeGeneration = 0;
  let timer = null;
  let chain = Promise.resolve();

  const setPending = () => {
    form.querySelectorAll("[data-evolution-copy], [data-evolution-register]").forEach((button) => {
      button.disabled = true;
      button.title = "Guarda los cambios antes de continuar";
    });
  };
  if (dirty) setPending();

  const saveBuffer = async () => {
    if (!dirty) return true;
    const savedGeneration = changeGeneration;
    const snapshot = { ...pendingTexts };
    status.textContent = "Protegiendo cambios…";
    try {
      const response = await api(`/api/evolutions/${encodeURIComponent(form.dataset.evolutionDraft)}/edit-buffer`, {
        method: "PUT",
        body: JSON.stringify({
          expectedVersion: Number(form.dataset.bufferVersion || 0),
          draftVersion: Number(form.dataset.version),
          editedTexts: snapshot,
        }),
      });
      form.dataset.bufferVersion = response.item.version;
      dirty = savedGeneration !== changeGeneration;
      status.textContent = dirty ? "Hay cambios nuevos por proteger…" : "Cambios protegidos automáticamente";
      if (dirty) timer = setTimeout(queueSave, 200);
      return true;
    } catch (error) {
      status.textContent = "No se pudo proteger el borrador; el texto sigue visible";
      errorElement.textContent = `${error.message}. No cierres esta ficha.`;
      errorElement.hidden = false;
      return false;
    }
  };
  const queueSave = () => {
    clearTimeout(timer);
    timer = null;
    chain = chain.then(saveBuffer, saveBuffer);
    return chain;
  };

  fields.forEach((field) => field.addEventListener("input", () => {
    pendingTexts[field.name.slice(6)] = field.value;
    dirty = true;
    changeGeneration += 1;
    status.textContent = "Cambios pendientes de protección…";
    status.classList.remove("is-saved");
    errorElement.hidden = true;
    setPending();
    clearTimeout(timer);
    timer = setTimeout(queueSave, 650);
  }));

  form._evolutionPendingTexts = pendingTexts;
  form._flushEvolutionBuffer = async () => {
    clearTimeout(timer);
    timer = null;
    if (!dirty && Number(form.dataset.bufferVersion || 0) === 0) dirty = true;
    if (dirty) await queueSave();
    await chain;
    return !dirty && Number(form.dataset.bufferVersion || 0) > 0;
  };
}

export async function saveEvolutionReview(form) {
  const errorElement = form.querySelector(".form-error");
  const button = form.querySelector('button[type="submit"]');
  const fields = Array.from(form.querySelectorAll("textarea[name^='soap__']"));
  errorElement.hidden = true;
  setBusy(button, true, "Comprobando…");
  fields.forEach((field) => { field.readOnly = true; });
  try {
    const buffered = await form._flushEvolutionBuffer?.();
    if (form._evolutionPendingTexts && !buffered && Number(form.dataset.bufferVersion || 0) === 0) {
      throw new Error("No se pudo crear la copia de recuperación");
    }
    const submittedTexts = { ...(form._evolutionPendingTexts || evolutionEditedTexts(form)) };
    const response = await api(`/api/evolutions/${encodeURIComponent(form.dataset.evolutionDraft)}`, {
      method: "PATCH",
      body: JSON.stringify({
        expectedVersion: Number(form.dataset.version),
        editedTexts: submittedTexts,
        changeReason: new FormData(form).get("changeReason") || null,
      }),
    });
    if (!sameEvolutionTexts(response.item, submittedTexts)) {
      throw new Error("Ronda no pudo comprobar que las cuatro secciones coincidan exactamente");
    }
    form.dataset.version = response.item.version;
    form.dataset.bufferVersion = "0";
    const status = form.querySelector("[data-evolution-buffer-status]");
    status.textContent = "SOAP guardado y comprobado sección por sección";
    status.classList.add("is-saved");
    toast("SOAP guardado y comprobado sección por sección.");
    try {
      await refreshEpisode(state.activeEpisodeId, "composition");
    } catch (refreshError) {
      errorElement.textContent = `El texto quedó guardado, pero no se pudo recargar la pantalla: ${refreshError.message}`;
      errorElement.hidden = false;
    }
    return response.item;
  } catch (error) {
    errorElement.textContent = `${error.message}. El texto visible no fue reemplazado.`;
    errorElement.hidden = false;
    toast("No se reemplazó el SOAP porque el guardado no pudo comprobarse.", true);
    return null;
  } finally {
    fields.forEach((field) => { field.readOnly = false; });
    setBusy(button, false);
  }
}

export async function saveEvolutionCorrection(form, button) {
  const errorElement = form.querySelector(".form-error");
  const fields = Array.from(form.querySelectorAll("textarea[name^='soap__']"));
  const reason = form.querySelector('[name="correctionReason"]')?.value || "";
  if (reason.trim().length < 3) {
    errorElement.textContent = "Indica el motivo de la corrección.";
    errorElement.hidden = false;
    return null;
  }
  errorElement.hidden = true;
  setBusy(button, true, "Comprobando…");
  fields.forEach((field) => { field.readOnly = true; });
  try {
    const buffered = await form._flushEvolutionBuffer?.();
    if (!buffered) throw new Error("No se pudo proteger la corrección");
    const submittedTexts = { ...(form._evolutionPendingTexts || evolutionEditedTexts(form)) };
    const response = await api(`/api/evolutions/${encodeURIComponent(button.dataset.evolutionCorrect)}/correct`, {
      method: "POST",
      body: JSON.stringify({
        expectedVersion: Number(button.dataset.version),
        editedTexts: submittedTexts,
        correctionReason: reason,
      }),
    });
    if (!sameEvolutionTexts(response.item, submittedTexts)) {
      throw new Error("Ronda no pudo comprobar la corrección completa");
    }
    toast("Corrección guardada y comprobada sección por sección.");
    await refreshEpisode(state.activeEpisodeId, "composition");
    return response.item;
  } catch (error) {
    errorElement.textContent = `${error.message}. La corrección visible no fue reemplazada.`;
    errorElement.hidden = false;
    return null;
  } finally {
    fields.forEach((field) => { field.readOnly = false; });
    setBusy(button, false);
  }
}

export function evolutionPlainText(draft) {
  const labels = { S: "S — Subjetivo", O: "O — Objetivo", A: "A — Análisis", P: "P — Plan" };
  return ["S", "O", "A", "P"].map((key) => `${labels[key]}\n${draft.content.sections[key].editedText || "[Sin registrar]"}`).join("\n\n");
}

export function imagingFormPayload(form) {
  const data = new FormData(form);
  return {
    studyType: data.get("studyType") || null,
    studyDatetime: data.get("studyDatetime") || null,
    workflowStatus: data.get("workflowStatus"),
    resultText: data.get("resultText") || null,
    relevantFinding: data.get("relevantFinding") === "on",
  };
}

export function bindImagingDraftAutosave(form, episode) {
  if (!form) return;
  let dirty = false;
  let changeGeneration = 0;
  let timer = null;
  let chain = Promise.resolve();
  const status = form.querySelector("[data-imaging-draft-status]");
  const save = async () => {
    if (!dirty) return;
    const savedGeneration = changeGeneration;
    const payload = imagingFormPayload(form);
    status.textContent = "Guardando borrador…";
    try {
      const response = await api(`/api/episodes/${encodeURIComponent(episode.id)}/imaging-draft`, {
        method: "PUT",
        body: JSON.stringify({ ...payload, expectedVersion: Number(form.dataset.version || 0) }),
      });
      form.dataset.version = response.item.version;
      dirty = savedGeneration !== changeGeneration;
      status.textContent = dirty ? "Hay cambios nuevos por guardar…" : "Borrador guardado automáticamente";
      if (dirty) timer = setTimeout(queueSave, 200);
    } catch (error) {
      status.textContent = "No se pudo guardar el borrador; el contenido sigue visible";
      form.querySelector(".form-error").textContent = error.message;
      form.querySelector(".form-error").hidden = false;
      throw error;
    }
  };
  const queueSave = () => {
    clearTimeout(timer);
    timer = null;
    chain = chain.catch(() => {}).then(save);
    return chain;
  };
  form.querySelectorAll("input, textarea, select").forEach((field) => field.addEventListener("input", () => {
    dirty = true;
    changeGeneration += 1;
    status.textContent = "Cambios pendientes de guardado…";
    clearTimeout(timer);
    timer = setTimeout(queueSave, 650);
  }));
  form.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && event.target.tagName !== "TEXTAREA") event.preventDefault();
  });
  form._flushImagingDraft = async () => {
    clearTimeout(timer);
    timer = null;
    if (dirty) await queueSave();
    await chain.catch(() => {});
  };
}

export function treatmentFormPayload(form) {
  const data = new FormData(form);
  return {
    name: data.get("name"), dose: data.get("dose") || null,
    frequency: data.get("frequency") || null, route: data.get("route") || null,
    indication: data.get("indication") || null,
    treatmentKind: data.get("treatmentKind") || "NOT_RECORDED",
    categoryCode: data.get("categoryCode") || "NOT_RECORDED",
    isConditional: data.get("isConditional") === "on",
    conditionText: data.get("conditionText") || null,
    ...(form.elements.startedAt ? { startedAt: data.get("startedAt") || null } : {}),
    ...(form.elements.status ? { status: data.get("status") } : {}),
    ...(form.elements.changeReason ? { changeReason: data.get("changeReason") || null } : {}),
  };
}

export function bindTreatmentRefinementForm(form) {
  if (!form) return;
  const kind = form.elements.treatmentKind;
  const category = form.elements.categoryCode;
  const conditional = form.elements.isConditional;
  const conditionField = form.querySelector("[data-condition-field]");
  const syncCategory = () => {
    const previous = category.value;
    category.innerHTML = treatmentCategoryOptions(kind.value || "NOT_RECORDED", previous);
    if (![...category.options].some((option) => option.value === previous)) category.value = "NOT_RECORDED";
  };
  const syncConditional = () => {
    if (!conditionField) return;
    conditionField.hidden = !conditional.checked;
    conditionField.querySelector("input").required = conditional.checked;
  };
  kind?.addEventListener("change", syncCategory);
  conditional?.addEventListener("change", syncConditional);
  syncConditional();
}

// Session-memory protection during same-patient refreshes; never browser storage.
export const treatmentDraftBaselines = new WeakMap();
export const pendingTreatmentForms = new WeakSet();
// Todo formulario de la ficha queda protegido. Se excluye el editor del SOAP porque ya
// tiene su propio borrador recuperable en el servidor y su comparación exacta de texto:
// restaurarlo aquí duplicaría esa protección en lugar de reforzarla.
export const treatmentDraftSelector = 'form:not([data-evolution-draft]):not([data-no-draft-capture])';

export function treatmentDraftFields(form) {
  return [...form.querySelectorAll('input[name], select[name], textarea[name]')].map((field) => ({
    name: field.name, type: field.type, value: field.value, checked: field.checked,
  }));
}

// La clave debe sobrevivir a un re-render sin confundir dos formularios distintos: el id o
// los data-* identifican los formularios de tarjeta, y la sección contenedora distingue a
// los formularios de creación, que son únicos dentro de su panel.
export function treatmentDraftKey(form, index = 0) {
  if (form.id) return form.id;
  const data = Object.entries(form.dataset).map(([key, value]) => `${key}=${value}`).join('|');
  if (data) return data;
  return `${form.closest('section')?.className || ''}::${form.className}::${index}`;
}

export function captureTreatmentDrafts(episodeId) {
  const root = elements.patientDialogContent;
  if (root.dataset.episodeId !== episodeId) return [];
  return [...root.querySelectorAll(treatmentDraftSelector)].flatMap((form, index) => {
    const baseline = treatmentDraftBaselines.get(form);
    const fields = treatmentDraftFields(form);
    return baseline && JSON.stringify(fields) !== JSON.stringify(baseline)
      ? [{ key: treatmentDraftKey(form, index), fields, baseline, version: form.dataset.version }] : [];
  });
}

export function restoreTreatmentDrafts(drafts) {
  if (!drafts.length) {
    elements.patientDialogContent.querySelectorAll(treatmentDraftSelector)
      .forEach((form) => treatmentDraftBaselines.set(form, treatmentDraftFields(form)));
    return;
  }
  elements.patientDialogContent.querySelectorAll(treatmentDraftSelector).forEach((form, index) => {
    treatmentDraftBaselines.set(form, treatmentDraftFields(form));
    const saved = drafts.find((item) => item.key === treatmentDraftKey(form, index));
    if (!saved) return;
    for (const item of saved.fields) {
      const field = form.elements.namedItem(item.name);
      if (!field) continue;
      if (item.type === 'checkbox' || item.type === 'radio') field.checked = item.checked;
      else field.value = item.value;
      if (item.name === 'treatmentKind' || item.name === 'isConditional') field.dispatchEvent(new Event('change'));
    }
    if (saved.version) form.dataset.version = saved.version;
    treatmentDraftBaselines.set(form, saved.baseline);
    const notice = document.createElement('p');
    notice.className = 'draft-recovery-status';
    notice.textContent = 'Cambios sin guardar conservados en esta pantalla. Pulsa Registrar o Guardar para persistirlos.';
    form.prepend(notice);
  });
}

export async function saveTreatmentWithDuplicateCheck(form, path, method, payload, message) {
  if (pendingTreatmentForms.has(form) || !form.reportValidity()) return;
  pendingTreatmentForms.add(form);
  const submittedFields = treatmentDraftFields(form);
  const errorElement = form.querySelector(".form-error");
  const warning = form.querySelector("[data-duplicate-warning]");
  const button = form.querySelector('button[type="submit"]');
  errorElement.hidden = true;
  if (warning) warning.hidden = true;
  setBusy(button, true);
  setPatientWriteBusy(true);
  try {
    await api(path, { method, body: JSON.stringify(payload) });
    treatmentDraftBaselines.set(form, submittedFields);
    await refreshEpisode(state.activeEpisodeId, "composition");
    toast(message);
  } catch (error) {
    if (error.code === "POSSIBLE_TREATMENT_DUPLICATE" && warning) {
      warning.hidden = false;
      warning.innerHTML = `<strong>Posible duplicación</strong><p>Ya existe: ${error.possibleDuplicates.map((item) => escapeHtml(item.name)).join(" · ")}. Ronda compara solo el nombre; no confirma equivalencia farmacológica.</p><button class="button button--warning" type="button">Registrar de todas formas</button>`;
      warning.querySelector("button").addEventListener("click", () => {
        const current = treatmentFormPayload(form);
        const sameIdentity = current.name === payload.name && current.treatmentKind === payload.treatmentKind;
        return saveTreatmentWithDuplicateCheck(form, path, method, {
          ...payload, ...current, duplicateAcknowledged: sameIdentity,
        }, message);
      });
    } else {
      errorElement.textContent = error.message;
      errorElement.hidden = false;
    }
  } finally {
    pendingTreatmentForms.delete(form);
    setPatientWriteBusy(false);
    setBusy(button, false);
  }
}

export function reconciliationPayload(form) {
  const data = new FormData(form);
  return {
    medicationName: data.get("medicationName"), homeDose: data.get("homeDose") || null,
    homeRoute: data.get("homeRoute") || null, homeFrequency: data.get("homeFrequency") || null,
    decision: data.get("decision"), decisionReason: data.get("decisionReason") || null,
    linkedTreatmentId: data.get("linkedTreatmentId") || null,
    ...(form.elements.changeReason ? { changeReason: data.get("changeReason") || null } : {}),
  };
}

export function bindCompositionHandlers(episode, composition) {
  const root = elements.patientDialogContent;
  root.querySelectorAll(".treatment-refinement-form").forEach(bindTreatmentRefinementForm);
  root.querySelector("#hospital-treatment-create-form")?.addEventListener("submit", async (event) => {
    event.preventDefault(); const form = event.currentTarget;
    if (!form.reportValidity()) return;
    await saveTreatmentWithDuplicateCheck(
      form, `/api/episodes/${encodeURIComponent(episode.id)}/hospital-treatments`, "POST",
      treatmentFormPayload(form), "Tratamiento hospitalario registrado.",
    );
  });
  root.querySelectorAll("[data-hospital-treatment-update]").forEach((form) => form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    await saveTreatmentWithDuplicateCheck(
      form, `/api/hospital-treatments/${encodeURIComponent(form.dataset.hospitalTreatmentUpdate)}`, "PATCH",
      { expectedVersion: Number(form.dataset.version), ...treatmentFormPayload(form) },
      "Tratamiento hospitalario actualizado.",
    );
  }));
  root.querySelectorAll("[data-treatment-suspend]").forEach((form) => form.addEventListener("submit", async (event) => {
    event.preventDefault(); const data = new FormData(form);
    await compositionMutation(form, `/api/hospital-treatments/${encodeURIComponent(form.dataset.treatmentSuspend)}/suspend`, "POST", {
      expectedVersion: Number(form.dataset.version), reason: data.get("reason"),
      suspendedAt: data.get("suspendedAt") || null, plannedResumeAt: data.get("plannedResumeAt") || null,
    }, "Suspensión temporal registrada.");
  }));
  root.querySelectorAll("[data-treatment-resume]").forEach((form) => form.addEventListener("submit", async (event) => {
    event.preventDefault(); const data = new FormData(form);
    await compositionMutation(form, `/api/hospital-treatments/${encodeURIComponent(form.dataset.treatmentResume)}/resume`, "POST", {
      expectedVersion: Number(form.dataset.version), resumedAt: data.get("resumedAt") || null,
      resumeNote: data.get("resumeNote") || null,
    }, "Reanudación registrada.");
  }));
  root.querySelectorAll("[data-treatment-history]").forEach((button) => button.addEventListener("click", async () => {
    const output = root.querySelector(`[data-treatment-history-output="${CSS.escape(button.dataset.treatmentHistory)}"]`);
    if (!output.hidden) { output.hidden = true; return; }
    output.hidden = false; output.innerHTML = '<div class="loading-card">Cargando historial…</div>';
    try {
      const history = await api(`/api/hospital-treatments/${encodeURIComponent(button.dataset.treatmentHistory)}/history`);
      const revisions = history.revisions.map((item) => `<li><strong>v${item.version}</strong><span>${escapeHtml(item.change_reason)} · ${escapeHtml(item.actor_name)} · ${escapeHtml(formatDateTime(item.created_at))}</span></li>`).join("");
      const pauses = history.suspensionRevisions.map((item) => `<li><strong>${item.snapshot.resumed_at ? "Reanudación" : "Suspensión"}</strong><span>${escapeHtml(item.change_reason)} · ${escapeHtml(formatDateTime(item.created_at))}</span></li>`).join("");
      output.innerHTML = `<h5>Versiones del tratamiento</h5><ol class="revision-list">${revisions}</ol>${pauses ? `<h5>Suspensiones</h5><ol class="revision-list">${pauses}</ol>` : ""}`;
    } catch (error) { output.innerHTML = `<p class="form-error">${escapeHtml(error.message)}</p>`; }
  }));
  root.querySelector("#medication-reconciliation-create-form")?.addEventListener("submit", async (event) => {
    event.preventDefault(); const form = event.currentTarget;
    await compositionMutation(form, `/api/episodes/${encodeURIComponent(episode.id)}/medication-reconciliations`, "POST", reconciliationPayload(form), "Conciliación registrada sin crear tratamientos automáticamente.");
  });
  root.querySelectorAll("[data-reconciliation-update]").forEach((form) => form.addEventListener("submit", async (event) => {
    event.preventDefault();
    await compositionMutation(form, `/api/medication-reconciliations/${encodeURIComponent(form.dataset.reconciliationUpdate)}`, "PATCH", { expectedVersion: Number(form.dataset.version), ...reconciliationPayload(form) }, "Conciliación actualizada.");
  }));
  root.querySelectorAll("[data-reconciliation-history]").forEach((button) => button.addEventListener("click", async () => {
    const output = root.querySelector(`[data-reconciliation-history-output="${CSS.escape(button.dataset.reconciliationHistory)}"]`);
    if (!output.hidden) { output.hidden = true; return; }
    output.hidden = false; output.innerHTML = '<div class="loading-card">Cargando historial…</div>';
    try {
      const history = await api(`/api/medication-reconciliations/${encodeURIComponent(button.dataset.reconciliationHistory)}/history`);
      output.innerHTML = `<ol class="revision-list">${history.revisions.map((item) => `<li><strong>v${item.version} · ${escapeHtml(reconciliationDecisionLabels[item.snapshot.decision] || item.snapshot.decision)}</strong><span>${escapeHtml(item.change_reason)} · ${escapeHtml(item.actor_name)} · ${escapeHtml(formatDateTime(item.created_at))}</span></li>`).join("")}</ol>`;
    } catch (error) { output.innerHTML = `<p class="form-error">${escapeHtml(error.message)}</p>`; }
  }));
  root.querySelector("#course-create-form")?.addEventListener("submit", async (event) => { event.preventDefault(); const form=event.currentTarget; const data=new FormData(form); await compositionMutation(form, `/api/episodes/${encodeURIComponent(episode.id)}/antimicrobials`, "POST", { agentName:data.get("agentName"), startedAt:data.get("startedAt"), route:data.get("route") || null, indication:data.get("indication") || null }, "Curso antimicrobiano registrado desde una fecha confirmada."); });
  root.querySelectorAll("[data-course-update]").forEach((form) => form.addEventListener("submit", async (event) => { event.preventDefault(); const data=new FormData(form); await compositionMutation(form, `/api/antimicrobials/${encodeURIComponent(form.dataset.courseUpdate)}`, "PATCH", { expectedVersion:Number(form.dataset.version), status:data.get("status"), endedAt:data.get("endedAt") || null, changeReason:data.get("changeReason") }, "Curso antimicrobiano actualizado."); }));
  const imagingForm = root.querySelector("#imaging-create-form");
  bindImagingDraftAutosave(imagingForm, episode);
  imagingForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    await form._flushImagingDraft?.();
    await compositionMutation(form, `/api/episodes/${encodeURIComponent(episode.id)}/imaging`, "POST", imagingFormPayload(form), "Estudio o procedimiento registrado.");
  });
  root.querySelector("[data-discard-imaging-draft]")?.addEventListener("click", async (event) => {
    const button = event.currentTarget;
    setBusy(button, true, "Descartando…");
    try {
      await api(`/api/episodes/${encodeURIComponent(episode.id)}/imaging-draft`, { method: "DELETE" });
      await refreshEpisode(state.activeEpisodeId, "composition");
      toast("Borrador descartado.");
    } catch (error) { toast(error.message, true); setBusy(button, false); }
  });
  root.querySelectorAll("[data-imaging-correct]").forEach((form) => form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    await compositionMutation(form, `/api/imaging/${encodeURIComponent(form.dataset.imagingCorrect)}`, "PATCH", {
      expectedVersion: Number(form.dataset.version),
      ...imagingFormPayload(form),
      correctionReason: data.get("correctionReason") || null,
    }, "Corrección versionada guardada.");
  }));
  root.querySelectorAll("[data-imaging-history]").forEach((button) => button.addEventListener("click", async () => {
    const output = root.querySelector(`[data-imaging-history-output="${CSS.escape(button.dataset.imagingHistory)}"]`);
    output.hidden = false;
    output.innerHTML = '<div class="loading-card">Cargando versiones…</div>';
    try {
      const history = await api(`/api/imaging/${encodeURIComponent(button.dataset.imagingHistory)}/history`);
      output.innerHTML = `<ol class="revision-list">${history.revisions.map((item) => `<li><strong>v${item.version} · ${escapeHtml(revisionKindLabels[item.change_kind] || item.change_kind)}</strong><span>${escapeHtml(item.change_reason)} · ${escapeHtml(item.actor_name)} · ${escapeHtml(formatDateTime(item.created_at))}</span><p>${presentOrMissing(item.snapshot.report_text, "Resultado sin registrar")}</p></li>`).join("")}</ol>`;
    } catch (error) { output.innerHTML = `<p class="form-error">${escapeHtml(error.message)}</p>`; }
  }));
  root.querySelectorAll("[data-evolution-draft]").forEach((form) => {
    bindEvolutionDraftProtection(form);
    if (form.querySelector('button[type="submit"]')) {
      form.addEventListener("submit", async (event) => { event.preventDefault(); await saveEvolutionReview(form); });
    }
  });
  root.querySelectorAll("[data-evolution-register]").forEach((button) => button.addEventListener("click", async () => { await compositionMutation(button.closest("form"), `/api/evolutions/${encodeURIComponent(button.dataset.evolutionRegister)}/register`, "POST", { expectedVersion:Number(button.dataset.version) }, "Registrado dentro de Ronda; esto no equivale a la ficha hospitalaria."); }));
  root.querySelectorAll("[data-evolution-copy]").forEach((button) => button.addEventListener("click", async () => {
    const draft=(composition.evolutionDrafts || []).find((item) => item.id === button.dataset.evolutionCopy); if(!draft) return;
    try { await navigator.clipboard.writeText(evolutionPlainText(draft)); }
    catch(error) { toast("No fue posible acceder al portapapeles. No se registró ningún evento de copia.", true); return; }
    await compositionMutation(button.closest("form"), `/api/evolutions/${encodeURIComponent(draft.id)}/copy`, "POST", { expectedVersion:Number(button.dataset.version) }, "Texto copiado desde Ronda; no registrado oficialmente.");
  }));
  root.querySelectorAll("[data-evolution-correct]").forEach((button) => button.addEventListener("click", async () => { await saveEvolutionCorrection(button.closest("form"), button); }));
  root.querySelectorAll("[data-evolution-history]").forEach((button) => button.addEventListener("click", async () => {
    const output = root.querySelector(`[data-evolution-history-output="${CSS.escape(button.dataset.evolutionHistory)}"]`);
    if (!output.hidden) {
      output.hidden = true;
      button.textContent = "Ver historial";
      button.setAttribute("aria-expanded", "false");
      return;
    }
    output.hidden = false;
    button.textContent = "Ocultar historial";
    button.setAttribute("aria-expanded", "true");
    if (output.dataset.loaded === "true") return;
    output.innerHTML = '<div class="loading-card">Cargando historial…</div>';
    try {
      const history = await api(`/api/evolutions/${encodeURIComponent(button.dataset.evolutionHistory)}/history`);
      output.innerHTML = `<ol class="revision-list">${history.revisions.map((item) => `<li><strong>v${item.version} · ${escapeHtml(revisionKindLabels[item.change_kind] || item.change_kind)}</strong><span>${escapeHtml(item.change_reason)} · ${escapeHtml(item.actor_name)} · ${escapeHtml(formatDateTime(item.created_at))}</span></li>`).join("")}</ol>`;
      output.dataset.loaded = "true";
    } catch(error) {
      output.innerHTML = `<p class="form-error">${escapeHtml(error.message)}</p>`;
    }
  }));
}

export function bindEpisodeReconciliation(form) {
  if (!form) return;
  const sync = () => {
    const required = ['TRANSFER', 'DISCHARGED', 'CANCELLED'].includes(form.elements.targetStatus.value);
    const summary = form.elements.reconciliationSummary;
    if (summary) { summary.disabled = !required; summary.closest('label').hidden = !required; }
    const list = form.querySelector('.reconciliation-list');
    if (list) list.hidden = !required;
    form.querySelectorAll('[data-reconciliation-task]').forEach(fieldset => { fieldset.disabled = !required; });
  };
  form.elements.targetStatus.addEventListener('change', sync);
  sync();
}

