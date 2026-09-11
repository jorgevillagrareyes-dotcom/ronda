import { bindPriorityQuickControls, loadCensus, priorityQuickControl } from "./censo.js";
import { bindCompositionHandlers, bindEpisodeReconciliation, captureTreatmentDrafts, compositionMutation, renderCompositionWorkspace, restoreTreatmentDrafts } from "./composicion.js";
import { EPISODE_BUNDLES, EPISODE_BUNDLE_STATE, EPISODE_SCOPES, clinicalComponentLabels, clinicalDataStateLabels, deviceStatusLabels, encounterStatusLabels, encounterTypeLabels, episodeStatusLabels, intakeStateLabels, pathwayLabels, problemStatusLabels, revisionKindLabels } from "./etiquetas.js";
import { bindManagementHandlers, loadTasksCenter, renderManagementWorkspace } from "./gestion.js";
import { bindIndicationSheet, renderIndicationSheet } from "./indicaciones.js";
import { renderLabSampleFields } from "./laboratorio.js";
import { absenceStateSelect, allowedTransitionTargets, api, bindAbsenceSelectors, bindClinicalHandlers, componentOf, cuenta, elements, escapeHtml, formatDateTime, formatDuration, intakeState, nestedValue, pathologyExamGuide, relativeTime, renderTrendSvg, setBusy, state, structuredEntry, summarizeClinicalContent, toast, todayInputValue, valueOrMissing } from "./nucleo.js";
import { bindPerioperativeHandlers, renderPerioperativeWorkspace } from "./perioperatorio.js";
import { renderFluidCalculations } from "./visita.js";

export async function loadEpisodeBundles(episodeId, bundles = EPISODE_BUNDLES) {
  const base = `/api/episodes/${encodeURIComponent(episodeId)}`;
  const [response, ...loaded] = await Promise.all([
    api(base),
    ...bundles.map((name) => api(`${base}/${name}`)),
  ]);
  bundles.forEach((name, index) => { state[EPISODE_BUNDLE_STATE[name]] = loaded[index]; });
  return response.item;
}

export async function openEpisode(episodeId) {
  try {
    const item = await loadEpisodeBundles(episodeId);
    if (state.activeEpisodeId !== episodeId) state.openPatientWorkspaces = new Set(["visit"]);
    if (state.openAdmissionAfterCreation) {
      state.openPatientWorkspaces = new Set(["admission"]);
      state.openAdmissionAfterCreation = false;
    }
    state.activeEpisodeId = episodeId;
    elements.censusList.querySelectorAll(".patient-card").forEach((card) => {
      const isActive = card.dataset.episodeId === episodeId;
      card.classList.toggle("is-selected", isActive);
      const openButton = card.querySelector("[data-open-episode]");
      if (openButton) {
        if (isActive) openButton.setAttribute("aria-current", "true");
        else openButton.removeAttribute("aria-current");
      }
    });
    renderEpisode(item);
    presentPatientWorkspace();
  } catch (error) {
    toast(error.message, true);
  }
}

export const persistentPatientQuery = window.matchMedia("(min-width: 1100px)");

export function presentPatientWorkspace() {
  if (elements.patientDialog.open) elements.patientDialog.close();
  elements.appShell.classList.toggle("patient-panel-open", persistentPatientQuery.matches);
  // Siempre sin modal, también en teléfono.
  //
  // `showModal()` deja inerte todo lo que está fuera del diálogo, y en teléfono eso
  // incluye la barra inferior: tocar «Pendientes» con la ficha abierta no hacía nada y
  // parecía que la aplicación se había colgado. El diálogo sigue ocupando la pantalla
  // completa; lo único que cambia es que la navegación vuelve a responder, y pedir otra
  // vista cierra la ficha, igual que en computador.
  elements.patientDialog.show();
}

export function renderEncounterFields(encounter, devices, episode) {
  const subjective = componentOf(encounter, "SUBJECTIVE");
  const vitals = componentOf(encounter, "VITAL_SIGNS");
  const physical = componentOf(encounter, "PHYSICAL_EXAM");
  const balance = componentOf(encounter, "FLUID_BALANCE");
  const nutrition = componentOf(encounter, "NUTRITION");
  const bowel = componentOf(encounter, "BOWEL_TRANSIT");
  const mobility = componentOf(encounter, "MOBILITY");
  const deviceComponent = componentOf(encounter, "DEVICES");
  const vitalDefinitions = [
    ["temperature", "Temperatura", "°C", "number"], ["heartRate", "Frecuencia cardíaca", "lpm", "number"],
    ["systolic", "Presión arterial sistólica", "mmHg", "number"], ["diastolic", "Presión arterial diastólica", "mmHg", "number"],
    ["respiratoryRate", "Frecuencia respiratoria", "rpm", "number"], ["oxygenSaturation", "Saturación de oxígeno", "%", "number"],
    ["oxygenSupport", "Soporte de oxígeno", "", "text"], ["pain", "Dolor", "/10", "number"],
    ["urineOutput", "Diuresis del período", "mL", "number"],
  ];
  const physicalDefinitions = [
    ["general", "Estado general"], ["perfusionHydration", "Perfusión e hidratación"],
    ["respiratory", "Examen respiratorio"], ["cardiovascular", "Examen cardiovascular"],
    ["abdominal", "Examen abdominal ordenado"], ["skin", "Piel"],
    ["extremities", "Extremidades / vascular"], ["neurological", "Neurológico"],
    ["surgicalSite", "Herida o sitio quirúrgico"],
  ];
  const balanceDefinitions = [
    ["oralIntake", "Ingreso oral", "mL"], ["ivIntake", "Ingreso IV", "mL"], ["otherIntake", "Otros ingresos", "mL"],
    ["urineOutput", "Diuresis", "mL"], ["drainOutput", "Drenajes", "mL"], ["otherOutput", "Otros egresos", "mL"],
    ["declaredInsensibleLoss", "Pérdidas insensibles declaradas", "mL"],
  ];
  const savedObservations = nestedValue(deviceComponent, ["observations"], []);
  const observationByDevice = Object.fromEntries((Array.isArray(savedObservations) ? savedObservations : []).map((item) => [item.deviceId, item]));
  const examGuide = pathologyExamGuide(episode);
  return `<div class="encounter-form-sections">
    <details class="clinical-form-group" open><summary><span>Síntomas, signos vitales y examen</span><small>Datos clínicos actuales y examen dirigido</small></summary><div class="clinical-form-group__body">
    <section class="clinical-form-section"><div class="clinical-form-section__head"><div><strong>Subjetivo</strong><small>Si escribes, queda registrado; si queda vacío, Ronda lo conserva como pendiente.</small></div></div><textarea name="subjectiveText" rows="3" maxlength="5000" placeholder="Síntomas, percepción del paciente y cambios desde el último control">${escapeHtml(nestedValue(subjective, ["narrative", "value"]))}</textarea></section>
    <section class="clinical-form-section"><div class="clinical-form-section__head"><div><strong>Signos vitales y soporte</strong><small>Orden vertical: nombre a la izquierda y valor a la derecha.</small></div></div><div class="vital-list">${vitalDefinitions.map(([key, label, unit, inputType]) => { const item = structuredEntry(vitals, ["items", key]); return `<label class="vital-row"><span>${escapeHtml(label)}</span><span class="vital-value"><input aria-label="${escapeHtml(label)}" name="vitalValue__${key}" type="${inputType}" ${inputType === "number" ? 'step="any"' : 'maxlength="200"'} value="${escapeHtml(item.value ?? "")}" />${unit ? `<small>${escapeHtml(unit)}</small>` : ""}</span></label>`; }).join("")}</div></section>
    <section class="clinical-form-section"><div class="clinical-form-section__head"><div><strong>Examen físico actual</strong><small>De lo general a lo dirigido; nunca se copia el examen anterior.</small></div></div><aside class="pathology-exam-guide" aria-label="Guía contextual de examen"><strong>Recordatorio contextual, no autocompletado</strong><ul>${examGuide.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></aside><div class="physical-grid">${physicalDefinitions.map(([key, label]) => { const item = structuredEntry(physical, ["systems", key]); const abdominalPlaceholder = key === "abdominal" ? "Ej.: blando, depresible, dolor y localización, irritación peritoneal, masas, piel, visceromegalias y puño percusión" : "Hallazgo actual; no se asumirá normalidad"; return `<label class="clinical-system-field"><span>${escapeHtml(label)}</span><textarea name="physicalValue__${key}" rows="2" maxlength="2000" placeholder="${abdominalPlaceholder}">${escapeHtml(item.value ?? "")}</textarea></label>`; }).join("")}</div><label class="field"><span>Otro sistema o examen dirigido</span><textarea name="physicalCustom" rows="2" maxlength="3000">${escapeHtml(nestedValue(physical, ["customText"]))}</textarea></label></section>
    </div></details>
    <details class="clinical-form-group"><summary><span>Balance, alimentación, tránsito y movilidad</span><small>Soporte y recuperación funcional</small></summary><div class="clinical-form-group__body">
    <section class="clinical-form-section"><div class="clinical-form-section__head"><div><strong>Balance hídrico</strong><small>Solo valores medidos o declarados.</small></div></div><div class="clinical-field-grid">${balanceDefinitions.map(([key, label, unit]) => { const item = structuredEntry(balance, ["items", key]); return `<label class="clinical-mini-field"><span>${escapeHtml(label)} · ${unit}</span><input name="balanceValue__${key}" type="number" step="any" value="${escapeHtml(item.value ?? "")}" /></label>`; }).join("")}</div></section>
    <div class="clinical-two-column">
      <section class="clinical-form-section"><div class="clinical-form-section__head"><strong>Alimentación</strong></div><label class="field"><span>Vía/régimen</span><select name="nutritionRoute"><option value="">Sin registrar</option>${["ORAL","ENTERAL","PARENTERAL","NPO"].map((value) => `<option value="${value}" ${nestedValue(nutrition, ["route", "value"]) === value ? "selected" : ""}>${{ORAL:"Oral",ENTERAL:"Enteral",PARENTERAL:"Parenteral",NPO:"Régimen cero"}[value]}</option>`).join("")}</select></label><label class="field"><span>Tolerancia y progresión</span><textarea name="nutritionNotes" rows="2" maxlength="1000">${escapeHtml(nestedValue(nutrition, ["notes", "value"]))}</textarea></label></section>
      <section class="clinical-form-section"><div class="clinical-form-section__head"><strong>Tránsito intestinal</strong></div><label class="field"><span>Deposiciones</span><select name="bowelStool"><option value="">Sin registrar</option><option value="PRESENT" ${nestedValue(bowel, ["stool", "value"]) === "PRESENT" ? "selected" : ""}>Presentes</option><option value="ABSENT" ${nestedValue(bowel, ["stool", "value"]) === "ABSENT" ? "selected" : ""}>Ausentes</option></select></label><label class="field"><span>Gases y características</span><textarea name="bowelNotes" rows="2" maxlength="1000">${escapeHtml(nestedValue(bowel, ["notes", "value"]))}</textarea></label></section>
      <section class="clinical-form-section"><div class="clinical-form-section__head"><strong>Movilidad</strong></div><label class="field"><span>Nivel actual</span><select name="mobilityLevel"><option value="">Sin registrar</option>${["BED_REST","SITTING","WALKING_ASSISTED","WALKING_INDEPENDENT"].map((value) => `<option value="${value}" ${nestedValue(mobility, ["level", "value"]) === value ? "selected" : ""}>${{BED_REST:"Reposo absoluto",SITTING:"Sedente",WALKING_ASSISTED:"Deambula con asistencia",WALKING_INDEPENDENT:"Deambula sin asistencia"}[value]}</option>`).join("")}</select></label></section>
    </div>
    </div></details>
    <details class="clinical-form-group"><summary><span>Heridas y dispositivos</span><small>Drenajes, sondas, ostomías y accesos</small></summary><div class="clinical-form-group__body">
    <section class="clinical-form-section"><div class="clinical-form-section__head"><div><strong>Heridas, drenajes, sondas, ostomías y accesos</strong><small>Observación de este período; el dispositivo maestro se administra aparte.</small></div></div>${devices.filter((device) => device.status !== "REMOVED").length ? `<div class="device-observation-grid">${devices.filter((device) => device.status !== "REMOVED").map((device) => { const item = observationByDevice[device.id] || {}; return `<fieldset data-device-observation="${escapeHtml(device.id)}"><legend>${escapeHtml(device.custom_label || device.device_type_name)} · ${escapeHtml(device.location || "Ubicación sin registrar")}</legend><input name="deviceCharacteristics__${escapeHtml(device.id)}" maxlength="1000" placeholder="Características actuales" value="${escapeHtml(item.characteristics || "")}" /><div><input name="deviceOutput__${escapeHtml(device.id)}" type="number" step="any" placeholder="Débito" value="${escapeHtml(item.output ?? "")}" /><input name="deviceOutputUnit__${escapeHtml(device.id)}" maxlength="30" placeholder="Unidad" value="${escapeHtml(item.unit || "")}" /></div></fieldset>`; }).join("")}</div>` : '<p class="missing">No hay dispositivos activos registrados para observar.</p>'}</section>
    </div></details>
  </div>`;
}

export function renderClinicalWorkspace(episode, clinical) {
  if (!clinical) return '<section class="workspace-panel clinical-workspace"><p class="missing">Módulo clínico no cargado.</p></section>';
  const encounters = clinical.encounters || [];
  const devices = clinical.devices || [];
  const analytes = clinical.analytes || [];
  const results = clinical.results || [];
  const analyteOptions = `<option value="">Selecciona un examen</option>${analytes.map((item) => `<option value="${escapeHtml(item.id)}" data-result-type="${escapeHtml(item.result_type)}" data-default-unit="${escapeHtml(item.default_unit || "")}">${escapeHtml(item.name)}</option>`).join("")}`;
  const unitPreferenceFields = analytes.map((item) => `<label class="unit-preference-row"><span>${escapeHtml(item.name)}</span><input name="unit__${escapeHtml(item.id)}" maxlength="60" value="${escapeHtml(item.default_unit || "")}" placeholder="Sin unidad" /><input type="hidden" name="unitVersion__${escapeHtml(item.id)}" value="${escapeHtml(item.preference_version || 0)}" /></label>`).join("");
  const encounterCards = encounters.length ? encounters.map((encounter) => {
    const components = Object.entries(encounter.components || {});
    const summary = components.length ? components.map(([type, item]) => `<li><strong>${escapeHtml(clinicalComponentLabels[type] || type)}</strong><span>${escapeHtml(clinicalDataStateLabels[item.data_state])} · ${escapeHtml(summarizeClinicalContent(item.content))}</span></li>`).join("") : '<li><span class="missing">Borrador vacío; no contiene datos heredados.</span></li>';
    const previousReference = encounter.previousPhysicalExamReference ? `<details class="previous-reference"><summary>Ver examen físico anterior · solo referencia</summary><p>${escapeHtml(summarizeClinicalContent(encounter.previousPhysicalExamReference.content))}</p><strong>No se copió en los campos actuales.</strong></details>` : "";
    const editor = encounter.status === "DRAFT" ? `<form data-encounter-draft="${escapeHtml(encounter.id)}" data-version="${encounter.version}" class="encounter-editor">${previousReference}${renderEncounterFields(encounter, devices, episode)}<label class="field"><span>Nota de guardado opcional</span><input name="changeReason" maxlength="500" /></label><p class="form-error" hidden></p><div class="form-actions"><button class="button button--secondary" type="submit">Guardar borrador</button><button class="button button--primary" data-confirm-encounter="${escapeHtml(encounter.id)}" data-version="${encounter.version}" type="button">Confirmar encuentro</button></div></form>` : `<details><summary>Corregir en una nueva versión</summary><form data-encounter-correction="${escapeHtml(encounter.id)}" data-version="${encounter.version}" class="encounter-editor">${renderEncounterFields(encounter, devices, episode)}<label class="field"><span>Motivo de corrección <em>Obligatorio</em></span><input name="correctionReason" minlength="3" maxlength="500" required /></label><p class="form-error" hidden></p><button class="button button--secondary" type="submit">Guardar corrección versionada</button></form></details>`;
    const encounterMoment = encounter.period_start === encounter.period_end ? formatDateTime(encounter.period_start) : `${formatDateTime(encounter.period_start)} a ${formatDateTime(encounter.period_end)}`;
    return `<article class="encounter-card" data-status="${escapeHtml(encounter.status)}"><header><div><strong>${escapeHtml(encounterTypeLabels[encounter.encounter_type])}</strong><span>${escapeHtml(encounterMoment)} · ${escapeHtml(encounter.author_name)} · v${encounter.version}</span></div><span class="status-badge">${escapeHtml(encounterStatusLabels[encounter.status])}</span></header><ul class="encounter-summary">${summary}</ul><button class="text-button" data-encounter-history="${escapeHtml(encounter.id)}" type="button">Ver versiones</button><div data-encounter-history-output="${escapeHtml(encounter.id)}" hidden></div>${editor}</article>`;
  }).join("") : '<p class="missing">No hay encuentros. Crear uno genera un borrador completamente vacío.</p>';
  const deviceCards = devices.length ? devices.map((device) => `<article class="device-card"><div><strong>${escapeHtml(device.custom_label || device.device_type_name)}</strong><span>${escapeHtml(device.location || "Ubicación sin registrar")} · ${escapeHtml(deviceStatusLabels[device.status])} · v${device.version}</span></div><form data-device-update="${escapeHtml(device.id)}" data-version="${device.version}" class="device-update-form"><select name="status">${Object.entries(deviceStatusLabels).map(([value, label]) => `<option value="${value}" ${device.status === value ? "selected" : ""}>${label}</option>`).join("")}</select><input name="changeReason" minlength="3" maxlength="500" placeholder="Motivo del cambio" required /><p class="form-error" hidden></p><button class="button button--ghost" type="submit">Actualizar</button></form></article>`).join("") : '<p class="missing">Sin dispositivos registrados.</p>';
  const trendCards = (clinical.trends || []).length ? clinical.trends.map((trend) => { const latest = trend.points.at(-1); return `<details class="trend-card"><summary><strong>${escapeHtml(trend.analyteName)}</strong><span class="trend-card__value">${escapeHtml(latest.value)}<small>${escapeHtml(trend.unit || "sin unidad")}</small></span>${latest.delta == null ? "" : `<span class="trend-card__delta">${latest.delta > 0 ? "+" : ""}${escapeHtml(latest.delta.toFixed(2))}</span>`}</summary><div class="trend-card__chart">${renderTrendSvg(trend)}<p>Actual: <strong>${escapeHtml(latest.value)}</strong>${latest.delta == null ? "" : ` · cambio ${latest.delta > 0 ? "+" : ""}${escapeHtml(latest.delta.toFixed(2))} (${latest.percentDelta == null ? "% no calculable" : `${latest.percentDelta > 0 ? "+" : ""}${escapeHtml(latest.percentDelta.toFixed(1))}%`}) · ${escapeHtml({INCREASED:"aumentó",DECREASED:"disminuyó",UNCHANGED:"se mantuvo"}[latest.direction])}`}</p><small>Comparación numérica dentro de la misma unidad. Sin calificación clínica automática.</small></div></details>`; }).join("") : '<p class="missing">Aún no hay series cuantitativas comparables.</p>';
  const resultCards = results.length ? results.map((result) => {
    const value = result.result_type === "QUANTITATIVE" ? result.value_numeric : result.value_text;
    const humanAssessmentOptions = [["", "Sin evaluación clínica"], ["IMPROVED", "Mejoró · evaluación humana"], ["WORSENED", "Empeoró · evaluación humana"], ["STABLE", "Estable · evaluación humana"], ["UNCERTAIN", "Incierto · evaluación humana"]]
      .map(([option, label]) => `<option value="${option}" ${result.human_trend_assessment === option ? "selected" : ""}>${label}</option>`).join("");
    const correctionExamOptions = analytes.map((item) => `<option value="${escapeHtml(item.id)}" data-result-type="${escapeHtml(item.result_type)}" data-default-unit="${escapeHtml(item.default_unit || "")}" ${item.id === result.analyte_id ? "selected" : ""}>${escapeHtml(item.name)}</option>`).join("");
    const correction = `<details class="lab-correction"><summary>Corregir resultado</summary><form data-lab-correction="${escapeHtml(result.id)}" data-version="${result.version}"><label class="field"><span>Examen</span><select name="analyteId" required>${correctionExamOptions}</select></label><label class="field"><span>Valor numérico</span><input name="valueNumeric" type="number" step="any" value="${escapeHtml(result.value_numeric ?? "")}" /></label><label class="field"><span>Resultado en texto</span><input name="valueText" maxlength="4000" value="${escapeHtml(result.value_text || "")}" /></label><label class="field"><span>Unidad</span><input name="unit" maxlength="60" value="${escapeHtml(result.unit || "")}" /></label>${renderLabSampleFields(result.sample_datetime)}<label class="field"><span>Rango informado por la fuente</span><input name="referenceRangeFromSource" maxlength="200" value="${escapeHtml(result.reference_range_from_source || "")}" /></label><select name="humanTrendAssessment">${humanAssessmentOptions}</select><input name="correctionReason" minlength="3" maxlength="500" placeholder="Motivo obligatorio de corrección" required /><p class="form-error" hidden></p><button class="button button--secondary" type="submit">Guardar nueva versión</button></form></details><button class="text-button" data-lab-history="${escapeHtml(result.id)}" type="button">Ver historial</button><div data-lab-history-output="${escapeHtml(result.id)}" hidden></div>`;
    return `<article class="lab-result-compact"><div class="lab-result-compact__main"><strong>${escapeHtml(result.analyte_name)}</strong><span><b>${escapeHtml(value)}</b>${result.unit ? ` ${escapeHtml(result.unit)}` : ""}</span></div><time>${escapeHtml(formatDateTime(result.sample_datetime || result.result_datetime || result.created_at))}</time><details class="lab-result-tools"><summary>Corregir o ver historial</summary>${correction}</details></article>`;
  }).join("") : '<p class="missing">Sin resultados registrados.</p>';
  // Un perfil de líquido incluye la muestra de sangre que se toma junto a la punción:
  // proteínas y LDH séricas, albúmina o glucemia según el líquido. Sin ese par la
  // comparación no se puede hacer después y hay que repetir el procedimiento. Aquí solo se
  // señala qué campo es de sangre; Ronda no compara ni concluye nada.
  const entryCategory = (entry) => analytes.find((item) => item.id === entry.analyteId)?.category || "";
  const panelDraftCards = (clinical.panelDrafts || []).map((draft) => {
  const hasFluid = draft.entries.some((entry) => entryCategory(entry) === "LIQUIDOS");
  const isBlood = (entry) => hasFluid && entryCategory(entry) !== "LIQUIDOS";
  const pairedNote = draft.entries.some(isBlood)
    ? '<p class="form-help">Los campos marcados <strong>en sangre</strong> se informan de la muestra tomada junto a la punción, y se registran por separado del líquido.</p>'
    : "";
  return `<article class="lab-draft-card"><header><strong>${escapeHtml(draft.panel_name)}</strong><span>Borrador persistente · v${draft.version}</span></header><form data-panel-draft="${escapeHtml(draft.id)}" data-version="${draft.version}">${renderLabSampleFields(draft.sample_datetime, true)}${pairedNote}<div class="panel-entry-grid">${draft.entries.map((entry, index) => `<fieldset data-panel-entry="${index}"${isBlood(entry) ? ' class="panel-entry--blood"' : ""}><legend>${escapeHtml(entry.analyteName)}${isBlood(entry) ? '<span class="panel-entry__sample">en sangre</span>' : ""}</legend><input name="panelNumeric__${index}" type="number" step="any" placeholder="Valor numérico" value="${escapeHtml(entry.valueNumeric ?? "")}" /><input name="panelText__${index}" maxlength="1000" placeholder="Valor textual" value="${escapeHtml(entry.valueText ?? "")}" /><input name="panelUnit__${index}" maxlength="60" placeholder="Unidad${entry.defaultUnit ? `; sugerida ${escapeHtml(entry.defaultUnit)}` : ""}" value="${escapeHtml(entry.unit ?? analytes.find(item => item.id === entry.analyteId)?.default_unit ?? entry.defaultUnit ?? "")}" /><input name="panelRange__${index}" maxlength="200" placeholder="Rango informado por la fuente" value="${escapeHtml(entry.referenceRangeFromSource || "")}" /></fieldset>`).join("")}</div><p class="form-error" hidden></p><div class="form-actions"><button class="button button--secondary" type="submit">Guardar panel</button><button class="button button--primary" data-confirm-panel="${escapeHtml(draft.id)}" data-version="${draft.version}" type="button">Confirmar resultados escritos</button></div></form></article>`;
  }).join("");
  const textDraftCards = (clinical.textDrafts || []).map((draft) => `<article class="lab-draft-card"><header><strong>Extracción pendiente de confirmación</strong><span>v${draft.version}</span></header><form data-text-draft="${escapeHtml(draft.id)}" data-version="${draft.version}"><div class="extraction-lines">${draft.proposed.length ? draft.proposed.map((line) => `<label><input type="checkbox" name="confirmedIndex" value="${line.index}" /><span>${escapeHtml(line.analyteName)} = <strong>${escapeHtml(line.valueNumeric)}</strong> ${escapeHtml(line.unit || "sin unidad")}</span></label>`).join("") : '<p class="missing">Ninguna línea reconocida.</p>'}</div>${draft.unrecognized.length ? `<div class="unrecognized-lines"><strong>No reconocidas; no se adivinó contenido</strong>${draft.unrecognized.map((line) => `<p>${escapeHtml(line.raw)} · ${escapeHtml(line.reason)}</p>`).join("")}</div>` : ""}${renderLabSampleFields(null, true)}<label class="confirmation-box"><input name="humanConfirmed" type="checkbox" required /><span>Revisé personalmente las líneas seleccionadas.</span></label><p class="form-error" hidden></p><button class="button button--primary" type="submit">Confirmar líneas seleccionadas</button></form></article>`).join("");
  return `<section class="workspace-panel clinical-workspace"><div class="panel-heading"><div><p class="eyebrow">I3 · Evaluación diaria</p><h3>Encuentros clínicos</h3></div><span class="metric-pill">${encounters.length}</span></div><p class="form-help">El período se declara explícitamente. Un encuentro nuevo empieza vacío; el examen previo solo puede verse como referencia separada.</p><form id="encounter-create-form" class="management-create-form"><div class="form-grid"><label class="field"><span>Tipo</span><select name="encounterType">${Object.entries(encounterTypeLabels).map(([value,label]) => `<option value="${value}" ${value === "DAILY" ? "selected" : ""}>${label}</option>`).join("")}</select></label><label class="field"><span>Inicio del período</span><input name="periodStart" type="datetime-local" required /></label><label class="field"><span>Fin del período</span><input name="periodEnd" type="datetime-local" required /></label></div><p class="form-error" hidden></p><button class="button button--primary" type="submit">Crear encuentro vacío</button></form><div class="encounter-list">${encounterCards}</div></section>
    <section class="workspace-panel clinical-workspace"><div class="panel-heading"><div><p class="eyebrow">Dispositivos activos</p><h3>Heridas, drenajes, sondas, ostomías y accesos</h3></div><span class="metric-pill">${devices.length}</span></div><form id="device-create-form" class="management-create-form"><div class="form-grid"><label class="field"><span>Tipo</span><select name="deviceTypeId">${(clinical.deviceTypes || []).map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)}</option>`).join("")}</select></label><label class="field"><span>Etiqueta opcional</span><input name="customLabel" maxlength="160" /></label><label class="field"><span>Ubicación</span><input name="location" maxlength="200" /></label><label class="field"><span>Fecha de instalación</span><input name="installedAt" type="datetime-local" /></label><label class="field field--wide"><span>Notas</span><input name="notes" maxlength="1000" /></label></div><p class="form-error" hidden></p><button class="button button--secondary" type="submit">Registrar dispositivo</button></form><details class="catalog-create"><summary>Agregar otro tipo al catálogo</summary><form id="device-type-create-form" class="compact-form"><label class="field"><span>Nombre del tipo</span><input name="name" minlength="2" maxlength="100" required /></label><p class="form-error" hidden></p><button class="button button--ghost" type="submit">Agregar tipo</button></form></details><div class="device-list">${deviceCards}</div></section>
    <section class="workspace-panel clinical-workspace lab-workspace"><div class="panel-heading"><div><p class="eyebrow">I3 · Resultados manuales</p><h3>Laboratorio y curvas</h3></div><span class="metric-pill">${results.length} resultados</span></div>${renderFluidCalculations(clinical.fluidCalculations)}<div class="trend-grid">${trendCards}</div><div class="lab-entry-methods">
      <details open><summary>1 · Ingreso por panel</summary><form id="panel-create-form" class="compact-form"><label class="field"><span>Panel</span><select name="panelId">${(clinical.panelTemplates || []).map((panel) => `<option value="${escapeHtml(panel.id)}">${escapeHtml(panel.name)}</option>`).join("")}</select></label>${renderLabSampleFields(null, true)}<p class="form-error" hidden></p><button class="button button--secondary" type="submit">Crear borrador de panel</button></form>${panelDraftCards || '<p class="missing">No hay paneles en borrador.</p>'}</details>
      <details><summary>2 · Un examen a la vez</summary><form id="lab-individual-form" class="management-create-form"><div class="lab-essential-grid"><label class="field"><span>Examen</span><select name="analyteId" required>${analyteOptions}</select></label><div class="value-unit-row"><label class="field"><span>Valor</span><input name="value" inputmode="decimal" maxlength="4000" required /></label><label class="field unit-field"><span>Unidad</span><input name="unit" maxlength="60" placeholder="Automática" /></label></div><label class="field"><span>Fecha de muestra</span><input name="sampleDate" type="date" value="${todayInputValue()}" required /></label></div><details class="advanced-options"><summary>Opciones avanzadas</summary><div class="form-grid"><label class="field"><span>Hora de muestra <em>Opcional</em></span><input name="sampleTime" type="time" /></label><label class="field"><span>Rango informado por la fuente <em>Opcional</em></span><input name="referenceRangeFromSource" maxlength="200" /></label></div></details><p class="form-help">Al registrar confirmas que comprobaste el examen, valor, unidad y fecha.</p><p class="form-error" hidden></p><button class="button button--primary" type="submit">Registrar resultado</button></form></details>
      <details><summary>3 · Texto pegado con confirmación</summary><form id="lab-text-create-form" class="compact-form"><label class="field"><span>Texto original</span><textarea name="rawText" rows="5" maxlength="20000" required placeholder="Formato estricto, por ejemplo: PCR: 120 mg/L"></textarea></label><p class="form-help">La extracción solo propone líneas. Nada se registra hasta confirmarlas.</p><p class="form-error" hidden></p><button class="button button--secondary" type="submit">Proponer extracción</button></form>${textDraftCards || '<p class="missing">No hay extracciones pendientes.</p>'}</details>
      <details><summary>Configuración · Unidades predeterminadas</summary><p class="form-help">Estas preferencias son personales en el piloto. Aparecerán junto al campo Valor y siempre podrán editarse al registrar.</p><form id="lab-unit-settings-form" class="unit-settings-form"><div class="unit-preference-list">${unitPreferenceFields}</div><p class="form-error" hidden></p><button class="button button--secondary" type="submit">Guardar unidades predeterminadas</button></form></details>
      <details><summary>Catálogo de exámenes</summary><form id="analyte-create-form" class="compact-form"><label class="field"><span>Nombre</span><input name="name" maxlength="120" required /></label><label class="field"><span>Tipo de resultado</span><select name="resultType"><option value="QUANTITATIVE">Numérico</option><option value="QUALITATIVE">Cualitativo</option><option value="ORDINAL">Por categorías</option><option value="TEXT">Texto</option></select></label><label class="field"><span>Categoría</span><input name="category" maxlength="80" /></label><label class="field"><span>Unidad predeterminada</span><input name="defaultUnit" maxlength="60" /></label><p class="form-error" hidden></p><button class="button button--ghost" type="submit">Agregar examen</button></form></details>
    </div><details class="previous-results"><summary>Resultados anteriores (${results.length})</summary><div class="lab-result-compact-list">${resultCards}</div></details></section>`;
}

export function encounterComponentsFromForm(form) {
  const data = new FormData(form);
  const stateOf = (value) => value === null || value === undefined || String(value).trim() === "" ? "MISSING" : "RECORDED";
  const overallState = (items) => items.some((item) => item.state === "RECORDED") ? "RECORDED" : "MISSING";
  const vitalUnits = { systolic:"mmHg", diastolic:"mmHg", heartRate:"lpm", respiratoryRate:"rpm", temperature:"°C", oxygenSaturation:"%", oxygenSupport:null, pain:null, urineOutput:"mL" };
  const numericVitals = new Set(["systolic","diastolic","heartRate","respiratoryRate","temperature","oxygenSaturation","pain","urineOutput"]);
  const vitalItems = Object.fromEntries(Object.keys(vitalUnits).map((key) => {
    const raw = data.get(`vitalValue__${key}`);
    const value = raw === "" ? null : numericVitals.has(key) ? Number(raw) : raw;
    return [key, { state: stateOf(raw), value, unit: vitalUnits[key] }];
  }));
  const physicalSystems = Object.fromEntries(["general","perfusionHydration","respiratory","cardiovascular","abdominal","skin","extremities","neurological","surgicalSite"].map((key) => {
    const value = data.get(`physicalValue__${key}`) || null;
    return [key, { state: stateOf(value), value }];
  }));
  const balanceItems = Object.fromEntries(["oralIntake","ivIntake","otherIntake","urineOutput","drainOutput","otherOutput","declaredInsensibleLoss"].map((key) => {
    const raw = data.get(`balanceValue__${key}`);
    return [key, { state: stateOf(raw), value: raw === "" ? null : Number(raw), unit: "mL" }];
  }));
  const deviceObservations = Array.from(form.querySelectorAll("[data-device-observation]")).map((fieldset) => {
    const id = fieldset.dataset.deviceObservation;
    const characteristics = data.get(`deviceCharacteristics__${id}`) || null;
    const outputRaw = data.get(`deviceOutput__${id}`);
    const unit = data.get(`deviceOutputUnit__${id}`) || null;
    return { deviceId:id, state:stateOf(characteristics || outputRaw || unit), characteristics, output:outputRaw === "" ? null : Number(outputRaw), unit };
  });
  const subjectiveText = data.get("subjectiveText") || null;
  const physicalCustom = data.get("physicalCustom") || null;
  const nutritionRoute = data.get("nutritionRoute") || null;
  const nutritionNotes = data.get("nutritionNotes") || null;
  const bowelStool = data.get("bowelStool") || null;
  const bowelNotes = data.get("bowelNotes") || null;
  const mobilityLevel = data.get("mobilityLevel") || null;
  return {
    SUBJECTIVE: { state: stateOf(subjectiveText), content: { narrative: { state: stateOf(subjectiveText), value: subjectiveText } } },
    VITAL_SIGNS: { state: overallState(Object.values(vitalItems)), content: { items: vitalItems } },
    PHYSICAL_EXAM: { state: overallState([...Object.values(physicalSystems), {state:stateOf(physicalCustom)}]), content: { systems: physicalSystems, customText: physicalCustom } },
    FLUID_BALANCE: { state: overallState(Object.values(balanceItems)), content: { items: balanceItems } },
    NUTRITION: { state: overallState([{state:stateOf(nutritionRoute)},{state:stateOf(nutritionNotes)}]), content: { route: { state:stateOf(nutritionRoute), value:nutritionRoute }, notes:{ state:stateOf(nutritionNotes), value:nutritionNotes } } },
    BOWEL_TRANSIT: { state: overallState([{state:stateOf(bowelStool)},{state:stateOf(bowelNotes)}]), content: { stool:{ state:stateOf(bowelStool), value:bowelStool }, notes:{ state:stateOf(bowelNotes), value:bowelNotes } } },
    MOBILITY: { state: stateOf(mobilityLevel), content: { level:{ state:stateOf(mobilityLevel), value:mobilityLevel } } },
    DEVICES: { state: overallState(deviceObservations), content: { observations: deviceObservations } },
  };
}

export let patientWriteCount = 0;
export function setPatientWriteBusy(busy) {
  patientWriteCount = Math.max(0, patientWriteCount + (busy ? 1 : -1));
  elements.patientDialogContent.inert = patientWriteCount > 0;
  elements.patientDialogContent.setAttribute('aria-busy', String(patientWriteCount > 0));
}

export function renderContinuityWorkspace(episode, continuity) {
  if (!continuity) return '<section class="workspace-panel"><p class="missing">Continuidad no cargada.</p></section>';
  const events = continuity.activitySinceReview || [];
  const review = continuity.review;
  const candidates = (continuity.members || []).filter((item) => item.id !== continuity.responsibility.userId);
  const eventCards = events.slice(0, 20).map((item) => `<li><span class="activity-category">${escapeHtml(item.category)}</span><div><strong>${escapeHtml(item.action)}</strong><small>${escapeHtml(item.actor_name || "Sistema")} · ${escapeHtml(formatDateTime(item.occurred_at))}</small></div></li>`).join("");
  const handoffs = (continuity.handoffs || []).map((item) => `<li><strong>${escapeHtml(item.from_name)} → ${escapeHtml(item.to_name)}</strong><span>${escapeHtml(item.summary)} · ${escapeHtml(formatDateTime(item.handed_off_at))} · ${item.openTasksSnapshot.length} pendiente(s) fotografiados</span></li>`).join("");
  // En un piloto individual, «cambios desde mi última revisión» es siempre una lista de lo
  // que uno mismo acaba de hacer: ocupaba pantalla sin decir nada. El aviso de datos
  // desactualizados sí queda, porque protege de guardar sobre una versión vieja, y la
  // lista de cambios se conserva plegada para cuando el equipo sea más de uno.
  return `<section class="workspace-panel continuity-workspace" data-stale="${continuity.staleWarning}"><div class="panel-heading"><div><h3>Traspaso y responsabilidad</h3></div></div>
    ${continuity.staleWarning ? '<p class="stale-warning"><strong>Puede haber datos desactualizados en esta pantalla.</strong> Revisa los cambios antes de guardar o traspasar; Ronda rechazará una versión antigua.</p>' : ""}
    ${events.length ? `<details class="collaboration-secondary"><summary>${cuenta(events.length, "cambio desde tu última revisión", "cambios desde tu última revisión")}</summary><div class="continuity-counts">${Object.entries(continuity.counts).map(([key,value]) => `<span><strong>${value}</strong>${escapeHtml(key)}</span>`).join("")}</div><ol class="episode-activity-list">${eventCards}</ol><button class="button button--secondary" id="mark-episode-reviewed" data-version="${review?.version || 0}" data-event-id="${escapeHtml(continuity.latestRelevantEventId || "")}" type="button">Marcar estos cambios como revisados</button></details>` : ""}
    <details class="collaboration-secondary"><summary>Responsabilidad y traspaso entre integrantes</summary><p class="form-help">El tratante se registra como un único campo en Ingreso clínico. Esto es la responsabilidad de seguimiento dentro del equipo de Ronda, que conserva su propio historial auditado.</p>
    <div class="handoff-panel"><div><h4>Responsable principal de seguimiento</h4><p><strong>${escapeHtml(continuity.responsibility.name || "Sin asignación")}</strong> · versión ${continuity.responsibility.version}</p><small>El traspaso cambia responsabilidad; no abre otro episodio ni modifica datos clínicos.</small></div><form id="handoff-form" class="compact-form" data-version="${continuity.responsibility.version}"><label class="field"><span>Nuevo responsable</span><select name="toUserId" required><option value="">Seleccionar</option>${candidates.map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.display_name)}</option>`).join("")}</select></label><label class="field"><span>Resumen de pendientes al traspasar</span><textarea name="summary" rows="3" minlength="3" maxlength="4000" required></textarea></label><p class="form-error" hidden></p><button class="button button--secondary" type="submit" ${candidates.length ? "" : "disabled"}>Registrar traspaso</button></form></div>
    <details><summary>Historial de traspasos</summary>${handoffs ? `<ol class="revision-list">${handoffs}</ol>` : '<p class="missing">Sin traspasos registrados.</p>'}</details></details></section>`;
}

export function bindContinuityHandlers(episode) {
  const root = elements.patientDialogContent;
  root.querySelector("#mark-episode-reviewed")?.addEventListener("click", async (event) => {
    const button=event.currentTarget; button.disabled=true;
    try { await api(`/api/episodes/${encodeURIComponent(episode.id)}/review`, { method:"POST", body:JSON.stringify({ expectedVersion:Number(button.dataset.version), lastSeenAuditEventId:button.dataset.eventId || null }) }); await refreshEpisode(state.activeEpisodeId, "continuity"); toast("Cambios visibles marcados como revisados; cambios posteriores seguirán apareciendo."); }
    catch(error) { toast(error.message, true); button.disabled=false; }
  });
  root.querySelector("#handoff-form")?.addEventListener("submit", async (event) => { event.preventDefault(); const form=event.currentTarget; const data=new FormData(form); await compositionMutation(form, `/api/episodes/${encodeURIComponent(episode.id)}/handoffs`, "POST", { expectedResponsibilityVersion:Number(form.dataset.version), toUserId:data.get("toUserId"), summary:data.get("summary") }, "Traspaso auditado; ningún dato clínico fue reiniciado."); });
}

export function renderContingencyWorkspace(contingency) {
  if (!contingency) return '<section class="workspace-panel"><p class="missing">Contingencia no cargada.</p></section>';
  const active = contingency.activeVisitPreparation;
  const metrics = contingency.metrics;
  // Lo que se usa a diario son dos acciones: imprimir la ficha y llevársela. Las métricas
  // del piloto se miden igual, pero se leen en «Estado piloto», no dentro del paciente.
  return `<section class="workspace-panel contingency-workspace"><div class="panel-heading"><div><h3>Imprimir y traspasar</h3></div></div>
    <div class="contingency-actions">
      <button id="print-episode-sheet" class="button button--secondary" type="button">Imprimir ficha de este paciente</button>
      <button id="export-episode" class="button button--ghost" type="button">Exportar paciente</button>
      ${active
        ? `<button id="complete-visit-preparation" class="text-button" data-correlation="${escapeHtml(active.correlation_id)}" type="button">Terminar preparación (iniciada ${escapeHtml(relativeTime(active.occurred_at))})</button>`
        : '<button id="start-visit-preparation" class="text-button" type="button">Iniciar medición de preparación</button>'}
    </div>
    <p class="print-contract">La hoja incluye fecha, hora, versión y todos los estados ausentes como “Sin registrar”. No es ficha hospitalaria oficial. El archivo exportado contiene todo lo registrado de este paciente y sigue siendo ficticio.</p>
  </section>`;
}

export async function openPrintable(url, auditPath) {
  const printWindow = window.open(url, "_blank");
  if (!printWindow) { toast("El navegador bloqueó la ventana de impresión; no se registró la exportación.", true); return; }
  printWindow.addEventListener("load", () => printWindow.print(), { once: true });
  try { await api(auditPath, { method: "POST", body: JSON.stringify({}) }); }
  catch(error) { toast(`La hoja se abrió, pero no fue posible auditar la exportación: ${error.message}`, true); }
}

export function bindContingencyHandlers(episode) {
  const root = elements.patientDialogContent;
  root.querySelector("#start-visit-preparation")?.addEventListener("click", async (event) => { const button=event.currentTarget; button.disabled=true; try { await api(`/api/episodes/${encodeURIComponent(episode.id)}/visit-preparation/start`, {method:"POST", body:"{}"}); await refreshEpisode(state.activeEpisodeId, "contingency"); toast("Cronómetro local de preparación iniciado."); } catch(error) { toast(error.message,true); button.disabled=false; } });
  root.querySelector("#complete-visit-preparation")?.addEventListener("click", async (event) => { const button=event.currentTarget; button.disabled=true; try { const response=await api(`/api/episodes/${encodeURIComponent(episode.id)}/visit-preparation/complete`, {method:"POST", body:JSON.stringify({correlationId:button.dataset.correlation})}); await refreshEpisode(state.activeEpisodeId, "contingency"); toast(`Preparación completada en ${formatDuration(response.item.valueSeconds)}.`); } catch(error) { toast(error.message,true); button.disabled=false; } });
  root.querySelector("#print-episode-sheet")?.addEventListener("click", () => openPrintable(`/api/episodes/${encodeURIComponent(episode.id)}/round-sheet`, `/api/episodes/${encodeURIComponent(episode.id)}/round-sheet-exported`));
  // Traspaso al terminar la rotación: el paciente completo en un archivo que otra
  // instalación de Ronda puede leer. Se descarga; no se envía a ninguna parte.
  root.querySelector("#export-episode")?.addEventListener("click", async (event) => {
    const button = event.currentTarget;
    setBusy(button, true);
    try {
      const bundle = await api(`/api/episodes/${encodeURIComponent(episode.id)}/export`);
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `ronda-${episode.display_alias.replace(/[^A-Za-z0-9-]+/g, "-")}-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      toast("Paciente exportado a un archivo de este computador.");
    } catch (error) {
      toast(error.message, true);
    } finally { setBusy(button, false); }
  });
}

export function evidenceDataList(items, emptyText) {
  if (!items?.length) return `<li class="muted">${escapeHtml(emptyText)}</li>`;
  return items.map((item) => `<li><strong>${escapeHtml(item.label)}</strong><span>${item.sourceType ? `${escapeHtml(item.sourceType)} · ` : ""}${item.required === true ? "Esencial" : item.required === false ? "Opcional" : "Confirmado"}</span></li>`).join("");
}

export function renderEvidenceEvaluation(evaluation) {
  if (!evaluation) return '<p class="missing">Aún no se ha solicitado una evaluación para este paciente.</p>';
  const withheld = evaluation.status === "WITHHELD_MISSING_DATA";
  return `<article class="evidence-result" data-status="${escapeHtml(evaluation.status)}">
    <div class="evidence-result__heading"><div><span class="evidence-status">${withheld ? "PROPUESTA RETENIDA" : "PROPUESTA WARDOS"}</span><h4>${escapeHtml(evaluation.question)}</h4></div><span>${escapeHtml(formatDateTime(evaluation.createdAt))}</span></div>
    ${withheld ? '<p class="evidence-withheld"><strong>No se emite recomendación:</strong> faltan datos esenciales confirmados.</p>' : `<div class="evidence-recommendation"><strong>Recomendación separada del plan</strong><p>${escapeHtml(evaluation.recommendation)}</p><small>Fuerza: ${escapeHtml(evaluation.strength || "Sin registrar")}</small></div>`}
    <div class="evidence-data-grid"><div><h5>Datos usados</h5><ul>${evidenceDataList(evaluation.usedData, "Ningún dato confirmado utilizado")}</ul></div><div><h5>Datos ausentes</h5><ul>${evidenceDataList(evaluation.missingData, "No se identificaron datos ausentes")}</ul></div></div>
    <dl class="evidence-contract"><div><dt>Fuente</dt><dd>${escapeHtml(evaluation.source.title)} · v${escapeHtml(evaluation.source.cardVersion)} · ${escapeHtml(evaluation.source.cardRevisionDate)} · ${escapeHtml(evaluation.source.committeeStatus)}</dd></div><div><dt>MINSAL</dt><dd>${escapeHtml(evaluation.minsalConcordance)}</dd></div><div><dt>Beneficios y riesgos</dt><dd>${escapeHtml(evaluation.benefitsAndRisks)}</dd></div><div><dt>Urgencia</dt><dd>${escapeHtml(evaluation.urgency)}</dd></div></dl>
  </article>`;
}

export function renderEvidenceWorkspace(evidence) {
  if (!evidence) return '<section class="workspace-panel"><p class="missing">Biblioteca de evidencia no cargada.</p></section>';
  const setting = evidence.setting;
  const entry = evidence.library?.[0];
  const evaluation = evidence.evaluations?.[0];
  return `<section class="workspace-panel evidence-workspace" data-enabled="${setting.enabled}">
    <div class="panel-heading"><div><p class="eyebrow">Evidencia silenciosa · I7</p><h3>Sugerencias clínicas separadas</h3></div><span class="evidence-mode">${setting.enabled ? "ACTIVADA" : "DESACTIVADA"}</span></div>
    <p class="evidence-boundary">Ronda solo lee datos confirmados. Nunca modifica el plan escrito por el profesional, el SOAP ni los pendientes. El estado del comité es metadato de biblioteca, no una aprobación operativa.</p>
    ${entry ? `<div class="library-entry"><div><strong>${escapeHtml(entry.title)}</strong><span>Ficha v${escapeHtml(entry.cardVersion)} · revisión ${escapeHtml(entry.cardRevisionDate)} · hash ${escapeHtml(entry.source.contentSha256.slice(0, 12))}…</span></div><span class="committee-badge" data-status="${escapeHtml(entry.committeeStatus)}">${escapeHtml(entry.committeeStatus)}</span></div>` : '<p class="missing">No hay fichas versionadas disponibles.</p>'}
    <div class="evidence-actions"><button id="toggle-evidence-library" class="button button--ghost" data-version="${setting.version}" data-enabled="${setting.enabled}" type="button">${setting.enabled ? "Desactivar biblioteca" : "Activar biblioteca"}</button><button id="evaluate-evidence" class="button button--secondary" type="button" ${setting.enabled && entry ? "" : "disabled"}>Evaluar datos confirmados</button></div>
    ${renderEvidenceEvaluation(evaluation)}
  </section>`;
}

export function bindEvidenceHandlers(episode, evidence) {
  const root = elements.patientDialogContent;
  root.querySelector("#toggle-evidence-library")?.addEventListener("click", async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      await api("/api/evidence/settings", { method: "PATCH", body: JSON.stringify({ enabled: button.dataset.enabled !== "true", expectedVersion: Number(button.dataset.version) }) });
      await refreshEpisode(state.activeEpisodeId, "evidence");
      toast(button.dataset.enabled === "true" ? "Biblioteca desactivada; el gestor sigue operativo." : "Biblioteca activada para evaluación explícita.");
    } catch (error) { toast(error.message, true); button.disabled = false; }
  });
  root.querySelector("#evaluate-evidence")?.addEventListener("click", async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const result = await api(`/api/episodes/${encodeURIComponent(episode.id)}/evidence/evaluate`, { method: "POST", body: "{}" });
      await refreshEpisode(state.activeEpisodeId, "evidence");
      toast(result.status === "WITHHELD_MISSING_DATA" ? "No se emitió propuesta: revisa los datos esenciales ausentes." : result.message, result.status === "WITHHELD_MISSING_DATA");
    } catch (error) { toast(error.message, true); button.disabled = false; }
  });
}

export function createWorkspaceDisclosure(root, id, title, description, nodes) {
  const available = nodes.filter(Boolean);
  if (!available.length) return null;
  const details = document.createElement("details");
  details.className = "workspace-disclosure";
  details.dataset.workspace = id;
  details.open = state.openPatientWorkspaces.has(id);
  const summary = document.createElement("summary");
  const label = document.createElement("span");
  const heading = document.createElement("strong");
  heading.textContent = title;
  const helper = document.createElement("small");
  helper.textContent = description;
  label.append(heading, helper);
  const action = document.createElement("span");
  action.className = "disclosure-action";
  action.textContent = details.open ? "Cerrar" : "Abrir";
  summary.append(label, action);
  const content = document.createElement("div");
  content.className = "workspace-disclosure__content";
  available[0].before(details);
  available.forEach((node) => content.append(node));
  details.append(summary, content);
  details.addEventListener("toggle", () => {
    action.textContent = details.open ? "Cerrar" : "Abrir";
    if (details.open) state.openPatientWorkspaces.add(id);
    else state.openPatientWorkspaces.delete(id);
  });
  return details;
}

export function createPatientSectionDisclosure(node, index) {
  if (!node) return null;
  const heading = node.querySelector(":scope > .panel-heading");
  const title = heading?.querySelector("h3")?.textContent?.trim() || `Sección ${index + 1}`;
  const helper = heading?.querySelector(".eyebrow")?.textContent?.trim() || "Abrir para registrar o revisar";
  const metric = heading?.querySelector(":scope > :last-child")?.textContent?.trim() || "";
  const id = `${index}-${title.toLocaleLowerCase("es").replace(/[^a-z0-9]+/g, "-")}`;
  const details = document.createElement("details");
  details.className = "workspace-section-disclosure";
  details.dataset.patientSection = id;
  details.open = state.openPatientSections.has(id);
  const summary = document.createElement("summary");
  const label = document.createElement("span");
  const strong = document.createElement("strong");
  strong.textContent = title;
  const small = document.createElement("small");
  small.textContent = helper;
  label.append(strong, small);
  const status = document.createElement("span");
  status.className = "section-disclosure-status";
  status.textContent = metric || (details.open ? "Cerrar" : "Abrir");
  summary.append(label, status);
  heading?.remove();
  node.classList.add("workspace-section-content");
  node.before(details);
  details.append(summary, node);
  // Acordeón: abrir una sección cierra las demás del mismo grupo. Con cuatro desplegadas
  // hay que recorrer media pantalla para llegar a la siguiente.
  //
  // Va en el clic y no en el evento `toggle` a propósito: al reconstruir la ficha, cada
  // sección restaura su estado asignando `open`, y eso también dispara `toggle`. Cerrando
  // ahí, una restauración de dos secciones abiertas se cerraba sola a sí misma.
  summary.addEventListener("click", () => {
    if (details.open) return;
    details.parentElement?.querySelectorAll(":scope > details[data-patient-section][open]").forEach((other) => {
      if (other !== details) other.open = false;
    });
  });
  details.addEventListener("toggle", () => {
    if (!metric) status.textContent = details.open ? "Cerrar" : "Abrir";
    if (details.open) state.openPatientSections.add(id);
    else state.openPatientSections.delete(id);
  });
  return details;
}

export function simplifyPatientWorkspace(root) {
  const encounterCreateForm = root.querySelector("#encounter-create-form");
  if (encounterCreateForm) {
    encounterCreateForm.querySelector('[name="periodStart"]')?.closest("label")?.remove();
    encounterCreateForm.querySelector('[name="periodEnd"]')?.closest("label")?.remove();
    const help = encounterCreateForm.previousElementSibling;
    if (help?.classList.contains("form-help")) help.textContent = "Elige el tipo. Ronda asignará automáticamente la fecha y hora actuales y abrirá un encuentro vacío.";
  }
  const visit = root.querySelector("#visit-summary");
  if (!visit) return;
  const admission = createWorkspaceDisclosure(
    root, "admission", "Ingreso clínico",
    "Anamnesis y condición estable de esta hospitalización",
    [root.querySelector(".intake-panel")],
  );
  // Bloque D: los problemas clínicos abren el trabajo del día; el registro de datos
  // y la composición del SOAP vienen después, no al revés.
  const evolveNodes = [
    // Las indicaciones encabezan el día: es lo que se dicta y lo que la enfermería ejecuta.
    root.querySelector(".indication-panel"),
    ...root.querySelectorAll(".management-section"),
    ...root.querySelectorAll(".clinical-workspace"),
    root.querySelector(".composition-inputs"),
    root.querySelector(".evolution-workspace"),
  ].filter(Boolean);
  const evolveSections = evolveNodes.map((node, index) => createPatientSectionDisclosure(node, index));
  const evolve = createWorkspaceDisclosure(
    root, "evolve", "Evolucionar",
    "Registrar hoy y revisar el SOAP automático",
    evolveSections,
  );
  const liveVisit = createWorkspaceDisclosure(
    root, "visit", "Modo visita",
    "Presentación completa y en vivo, con pendientes y plan",
    [visit],
  );
  const perioperative = createWorkspaceDisclosure(
    root, "perioperative", "Procedimientos",
    "Cirugías realizadas, hallazgos y complicaciones informadas",
    [root.querySelector(".perioperative-workspace")],
  );
  const more = createWorkspaceDisclosure(
    root, "more", "Más opciones del paciente",
    "Prioridad, continuidad, impresión y biblioteca",
    [
      root.querySelector(".evidence-workspace"),
      root.querySelector(".continuity-workspace"),
      root.querySelector(".contingency-workspace"),
      root.querySelector(".workspace-summary"),
      root.querySelector(".lifecycle-panel"),
    ],
  );
  const primary = document.createElement("nav");
  primary.className = "patient-primary-actions";
  primary.setAttribute("aria-label", "Acciones principales del paciente");
  primary.setAttribute("role", "tablist");
  [
    ["admission", "Ingreso clínico", "button--secondary"],
    ["evolve", "Evolucionar", "button--primary"],
    ["perioperative", "Procedimientos", "button--secondary"],
    ["visit", "Visita", "button--secondary"],
  ].forEach(([target, text, style]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `button ${style}`;
    button.dataset.openWorkspace = target;
    button.textContent = text;
    button.id = `patient-tab-${target}`;
    button.setAttribute("role", "tab");
    button.setAttribute("aria-controls", `patient-panel-${target}`);
    primary.append(button);
  });
  const ordered = [primary, admission, evolve, perioperative, liveVisit, more].filter(Boolean);
  // Bloque D: las pestañas van debajo de alergias y contexto, no encima. Anclar en la tira
  // de estado empujaba la banda de alergias por debajo de todos los desplegables.
  const anchor = root.querySelector(".patient-header-card")
    || root.querySelector(".patient-context-strip")
    || root.querySelector(".episode-state-strip");
  anchor?.after(...ordered);
  [admission, evolve, perioperative, liveVisit].filter(Boolean).forEach((details) => {
    details.id = `patient-panel-${details.dataset.workspace}`;
    details.setAttribute("role", "tabpanel");
    details.setAttribute("aria-labelledby", `patient-tab-${details.dataset.workspace}`);
  });
  const updateClinicalTabs = () => {
    primary.querySelectorAll("[data-open-workspace]").forEach((button) => {
      const selected = Boolean(root.querySelector(`details[data-workspace="${button.dataset.openWorkspace}"]`)?.open);
      button.setAttribute("aria-selected", String(selected));
      button.tabIndex = selected ? 0 : -1;
      button.classList.toggle("is-selected", selected);
    });
  };
  [admission, evolve, perioperative, liveVisit].filter(Boolean).forEach((details) => details.addEventListener("toggle", updateClinicalTabs));
  updateClinicalTabs();
  primary.querySelectorAll("[data-open-workspace]").forEach((button) => {
    button.addEventListener("click", () => {
      const details = root.querySelector(`details[data-workspace="${button.dataset.openWorkspace}"]`);
      if (!details) return;
      root.querySelectorAll('details[data-workspace="admission"], details[data-workspace="evolve"], details[data-workspace="perioperative"], details[data-workspace="visit"]').forEach((item) => {
        if (item !== details) {
          item.open = false;
          state.openPatientWorkspaces.delete(item.dataset.workspace);
        }
      });
      details.open = true;
      state.openPatientWorkspaces.add(button.dataset.openWorkspace);
      updateClinicalTabs();
      if (!persistentPatientQuery.matches) {
        details.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      }
      button.focus({ preventScroll: true });
    });
  });
  primary.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const tabs = [...primary.querySelectorAll("[role=tab]")];
    const current = Math.max(0, tabs.indexOf(document.activeElement));
    const target = event.key === "Home" ? 0
      : event.key === "End" ? tabs.length - 1
        : (current + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    event.preventDefault();
    tabs[target].click();
  });
}

export const admissionPayloadFields = [
  "presentIllnessHistory", "prehospitalManagement", "medicalHistory", "surgicalHistory",
  "allergiesWithReactions", "regularMedications", "antithromboticTherapy",
  "antithromboticLastDoseAt", "tobaccoHistory", "alcoholHistory", "substanceUseHistory",
  "attendingName", "gyneObHistory", "lastMenstrualPeriod", "familyHistory", "livingSituation",
  "baselineFunction", "supportNetwork", "relevantImmunizations", "admissionTemperatureC",
  "admissionHeartRateBpm", "admissionSystolicBp", "admissionDiastolicBp",
  "admissionRespiratoryRate", "admissionOxygenSaturationPct", "admissionOxygenSupport",
  "admissionPhysicalExam", "admissionHemodynamicStatus", "admissionRespiratoryStatus",
  "admissionNeurologicStatus",
];

export function admissionValue(episode, key) {
  return episode.admission_profile?.[key] ?? "";
}

export function admissionTextarea(episode, name, label, rows = 3, maximum = 8000, placeholder = "") {
  return `<label class="field field--wide"><span>${escapeHtml(label)}</span><textarea name="${escapeHtml(name)}" rows="${rows}" maxlength="${maximum}" placeholder="${escapeHtml(placeholder)}">${escapeHtml(admissionValue(episode, name))}</textarea></label>`;
}

export function admissionCompactInput(episode, name, label, maximum = 2000, placeholder = "") {
  return `<label class="field"><span>${escapeHtml(label)}</span><input name="${escapeHtml(name)}" maxlength="${maximum}" value="${escapeHtml(admissionValue(episode, name))}" placeholder="${escapeHtml(placeholder)}" /></label>`;
}

export function admissionAllergyStatus(episode) {
  const value = String(admissionValue(episode, "allergiesWithReactions") || "").trim();
  if (!value) return "UNREGISTERED";
  return /^niega alergias/i.test(value) ? "NONE" : "KNOWN";
}

export function admissionSectionState(episode, key) {
  return `<label class="admission-absence"><span>Si esta sección queda vacía</span>${absenceStateSelect(`${key}State`, intakeState(episode, key))}</label>`;
}

// Bloque D: lo que debe leerse sin desplegar nada. Las alergias van primero y, junto a
// ellas, el tratante y los problemas activos, que son el centro clínico de la ficha.
// Es una lectura derivada de lo registrado: no reemplaza la sección editable ni infiere nada.
export function renderPatientContextStrip(episode, management) {
  const attending = String(episode.admission_profile?.attendingName || "").trim();
  const active = (management?.problems || []).filter((item) => ["ACTIVE", "EVALUATING"].includes(item.status));
  const chips = active.map((item) => `<li data-problem-status="${escapeHtml(item.status)}"><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(problemStatusLabels[item.status] || item.status)}</span></li>`).join("");
  return `<section class="patient-context-strip">
    <div class="patient-context-strip__field"><span>Tratante</span><strong>${attending ? escapeHtml(attending) : '<span class="missing">Sin registrar</span>'}</strong></div>
    <div class="patient-context-strip__problems">
      <span>Problemas activos${active.length ? ` · ${active.length}` : ""}</span>
      ${chips ? `<ul class="problem-chips">${chips}</ul>` : '<p class="missing">Sin problemas registrados.</p>'}
    </div>
  </section>`;
}

export function renderCompleteAdmissionFields(episode) {
  const profile = episode.admission_profile || {};
  const today = new Date().toISOString().slice(0, 10);
  const allergyStatus = admissionAllergyStatus(episode);
  return `<div class="admission-form-sections">
    <details class="clinical-form-group" open>
      <summary><span>1 · Identificación y enfermedad actual</span><small>Motivo, relato cronológico y manejo antes de hospitalizar</small></summary>
      <div class="clinical-form-group__body form-grid">
        <label class="field field--wide"><span>Nombre o alias</span><input name="displayAlias" type="text" minlength="2" maxlength="80" autocomplete="off" value="${escapeHtml(episode.display_alias)}" required /></label>
        <label class="field"><span>Edad</span><input name="ageYears" type="number" min="18" max="120" inputmode="numeric" value="${episode.age_years ?? ""}" /><small>Si queda vacía: ${absenceStateSelect("age_yearsState", intakeState(episode, "age_years"))}</small></label>
        <label class="field"><span>Tipo de ingreso</span><select name="carePathway"><option value="" ${episode.care_pathway == null ? "selected" : ""}>Sin registrar</option><option value="URGENT" ${episode.care_pathway === "URGENT" ? "selected" : ""}>Urgencia</option><option value="ELECTIVE" ${episode.care_pathway === "ELECTIVE" ? "selected" : ""}>Electivo</option></select><small>Si queda vacío: ${absenceStateSelect("care_pathwayState", intakeState(episode, "care_pathway"))}</small></label>
        <label class="field"><span>Fecha de ingreso</span><input name="admissionDate" type="date" max="${today}" value="${escapeHtml(episode.admission_date || "")}" /><small>Si queda vacía: ${absenceStateSelect("admission_dateState", intakeState(episode, "admission_date"))}</small></label>
        <label class="field"><span>Ubicación</span><input name="location" type="text" maxlength="80" autocomplete="off" value="${escapeHtml(episode.location || "")}" /><small>Si queda vacía: ${absenceStateSelect("locationState", intakeState(episode, "location"))}</small></label>
        <label class="field"><span>Nombre de tratante</span><input name="attendingName" type="text" maxlength="200" autocomplete="off" value="${escapeHtml(profile.attendingName || "")}" /><small>Escrito por ti. No crea una cuenta ni cambia el responsable de seguimiento.</small></label>
        <label class="field field--wide"><span>Motivo de ingreso / causa de hospitalización</span><textarea name="reasonForAdmission" rows="2" maxlength="500">${escapeHtml(episode.reason_for_admission || "")}</textarea><small>Si queda vacío: ${absenceStateSelect("reason_for_admissionState", intakeState(episode, "reason_for_admission"))}</small></label>
        ${admissionTextarea(episode, "presentIllnessHistory", "Historia de la enfermedad actual", 6, 12000, "Relato cronológico y exhaustivo del cuadro que motivó este ingreso")}
        ${admissionSectionState(episode, "present_illness_history")}
        ${admissionTextarea(episode, "prehospitalManagement", "Manejo previo al ingreso", 3, 8000, "Consultas, tratamientos, respuesta y derivación")}
      </div>
    </details>
    <details class="clinical-form-group">
      <summary><span>2 · Antecedentes remotos y medicamentos</span><small>Médicos, quirúrgicos, alergias, fármacos y riesgos relevantes</small></summary>
      <div class="clinical-form-group__body form-grid">
        ${admissionTextarea(episode, "medicalHistory", "Antecedentes médicos", 4)}
        ${admissionTextarea(episode, "surgicalHistory", "Antecedentes quirúrgicos", 4)}
        <fieldset class="allergy-field field--wide"><legend>Alergias a medicamentos</legend><div class="allergy-choice" role="radiogroup" aria-label="Estado de alergias"><label><input type="radio" name="allergiesStatus" value="UNREGISTERED" ${allergyStatus === "UNREGISTERED" ? "checked" : ""} /> Sin registrar</label><label><input type="radio" name="allergiesStatus" value="NONE" ${allergyStatus === "NONE" ? "checked" : ""} /> Niega alergias</label><label><input type="radio" name="allergiesStatus" value="KNOWN" ${allergyStatus === "KNOWN" ? "checked" : ""} /> Alergia conocida</label></div><label class="field allergy-detail" data-allergy-detail ${allergyStatus === "KNOWN" ? "" : "hidden"}><span>Medicamento y reacción observada</span><input name="allergiesWithReactions" maxlength="8000" value="${allergyStatus === "KNOWN" ? escapeHtml(admissionValue(episode, "allergiesWithReactions")) : ""}" placeholder="Ej.: fármaco — reacción; no atribuir gravedad si no fue registrada" /></label></fieldset>
        ${admissionTextarea(episode, "regularMedications", "Medicamentos habituales", 4, 8000, "Nombre, dosis, vía y frecuencia cuando se conozcan")}
        ${admissionSectionState(episode, "regular_medications")}
        ${admissionTextarea(episode, "antithromboticTherapy", "Antiagregación o anticoagulación", 3, 4000)}
        <label class="field"><span>Última dosis antitrombótica conocida</span><input name="antithromboticLastDoseAt" type="datetime-local" value="${escapeHtml(String(profile.antithromboticLastDoseAt || "").slice(0, 16))}" /></label>
        ${admissionCompactInput(episode, "tobaccoHistory", "Tabaco", 2000, "Consumo actual, previo o niega")}
        ${admissionCompactInput(episode, "alcoholHistory", "Alcohol", 2000, "Consumo actual, previo o niega")}
        ${admissionCompactInput(episode, "substanceUseHistory", "Otras sustancias", 2000, "Sustancia y patrón cuando corresponda")}
        ${admissionTextarea(episode, "gyneObHistory", "Antecedentes gineco-obstétricos cuando corresponda", 3, 4000)}
        <label class="field"><span>Fecha de última menstruación cuando corresponda</span><input name="lastMenstrualPeriod" type="date" max="${today}" value="${escapeHtml(profile.lastMenstrualPeriod || "")}" /></label>
        ${admissionTextarea(episode, "familyHistory", "Antecedentes familiares relevantes", 3, 4000)}
        ${admissionTextarea(episode, "relevantImmunizations", "Inmunizaciones relevantes", 3, 4000)}
        ${admissionSectionState(episode, "remote_history")}
      </div>
    </details>
    <details class="clinical-form-group">
      <summary><span>3 · Contexto social y funcional</span><small>Situación basal necesaria para planificar el manejo y el alta</small></summary>
      <div class="clinical-form-group__body form-grid">
        ${admissionTextarea(episode, "livingSituation", "Con quién y dónde vive", 3, 2000)}
        ${admissionTextarea(episode, "baselineFunction", "Funcionalidad y cognición basal", 4, 4000, "Movilidad, actividades diarias, ayudas técnicas y cognición")}
        ${admissionTextarea(episode, "supportNetwork", "Red de apoyo", 3, 2000)}
        ${admissionSectionState(episode, "social_functional_context")}
      </div>
    </details>
    <details class="clinical-form-group">
      <summary><span>4 · Condición clínica al ingreso</span><small>Signos vitales, examen físico y estabilidad inicial; no corresponde al control de hoy</small></summary>
      <div class="clinical-form-group__body form-grid">
        <div class="admission-vitals field--wide">
          <label class="field"><span>Temperatura · °C</span><input name="admissionTemperatureC" type="number" min="0" max="60" step="0.1" inputmode="decimal" value="${escapeHtml(profile.admissionTemperatureC ?? "")}" /></label>
          <label class="field"><span>Frecuencia cardíaca · lpm</span><input name="admissionHeartRateBpm" type="number" min="0" max="350" inputmode="numeric" value="${escapeHtml(profile.admissionHeartRateBpm ?? "")}" /></label>
          <label class="field"><span>Presión arterial · mmHg</span><span class="paired-input"><input aria-label="Presión sistólica" name="admissionSystolicBp" type="number" min="0" max="350" placeholder="Sistólica" value="${escapeHtml(profile.admissionSystolicBp ?? "")}" /><input aria-label="Presión diastólica" name="admissionDiastolicBp" type="number" min="0" max="250" placeholder="Diastólica" value="${escapeHtml(profile.admissionDiastolicBp ?? "")}" /></span></label>
          <label class="field"><span>Frecuencia respiratoria · rpm</span><input name="admissionRespiratoryRate" type="number" min="0" max="150" inputmode="numeric" value="${escapeHtml(profile.admissionRespiratoryRate ?? "")}" /></label>
          <label class="field"><span>Saturación de oxígeno · %</span><input name="admissionOxygenSaturationPct" type="number" min="0" max="100" step="0.1" inputmode="decimal" value="${escapeHtml(profile.admissionOxygenSaturationPct ?? "")}" /></label>
          <label class="field"><span>Soporte de oxígeno</span><input name="admissionOxygenSupport" maxlength="500" value="${escapeHtml(profile.admissionOxygenSupport || "")}" placeholder="Ej.: aire ambiente o dispositivo y flujo" /></label>
        </div>
        ${admissionSectionState(episode, "admission_vitals")}
        ${admissionTextarea(episode, "admissionPhysicalExam", "Examen físico de ingreso detallado y dirigido", 7, 12000)}
        ${admissionSectionState(episode, "admission_physical_exam")}
        ${admissionTextarea(episode, "admissionHemodynamicStatus", "Estado hemodinámico al ingreso", 3, 4000)}
        ${admissionTextarea(episode, "admissionRespiratoryStatus", "Estado respiratorio al ingreso", 3, 4000)}
        ${admissionTextarea(episode, "admissionNeurologicStatus", "Estado neurológico al ingreso", 3, 4000)}
        ${admissionSectionState(episode, "admission_stability")}
      </div>
    </details>
  </div>`;
}

export function bindAdmissionAllergyControl(form) {
  if (!form) return;
  const detail = form.querySelector("[data-allergy-detail]");
  const input = form.querySelector('[name="allergiesWithReactions"]');
  const update = () => {
    const status = form.querySelector('[name="allergiesStatus"]:checked')?.value || "UNREGISTERED";
    const known = status === "KNOWN";
    detail.hidden = !known;
    input.required = known;
    input.setCustomValidity("");
    if (!known) input.value = "";
  };
  form.querySelectorAll('[name="allergiesStatus"]').forEach((radio) => radio.addEventListener("change", update));
  input?.addEventListener("input", () => input.setCustomValidity(""));
  update();
}

export function renderEpisode(episode, management = state.activeManagement, clinical = state.activeClinical, composition = state.activeComposition, perioperative = state.activePerioperative, continuity = state.activeContinuity, contingency = state.activeContingency, evidence = state.activeEvidence) {
  const treatmentDrafts = captureTreatmentDrafts(episode.id);
  elements.patientDialogContent.dataset.episodeId = episode.id;
  const age = episode.age_years == null ? "Edad sin registrar" : `${episode.age_years} años`;
  const days = episode.hospital_days == null ? "Días de hospitalización sin registrar" : `Día ${episode.hospital_days} de hospitalización`;
  const allergyText = String(episode.admission_profile?.allergiesWithReactions || "").trim();
  const allergyBanner = allergyText
    ? (/^niega alergias/i.test(allergyText) ? `<p class="allergy-banner allergy-banner--none"><strong>Alergias:</strong> ${escapeHtml(allergyText)}</p>` : `<p class="allergy-banner allergy-banner--known" role="alert"><strong>ALERGIA CONOCIDA:</strong> ${escapeHtml(allergyText)}</p>`)
    : '<p class="allergy-banner allergy-banner--unknown"><strong>Alergias:</strong> sin registrar</p>';
  const incompleteItems = (episode.intake_items || []).filter((item) => !["RECORDED", "NOT_APPLICABLE"].includes(item.state));
  const transitionTargets = allowedTransitionTargets(episode.status);
  const openTasks = (management?.tasks || []).filter((task) => ["DRAFT", "PENDING", "IN_PROGRESS", "WAITING"].includes(task.status));
  const memberOptions = (management?.members || []).map((member) => `<option value="${escapeHtml(member.id)}">${escapeHtml(member.display_name)}</option>`).join("");
  const reconciliationFields = openTasks.length ? `<div class="reconciliation-list field--wide"><p class="form-help">Reconcilia cada tarea abierta; ninguna se elimina.</p>${openTasks.map((task) => `<fieldset data-reconciliation-task="${escapeHtml(task.id)}"><legend>${escapeHtml(task.title)} · ${escapeHtml(task.owner_name || "Sin asignación")}</legend><label class="field"><span>Acción</span><select name="taskAction__${escapeHtml(task.id)}"><option value="RETAINED_WITH_OWNER">Mantener con responsable</option><option value="TRANSFERRED">Transferir</option><option value="CANCELLED_WITH_REASON">Cancelar con motivo</option></select></label><label class="field"><span>Nuevo responsable si se transfiere</span><select name="taskOwner__${escapeHtml(task.id)}"><option value="">Seleccionar</option>${memberOptions}</select></label><label class="field field--wide"><span>Nota obligatoria</span><input name="taskNote__${escapeHtml(task.id)}" minlength="3" maxlength="500" required /></label>${task.priority === "CRITICAL" ? `<label class="confirmation-box field--wide"><input name="taskCritical__${escapeHtml(task.id)}" type="checkbox" /><span>Confirmo personalmente si esta tarea crítica se cancela</span></label>` : ""}</fieldset>`).join("")}</div>` : '<p class="form-help field--wide">No existe trabajo abierto que reconciliar.</p>';
  elements.patientDialogName.textContent = episode.display_alias;
  elements.patientDialogMeta.textContent = `${age} · ${days} · ${pathwayLabels[episode.care_pathway] || "Tipo sin registrar"} · ${episodeStatusLabels[episode.status]}`;
  elements.patientDialogContent.innerHTML = `
    <div class="patient-header-card">
      <!-- Al abrir la ficha se lee el estado y lo que falta. La versión del episodio y la
           promesa de que cada corrección conserva el valor anterior son ciertas, pero no
           son lo primero que hay que saber de un paciente: viven en el historial. -->
      <div class="episode-state-strip" data-status="${escapeHtml(episode.status)}">
        <strong>${escapeHtml(episodeStatusLabels[episode.status])}</strong>
        <span>${episode.missing_count} ${episode.missing_count === 1 ? "dato requiere atención" : "datos requieren atención"}</span>
        ${priorityQuickControl(episode, "patient")}
      </div>
      ${allergyBanner}
      ${renderPatientContextStrip(episode, management)}
    </div>
    ${renderIndicationSheet(state.activeIndications)}
    ${renderCompositionWorkspace(episode, composition, perioperative)}
    ${renderPerioperativeWorkspace(episode, perioperative)}
    ${renderEvidenceWorkspace(evidence)}
    ${renderContinuityWorkspace(episode, continuity)}
    ${renderContingencyWorkspace(contingency)}
    <div class="workspace-summary">
      <section class="workspace-panel">
        <h3>Contexto registrado</h3>
        <div class="data-list">
          <div class="data-row"><span>Causa</span><span>${valueOrMissing(episode.reason_for_admission)}</span></div>
          <div class="data-row"><span>Ingreso</span><span>${valueOrMissing(episode.admission_date)}</span></div>
          <div class="data-row"><span>Ubicación</span><span>${valueOrMissing(episode.location)}</span></div>
          <div class="data-row"><span>Antimicrobianos</span><span>${composition?.antimicrobialCourses?.length ? escapeHtml(composition.antimicrobialCourses.map((item) => `${item.agent_name}: día ${item.day_count}`).join(" · ")) : '<span class="missing">Sin registrar</span>'}</span></div>
        </div>
      </section>
    </div>
    <section class="workspace-panel intake-panel">
      <div class="panel-heading">
        <div><p class="eyebrow">Ingreso progresivo</p><h3>Información registrada y ausente</h3></div>
        <span class="metric-pill">${episode.missing_count} por completar</span>
      </div>
      ${incompleteItems.length ? `<ul class="missing-list">${incompleteItems.map((item) => `<li><span>${escapeHtml(item.label)}</span><strong>${escapeHtml(intakeStateLabels[item.state])}</strong></li>`).join("")}</ul>` : '<p class="completion-message">Los campos de contexto de I1 están registrados o marcados como no aplicables.</p>'}
      <form id="episode-edit-form" class="episode-edit-form">
        ${renderCompleteAdmissionFields(episode)}
        <p class="form-help">Un valor vacío conserva un estado explícito; nunca se interpreta como normal.</p>
        <p class="form-error" role="alert" hidden></p>
        <button class="button button--primary" type="submit">Guardar ingreso clínico</button>
      </form>
    </section>
    <section class="workspace-panel lifecycle-panel">
      <div class="panel-heading"><div><p class="eyebrow">Ciclo del episodio</p><h3>Estado e historial</h3></div><button id="load-episode-history" class="button button--ghost" type="button">Ver historial</button></div>
      ${transitionTargets.length ? `<form id="episode-transition-form" class="transition-form">
        <label class="field"><span>Cambiar a</span><select name="targetStatus">${transitionTargets.map((status) => `<option value="${status}">${escapeHtml(episodeStatusLabels[status])}</option>`).join("")}</select></label>
        <label class="field field--wide"><span>Motivo de la transición</span><input name="reason" type="text" minlength="3" maxlength="300" required /></label>
        ${openTasks.length ? '<label class="field field--wide"><span>Resumen de reconciliación</span><input name="reconciliationSummary" type="text" minlength="3" maxlength="500" required /></label>' : ""}
        ${reconciliationFields}
        <p class="form-error field--wide" role="alert" hidden></p>
        <button class="button button--secondary" type="submit">Registrar transición</button>
      </form>` : '<p class="terminal-state">Este episodio está en un estado terminal operativo. Su historia permanece disponible y las correcciones siguen siendo auditadas.</p>'}
      <div id="episode-history" class="episode-history" hidden></div>
    </section>
    ${renderClinicalWorkspace(episode, clinical)}
    ${renderManagementWorkspace(episode, management, clinical)}`;

  simplifyPatientWorkspace(elements.patientDialogContent);
  bindAdmissionAllergyControl(elements.patientDialogContent.querySelector("#episode-edit-form"));

  bindPriorityQuickControls(elements.patientDialogContent);
  bindAbsenceSelectors(elements.patientDialogContent);
  bindIndicationSheet(elements.patientDialogContent, episode);
  elements.patientDialogContent.querySelector("#episode-edit-form")?.addEventListener("submit", (event) => handleEpisodeEdit(event, episode));
  elements.patientDialogContent.querySelector("#episode-transition-form")?.addEventListener("submit", (event) => handleEpisodeTransition(event, episode));
  bindEpisodeReconciliation(elements.patientDialogContent.querySelector('#episode-transition-form'));
  elements.patientDialogContent.querySelector("#load-episode-history")?.addEventListener("click", () => loadEpisodeHistory(episode.id));
  bindManagementHandlers(episode, management);
  bindClinicalHandlers(episode, clinical);
  bindCompositionHandlers(episode, composition);
  bindPerioperativeHandlers(episode, perioperative);
  bindContinuityHandlers(episode);
  bindContingencyHandlers(episode);
  bindEvidenceHandlers(episode, evidence);
  restoreTreatmentDrafts(treatmentDrafts);
}

export async function refreshEpisode(episodeId = state.activeEpisodeId, scope = "everything") {
  if (!episodeId) return;
  // Guardar cualquier dato reconstruye la ficha entera, y eso devolvía la pantalla al
  // principio: después de registrar un resultado había que volver a bajar hasta donde se
  // estaba. El contenido se redibuja igual; lo que se conserva es dónde estabas mirando.
  const cuerpo = elements.patientDialogContent?.closest(".dialog__body") || elements.patientDialogContent;
  const desplazamiento = cuerpo?.scrollTop ?? 0;
  const enfocado = document.activeElement?.id || null;
  const item = await loadEpisodeBundles(episodeId, EPISODE_SCOPES[scope] ?? EPISODE_BUNDLES);
  renderEpisode(item);
  if (cuerpo && desplazamiento) cuerpo.scrollTop = desplazamiento;
  if (enfocado) document.getElementById(enfocado)?.focus({ preventScroll: true });
}

export async function handleEpisodeEdit(event, episode) {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const button = form.querySelector('button[type="submit"]');
  const errorElement = form.querySelector(".form-error");
  errorElement.hidden = true;
  const absenceStates = {};
  for (const key of [
    "age_years", "care_pathway", "admission_date", "reason_for_admission", "location",
    "present_illness_history", "remote_history", "allergies_with_reactions",
    "regular_medications", "social_functional_context", "admission_vitals",
    "admission_physical_exam", "admission_stability",
  ]) {
    absenceStates[key] = data.get(`${key}State`);
  }
  const admissionProfile = Object.fromEntries(
    admissionPayloadFields.map((key) => [key, data.get(key) || null])
  );
  const allergyStatus = data.get("allergiesStatus") || "UNREGISTERED";
  if (allergyStatus === "KNOWN" && !String(data.get("allergiesWithReactions") || "").trim()) {
    const detail = form.querySelector('[name="allergiesWithReactions"]');
    detail?.setCustomValidity("Indica el medicamento y la reacción observada.");
    detail?.reportValidity();
    return;
  }
  admissionProfile.allergiesWithReactions = allergyStatus === "KNOWN"
    ? String(data.get("allergiesWithReactions")).trim()
    : allergyStatus === "NONE" ? "Niega alergias medicamentosas" : null;
  setBusy(button, true);
  try {
    const response = await api(`/api/episodes/${encodeURIComponent(episode.id)}`, {
      method: "PATCH",
      body: JSON.stringify({
        expectedVersion: episode.version,
        activateAfterSave: episode.status === "DRAFT",
        displayAlias: data.get("displayAlias"),
        ageYears: data.get("ageYears") || null,
        carePathway: data.get("carePathway") || null,
        admissionDate: data.get("admissionDate") || null,
        reasonForAdmission: data.get("reasonForAdmission") || null,
        location: data.get("location") || null,
        ...admissionProfile,
        absenceStates,
        changeReason: data.get("changeReason"),
      }),
    });
    if (episode.status === "DRAFT") {
      state.openPatientWorkspaces = new Set(["evolve"]);
    }
    toast(episode.status === "DRAFT" ? "Ingreso guardado; seguimiento iniciado. Continúa con la evolución." : "Ingreso actualizado y versión anterior conservada.");
    await refreshEpisode(episode.id, "admission");
    if (episode.status === "DRAFT") {
      const evolveWorkspace = elements.patientDialogContent.querySelector('details[data-workspace="evolve"]');
      const firstSection = evolveWorkspace?.querySelector("details.workspace-section-disclosure");
      if (firstSection) {
        firstSection.open = true;
        state.openPatientSections.add(firstSection.dataset.patientSection);
      }
      evolveWorkspace?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start",
      });
    }
    await loadCensus();
  } catch (error) {
    errorElement.textContent = error.status === 409 ? `${error.message}. Se recargará la versión vigente.` : error.message;
    errorElement.hidden = false;
    if (error.status === 409) setTimeout(() => refreshEpisode(episode.id, "admission"), 1200);
  } finally {
    setBusy(button, false);
  }
}

export async function handleEpisodeTransition(event, episode) {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const button = form.querySelector('button[type="submit"]');
  const errorElement = form.querySelector(".form-error");
  errorElement.hidden = true;
  setBusy(button, true, "Registrando…");
  try {
    const taskItems = Array.from(form.querySelectorAll("[data-reconciliation-task]")).filter(fieldset => !fieldset.disabled).map((fieldset) => {
      const taskId = fieldset.dataset.reconciliationTask;
      return {
        taskId,
        action: data.get(`taskAction__${taskId}`),
        newOwnerUserId: data.get(`taskOwner__${taskId}`) || null,
        note: data.get(`taskNote__${taskId}`),
        confirmCritical: data.get(`taskCritical__${taskId}`) === "on",
      };
    });
    const response = await api(`/api/episodes/${encodeURIComponent(episode.id)}/transitions`, {
      method: "POST",
      body: JSON.stringify({
        expectedVersion: episode.version,
        targetStatus: data.get("targetStatus"),
        reason: data.get("reason"),
        workReconciliation: taskItems.length ? {
          summary: data.get("reconciliationSummary"),
          items: taskItems,
        } : null,
      }),
    });
    toast(`Episodio actualizado a ${episodeStatusLabels[response.item.status]}.`);
    await refreshEpisode(episode.id, "everything");
    await loadCensus();
    await loadTasksCenter();
  } catch (error) {
    errorElement.textContent = error.message;
    errorElement.hidden = false;
    if (error.status === 409) setTimeout(() => refreshEpisode(episode.id, "everything"), 1200);
  } finally {
    setBusy(button, false);
  }
}

export function renderAdmissionRevisionSnapshot(snapshot) {
  const profile = snapshot.admissionProfile || {};
  const facts = [
    ["Causa", snapshot.reasonForAdmission],
    ["Enfermedad actual", profile.presentIllnessHistory],
    ["Manejo previo", profile.prehospitalManagement],
    ["Antecedentes médicos", profile.medicalHistory],
    ["Antecedentes quirúrgicos", profile.surgicalHistory],
    ["Alergias", profile.allergiesWithReactions],
    ["Medicamentos", profile.regularMedications],
    ["Funcionalidad basal", profile.baselineFunction],
    ["Examen físico de ingreso", profile.admissionPhysicalExam],
    ["Estado hemodinámico", profile.admissionHemodynamicStatus],
    ["Estado respiratorio", profile.admissionRespiratoryStatus],
    ["Estado neurológico", profile.admissionNeurologicStatus],
  ].filter(([, value]) => value !== null && value !== undefined && value !== "");
  if (!facts.length) return '<p class="missing">Ingreso clínico aún sin contenido en esta versión.</p>';
  return `<dl class="revision-snapshot">${facts.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join("")}</dl>`;
}

export async function loadEpisodeHistory(episodeId) {
  const container = elements.patientDialogContent.querySelector("#episode-history");
  const button = elements.patientDialogContent.querySelector("#load-episode-history");
  container.hidden = false;
  container.innerHTML = '<div class="loading-card">Cargando historial…</div>';
  setBusy(button, true, "Cargando…");
  try {
    const history = await api(`/api/episodes/${encodeURIComponent(episodeId)}/history`);
    container.innerHTML = `<h4>Versiones conservadas</h4><ol>${history.revisions.map((item) => `<li><strong>v${item.version} · ${escapeHtml(revisionKindLabels[item.change_kind] || item.change_kind)}</strong><span>${escapeHtml(item.change_reason)} · ${escapeHtml(item.actor_name)} · ${escapeHtml(formatDateTime(item.created_at))}</span><details><summary>Ver ingreso clínico de esta versión</summary>${renderAdmissionRevisionSnapshot(item.snapshot)}</details></li>`).join("")}</ol>
      <h4>Transiciones</h4><ol>${history.transitions.map((item) => `<li><strong>${escapeHtml(item.from_status || "Creación")} → ${escapeHtml(item.to_status)}</strong><span>${escapeHtml(item.reason)} · ${escapeHtml(item.actor_name)} · ${escapeHtml(formatDateTime(item.occurred_at))}</span>${item.task_reconciliations?.length ? `<ul>${item.task_reconciliations.map((reconciliation) => `<li>${escapeHtml(reconciliation.task_title)} · ${escapeHtml(reconciliation.action)} · ${escapeHtml(reconciliation.note)}</li>`).join("")}</ul>` : ""}</li>`).join("")}</ol>`;
  } catch (error) {
    container.innerHTML = `<div class="loading-card">${escapeHtml(error.message)}</div>`;
  } finally {
    setBusy(button, false);
  }
}

