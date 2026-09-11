import { activateView, handleNewPatient, loadCensus } from "./censo.js";
import { clinicalContentKeyLabels, clinicalContentValueLabels, intakeStateLabels, revisionKindLabels } from "./etiquetas.js";
import { loadTasksCenter } from "./gestion.js";
import { panelPayload } from "./laboratorio.js";
import { encounterComponentsFromForm, openPrintable, refreshEpisode, setPatientWriteBusy } from "./paciente.js";
import { handleLogin, handleLogout, handleSetup, showLogin } from "./sesion.js";

export const state = {
  session: null,
  episodes: [],
  tasks: [],
  activeView: "census",
  activeEpisodeId: null,
  activeManagement: null,
  activeClinical: null,
  activeComposition: null,
  activeIndications: null,
  activeSettingsTab: "profile",
  activeAlgorithmKind: "ALL",
  activePerioperative: null,
  activeContinuity: null,
  activeContingency: null,
  activeEvidence: null,
  openPatientWorkspaces: new Set(),
  openPatientSections: new Set(),
  openAdmissionAfterCreation: false,
};

export const elements = {
  loginScreen: document.querySelector("#login-screen"),
  appShell: document.querySelector("#app-shell"),
  loginForm: document.querySelector("#login-form"),
  loginIntro: document.querySelector("#login-intro"),
  loginError: document.querySelector("#login-error"),
  setupPanel: document.querySelector("#setup-panel"),
  setupForm: document.querySelector("#setup-form"),
  setupError: document.querySelector("#setup-error"),
  teamName: document.querySelector("#team-name"),
  currentDate: document.querySelector("#current-date"),
  userName: document.querySelector("#user-name"),
  logoutButton: document.querySelector("#logout-button"),
  censusLoading: document.querySelector("#census-loading"),
  censusEmpty: document.querySelector("#census-empty"),
  censusList: document.querySelector("#census-list"),
  censusCount: document.querySelector("#census-count"),
  censusFilters: document.querySelector("#census-filters"),
  censusSort: document.querySelector("#census-sort"),
  censusOrder: document.querySelector("#census-order"),
  printCensus: document.querySelector("#print-census"),
  activityList: document.querySelector("#activity-list"),
  settingsContent: document.querySelector("#settings-content"),
  taskFilters: document.querySelector("#task-filters"),
  taskCounters: document.querySelector("#task-counters"),
  taskCenterList: document.querySelector("#task-center-list"),
  taskOpenCount: document.querySelector("#task-open-count"),
  taskNewDefinition: document.querySelector("#task-new-definition"),
  globalPatientSearch: document.querySelector("#global-patient-search"),
  globalTaskAlerts: document.querySelector("#global-task-alerts"),
  newPatientDialog: document.querySelector("#new-patient-dialog"),
  newPatientForm: document.querySelector("#new-patient-form"),
  newPatientError: document.querySelector("#new-patient-error"),
  patientDialog: document.querySelector("#patient-dialog"),
  patientDialogName: document.querySelector("#patient-dialog-name"),
  patientDialogMeta: document.querySelector("#patient-dialog-meta"),
  patientDialogContent: document.querySelector("#patient-dialog-content"),
  toastRegion: document.querySelector("#toast-region"),
  mainContent: document.querySelector("#main-content"),
};

// «1 objetivos» se lee como descuido y está en pantalla todo el día.
export function cuenta(total, singular, plural) {
  return `${total} ${total === 1 ? singular : plural}`;
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export async function api(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (state.session?.csrfToken && options.method && options.method !== "GET") {
    headers.set("X-CSRF-Token", state.session.csrfToken);
  }
  let response;
  try {
    response = await fetch(path, { ...options, headers, credentials: "same-origin" });
  } catch {
    const error = new Error("Ronda no está disponible en este momento. Abre INICIAR_RONDA.cmd y vuelve a cargar esta página.");
    error.code = "SERVER_UNAVAILABLE";
    throw error;
  }
  const data = await response.json().catch(() => ({}));
  if (response.status === 401 && path !== "/api/session") {
    showLogin("Tu sesión expiró. Vuelve a ingresar; los datos que ya guardaste se conservan.");
    const error = new Error("Tu sesión expiró. Vuelve a ingresar para continuar.");
    error.code = "SESSION_EXPIRED";
    error.status = response.status;
    throw error;
  }
  if (!response.ok) {
    const requestId = data.error?.requestId;
    const suffix = requestId ? ` Código de ayuda: ${requestId}.` : "";
    const error = new Error(`${data.error?.message || "No fue posible completar la operación."}${suffix}`);
    error.requestId = requestId;
    error.status = response.status;
    error.code = data.error?.code || null;
    error.details = data.error?.details || null;
    error.possibleDuplicates = data.possibleDuplicates || [];
    throw error;
  }
  return data;
}

export function setBusy(button, busy, label = "Guardando…") {
  if (!button) return;
  if (busy) {
    button.dataset.previousText = button.textContent;
    button.textContent = label;
    button.disabled = true;
  } else {
    button.textContent = button.dataset.previousText || button.textContent;
    button.disabled = false;
  }
}

export function showApplication() {
  elements.loginScreen.hidden = true;
  elements.appShell.hidden = false;
  elements.logoutButton.hidden = Boolean(state.session.localPilotAccess);
  // Solo los avisos que hablan del acceso cambian de texto. Otros avisos con la misma
  // forma —como el de «referencia, no indicación» en Algoritmos— dicen otra cosa.
  document.querySelectorAll('[data-access-notice] strong').forEach(label => {
    label.textContent = state.session.localPilotAccess ? 'Piloto local · acceso directo sin contraseña' : 'Entorno de simulación';
  });
  elements.teamName.textContent = state.session.team.name;
  elements.userName.textContent = state.session.user.displayName;
  elements.currentDate.textContent = new Intl.DateTimeFormat("es-CL", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
  activateView("census");
}

export function valueOrMissing(value, suffix = "") {
  if (value === null || value === undefined || value === "") return '<span class="missing">Sin registrar</span>';
  return `${escapeHtml(value)}${escapeHtml(suffix)}`;
}

export function intakeState(episode, key) {
  return episode.intake_items?.find((item) => item.field_key === key)?.state || "MISSING";
}

// La ausencia sigue siendo explícita —distinguir «no lo evalué» de «no aplica» es una
// decisión constitucional y no se toca—, pero el selector solo tiene sentido cuando el
// campo está vacío. Con el campo escrito no decide nada y ocupaba una línea bajo cada uno
// de los cuarenta campos del ingreso. `bindAbsenceSelectors` lo muestra y lo esconde
// mientras se escribe.
export function absenceStateSelect(name, currentState) {
  const options = ["MISSING", "UNKNOWN", "NOT_EVALUATED", "NOT_APPLICABLE"];
  const selected = currentState === "RECORDED" ? "MISSING" : currentState;
  return `<select name="${escapeHtml(name)}" data-absence-state>
    ${options.map((value) => `<option value="${value}" ${selected === value ? "selected" : ""}>${escapeHtml(intakeStateLabels[value])}</option>`).join("")}
  </select>`;
}

export function bindAbsenceSelectors(root) {
  root.querySelectorAll("[data-absence-state]").forEach((select) => {
    const hint = select.closest("small");
    const field = select.closest("label");
    const input = field?.querySelector("input, textarea, select:not([data-absence-state])");
    if (!hint || !input) return;
    const sync = () => {
      const empty = !String(input.value || "").trim();
      hint.hidden = !empty;
    };
    sync();
    input.addEventListener("input", sync);
    input.addEventListener("change", sync);
  });
}

export function allowedTransitionTargets(status) {
  return {
    DRAFT: ["ACTIVE", "CANCELLED"],
    ACTIVE: ["TRANSFER", "DISCHARGED", "CANCELLED"],
    TRANSFER: ["ACTIVE", "DISCHARGED", "CANCELLED"],
    DISCHARGED: [],
    CANCELLED: [],
  }[status] || [];
}

export function componentOf(encounter, type) {
  return encounter?.components?.[type] || { data_state: "MISSING", content: {} };
}

export function nestedValue(component, path, fallback = "") {
  let current = component?.content;
  for (const key of path) current = current?.[key];
  return current ?? fallback;
}

export function structuredEntry(component, path) {
  const value = nestedValue(component, path, {});
  return typeof value === "object" && value !== null ? value : {};
}

export function pathologyExamGuide(episode) {
  const problemText = (state.activeManagement?.problems || []).map((item) => item.title).join(" ");
  const source = `${episode?.reason_for_admission || ""} ${problemText}`.toLowerCase();
  const profiles = [
    [/apendic/, ["Estado general y repercusión séptica", "Abdomen, dolor y signos peritoneales", "Herida, drenajes y tolerancia oral posoperatoria"]],
    [/colecist|coledoco|colang/, ["Estado general, fiebre y repercusión séptica", "Ictericia y dolor en hipocondrio derecho", "Abdomen, drenajes y tolerancia oral"]],
    [/hernia|eventraci|incisional/, ["Sitio herniario: dolor, piel, reductibilidad y contenido", "Abdomen y signos de obstrucción o estrangulación", "Herida y perfusión distal si corresponde"]],
    [/obstru|íleo|ileo/, ["Distensión, dolor, vómitos y signos peritoneales", "Ruidos hidroaéreos y tránsito de gases/deposiciones", "Orificios herniarios, hidratación y repercusión sistémica"]],
    [/posoperator|filtraci|fístula|fistula|dehisc|infecci.n de sitio/, ["Estado general y signos de sepsis", "Abdomen y sitio operatorio", "Herida, drenajes: aspecto y débito, ostomías y accesos"]],
    [/c.ncer|cancer|neoplas|tumor|oncol/, ["Estado funcional, dolor y estado nutricional", "Examen dirigido al órgano y abdomen", "Heridas, ostomías, drenajes y accesos"]],
    [/isquemi|vascular|arterial|tromb/, ["Color, temperatura, relleno capilar y lesiones", "Pulsos y señal Doppler documentada", "Dolor, sensibilidad y función motora distal"]],
    [/trauma|politrauma|herida penetrante/, ["Reevaluación ABCDE y estabilidad hemodinámica", "Abdomen, pelvis y focos de sangrado", "Examen neurológico y neurovascular distal"]],
  ];
  const matched = profiles.find(([pattern]) => pattern.test(source));
  return matched?.[1] || ["Estado general y estabilidad hemodinámica", "Examen completo dirigido a los problemas activos", "Heridas, dispositivos y hallazgos nuevos"];
}

export function summarizeClinicalContent(content) {
  const values = [];
  const visit = (value, label = "") => {
    if (value == null || value === "") return;
    if (Array.isArray(value)) { value.forEach((item) => visit(item, label)); return; }
    if (typeof value === "object") {
      if ("value" in value && value.value !== null && value.value !== "") {
        const translatedValue = clinicalContentValueLabels[value.value] || value.value;
        const recordedUnit = value.unit ? ` ${value.unit}` : "";
        values.push(`${label ? `${label}: ` : ""}${translatedValue}${recordedUnit}`);
      } else Object.entries(value).forEach(([key, nested]) => visit(nested, clinicalContentKeyLabels[key] || key));
      return;
    }
  };
  visit(content);
  return values.slice(0, 12).join(" · ") || "Sin contenido narrativo";
}

export function renderTrendSvg(trend) {
  const points = trend.points || [];
  if (!points.length) return "";
  const values = points.map((point) => Number(point.value));
  const min = Math.min(...values); const max = Math.max(...values); const range = max - min || 1;
  const coordinates = points.map((point, index) => {
    const x = points.length === 1 ? 150 : 12 + (index * 276) / (points.length - 1);
    const y = 88 - ((Number(point.value) - min) / range) * 66;
    return { x, y, point };
  });
  const path = coordinates.map(({ x, y }) => `${x},${y}`).join(" ");
  return `<svg class="trend-chart" viewBox="0 0 300 110" role="img" aria-label="Serie numérica de ${escapeHtml(trend.analyteName)}"><polyline points="${path}" fill="none" stroke="currentColor" stroke-width="3" />${coordinates.map(({ x, y, point }) => `<circle cx="${x}" cy="${y}" r="4" /><text x="${x}" y="${Math.max(12, y - 8)}" text-anchor="middle">${escapeHtml(point.value)}</text>`).join("")}</svg>`;
}

export function formatSampleMoment(value) {
  const text = String(value || "").trim();
  if (!text) return "Sin fecha";
  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return text;
  const fecha = parsed.toLocaleDateString("es-CL", { day: "2-digit", month: "2-digit", year: "numeric" });
  return text.includes("T") ? `${fecha} ${parsed.toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })}` : fecha;
}

export function todayInputValue() {
  const today = new Date();
  const local = new Date(today.getTime() - today.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export function sampleDatetimeFromForm(data) {
  const date = data.get("sampleDate");
  const time = data.get("sampleTime");
  if (!date) return null;
  const original = data.get('originalSampleDatetime');
  if (original && original.slice(0, 10) === date && (original.includes('T') ? original.slice(11, 16) : '') === (time || '')) return original;
  return time ? `${date}T${time}` : date;
}

export async function clinicalMutation(form, path, method, payload, successMessage) {
  if (form && !form.reportValidity()) return null;
  const button = form?.querySelector('button[type="submit"]');
  const errorElement = form?.querySelector(".form-error");
  if (errorElement) errorElement.hidden = true;
  setBusy(button, true);
  setPatientWriteBusy(true);
  try {
    const response = await api(path, { method, body: JSON.stringify(payload) });
    await refreshEpisode(state.activeEpisodeId, "clinical");
    toast(successMessage);
    return response.item ?? response;
  } catch (error) {
    if (errorElement) { errorElement.textContent = error.status === 409 ? `${error.message}. Se recargará el estado vigente.` : error.message; errorElement.hidden = false; }
    else toast(error.message, true);
    if (error.status === 409) setTimeout(() => refreshEpisode(state.activeEpisodeId, "clinical"), 1200);
    return null;
  } finally { setPatientWriteBusy(false); setBusy(button, false); }
}

export function bindClinicalHandlers(episode, clinical) {
  const root = elements.patientDialogContent;
  root.querySelector("#encounter-create-form")?.addEventListener("submit", async (event) => { event.preventDefault(); const form=event.currentTarget; const data=new FormData(form); await clinicalMutation(form, `/api/episodes/${encodeURIComponent(episode.id)}/encounters`, "POST", { encounterType:data.get("encounterType") }, "Encuentro creado con la fecha y hora actuales; no heredó datos previos."); });
  root.querySelectorAll("[data-encounter-draft]").forEach((form) => form.addEventListener("submit", async (event) => { event.preventDefault(); const data=new FormData(form); await clinicalMutation(form, `/api/encounters/${encodeURIComponent(form.dataset.encounterDraft)}`, "PATCH", { expectedVersion:Number(form.dataset.version), changeReason:data.get("changeReason") || null, components:encounterComponentsFromForm(form) }, "Borrador clínico guardado en el servidor."); }));
  root.querySelectorAll("[data-confirm-encounter]").forEach((button) => {
    button.textContent = "Confirmar y generar SOAP";
    button.addEventListener("click", async () => {
    const form = button.closest("form");
    const data = new FormData(form);
    const confirmed = await clinicalMutation(form, `/api/encounters/${encodeURIComponent(button.dataset.confirmEncounter)}/confirm`, "POST", {
      expectedVersion:Number(button.dataset.version),
      changeReason:data.get("changeReason") || null,
      components:encounterComponentsFromForm(form),
    }, "Datos guardados, encuentro confirmado y SOAP generado para revisión.");
    if (!confirmed) return;
    const soap = elements.patientDialogContent.querySelector(".evolution-card textarea");
    if (!soap) return;
    let parent = soap.parentElement;
    while (parent && parent !== elements.patientDialogContent) {
      if (parent.tagName === "DETAILS") parent.open = true;
      parent = parent.parentElement;
    }
    soap.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    soap.focus({ preventScroll: true });
    });
  });
  root.querySelectorAll("[data-encounter-correction]").forEach((form) => form.addEventListener("submit", async (event) => { event.preventDefault(); const data=new FormData(form); await clinicalMutation(form, `/api/encounters/${encodeURIComponent(form.dataset.encounterCorrection)}/correct`, "POST", { expectedVersion:Number(form.dataset.version), correctionReason:data.get("correctionReason"), components:encounterComponentsFromForm(form) }, "Corrección guardada y SOAP actualizado en una nueva versión."); }));
  root.querySelectorAll("[data-encounter-history]").forEach((button) => button.addEventListener("click", async () => { const target=root.querySelector(`[data-encounter-history-output="${CSS.escape(button.dataset.encounterHistory)}"]`); target.hidden=false; target.innerHTML='<div class="loading-card">Cargando versiones…</div>'; try { const history=await api(`/api/encounters/${encodeURIComponent(button.dataset.encounterHistory)}/history`); target.innerHTML=`<ol class="revision-list">${history.revisions.map((item) => `<li><strong>v${item.version} · ${escapeHtml(revisionKindLabels[item.change_kind] || item.change_kind)}</strong><span>${escapeHtml(item.change_reason)} · ${escapeHtml(item.actor_name)} · ${escapeHtml(formatDateTime(item.created_at))}</span></li>`).join("")}</ol>`; } catch(error) { target.innerHTML=`<p class="form-error">${escapeHtml(error.message)}</p>`; } }));
  root.querySelector("#device-create-form")?.addEventListener("submit", async (event) => { event.preventDefault(); const form=event.currentTarget; const data=new FormData(form); await clinicalMutation(form, `/api/episodes/${encodeURIComponent(episode.id)}/devices`, "POST", { deviceTypeId:data.get("deviceTypeId"), customLabel:data.get("customLabel") || null, location:data.get("location") || null, installedAt:data.get("installedAt") || null, notes:data.get("notes") || null }, "Dispositivo registrado."); });
  root.querySelector("#device-type-create-form")?.addEventListener("submit", async (event) => { event.preventDefault(); const form=event.currentTarget; const data=new FormData(form); await clinicalMutation(form, "/api/device-types", "POST", { name:data.get("name") }, "Tipo de dispositivo agregado al catálogo del equipo."); });
  root.querySelectorAll("[data-device-update]").forEach((form) => form.addEventListener("submit", async (event) => { event.preventDefault(); const data=new FormData(form); await clinicalMutation(form, `/api/devices/${encodeURIComponent(form.dataset.deviceUpdate)}`, "PATCH", { expectedVersion:Number(form.dataset.version), status:data.get("status"), changeReason:data.get("changeReason") }, "Estado del dispositivo actualizado con historial."); }));
  root.querySelector("#analyte-create-form")?.addEventListener("submit", async (event) => { event.preventDefault(); const form=event.currentTarget; const data=new FormData(form); await clinicalMutation(form, "/api/analytes", "POST", { name:data.get("name"), resultType:data.get("resultType"), category:data.get("category") || null, defaultUnit:data.get("defaultUnit") || null }, "Examen agregado al catálogo del equipo."); });
  const individualLabForm = root.querySelector("#lab-individual-form");
  const individualExamSelect = individualLabForm?.querySelector('[name="analyteId"]');
  const individualUnitInput = individualLabForm?.querySelector('[name="unit"]');
  if (individualExamSelect) {
    const label = document.createElement('label');
    label.className = 'field';
    label.innerHTML = '<span>Buscar examen</span><input type="search" name="examSearch" placeholder="Escribe el nombre del examen" autocomplete="off" />';
    individualExamSelect.closest('label').before(label);
    const options = [...individualExamSelect.options].map(option => option.cloneNode(true));
    const normalize = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    label.querySelector('input').addEventListener('input', event => {
      const selected = individualExamSelect.value;
      const query = normalize(event.target.value);
      individualExamSelect.replaceChildren(...options.filter(option => !option.value || normalize(option.textContent).includes(query)).map(option => option.cloneNode(true)));
      individualExamSelect.value = [...individualExamSelect.options].some(option => option.value === selected) ? selected : '';
      individualExamSelect.dispatchEvent(new Event('change'));
    });
  }
  individualExamSelect?.addEventListener("change", () => {
    individualUnitInput.value = individualExamSelect.selectedOptions[0]?.dataset.defaultUnit || "";
  });
  individualLabForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const selected = individualExamSelect.selectedOptions[0];
    const resultType = selected?.dataset.resultType;
    const value = data.get("value");
    await clinicalMutation(form, `/api/episodes/${encodeURIComponent(episode.id)}/lab-results`, "POST", {
      analyteId:data.get("analyteId"),
      valueNumeric:resultType === "QUANTITATIVE" ? value : null,
      valueText:resultType === "QUANTITATIVE" ? null : value,
      unit:data.get("unit") || null,
      referenceRangeFromSource:data.get("referenceRangeFromSource") || null,
      sampleDatetime:sampleDatetimeFromForm(data),
      humanConfirmed:true,
    }, "Resultado registrado.");
  });
  root.querySelector("#lab-unit-settings-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const entries = (clinical.analytes || []).map((item) => ({
      analyteId:item.id,
      defaultUnit:data.get(`unit__${item.id}`) || null,
      expectedVersion:Number(data.get(`unitVersion__${item.id}`) || 0),
    }));
    await clinicalMutation(form, "/api/analyte-unit-preferences", "PUT", {entries}, "Unidades predeterminadas guardadas para tu usuario.");
  });
  root.querySelectorAll("[data-lab-correction]").forEach((form) => form.addEventListener("submit", async (event) => { event.preventDefault(); const data=new FormData(form); await clinicalMutation(form, `/api/lab-results/${encodeURIComponent(form.dataset.labCorrection)}`, "PATCH", { expectedVersion:Number(form.dataset.version), analyteId:data.get("analyteId"), valueNumeric:data.get("valueNumeric") || null, valueText:data.get("valueText") || null, unit:data.get("unit") || null, sampleDatetime:sampleDatetimeFromForm(data), referenceRangeFromSource:data.get("referenceRangeFromSource") || null, humanTrendAssessment:data.get("humanTrendAssessment") || null, correctionReason:data.get("correctionReason") }, "Resultado corregido; la versión anterior permanece en el historial."); }));
  root.querySelectorAll("[data-lab-history]").forEach((button) => button.addEventListener("click", async () => { const target=root.querySelector(`[data-lab-history-output="${CSS.escape(button.dataset.labHistory)}"]`); target.hidden=false; target.innerHTML='<div class="loading-card">Cargando historial…</div>'; try { const history=await api(`/api/lab-results/${encodeURIComponent(button.dataset.labHistory)}/history`); target.innerHTML=`<ol class="revision-list">${history.revisions.map((item) => `<li><strong>v${item.version} · ${escapeHtml(revisionKindLabels[item.change_kind] || item.change_kind)}</strong><span>${escapeHtml(item.change_reason)} · ${escapeHtml(item.actor_name)} · ${escapeHtml(formatDateTime(item.created_at))}</span></li>`).join("")}</ol>`; } catch(error) { target.innerHTML=`<p class="form-error">${escapeHtml(error.message)}</p>`; } }));
  root.querySelector("#panel-create-form")?.addEventListener("submit", async (event) => { event.preventDefault(); const form=event.currentTarget; const data=new FormData(form); await clinicalMutation(form, `/api/episodes/${encodeURIComponent(episode.id)}/lab-panel-drafts`, "POST", { panelId:data.get("panelId"), sampleDatetime:sampleDatetimeFromForm(data) }, "Borrador de panel creado; aún no existen resultados."); });
  root.querySelectorAll("[data-panel-draft]").forEach((form) => form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const draft = clinical.panelDrafts.find(item => item.id === form.dataset.panelDraft);
    await clinicalMutation(form, `/api/lab-panel-drafts/${encodeURIComponent(draft.id)}`, "PATCH", panelPayload(form, draft), "Borrador de panel guardado.");
  }));
  root.querySelectorAll("[data-confirm-panel]").forEach((button) => button.addEventListener("click", async () => {
    const form = button.closest("form");
    const draft = clinical.panelDrafts.find(item => item.id === button.dataset.confirmPanel);
    await clinicalMutation(form, `/api/lab-panel-drafts/${encodeURIComponent(draft.id)}/confirm`, "POST", { ...panelPayload(form, draft), humanConfirmed: true }, "Panel registrado con los valores actuales; el historial se conserva.");
  }));
  root.querySelector("#lab-text-create-form")?.addEventListener("submit", async (event) => { event.preventDefault(); const form=event.currentTarget; const data=new FormData(form); await clinicalMutation(form, `/api/episodes/${encodeURIComponent(episode.id)}/lab-text-drafts`, "POST", { rawText:data.get("rawText") }, "Extracción propuesta; revisa las líneas antes de confirmar."); });
  root.querySelectorAll("[data-text-draft]").forEach((form) => form.addEventListener("submit", async (event) => { event.preventDefault(); const data=new FormData(form); await clinicalMutation(form, `/api/lab-text-drafts/${encodeURIComponent(form.dataset.textDraft)}/confirm`, "POST", { expectedVersion:Number(form.dataset.version), confirmedIndexes:data.getAll("confirmedIndex").map(Number), sampleDatetime:sampleDatetimeFromForm(data), humanConfirmed:data.get("humanConfirmed") === "on" }, "Líneas seleccionadas confirmadas como resultados."); }));
}

export function presentOrMissing(value, emptyText = "Sin registrar") {
  return value === null || value === undefined || value === ""
    ? `<span class="missing">${escapeHtml(emptyText)}</span>`
    : escapeHtml(value);
}

export function renderSourceTrace(sentence) {
  const refs = sentence.sourceRefs || [];
  return `<details class="source-trace"><summary>${escapeHtml(sentence.text)}</summary><p>Origen confirmado</p><ul>${refs.map((ref) => `<li>${escapeHtml(ref.entityType)} · ${escapeHtml(ref.id)} · v${escapeHtml(ref.version)}</li>`).join("")}</ul></details>`;
}

export function formatDuration(seconds) {
  const value = Number(seconds || 0);
  if (value < 60) return `${value} s`;
  const minutes = Math.floor(value / 60);
  return `${minutes} min ${value % 60} s`;
}

// Métricas del piloto, fuera de la ficha: se miran una vez al día, no en cada paciente.
export function renderPilotMetrics(contingency) {
  const metrics = contingency?.metrics;
  if (!metrics) return "";
  return `<section class="workspace-panel"><div class="panel-heading"><div><h3>Medición del piloto</h3></div><span class="metric-pill">Local · sin telemetría</span></div>
    <div class="contingency-grid"><article><strong>Pendientes olvidados</strong><span>${metrics.forgottenOverdueOpenTasks}</span><small>Vencidos y aún abiertos en el equipo.</small></article><article><strong>Tiempo medio de preparación</strong><span>${formatDuration(metrics.teamAverageVisitPreparationSeconds)}</span><small>${cuenta(metrics.teamVisitPreparationSamples, "muestra ficticia completada", "muestras ficticias completadas")}.</small></article></div>
  </section>`;
}


export function formatDateTime(value) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) {
    const [year, month, day] = value.split("-");
    return `${day}-${month}-${year} · hora no registrada`;
  }
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return value;
  return new Intl.DateTimeFormat("es-CL", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(date);
}

// El plazo de un pendiente se lee en palabras, no en marca ISO: «vence hoy» se entiende de
// un vistazo y «2026-09-12T12:00:00+00:00» no. La fecha exacta sigue estando en la ficha.
export function dueLabel(value) {
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return "";
  const hoy = new Date();
  const dias = Math.round((new Date(date.getFullYear(), date.getMonth(), date.getDate())
    - new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())) / 86400000);
  if (dias < 0) return dias === -1 ? "venció ayer" : `venció hace ${Math.abs(dias)} d`;
  if (dias === 0) return "vence hoy";
  if (dias === 1) return "vence mañana";
  return `vence en ${dias} d`;
}

export function relativeTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return "en un momento no disponible";
  const seconds = Math.max(0, Math.round((Date.now() - date.valueOf()) / 1000));
  if (seconds < 45) return "hace menos de un minuto";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.round(hours / 24);
  return `hace ${days} d`;
}

export function isTaskOverdue(task) {
  return Boolean(task.due_at)
    && ["DRAFT", "PENDING", "IN_PROGRESS", "WAITING"].includes(task.status)
    && new Date(task.due_at).valueOf() < Date.now();
}

export async function closeDialog(dialogId) {
  const dialog = document.getElementById(dialogId);
  if (dialogId === "patient-dialog") {
    await dialog?.querySelector("#imaging-create-form")?._flushImagingDraft?.();
    elements.appShell.classList.remove("patient-panel-open");
    elements.censusList.querySelectorAll(".patient-card.is-selected").forEach((card) => card.classList.remove("is-selected"));
    elements.censusList.querySelectorAll("[data-open-episode][aria-current]").forEach((button) => button.removeAttribute("aria-current"));
  }
  if (dialog?.open) dialog.close();
}

export function toast(message, isError = false, action = null) {
  const element = document.createElement("div");
  element.className = `toast${isError ? " is-error" : ""}`;
  const text = document.createElement("span");
  text.textContent = message;
  element.append(text);
  if (action?.label && typeof action.handler === "function") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "toast__action";
    button.textContent = action.label;
    button.addEventListener("click", async () => {
      button.disabled = true;
      try {
        await action.handler();
        element.remove();
      } catch (error) {
        element.remove();
        toast(error.message || "No fue posible deshacer el cambio", true);
      }
    }, { once: true });
    element.append(button);
  }
  elements.toastRegion.append(element);
  // Trabajando rápido —ocho indicaciones seguidas, tres exámenes— los avisos se apilaban
  // hasta tapar media pantalla. Se conservan los tres últimos: el cuarto ya no se lee, y
  // el que trae una acción para deshacer nunca se descarta por uno más nuevo.
  const vivos = [...elements.toastRegion.children];
  vivos.slice(0, Math.max(0, vivos.length - 3))
    .filter((item) => !item.querySelector(".toast__action"))
    .forEach((item) => item.remove());
  setTimeout(() => element.remove(), action ? 8000 : 4500);
}

elements.loginForm.addEventListener("submit", handleLogin);
elements.setupForm.addEventListener("submit", handleSetup);
elements.logoutButton.addEventListener("click", handleLogout);
elements.newPatientForm.addEventListener("submit", handleNewPatient);
elements.censusFilters.addEventListener("submit", (event) => {
  event.preventDefault();
  loadCensus();
});
// El orden del censo se elige en el control segmentado; la respuesta llega al presionar.
elements.censusSort?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-census-sort]");
  if (!button) return;
  elements.censusSort.querySelectorAll("[data-census-sort]").forEach((item) => {
    item.setAttribute("aria-pressed", String(item === button));
  });
  elements.censusFilters.elements.sort.value = button.dataset.censusSort;
  loadCensus();
});
elements.taskFilters?.addEventListener("submit", (event) => {
  event.preventDefault();
  loadTasksCenter();
});
elements.globalPatientSearch?.addEventListener("submit", (event) => {
  event.preventDefault();
  const query = String(new FormData(elements.globalPatientSearch).get("q") || "").trim();
  elements.censusFilters.reset();
  elements.censusFilters.elements.q.value = query;
  activateView("census");
});
elements.printCensus?.addEventListener("click", () => openPrintable("/api/round-sheet", "/api/round-sheet-exported"));

// Importar un paciente exportado por otra instalación. El archivo se lee en el navegador
// y se envía al servidor local; no sale del computador.
export const importarBoton = document.querySelector("#import-episode");
export const importarArchivo = document.querySelector("#import-episode-file");
importarBoton?.addEventListener("click", () => importarArchivo.click());
