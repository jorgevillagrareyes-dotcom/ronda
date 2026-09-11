import { clinicalComponentLabels, encounterTypeLabels, evolutionFormatLabels, evolutionStatusLabels, imagingWorkflowStatusLabels, pathwayLabels, problemTypeLabels } from "./etiquetas.js";
import { renderIndicationsForVisit } from "./indicaciones.js";
import { renderVisitLaboratory, renderVisitTrends } from "./laboratorio.js";
import { api, cuenta, elements, escapeHtml, formatDateTime, presentOrMissing, renderSourceTrace, setBusy, state, summarizeClinicalContent, toast } from "./nucleo.js";
import { refreshEpisode, setPatientWriteBusy } from "./paciente.js";
import { renderAdmissionProfileForVisit, renderFluidCalculations, renderVisitEssentialMissing, renderVisitImagingResults, renderVisitList, renderVisitObjective, renderVisitPerioperative, renderVisitSoap, renderVisitTasks, renderVisitTrajectory } from "./visita.js";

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
    return `<section class="soap-section" data-soap-section="${key}"><header><strong>${key} · ${label}</strong></header>
      <textarea name="soap__${key}" rows="${key === "O" || key === "P" ? 6 : 4}" maxlength="12000">${escapeHtml(visibleText || "")}</textarea></section>`;
  }).join("");
  const editable = draft.status === "DRAFT";
  const bufferStatusText = editBuffer
    ? "Borrador recuperado · falta confirmar el guardado"
    : reviewedByUser
      ? "Guardado"
      : "";
  const bufferStatusClass = reviewedByUser && !editBuffer ? " is-saved" : "";
  const actions = editable
    ? `<button class="button button--secondary" type="submit">Guardar</button><button class="button button--ghost" data-evolution-copy="${escapeHtml(draft.id)}" data-version="${draft.version}" type="button" ${reviewedByUser ? "" : 'disabled title="Guarda el SOAP antes de copiar"'}>Copiar</button>`
    : `<details><summary>Corregir</summary><label class="field"><span>Motivo obligatorio</span><input name="correctionReason" minlength="3" maxlength="500" /></label><button class="button button--secondary" data-evolution-correct="${escapeHtml(draft.id)}" data-version="${draft.version}" type="button">Guardar corrección</button></details>`;
  return `<article class="evolution-card" data-evolution-card="${escapeHtml(draft.id)}" data-version="${draft.version}">
    <header><div><strong>${escapeHtml(evolutionFormatLabels[draft.format] || draft.format)}</strong></div><span class="status-badge">${escapeHtml(evolutionStatusLabels[draft.status] || draft.status)}</span></header>
    ${warningCards ? `<ul class="composition-warnings">${warningCards}</ul>` : ""}
    <form data-evolution-draft="${escapeHtml(draft.id)}" data-version="${draft.version}" data-buffer-version="${editBuffer?.version || 0}"><p class="draft-recovery-status${bufferStatusClass}" data-evolution-buffer-status>${bufferStatusText}</p>${editors}${allTraces.length ? `<details class="soap-trace-disclosure"><summary>De dónde salió cada frase</summary><div class="source-trace-list">${allTraces.join("")}</div></details>` : ""}<input type="hidden" name="changeReason" value="" /><p class="form-error" hidden></p><div class="form-actions">${actions}</div></form>
  </article>`;
}

export function renderCompositionWorkspace(episode, composition, perioperative = state.activePerioperative) {
  if (!composition) return '<section class="workspace-panel"><p class="missing">Resumen de visita no cargado.</p></section>';
  const summary = composition.summary;
  const one = summary.identificationAndTime;
  const two = summary.clinicalContext;
  const three = summary.historyAndTrajectory;
  const current = summary.currentState || summary.resultsAndTrends;
  const action = summary.action;
  // El antibiótico se escribe una sola vez, en la hoja de indicaciones, y ahí mismo lleva su
  // fecha de inicio. Esa fecha es lo único que permite decir «día 3»; sin ella Ronda no
  // cuenta nada, porque el día uno no se deduce de cuándo alguien transcribió la línea.
  const indicacionAntibiotico = (state.activeIndications?.entries || [])
    .find((entry) => entry.section_code === "ANTIBIOTICS");
  const antimicrobial = indicacionAntibiotico
    ? `${escapeHtml(indicacionAntibiotico.text)}${indicacionAntibiotico.dayOfTreatment ? ` · día ${escapeHtml(indicacionAntibiotico.dayOfTreatment)}` : ""}`
    : '<span class="missing">Antibióticos: Sin registrar</span>';
  const contextItems = [...(two.hospitalizationProblems || []), ...(two.basePathologies || [])];
  const latestLabs = (current.laboratory || []).slice(0, 12);
  const admissionComponents = Object.entries(three.admissionEncounter?.components || {});
  const currentComponents = Object.entries(current.encounter?.components || {});
  const contextProblems = renderVisitList(contextItems, (item) => `${escapeHtml(problemTypeLabels[item.problem_type] || item.problem_type)}: ${escapeHtml(item.title)}`, "", false);
  const admissionEvaluation = renderVisitList(admissionComponents, ([type, item]) => `${escapeHtml(clinicalComponentLabels[type] || type)}: ${escapeHtml(summarizeClinicalContent(item.content))}`, "", false);
  const visitTrends = renderVisitTrends((current.trends || []).slice(0, 6));
  const imagingCards = (composition.imaging || []).map((item) => {
    const relevant = Boolean(item.relevant_finding);
    return `<article class="imaging-card" data-relevant="${relevant}"><header><div><strong>${escapeHtml(item.study_type)}</strong><span>${item.study_datetime ? escapeHtml(formatDateTime(item.study_datetime)) : "Fecha y hora sin registrar"}</span></div><span class="status-badge">${escapeHtml(imagingWorkflowStatusLabels[item.workflow_status] || item.workflow_status)}</span></header><p>${item.report_text ? escapeHtml(item.report_text) : '<span class="missing">Resultado aún sin registrar</span>'}</p>${relevant ? '<span class="relevant-finding-badge">Hallazgo relevante</span>' : ""}<details class="imaging-edit"><summary>Editar</summary><form data-imaging-correct="${escapeHtml(item.id)}" data-version="${item.version}" class="compact-form"><label class="field"><span>Tipo</span><input name="studyType" minlength="1" maxlength="160" value="${escapeHtml(item.study_type)}" required /></label><label class="field"><span>Fecha y hora</span><input name="studyDatetime" type="datetime-local" value="${escapeHtml(String(item.study_datetime || "").slice(0, 16))}" /></label><label class="field"><span>Estado</span><select name="workflowStatus"><option value="PENDING" ${item.workflow_status === "PENDING" ? "selected" : ""}>Pendiente</option><option value="PERFORMED" ${item.workflow_status === "PERFORMED" ? "selected" : ""}>Realizado</option><option value="RESULT_AVAILABLE" ${item.workflow_status === "RESULT_AVAILABLE" ? "selected" : ""}>Resultado disponible</option></select></label><label class="field field--wide"><span>Resultado</span><textarea name="resultText" rows="4" maxlength="12000">${escapeHtml(item.report_text || "")}</textarea></label><label class="confirmation-box field--wide"><input name="relevantFinding" type="checkbox" ${relevant ? "checked" : ""} /><span>Hallazgo relevante para la visita</span></label><input type="hidden" name="correctionReason" value="" /><p class="form-error" hidden></p><div class="form-actions"><button class="button button--secondary" type="submit">Guardar</button></div></form></details></article>`;
  }).join("");
  const imagingDraft = composition.imagingDraft?.content || {};
  const imagingDraftVersion = composition.imagingDraft?.version || 0;
  const evolutionDraftItems = composition.evolutionDrafts || [];
  const drafts = evolutionDraftItems.map(renderEvolutionCard).join("");
  const visitSoap = renderVisitSoap(evolutionDraftItems);
  const essentialMissing = renderVisitEssentialMissing({ episode, one, two, current, action, drafts: evolutionDraftItems });
  return `<section class="workspace-panel visit-summary-panel" id="visit-summary"><div class="panel-heading"><div><p class="eyebrow eyebrow--accent">Modo visita · vista en vivo</p><h3>Visita clínica</h3></div><span class="visit-live-stamp">Último dato confirmado</span></div>
    ${essentialMissing}
    <div class="live-visit-grid">
      <article class="visit-identity"><strong>1 · Identificación y tiempo</strong><p>${escapeHtml(one.displayAlias)} · ${one.ageYears == null ? '<span class="missing">Edad sin registrar</span>' : `${escapeHtml(one.ageYears)} años`} · ${one.hospitalDays == null ? '<span class="missing">Días hospitalizado sin registrar</span>' : `día ${escapeHtml(one.hospitalDays)}`}</p><small>${antimicrobial}</small></article>
      <article class="visit-history"><strong>2 · Historia y contexto de ingreso</strong><div class="visit-context-meta"><span>${escapeHtml(pathwayLabels[two.carePathway] || "Tipo de ingreso sin registrar")}</span><time>${two.admissionDate ? escapeHtml(two.admissionDate) : "Fecha de ingreso sin registrar"}</time></div><section class="visit-context-block"><h4>Motivo de hospitalización</h4><p>${presentOrMissing(two.reasonForAdmission, "Sin registrar")}</p></section>${renderAdmissionProfileForVisit(episode)}${contextProblems ? `<section class="visit-context-block"><h4>Antecedentes y problemas</h4>${contextProblems}</section>` : ""}${admissionEvaluation ? `<section class="visit-context-block"><h4>Evaluación clínica de ingreso</h4>${admissionEvaluation}</section>` : ""}${renderVisitTrajectory(three.encounters)}</article>
      <article class="visit-current-state"><strong>3 · Estado actual confirmado</strong>${current.encounter ? `<p><time>${escapeHtml(formatDateTime(current.encounter.period_start))}</time> · ${escapeHtml(encounterTypeLabels[current.encounter.encounter_type] || current.encounter.encounter_type)} · ${escapeHtml(current.encounter.author_name)}</p>` : ""}${renderVisitList(currentComponents, ([type, item]) => `${escapeHtml(clinicalComponentLabels[type] || type)}: ${escapeHtml(summarizeClinicalContent(item.content))}`, "", false)}${renderIndicationsForVisit(state.activeIndications)}${renderVisitLaboratory(latestLabs)}${renderFluidCalculations(current.fluidCalculations)}${visitTrends}${renderVisitImagingResults(current.imaging)}</article>
      ${renderVisitPerioperative(perioperative?.items)}
      <article class="visit-action"><strong>4 · Pendientes y plan</strong><p class="visit-action__counts">${cuenta((action.openTasks || []).length, "pendiente", "pendientes")} · ${cuenta((action.activeObjectives || []).length, "objetivo", "objetivos")} · ${cuenta((action.consultations || []).length, "interconsulta", "interconsultas")}</p>${renderVisitTasks(action.openTasks)}${renderVisitList(action.activeObjectives, renderVisitObjective, "", false)}${renderVisitList(action.humanPlans, (item) => `Plan: ${escapeHtml(item.text)}${item.problem_title ? ` · ${escapeHtml(item.problem_title)}` : ""}`, "", false)}<div class="suggestion-separation"><strong>Sugerencias Ronda</strong><span>Biblioteca ${state.activeEvidence?.setting?.enabled ? "activada" : "desactivada"} · separadas del plan clínico</span></div></article>
    </div>
    ${visitSoap}</section>
    <section class="workspace-panel studies-workspace"><div class="panel-heading"><div><p class="eyebrow">Resultados</p><h3>Estudios e imágenes</h3></div><span class="metric-pill">${(composition.imaging || []).length}</span></div>
    <form id="imaging-create-form" class="compact-form imaging-capture-form" data-version="${imagingDraftVersion}"><p class="draft-recovery-status" data-imaging-draft-status>${composition.imagingDraft ? "Borrador recuperado" : ""}</p><label class="field"><span>Tipo</span><input name="studyType" minlength="1" maxlength="160" value="${escapeHtml(imagingDraft.studyType || "")}" placeholder="Ej.: ecografía, TC, endoscopía o procedimiento" required /></label><label class="field"><span>Fecha y hora</span><input name="studyDatetime" type="datetime-local" value="${escapeHtml(String(imagingDraft.studyDatetime || "").slice(0, 16))}" /></label><label class="field"><span>Estado</span><select name="workflowStatus"><option value="PENDING" ${imagingDraft.workflowStatus === "PENDING" || !imagingDraft.workflowStatus ? "selected" : ""}>Pendiente</option><option value="PERFORMED" ${imagingDraft.workflowStatus === "PERFORMED" ? "selected" : ""}>Realizado</option><option value="RESULT_AVAILABLE" ${imagingDraft.workflowStatus === "RESULT_AVAILABLE" ? "selected" : ""}>Resultado disponible</option></select></label><label class="field field--wide"><span>Resultado</span><textarea name="resultText" rows="4" maxlength="12000" placeholder="Transcribe o resume el resultado">${escapeHtml(imagingDraft.resultText || "")}</textarea></label><label class="confirmation-box field--wide"><input name="relevantFinding" type="checkbox" ${imagingDraft.relevantFinding ? "checked" : ""} /><span>Hallazgo relevante para la visita</span></label><p class="form-error" hidden></p><div class="form-actions"><button class="button button--secondary" type="submit">Registrar</button>${composition.imagingDraft ? '<button class="button button--ghost" data-discard-imaging-draft type="button">Descartar borrador</button>' : ""}</div></form>
    <div class="imaging-list">${imagingCards || '<p class="missing">Sin estudios ni procedimientos registrados.</p>'}</div></section>
    <section class="workspace-panel evolution-workspace"><div class="panel-heading"><div><p class="eyebrow">Resultado de Evolucionar</p><h3>SOAP automático, trazable y editable</h3></div><span class="human-label">BORRADOR MÉDICO</span></div>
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
    form.querySelectorAll("[data-evolution-copy]").forEach((button) => {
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

export function bindCompositionHandlers(episode, composition) {
  const root = elements.patientDialogContent;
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
  root.querySelectorAll("[data-evolution-draft]").forEach((form) => {
    bindEvolutionDraftProtection(form);
    if (form.querySelector('button[type="submit"]')) {
      form.addEventListener("submit", async (event) => { event.preventDefault(); await saveEvolutionReview(form); });
    }
  });
  root.querySelectorAll("[data-evolution-copy]").forEach((button) => button.addEventListener("click", async () => {
    const draft=(composition.evolutionDrafts || []).find((item) => item.id === button.dataset.evolutionCopy); if(!draft) return;
    try { await navigator.clipboard.writeText(evolutionPlainText(draft)); }
    catch(error) { toast("No fue posible acceder al portapapeles. No se registró ningún evento de copia.", true); return; }
    // El aviso de que esto no es el registro oficial vive aquí, en el momento de copiar, y
    // no como una línea fija en pantalla: se lee justo cuando importa y no ocupa la ficha.
    await compositionMutation(button.closest("form"), `/api/evolutions/${encodeURIComponent(draft.id)}/copy`, "POST", { expectedVersion:Number(button.dataset.version) }, "Copiado. Falta pegarlo en la ficha del hospital.");
  }));
  root.querySelectorAll("[data-evolution-correct]").forEach((button) => button.addEventListener("click", async () => { await saveEvolutionCorrection(button.closest("form"), button); }));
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

