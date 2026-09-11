const state = {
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

const elements = {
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

const priorityLabels = {
  HIGH: "Alta",
  MEDIUM: "Media",
  LOW: "Baja",
  UNSET: "Sin priorizar",
};

const pathwayLabels = { URGENT: "Urgencia", ELECTIVE: "Electivo" };
const episodeStatusLabels = {
  DRAFT: "Borrador",
  ACTIVE: "Activo",
  TRANSFER: "En traslado",
  DISCHARGED: "Alta",
  CANCELLED: "Cancelado",
};
const intakeStateLabels = {
  MISSING: "Sin registrar",
  RECORDED: "Registrado",
  NOT_EVALUATED: "No evaluado",
  NOT_APPLICABLE: "No aplica",
  UNKNOWN: "Desconocido",
};
const problemTypeLabels = { PRIMARY: "Diagnóstico principal", COMORBIDITY: "Comorbilidad", COMPLICATION: "Complicación", OTHER: "Otro problema" };
const problemStatusLabels = { ACTIVE: "Activo", EVALUATING: "En evaluación", RESOLVED: "Resuelto", INACTIVE_ERROR: "Inactivo / error" };
const objectiveStateLabels = { PROPOSED: "Propuesto", ACTIVE: "Activo", MET: "Cumplido", NOT_MET: "No cumplido", REFRAMED: "Replanteado", CANCELLED: "Cancelado" };
const taskStatusLabels = { DRAFT: "Borrador", PENDING: "Pendiente", IN_PROGRESS: "En curso", WAITING: "En espera", COMPLETED: "Completada", CANCELLED: "Cancelada", NOT_DONE: "No realizada" };
const taskPriorityLabels = { CRITICAL: "Crítica", HIGH: "Alta", ROUTINE: "Habitual", LOW: "Baja" };
const consultationStatusLabels = { DRAFTING: "Por redactar", PAPER_READY: "Papel preparado", DELIVERED: "Entregada", RECEIVED: "Recibida", AWAITING_EVALUATION: "Pendiente de evaluación", RESPONSE_AVAILABLE: "Respuesta disponible", RESPONSE_REVIEWED: "Respuesta revisada", CLOSED: "Cerrada", REJECTED: "Rechazada", NOT_DONE: "No realizada", CANCELLED: "Cancelada" };
const clinicalDataStateLabels = { MISSING: "Sin registrar", RECORDED: "Registrado", NOT_EVALUATED: "No evaluado", NOT_APPLICABLE: "No aplica", UNKNOWN: "Desconocido" };
const encounterStatusLabels = { DRAFT: "Borrador", CONFIRMED: "Confirmado", CORRECTED: "Corregido" };
const revisionKindLabels = {
  CREATED: "Creado",
  BASELINE_MIGRATION: "Versión inicial",
  UPDATED: "Actualizado",
  TRANSITIONED: "Cambio de estado",
  RECONCILED: "Reconciliado",
  DRAFT_SAVED: "Revisión guardada",
  COMPOSED: "Borrador generado",
  CONFIRMED: "Confirmado",
  CORRECTED: "Corregido",
  REGISTERED_INTERNAL: "Registrado internamente",
  COPIED: "Copiado",
};
const encounterTypeLabels = { ADMISSION: "Ingreso", DAILY: "Evaluación diaria", EVENT: "Evento", PREOPERATIVE: "Preoperatorio", POSTOPERATIVE: "Postoperatorio", OTHER: "Otro" };
const deviceStatusLabels = { ACTIVE: "Activo", REMOVED: "Retirado", MALFUNCTIONING: "Disfuncionante" };
const clinicalComponentLabels = {
  SUBJECTIVE: "Subjetivo", VITAL_SIGNS: "Signos vitales y soporte", PHYSICAL_EXAM: "Examen físico",
  FLUID_BALANCE: "Balance hídrico", NUTRITION: "Alimentación", BOWEL_TRANSIT: "Tránsito intestinal",
  MOBILITY: "Movilidad", DEVICES: "Heridas y dispositivos",
};
const clinicalContentKeyLabels = {
  narrative: "Relato", systolic: "PAS", diastolic: "PAD", heartRate: "FC", respiratoryRate: "FR",
  temperature: "Temperatura", oxygenSaturation: "Saturación O₂", oxygenSupport: "Soporte O₂",
  pain: "Dolor", urineOutput: "Diuresis", general: "Estado general",
  perfusionHydration: "Perfusión e hidratación", respiratory: "Respiratorio", cardiovascular: "Cardiovascular",
  abdominal: "Abdomen", skin: "Piel", extremities: "Extremidades/vascular", neurological: "Neurológico",
  surgicalSite: "Herida o sitio quirúrgico", route: "Vía", notes: "Observaciones", stool: "Deposiciones",
  level: "Nivel", characteristics: "Características", output: "Débito",
};
const clinicalContentValueLabels = {
  PRESENT: "Presentes", ABSENT: "Ausentes", ORAL: "Oral", ENTERAL: "Enteral",
  PARENTERAL: "Parenteral", NPO: "Régimen cero", BED_REST: "Reposo absoluto", SITTING: "Sedente",
  WALKING_ASSISTED: "Deambula con asistencia", WALKING_INDEPENDENT: "Deambula sin asistencia",
};
const visitLaboratoryGroups = [
  ["HEMOGRAMA", "Hemograma"],
  ["ELECTROLITOS", "Electrolitos"],
  ["INFLAMACION", "Parámetros inflamatorios"],
  ["HEPATICO", "Perfil hepático"],
  ["RENAL", "Perfil renal"],
  ["OTHER", "Otros"],
];
const visitLaboratoryGroupOrder = new Map(visitLaboratoryGroups.map(([category], index) => [category, index]));

// «1 objetivos» se lee como descuido y está en pantalla todo el día.
function cuenta(total, singular, plural) {
  return `${total} ${total === 1 ? singular : plural}`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function api(path, options = {}) {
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

function setBusy(button, busy, label = "Guardando…") {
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

function showLogin(message = "") {
  document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
  elements.appShell.classList.remove("patient-panel-open");
  state.session = null;
  state.episodes = [];
  state.activeEpisodeId = null;
  elements.appShell.hidden = true;
  elements.loginScreen.hidden = false;
  elements.loginIntro.hidden = false;
  elements.loginForm.hidden = false;
  elements.setupPanel.hidden = true;
  elements.loginError.textContent = message;
  elements.loginError.hidden = !message;
  elements.loginForm.reset();
  requestAnimationFrame(() => document.querySelector("#login-email")?.focus());
}

function showSetup() {
  state.session = null;
  elements.appShell.hidden = true;
  elements.loginScreen.hidden = false;
  elements.loginIntro.hidden = true;
  elements.loginForm.hidden = true;
  elements.setupPanel.hidden = false;
  elements.setupForm.reset();
  elements.setupError.hidden = true;
  requestAnimationFrame(() => elements.setupForm.elements.displayName.focus());
}

function showApplication() {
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

async function loadSession() {
  try {
    const setup = await api("/api/setup-status");
    if (setup.setupRequired) {
      showSetup();
      return;
    }
    let session = await api("/api/session");
    if (!session.authenticated && setup.localPilotAccess) {
      await api('/api/session', { method: 'POST', body: JSON.stringify({ localPilot: true }) });
      session = await api('/api/session');
    }
    if (!session.authenticated) {
      showLogin();
      return;
    }
    state.session = session;
    showApplication();
    await Promise.all([loadCensus(), loadTasksCenter()]);
  } catch (error) {
    showLogin(error.message || "No fue posible conectar con Ronda. Abre INICIAR_RONDA.cmd y vuelve a cargar esta página.");
  }
}

async function handleSetup(event) {
  event.preventDefault();
  elements.setupError.hidden = true;
  if (!elements.setupForm.reportValidity()) return;
  const data = new FormData(elements.setupForm);
  if (data.get("password") !== data.get("passwordConfirmation")) {
    elements.setupError.textContent = "Las contraseñas no coinciden.";
    elements.setupError.hidden = false;
    return;
  }
  const button = elements.setupForm.querySelector('button[type="submit"]');
  setBusy(button, true, "Creando acceso…");
  try {
    await api("/api/setup", {
      method: "POST",
      body: JSON.stringify({
        displayName: data.get("displayName"),
        email: data.get("email"),
        password: data.get("password"),
        acknowledgeSynthetic: data.get("acknowledgeSynthetic") === "on",
      }),
    });
    const email = String(data.get("email"));
    showLogin("Acceso creado. Ingresa con tu contraseña.");
    document.querySelector("#login-email").value = email;
    document.querySelector("#login-password").focus();
  } catch (error) {
    elements.setupError.textContent = error.message;
    elements.setupError.hidden = false;
  } finally {
    setBusy(button, false);
  }
}

async function handleLogin(event) {
  event.preventDefault();
  elements.loginError.hidden = true;
  const button = elements.loginForm.querySelector('button[type="submit"]');
  const data = new FormData(elements.loginForm);
  setBusy(button, true, "Ingresando…");
  try {
    await api("/api/session", {
      method: "POST",
      body: JSON.stringify({ email: data.get("email"), password: data.get("password") }),
    });
    const session = await api("/api/session");
    state.session = session;
    elements.loginForm.reset();
    showApplication();
    await Promise.all([loadCensus(), loadTasksCenter()]);
  } catch (error) {
    elements.loginError.textContent = error.message;
    elements.loginError.hidden = false;
  } finally {
    setBusy(button, false);
  }
}

async function handleLogout() {
  setBusy(elements.logoutButton, true, "Cerrando…");
  try {
    await api("/api/session", { method: "DELETE", body: JSON.stringify({}) });
  } catch (error) {
    toast(error.message, true);
  } finally {
    setBusy(elements.logoutButton, false);
    showLogin();
  }
}

async function loadCensus() {
  elements.censusLoading.hidden = false;
  elements.censusEmpty.hidden = true;
  elements.censusList.hidden = true;
  try {
    const formData = new FormData(elements.censusFilters);
    const params = new URLSearchParams();
    for (const [key, value] of formData.entries()) {
      if (String(value).trim()) params.set(key, String(value).trim());
    }
    const response = await api(`/api/episodes${params.size ? `?${params}` : ""}`);
    state.episodes = response.items;
    renderCensus();
  } catch (error) {
    elements.censusLoading.textContent = error.message;
    toast(error.message, true);
  }
}

function priorityQuickControl(episode, location = "census") {
  const options = [["HIGH", "Alta"], ["MEDIUM", "Media"], ["LOW", "Baja"]];
  return `<div class="priority-quick-control" data-priority-control data-location="${escapeHtml(location)}" data-episode-id="${escapeHtml(episode.id)}" data-version="${episode.priority_version}" aria-label="Prioridad de visita"><span>Prioridad</span><div>${options.map(([value, label]) => `<button type="button" data-set-episode-priority="${value}" aria-pressed="${episode.priority === value}">${label}</button>`).join("")}</div></div>`;
}

// Cada sección se guarda sola al salir del campo, y solo si cambió. Un botón «guardar
// indicaciones» obligaría a recordar apretarlo al final de catorce campos.
function bindIndicationSheet(root, episode) {
  const puente = root.querySelector("#antimicrobial-bridge-form");
  puente?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const error = puente.querySelector(".form-error");
    const boton = puente.querySelector('button[type="submit"]');
    error.hidden = true;
    setBusy(boton, true);
    try {
      await api(`/api/episodes/${encodeURIComponent(episode.id)}/antimicrobials`, {
        method: "POST",
        body: JSON.stringify({
          agentName: puente.elements.agentName.value.trim(),
          startedAt: new Date(puente.elements.startedAt.value).toISOString(),
        }),
      });
      toast("Curso antimicrobiano registrado. Modo visita ya cuenta los días.");
      await refreshEpisode(episode.id, "composition");
    } catch (problem) {
      error.textContent = problem.message;
      error.hidden = false;
    } finally { setBusy(boton, false); }
  });

  const form = root.querySelector("#indication-form");
  if (!form) return;
  const error = form.querySelector(".form-error");
  form.querySelectorAll("[data-indication-section]").forEach((field) => {
    const original = field.value;
    field.addEventListener("blur", async () => {
      const text = field.value.trim();
      if (text === original.trim()) return;
      field.disabled = true;
      try {
        const saved = await api(`/api/episodes/${encodeURIComponent(episode.id)}/indications`, {
          method: "PUT",
          body: JSON.stringify({
            sectionCode: field.dataset.indicationSection,
            text,
            expectedVersion: Number(field.dataset.version) || undefined,
          }),
        });
        field.dataset.version = String(saved.item.version || 0);
        const row = field.closest(".indication-row");
        row?.classList.toggle("is-written", Boolean(text));
        // Guardar sin avisar deja la duda de si se guardó. Un aviso flotante por cada una
        // de catorce secciones sería peor: la fila se marca un segundo y vuelve a su sitio.
        row?.classList.add("is-saved");
        setTimeout(() => row?.classList.remove("is-saved"), 1200);
        error.hidden = true;
        // No se recarga la ficha entera. Con catorce secciones eso son catorce
        // reconstrucciones del espacio del paciente, y una de ellas alcanzó a reemplazar el
        // campo siguiente mientras se escribía: el guardado de esa sección se perdía.
        // Se actualiza el estado en memoria y, si Modo visita está a la vista, solo su lista.
        applySavedIndication(saved.item, field.dataset.indicationSection, text);
      } catch (problem) {
        error.textContent = problem.message || "No fue posible guardar la indicación";
        error.hidden = false;
      } finally {
        field.disabled = false;
      }
    });
  });
}

// Mantiene la hoja en memoria al día tras guardar una sección, conservando el orden fijo,
// y refresca Modo visita solo si está a la vista.
function applySavedIndication(item, sectionCode, text) {
  const hoja = state.activeIndications;
  if (!hoja) return;
  const orden = hoja.sections.map((section) => section.code);
  const entries = (hoja.entries || []).filter((entry) => entry.section_code !== sectionCode);
  if (text) {
    entries.push({
      id: item.id,
      section_code: sectionCode,
      sectionLabel: item.sectionLabel,
      text,
      version: item.version,
    });
  }
  entries.sort((left, right) => orden.indexOf(left.section_code) - orden.indexOf(right.section_code));
  hoja.entries = entries;
  hoja.writtenCount = entries.length;
  const visita = document.querySelector(".visit-indications");
  if (visita) visita.outerHTML = renderIndicationsForVisit(hoja);
}

function bindPriorityQuickControls(root) {
  root.querySelectorAll("[data-set-episode-priority]").forEach((button) => button.addEventListener("click", async () => {
    const control = button.closest("[data-priority-control]");
    const episodeId = control.dataset.episodeId;
    control.querySelectorAll("button").forEach((item) => { item.disabled = true; });
    try {
      await api(`/api/episodes/${encodeURIComponent(episodeId)}/priority`, {
        method: "PATCH",
        body: JSON.stringify({
          expectedPriorityVersion: Number(control.dataset.version || 0),
          priority: button.dataset.setEpisodePriority,
        }),
      });
      toast(`Prioridad ${priorityLabels[button.dataset.setEpisodePriority]} guardada.`);
      if (elements.patientDialog.open && state.activeEpisodeId === episodeId) await refreshEpisode(episodeId, "episodeOnly");
      await loadCensus();
    } catch (error) {
      toast(error.message, true);
      control.querySelectorAll("button").forEach((item) => { item.disabled = false; });
      if (error.status === 409) await loadCensus();
    }
  }));
}

function renderCensus() {
  elements.censusLoading.hidden = true;
  const count = state.episodes.length;
  elements.censusCount.textContent = `${count} ${count === 1 ? "paciente" : "pacientes"}`;
  if (elements.censusOrder) {
    elements.censusOrder.textContent = {
      PRIORITY: "ordenados por prioridad de visita",
      STAY: "ordenados por día de hospitalización",
      NAME: "ordenados por nombre",
      RECENT: "ordenados por cambio más reciente",
    }[elements.censusFilters.elements.sort.value] || "ordenados por prioridad de visita";
  }
  if (!count) {
    elements.censusEmpty.hidden = false;
    elements.censusList.hidden = true;
    elements.censusList.replaceChildren();
    return;
  }

  elements.censusEmpty.hidden = true;
  elements.censusList.hidden = false;
  elements.censusList.innerHTML = state.episodes
    .map((episode) => {
      const age = episode.age_years == null ? "Edad sin registrar" : `${episode.age_years} años`;
      const days = episode.hospital_days == null ? "Días sin registrar" : `Día ${episode.hospital_days}`;
      const reason = episode.reason_for_admission || "Sin registrar";
      const location = episode.location || "Ubicación sin registrar";
      const overdueCount = Number(episode.overdue_task_count || 0);
      const openCount = Number(episode.open_task_count || 0);
      // Una sola línea de identidad: edad, día, tipo de ingreso y ubicación. Antes cada
      // dato llevaba su propia etiqueta en versalita y la tarjeta medía el triple.
      const identity = [
        age,
        days,
        pathwayLabels[episode.care_pathway] || "Tipo sin registrar",
        episode.location || "Ubicación sin registrar",
      ].join(" · ");
      const pill = episode.critical_task_count
        ? `<span class="patient-card__pill is-critical">${episode.critical_task_count} crítica${episode.critical_task_count === 1 ? "" : "s"}</span>`
        : overdueCount
          ? `<span class="patient-card__pill is-overdue">${overdueCount} vencida${overdueCount === 1 ? "" : "s"}</span>`
          : openCount
            ? `<span class="patient-card__pill">${openCount} pendiente${openCount === 1 ? "" : "s"}</span>`
            : "";
      // El pie dice qué falta, no cuántas cosas faltan: es lo que decide a quién ver antes.
      const nextDue = episode.next_task_due_at ? ` · ${escapeHtml(dueLabel(episode.next_task_due_at))}` : "";
      const nextTask = episode.next_task_title
        ? `<span class="patient-card__next${overdueCount ? " is-overdue" : ""}">${escapeHtml(episode.next_task_title)}${nextDue}</span>`
        : '<span class="patient-card__next is-empty">Sin pendientes abiertos</span>';
      return `
        <article class="patient-card${state.activeEpisodeId === episode.id ? " is-selected" : ""}" data-episode-id="${escapeHtml(episode.id)}" data-priority="${escapeHtml(episode.priority)}">
          <div class="patient-card__top">
            <div class="patient-card__identity">
              <h2 class="patient-card__name"><span class="patient-card__dot" aria-hidden="true"></span>${escapeHtml(episode.display_alias)}</h2>
              <p class="patient-card__reason ${episode.reason_for_admission ? "" : "is-missing"}">${escapeHtml(reason)}</p>
              <p class="patient-card__meta">${escapeHtml(identity)}</p>
            </div>
            ${pill}
          </div>
          ${priorityQuickControl(episode)}
          <footer class="patient-card__footer">
            ${nextTask}
            <button class="text-button" data-open-episode="${escapeHtml(episode.id)}" type="button" ${state.activeEpisodeId === episode.id ? 'aria-current="true"' : ""}>Abrir</button>
          </footer>
        </article>`;
    })
    .join("");

  elements.censusList.querySelectorAll("[data-open-episode]").forEach((button) => {
    button.addEventListener("click", () => openEpisode(button.dataset.openEpisode));
  });
  bindPriorityQuickControls(elements.censusList);
}

function openNewPatientDialog() {
  elements.newPatientForm.reset();
  elements.newPatientError.hidden = true;
  elements.newPatientForm.querySelectorAll("[aria-invalid]").forEach((input) => input.removeAttribute("aria-invalid"));
  const dateInput = elements.newPatientForm.elements.admissionDate;
  dateInput.max = new Date().toISOString().slice(0, 10);
  elements.newPatientDialog.showModal();
  requestAnimationFrame(() => elements.newPatientForm.elements.displayAlias.focus());
}

async function handleNewPatient(event) {
  event.preventDefault();
  elements.newPatientError.hidden = true;
  if (!elements.newPatientForm.reportValidity()) return;
  const data = new FormData(elements.newPatientForm);
  const payload = {
    displayAlias: data.get("displayAlias"),
    ageYears: data.get("ageYears") || null,
    carePathway: data.get("carePathway"),
    admissionDate: data.get("admissionDate") || null,
    location: data.get("location") || null,
    reasonForAdmission: data.get("reasonForAdmission") || null,
    fictionalConfirmed: data.get("fictionalConfirmed") === "on",
  };
  const button = elements.newPatientForm.querySelector('button[type="submit"]');
  setBusy(button, true, "Creando…");
  try {
    const response = await api("/api/episodes", { method: "POST", body: JSON.stringify(payload) });
    elements.newPatientDialog.close();
    elements.newPatientForm.reset();
    toast("Paciente ficticio creado con sus módulos clínicos vacíos.");
    await loadCensus();
    state.openAdmissionAfterCreation = true;
    await openEpisode(response.item.id);
  } catch (error) {
    elements.newPatientError.textContent = error.message;
    elements.newPatientError.hidden = false;
  } finally {
    setBusy(button, false);
  }
}

// Cada agregado de la ficha se pide por separado, así que un guardado solo necesita
// recargar los agregados que ese guardado pudo cambiar. `EPISODE_SCOPES` declara esa
// dependencia por dominio; abrir el paciente sigue pidiendo todo una sola vez.
const EPISODE_BUNDLES = ["management", "clinical", "composition", "indications", "perioperative", "continuity", "contingency", "evidence"];

const EPISODE_BUNDLE_STATE = {
  management: "activeManagement", clinical: "activeClinical", composition: "activeComposition",
  indications: "activeIndications",
  perioperative: "activePerioperative", continuity: "activeContinuity",
  contingency: "activeContingency", evidence: "activeEvidence",
};

// La visita y la hoja de ronda se derivan de lo registrado, así que un cambio clínico
// o de gestión sí las invalida: por eso `composition` y `contingency` acompañan a esos dominios.
const EPISODE_SCOPES = {
  episodeOnly: [],
  clinical: ["clinical", "composition", "contingency"],
  composition: ["composition", "clinical", "contingency"],
  // Las indicaciones se leen en Modo visita y se imprimen, así que un cambio en la hoja
  // invalida la visita y la hoja de ronda, igual que un cambio clínico.
  indications: ["indications", "composition", "contingency"],
  perioperative: ["perioperative", "composition", "contingency"],
  management: ["management", "composition", "contingency"],
  continuity: ["continuity"],
  contingency: ["contingency"],
  evidence: ["evidence"],
  admission: ["composition", "contingency"],
  everything: EPISODE_BUNDLES,
};

async function loadEpisodeBundles(episodeId, bundles = EPISODE_BUNDLES) {
  const base = `/api/episodes/${encodeURIComponent(episodeId)}`;
  const [response, ...loaded] = await Promise.all([
    api(base),
    ...bundles.map((name) => api(`${base}/${name}`)),
  ]);
  bundles.forEach((name, index) => { state[EPISODE_BUNDLE_STATE[name]] = loaded[index]; });
  return response.item;
}

async function openEpisode(episodeId) {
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

const persistentPatientQuery = window.matchMedia("(min-width: 1100px)");

function presentPatientWorkspace() {
  if (elements.patientDialog.open) elements.patientDialog.close();
  if (persistentPatientQuery.matches) {
    elements.appShell.classList.add("patient-panel-open");
    elements.patientDialog.show();
  } else {
    elements.appShell.classList.remove("patient-panel-open");
    elements.patientDialog.showModal();
  }
}

function valueOrMissing(value, suffix = "") {
  if (value === null || value === undefined || value === "") return '<span class="missing">Sin registrar</span>';
  return `${escapeHtml(value)}${escapeHtml(suffix)}`;
}

function intakeState(episode, key) {
  return episode.intake_items?.find((item) => item.field_key === key)?.state || "MISSING";
}

// La ausencia sigue siendo explícita —distinguir «no lo evalué» de «no aplica» es una
// decisión constitucional y no se toca—, pero el selector solo tiene sentido cuando el
// campo está vacío. Con el campo escrito no decide nada y ocupaba una línea bajo cada uno
// de los cuarenta campos del ingreso. `bindAbsenceSelectors` lo muestra y lo esconde
// mientras se escribe.
function absenceStateSelect(name, currentState) {
  const options = ["MISSING", "UNKNOWN", "NOT_EVALUATED", "NOT_APPLICABLE"];
  const selected = currentState === "RECORDED" ? "MISSING" : currentState;
  return `<select name="${escapeHtml(name)}" data-absence-state>
    ${options.map((value) => `<option value="${value}" ${selected === value ? "selected" : ""}>${escapeHtml(intakeStateLabels[value])}</option>`).join("")}
  </select>`;
}

function bindAbsenceSelectors(root) {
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

function allowedTransitionTargets(status) {
  return {
    DRAFT: ["ACTIVE", "CANCELLED"],
    ACTIVE: ["TRANSFER", "DISCHARGED", "CANCELLED"],
    TRANSFER: ["ACTIVE", "DISCHARGED", "CANCELLED"],
    DISCHARGED: [],
    CANCELLED: [],
  }[status] || [];
}

function problemTransitionTargets(status) {
  return { EVALUATING: ["ACTIVE", "RESOLVED", "INACTIVE_ERROR"], ACTIVE: ["EVALUATING", "RESOLVED", "INACTIVE_ERROR"], RESOLVED: ["ACTIVE", "EVALUATING"], INACTIVE_ERROR: ["EVALUATING"] }[status] || [];
}

function objectiveTransitionTargets(status) {
  return { PROPOSED: ["ACTIVE", "CANCELLED"], ACTIVE: ["MET", "NOT_MET", "REFRAMED", "CANCELLED"], MET: [], NOT_MET: [], REFRAMED: [], CANCELLED: [] }[status] || [];
}

function taskTransitionTargets(status) {
  return {
    DRAFT: ["PENDING", "CANCELLED"],
    PENDING: ["IN_PROGRESS", "WAITING", "COMPLETED", "CANCELLED", "NOT_DONE"],
    IN_PROGRESS: ["PENDING", "WAITING", "COMPLETED", "CANCELLED", "NOT_DONE"],
    WAITING: ["PENDING", "IN_PROGRESS", "COMPLETED", "CANCELLED", "NOT_DONE"],
    COMPLETED: ["PENDING"], CANCELLED: ["PENDING"], NOT_DONE: ["PENDING"],
  }[status] || [];
}

function consultationTransitionTargets(status) {
  return {
    DRAFTING: ["PAPER_READY", "CANCELLED"], PAPER_READY: ["DELIVERED", "CANCELLED", "NOT_DONE"],
    DELIVERED: ["RECEIVED", "REJECTED", "NOT_DONE", "CANCELLED"], RECEIVED: ["AWAITING_EVALUATION", "REJECTED", "CANCELLED"],
    AWAITING_EVALUATION: ["RESPONSE_AVAILABLE", "NOT_DONE", "CANCELLED"], RESPONSE_AVAILABLE: ["RESPONSE_REVIEWED"],
    RESPONSE_REVIEWED: ["CLOSED"], CLOSED: [], REJECTED: [], NOT_DONE: [], CANCELLED: [],
  }[status] || [];
}

function renderSelectOptions(items, selected, labelKey = "title") {
  return items.map((item) => `<option value="${escapeHtml(item.id)}" ${selected === item.id ? "selected" : ""}>${escapeHtml(item[labelKey])}</option>`).join("");
}

function renderConsultationDetails(task) {
  const consult = task.consultation;
  return `<div class="consultation-strip"><strong>Interconsulta en papel: ${escapeHtml(consultationStatusLabels[consult.paper_status])}</strong><span>Entregar no equivale a recibir respuesta.</span></div>${consult.response_summary ? `<p><strong>Respuesta registrada:</strong> ${escapeHtml(consult.response_summary)}</p>` : ''}<details><summary>Historial de interconsulta</summary><button type="button" class="text-button" data-consultation-history="${escapeHtml(task.id)}">Ver versiones</button><div data-consultation-history-output="${escapeHtml(task.id)}" hidden></div></details>`;
}

function renderManagementWorkspace(episode, management, clinical = state.activeClinical) {
  if (!management) return '<section class="workspace-panel"><p class="missing">Gestión I2 no cargada.</p></section>';
  const problems = management.problems || [];
  const objectives = management.objectives || [];
  const plans = management.plans || [];
  const tasks = management.tasks || [];
  const members = management.members || [];
  const openTasks = tasks.filter((task) => ["DRAFT", "PENDING", "IN_PROGRESS", "WAITING"].includes(task.status));
  const ownerOptions = (selected = "") => `<option value="">Sin asignación</option>${members.map((member) => `<option value="${escapeHtml(member.id)}" ${selected === member.id ? "selected" : ""}>${escapeHtml(member.display_name)}</option>`).join("")}`;
  const problemOptions = (selected = "") => `<option value="">Sin problema vinculado</option>${renderSelectOptions(problems, selected)}`;
  const planOptions = (selected = "") => `<option value="">Sin plan vinculado</option>${plans.map((plan) => `<option value="${escapeHtml(plan.id)}" ${selected === plan.id ? "selected" : ""}>${escapeHtml(plan.text.slice(0, 90))}</option>`).join("")}`;
  const taskOptions = `<option value="">Sin dependencia</option>${openTasks.map((task) => `<option value="${escapeHtml(task.id)}">${escapeHtml(task.title)}</option>`).join("")}`;

  const problemCards = problems.length ? problems.map((problem) => {
    const targets = problemTransitionTargets(problem.status);
    return `<article class="management-card" data-problem-id="${escapeHtml(problem.id)}">
      <div class="management-card__head"><div><strong>${escapeHtml(problem.title)}</strong><span>${escapeHtml(problemTypeLabels[problem.problem_type])}</span></div><span class="status-badge">${escapeHtml(problemStatusLabels[problem.status])}</span></div>
      <p>${problem.current_summary ? escapeHtml(problem.current_summary) : '<span class="missing">Resumen actual sin registrar</span>'}</p>
      <details><summary>Corregir evaluación</summary><form data-problem-edit="${escapeHtml(problem.id)}" data-version="${problem.version}" class="compact-form">
        <label class="field"><span>Resumen clínico escrito por usuario</span><textarea name="currentSummary" rows="3" maxlength="2000">${escapeHtml(problem.current_summary || "")}</textarea></label>
        <label class="field"><span>Motivo de la corrección</span><input name="changeReason" minlength="3" maxlength="500" required /></label><p class="form-error" hidden></p><button class="button button--secondary" type="submit">Guardar corrección</button>
      </form></details>
      ${targets.length ? `<form data-problem-transition="${escapeHtml(problem.id)}" data-version="${problem.version}" class="inline-transition"><select name="targetStatus">${targets.map((value) => `<option value="${value}">${escapeHtml(problemStatusLabels[value])}</option>`).join("")}</select><input name="changeReason" placeholder="Motivo de evaluación" minlength="3" maxlength="500" required /><button class="button button--ghost" type="submit">Cambiar estado</button><p class="form-error" hidden></p></form>` : ""}
    </article>`;
  }).join("") : '<p class="missing">Sin problemas registrados. Esto no significa ausencia de patologías.</p>';

  const objectiveCards = objectives.length ? objectives.map((objective) => {
    const targets = objectiveTransitionTargets(objective.state);
    return `<article class="management-card"><div class="management-card__head"><div><strong>${escapeHtml(objective.formulation)}</strong><span>${escapeHtml(objective.problem_title)}</span></div><span class="status-badge">${escapeHtml(objectiveStateLabels[objective.state])}</span></div>
      <p>${objective.observable_criteria ? `Criterio: ${escapeHtml(objective.observable_criteria)}` : '<span class="missing">Criterio observable sin registrar</span>'}</p>
      ${targets.length ? `<form data-objective-transition="${escapeHtml(objective.id)}" data-version="${objective.version}" class="inline-transition"><select name="targetState">${targets.map((value) => `<option value="${value}">${escapeHtml(objectiveStateLabels[value])}</option>`).join("")}</select><input name="changeReason" placeholder="Motivo de evaluación" minlength="3" maxlength="500" required /><button class="button button--ghost" type="submit">Evaluar</button><p class="form-error" hidden></p></form>` : ""}
    </article>`;
  }).join("") : '<p class="missing">Sin objetivos diarios registrados.</p>';

  const planCards = plans.length ? plans.map((plan) => `<article class="management-card human-plan-card"><div class="management-card__head"><div><strong>Plan · ${escapeHtml(plan.action_type)}</strong><span>${escapeHtml(plan.problem_title || "Sin problema vinculado")} · ${escapeHtml(plan.author_name)}</span></div><span>v${plan.version}</span></div><p>${escapeHtml(plan.text)}</p>
    <details><summary>Corregir plan con nueva versión</summary><form data-plan-edit="${escapeHtml(plan.id)}" data-version="${plan.version}" class="compact-form"><label class="field"><span>Texto escrito por médico/interno</span><textarea name="text" rows="4" maxlength="4000" required>${escapeHtml(plan.text)}</textarea></label><label class="field"><span>Motivo de corrección</span><input name="changeReason" minlength="3" maxlength="500" required /></label><p class="form-error" hidden></p><button class="button button--secondary" type="submit">Guardar nueva versión</button></form></details></article>`).join("") : '<p class="missing">Sin plan registrado. Ronda no generará uno por su cuenta.</p>';

  const taskCards = tasks.length ? tasks.map((task) => {
    const isConsult = task.task_type === "CONSULTATION";
    const allTargets = isConsult ? consultationTransitionTargets(task.consultation?.paper_status) : taskTransitionTargets(task.status);
    const transitionTargets = isConsult ? allTargets : allTargets.filter((target) => target !== "COMPLETED");
    const canClose = !isConsult && ["PENDING", "IN_PROGRESS", "WAITING"].includes(task.status);
    const overdue = isTaskOverdue(task);
    return `<article class="management-card task-card" data-priority="${escapeHtml(task.priority)}" data-overdue="${overdue}">
      <div class="management-card__head"><div><strong>${escapeHtml(task.title)}</strong><span>${escapeHtml(task.problem_title || "Sin problema")} · ${escapeHtml(task.owner_name || "Sin asignación")} · Actualizada ${escapeHtml(relativeTime(task.updated_at))}</span></div><div class="task-badges"><span class="priority-badge" data-priority="${escapeHtml(task.priority)}">${escapeHtml(taskPriorityLabels[task.priority])}</span><span class="status-badge">${escapeHtml(taskStatusLabels[task.status])}</span>${overdue ? '<span class="risk-badge is-overdue">Vencida</span>' : ""}</div></div>
      <p>${task.description ? escapeHtml(task.description) : '<span class="missing">Contexto sin registrar</span>'}</p>
      <dl class="task-facts"><div><dt>Responsable</dt><dd>${escapeHtml(task.owner_name || "Sin asignación")}</dd></div><div><dt>Fecha límite</dt><dd>${task.due_at ? escapeHtml(formatDateTime(task.due_at)) : "Sin registrar"}</dd></div></dl>
      ${task.closure_note ? `<p class="closure-note"><strong>Nota de cierre:</strong> ${escapeHtml(task.closure_note)}</p>` : ""}
      ${task.dependencies?.length ? `<p class="dependency-note">Depende de: ${task.dependencies.map((dep) => `${escapeHtml(dep.depends_on_title)} (${escapeHtml(taskStatusLabels[dep.depends_on_status])})`).join(", ")}</p>` : ""}
      ${isConsult ? renderConsultationDetails(task) : ""}
      <details><summary>Editar tarea</summary><form data-task-edit="${escapeHtml(task.id)}" data-version="${task.version}" class="compact-form"><div class="form-grid"><label class="field"><span>Responsable</span><select name="ownerUserId">${ownerOptions(task.owner_user_id)}</select></label><label class="field"><span>Prioridad</span><select name="priority">${Object.entries(taskPriorityLabels).map(([value, label]) => `<option value="${value}" ${task.priority === value ? "selected" : ""}>${label}</option>`).join("")}</select></label><label class="field field--wide"><span>Motivo de prioridad alta/crítica</span><input name="priorityReason" maxlength="500" value="${escapeHtml(task.priority_reason || "")}" /></label><label class="field"><span>Fecha límite</span><input name="dueAt" type="datetime-local" value="${escapeHtml((task.due_at || "").slice(0, 16))}" /></label><label class="field field--wide"><span>Motivo de edición</span><input name="changeReason" minlength="3" maxlength="500" required /></label></div><p class="form-error" hidden></p><button class="button button--secondary" type="submit">Guardar tarea</button></form></details>
      ${canClose ? `<form data-task-close="${escapeHtml(task.id)}" data-version="${task.version}" class="task-close-form"><label class="field"><span>Nota de cierre <em>Opcional</em></span><input name="closureNote" maxlength="2000" placeholder="Dato útil para la trazabilidad" /></label><p class="form-error" hidden></p><button class="button button--primary" type="submit">Cerrar tarea</button></form>` : ""}
      ${transitionTargets.length ? `<form ${isConsult ? "data-consultation-transition" : "data-task-transition"}="${escapeHtml(task.id)}" data-version="${isConsult ? task.consultation.version : task.version}" data-task-version="${task.version}" class="task-transition-form"><label class="field"><span>Siguiente estado</span><select name="targetStatus">${transitionTargets.map((value) => `<option value="${value}">${escapeHtml(isConsult ? consultationStatusLabels[value] : taskStatusLabels[value])}</option>`).join("")}</select></label><label class="field"><span>Motivo</span><input name="reason" minlength="3" maxlength="500" required /></label>${isConsult ? '<label class="field field--wide"><span>Síntesis de respuesta, cuando exista</span><textarea name="responseSummary" rows="2" maxlength="3000"></textarea></label><label class="field field--wide"><span>Nota de cierre, si corresponde</span><textarea name="closureNote" rows="2" maxlength="2000"></textarea></label>' : ''}<p class="form-error field--wide" hidden></p><button class="button button--secondary" type="submit">Registrar estado</button></form>` : ""}
    </article>`;
  }).join("") : '<p class="missing">Sin tareas registradas. Un plan no se convierte automáticamente en pendiente.</p>';

  return `<section class="workspace-panel management-section"><div class="panel-heading"><div><p class="eyebrow">Razonamiento humano</p><h3>Problemas clínicos</h3></div><span class="metric-pill">${problems.length}</span></div><form id="problem-create-form" class="management-create-form"><div class="form-grid"><label class="field"><span>Nombre del problema</span><input name="title" minlength="2" maxlength="160" required /></label><label class="field"><span>Tipo</span><select name="problemType">${Object.entries(problemTypeLabels).map(([value, label]) => `<option value="${value}">${label}</option>`).join("")}</select></label><label class="field field--wide"><span>Resumen actual escrito por usuario</span><textarea name="currentSummary" rows="3" maxlength="2000"></textarea></label></div><p class="form-error" hidden></p><button class="button button--primary" type="submit">Agregar problema en evaluación</button></form><div class="management-list">${problemCards}</div></section>
  <section class="workspace-panel management-section"><div class="panel-heading"><div><p class="eyebrow">Metas observables</p><h3>Objetivos diarios</h3></div><span class="metric-pill">${objectives.length}</span></div><form id="objective-create-form" class="management-create-form"><div class="form-grid"><label class="field"><span>Problema vinculado</span><select name="problemId" required><option value="">Seleccionar</option>${renderSelectOptions(problems, "")}</select></label><label class="field field--wide"><span>Objetivo</span><textarea name="formulation" rows="2" minlength="3" maxlength="500" required></textarea></label><label class="field field--wide"><span>Criterio observable</span><textarea name="observableCriteria" rows="2" maxlength="1000"></textarea></label></div><p class="form-error" hidden></p><button class="button button--primary" type="submit" ${problems.length ? "" : "disabled"}>Registrar objetivo</button></form><div class="management-list">${objectiveCards}</div></section>
  <section class="workspace-panel management-section human-plan-section"><div class="panel-heading"><div><p class="eyebrow">Registro clínico</p><h3>Plan</h3></div><span class="human-label">ESCRITO POR EL PROFESIONAL</span></div><p class="form-help">Ronda no modifica este texto ni lo confunde con una sugerencia.</p><form id="plan-create-form" class="management-create-form"><div class="form-grid"><label class="field"><span>Problema</span><select name="problemId">${problemOptions()}</select></label><label class="field"><span>Tipo de acción</span><select name="actionType"><option value="DIAGNOSTIC">Diagnóstico</option><option value="TREATMENT">Tratamiento</option><option value="MONITORING">Monitorización</option><option value="CONSULTATION">Interconsulta</option><option value="DISCHARGE">Alta</option><option value="PERIOPERATIVE">Perioperatorio</option><option value="OTHER">Otro</option></select></label><label class="field field--wide"><span>Plan</span><textarea name="text" rows="4" minlength="3" maxlength="4000" required></textarea></label><label class="field field--wide"><span>Condición</span><input name="conditionText" maxlength="1000" /></label></div><p class="form-error" hidden></p><button class="button button--primary" type="submit">Registrar plan</button></form><div class="management-list">${planCards}</div></section>
  <section class="workspace-panel management-section"><div class="panel-heading"><div><p class="eyebrow">Trabajo verificable</p><h3>Pendientes</h3></div><span class="metric-pill">${management.counts.openTasks} abiertas</span></div><form id="task-create-form" class="management-create-form"><div class="form-grid"><label class="field field--wide"><span>Acción</span><input name="title" minlength="3" maxlength="180" required /></label><label class="field"><span>Problema</span><select name="problemId">${problemOptions()}</select></label><label class="field"><span>Plan humano</span><select name="planEntryId">${planOptions()}</select></label><label class="field"><span>Responsable</span><select name="ownerUserId">${ownerOptions()}</select></label><label class="field"><span>Prioridad</span><select name="priority">${Object.entries(taskPriorityLabels).map(([value, label]) => `<option value="${value}">${label}</option>`).join("")}</select></label><label class="field"><span>Motivo alta/crítica</span><input name="priorityReason" maxlength="500" /></label><label class="field"><span>Fecha límite</span><input name="dueAt" type="datetime-local" /></label><label class="field"><span>Depende de</span><select name="dependsOnTaskId">${taskOptions}</select></label><label class="field field--wide"><span>Contexto</span><textarea name="description" rows="2" maxlength="2000"></textarea></label></div><p class="form-error" hidden></p><button class="button button--primary" type="submit">Crear tarea en borrador</button></form>
  <details class="consultation-create"><summary>Crear interconsulta en papel</summary><form id="consultation-create-form" class="management-create-form"><div class="form-grid"><label class="field"><span>Especialidad</span><input name="specialty" minlength="2" maxlength="120" required /></label><label class="field"><span>Urgencia</span><select name="urgency"><option value="ROUTINE">Habitual</option><option value="URGENT">Urgente</option></select></label><label class="field"><span>Responsable de seguimiento</span><select name="ownerUserId">${ownerOptions()}</select></label><label class="field field--wide"><span>Pregunta clínica</span><textarea name="questionText" rows="3" minlength="3" maxlength="1000" required></textarea></label></div><p class="form-help">Ronda solo sigue el papel; no lo envía.</p><p class="form-error" hidden></p><button class="button button--secondary" type="submit">Crear seguimiento de interconsulta</button></form></details><div class="management-list">${taskCards}</div></section>
  `;
}

function componentOf(encounter, type) {
  return encounter?.components?.[type] || { data_state: "MISSING", content: {} };
}

function nestedValue(component, path, fallback = "") {
  let current = component?.content;
  for (const key of path) current = current?.[key];
  return current ?? fallback;
}

function structuredEntry(component, path) {
  const value = nestedValue(component, path, {});
  return typeof value === "object" && value !== null ? value : {};
}

function pathologyExamGuide(episode) {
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

function renderEncounterFields(encounter, devices, episode) {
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

function summarizeClinicalContent(content) {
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

function renderTrendSvg(trend) {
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

function renderVisitTrends(trends) {
  if (!trends?.length) return "";
  const cards = trends.map((trend) => {
    const latest = trend.points?.at(-1);
    return `<article class="visit-trend-card"><strong>${escapeHtml(trend.analyteName)}</strong>${renderTrendSvg(trend)}<small>${latest ? `${escapeHtml(latest.value)} ${escapeHtml(trend.unit || "")}${latest.delta == null ? "" : ` · Δ ${latest.delta > 0 ? "+" : ""}${escapeHtml(latest.delta.toFixed(2))}`}` : "Sin registrar"}</small></article>`;
  }).join("");
  return `<details class="visit-trends-disclosure"><summary><span>Curvas de tendencia</span><small>${trends.length} ${trends.length === 1 ? "examen" : "exámenes"} · desplegar</small></summary><div class="visit-trend-grid">${cards}</div><p>Las curvas muestran cambio numérico; no infieren mejoría ni deterioro.</p></details>`;
}

// Hoja de indicaciones. El orden es fijo y es el punto: quien la llena no decide dónde va
// cada cosa, la busca siempre en el mismo lugar. Una sección vacía no se muestra al leer.
function renderIndicationSheet(indications) {
  const sections = indications?.sections || [];
  if (!sections.length) return "";
  const written = new Map((indications.entries || []).map((entry) => [entry.section_code, entry]));
  const rows = sections.map((section) => {
    const entry = written.get(section.code);
    return `<label class="indication-row${entry ? " is-written" : ""}" data-indication-row="${escapeHtml(section.code)}">
      <span class="indication-row__label">${escapeHtml(section.label)}</span>
      <textarea name="indication__${escapeHtml(section.code)}" rows="1" maxlength="2000" placeholder="${escapeHtml(section.hint)}" data-indication-section="${escapeHtml(section.code)}" data-version="${entry?.version || 0}">${escapeHtml(entry?.text || "")}</textarea>
    </label>`;
  }).join("");
  // Puente entre la indicación y el curso antimicrobiano. Ronda no crea el curso sola:
  // contar días necesita una fecha de inicio, y esa fecha no se puede deducir de un texto.
  // Lo que sí puede es dejar de pedir que se escriba dos veces el nombre del fármaco.
  const antibiotico = written.get("ANTIBIOTICS")?.text;
  const cursos = (state.activeComposition?.antimicrobialCourses || []).filter((item) => item.status === "ACTIVE");
  const puente = antibiotico && !cursos.length
    ? `<div class="indication-bridge">
        <p><strong>Antibiótico indicado sin curso registrado.</strong> Ronda no puede contar los días hasta saber cuándo empezó. Esa fecha no se deduce del texto.</p>
        <form id="antimicrobial-bridge-form" class="compact-form">
          <label class="field"><span>Fármaco</span><input name="agentName" maxlength="160" value="${escapeHtml(antibiotico.slice(0, 160))}" required /></label>
          <label class="field"><span>Inicio confirmado</span><input name="startedAt" type="datetime-local" required /></label>
          <p class="form-error" role="alert" hidden></p>
          <button class="button button--secondary" type="submit">Registrar curso y contar días</button>
        </form>
      </div>`
    : "";
  return `<section class="workspace-panel indication-panel"><div class="panel-heading"><div><p class="eyebrow">Indicaciones</p><h3>Hoja de indicaciones del día</h3></div><span class="metric-pill">${cuenta(indications.writtenCount || 0, "sección escrita", "secciones escritas")}</span></div>
    <p class="form-help">Se guarda sección por sección al salir del campo. Lo que dejes vacío no se indica y no aparece en la visita ni en la hoja impresa. Ronda no copia la hoja del día anterior.</p>
    <form id="indication-form" class="indication-form" data-no-draft-capture>${rows}<p class="form-error" hidden></p></form>
    ${puente}
  </section>`;
}

// Lo mismo en modo lectura: solo lo escrito, en el orden fijo.
function renderIndicationsForVisit(indications) {
  const entries = indications?.entries || [];
  if (!entries.length) return '<div class="visit-indications"><h4>Indicaciones</h4><p class="visit-none">Sin indicaciones escritas.</p></div>';
  return `<div class="visit-indications"><h4>Indicaciones</h4><ul>${entries.map((entry) => `<li><span class="visit-indications__label">${escapeHtml(entry.sectionLabel)}</span><span>${escapeHtml(entry.text)}</span></li>`).join("")}</ul></div>`;
}

// Cálculos pareados de líquido. Ronda divide o resta dos valores que registró el usuario y
// muestra el número junto a sus dos orígenes con su fecha; el umbral se cita como
// referencia de la guía, nunca como conclusión. Quien interpreta es el médico tratante.
function renderFluidCalculations(items) {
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

function formatSampleMoment(value) {
  const text = String(value || "").trim();
  if (!text) return "Sin fecha";
  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return text;
  const fecha = parsed.toLocaleDateString("es-CL", { day: "2-digit", month: "2-digit", year: "numeric" });
  return text.includes("T") ? `${fecha} ${parsed.toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })}` : fecha;
}

function todayInputValue() {
  const today = new Date();
  const local = new Date(today.getTime() - today.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function sampleDatetimeFromForm(data) {
  const date = data.get("sampleDate");
  const time = data.get("sampleTime");
  if (!date) return null;
  const original = data.get('originalSampleDatetime');
  if (original && original.slice(0, 10) === date && (original.includes('T') ? original.slice(11, 16) : '') === (time || '')) return original;
  return time ? `${date}T${time}` : date;
}

function renderLabSampleFields(value, defaultToday = false) {
  const original = value || '';
  const date = original.slice(0, 10) || (defaultToday ? todayInputValue() : '');
  const time = original.includes('T') ? original.slice(11, 16) : '';
  return `<label class="field"><span>Fecha de muestra</span><input name="sampleDate" type="date" value="${escapeHtml(date)}" /></label><label class="field"><span>Hora de muestra · opcional</span><input name="sampleTime" type="time" value="${escapeHtml(time)}" /></label><input name="originalSampleDatetime" type="hidden" value="${escapeHtml(original)}" />`;
}

function panelPayload(form, draft) {
  const data = new FormData(form);
  return {
    expectedVersion: Number(form.dataset.version),
    sampleDatetime: sampleDatetimeFromForm(data),
    entries: draft.entries.map((entry, index) => ({
      ...entry,
      valueNumeric: data.get(`panelNumeric__${index}`) || null,
      valueText: data.get(`panelText__${index}`) || null,
      unit: data.get(`panelUnit__${index}`) || null,
      referenceRangeFromSource: data.get(`panelRange__${index}`) || null,
    })),
  };
}

function renderClinicalWorkspace(episode, clinical) {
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

function encounterComponentsFromForm(form) {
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

let patientWriteCount = 0;
function setPatientWriteBusy(busy) {
  patientWriteCount = Math.max(0, patientWriteCount + (busy ? 1 : -1));
  elements.patientDialogContent.inert = patientWriteCount > 0;
  elements.patientDialogContent.setAttribute('aria-busy', String(patientWriteCount > 0));
}

async function clinicalMutation(form, path, method, payload, successMessage) {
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

function bindClinicalHandlers(episode, clinical) {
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

const evolutionStatusLabels = {
  DRAFT: "Borrador editable",
  REGISTERED_INTERNAL: "Registrado internamente en Ronda",
  COPIED: "Copiado · no registrado oficialmente",
  CORRECTED: "Corregido",
};
const imagingStatusLabels = { AVAILABLE: "Disponible", REVIEWED: "Revisada", INCORPORATED: "Incorporada a decisión" };
const imagingWorkflowStatusLabels = { PENDING: "Pendiente", PERFORMED: "Realizado", RESULT_AVAILABLE: "Resultado disponible" };
const evolutionFormatLabels = { BRIEF: "Breve", VISIT: "Visita", COMPLETE: "Completo" };
const antimicrobialStatusLabels = { ACTIVE: "Activo", COMPLETED: "Completado", CANCELLED: "Cancelado" };
const treatmentKindLabels = {
  NOT_RECORDED: "Sin clasificar", MEDICATION: "Farmacológico", NON_PHARMACOLOGICAL: "No farmacológico",
};
const treatmentCategoryDefinitions = {
  NOT_RECORDED: ["NOT_RECORDED", "Sin categoría específica"],
  ANALGESIA: ["MEDICATION", "Analgesia"],
  ANTITHROMBOTIC: ["MEDICATION", "Antitrombótico"],
  CARDIOVASCULAR: ["MEDICATION", "Cardiovascular"],
  ENDOCRINE_METABOLIC: ["MEDICATION", "Endocrino o metabólico"],
  GASTROINTESTINAL: ["MEDICATION", "Gastrointestinal"],
  RESPIRATORY_MEDICATION: ["MEDICATION", "Medicamento respiratorio"],
  FLUID_ELECTROLYTE: ["MEDICATION", "Fluidos o electrolitos"],
  OTHER_MEDICATION: ["MEDICATION", "Otro farmacológico"],
  NUTRITION: ["NON_PHARMACOLOGICAL", "Nutrición"],
  MOBILIZATION_REHABILITATION: ["NON_PHARMACOLOGICAL", "Movilización o rehabilitación"],
  RESPIRATORY_SUPPORT: ["NON_PHARMACOLOGICAL", "Soporte respiratorio"],
  DEVICE_DRAIN_CARE: ["NON_PHARMACOLOGICAL", "Cuidado de dispositivos o drenajes"],
  WOUND_CARE: ["NON_PHARMACOLOGICAL", "Cuidado de heridas"],
  RENAL_REPLACEMENT: ["NON_PHARMACOLOGICAL", "Reemplazo renal"],
  MONITORING: ["NON_PHARMACOLOGICAL", "Monitorización"],
  OTHER_NON_PHARMACOLOGICAL: ["NON_PHARMACOLOGICAL", "Otro no farmacológico"],
};
const treatmentEffectiveStatusLabels = {
  ACTIVE: "Activo", TEMPORARILY_PAUSED: "Suspendido temporalmente",
  COMPLETED: "Completado", CANCELLED: "Cancelado",
};
const reconciliationDecisionLabels = {
  PENDING_REVIEW: "Pendiente de conciliar", CONTINUED: "Continuado durante hospitalización",
  TEMPORARILY_HELD: "Suspendido temporalmente", STOPPED: "Suspendido",
  SUBSTITUTED: "Sustituido",
};
const perioperativeStatusLabels = {
  PLANNED: "Planificada", READY: "Preparada según registro", POSTPONED: "Postergada",
  COMPLETED: "Realizada", CANCELLED: "Cancelada", CLOSED: "Seguimiento cerrado",
};
const perioperativeUrgencyLabels = {
  NOT_RECORDED: "Urgencia sin registrar", ELECTIVE: "Electiva", EXPEDITED: "Acelerada",
  URGENT: "Urgente", IMMEDIATE: "Inmediata",
};
const perioperativeReportedStatusLabels = {
  "": "Sin registrar", PENDING: "Pendiente", REPORTED_COMPLETE: "Informado como completado",
  NOT_APPLICABLE: "No aplica",
};
const perioperativeStatusTransitions = {
  PLANNED: ["READY", "POSTPONED", "COMPLETED", "CANCELLED"],
  READY: ["PLANNED", "POSTPONED", "COMPLETED", "CANCELLED"],
  POSTPONED: ["PLANNED", "CANCELLED"], COMPLETED: ["CLOSED"], CANCELLED: [], CLOSED: [],
};

function presentOrMissing(value, emptyText = "Sin registrar") {
  return value === null || value === undefined || value === ""
    ? `<span class="missing">${escapeHtml(emptyText)}</span>`
    : escapeHtml(value);
}

function renderVisitList(items, formatter, emptyText = "Sin registrar", showMissing = true) {
  if (!items?.length) return showMissing ? `<p class="missing">${escapeHtml(emptyText)}</p>` : "";
  return `<ul class="visit-fact-list">${items.map((item) => `<li>${formatter(item)}</li>`).join("")}</ul>`;
}

function renderVisitImagingResults(items) {
  if (!items?.length) return "";
  return `<div class="visit-imaging-list">${items.map((item) => {
    const result = item.human_summary || item.report_text;
    const moment = item.study_datetime ? formatDateTime(item.study_datetime) : "Fecha sin registrar";
    const status = imagingWorkflowStatusLabels[item.workflow_status] || item.workflow_status;
    return `<article class="visit-imaging-result" data-relevant="${Boolean(item.relevant_finding)}"><header><strong>${escapeHtml(item.study_type)}</strong><span>${escapeHtml(moment)} · ${escapeHtml(status)}</span></header><p>${result ? escapeHtml(result) : '<span class="missing">Resultado sin registrar</span>'}</p>${item.relevant_finding ? '<small>Hallazgo relevante marcado por el profesional</small>' : ""}</article>`;
  }).join("")}</div>`;
}

function renderVisitPerioperative(items) {
  if (!items?.length) return "";
  return `<article class="visit-perioperative"><strong>Situación perioperatoria</strong><div class="visit-perioperative-list">${items.map((item) => {
    const procedure = item.actual_procedure || item.planned_procedure;
    const timing = item.performed_at
      ? `${formatDateTime(item.performed_at)}${item.postoperative_day == null ? "" : ` · día posoperatorio ${item.postoperative_day}`}`
      : (item.scheduled_at ? `Programada ${formatDateTime(item.scheduled_at)}` : "Fecha sin registrar");
    return `<section><header><b>${escapeHtml(procedure)}</b><span>${escapeHtml(perioperativeStatusLabels[item.status] || item.status)}</span></header><p>${escapeHtml(timing)} · ${escapeHtml(perioperativeUrgencyLabels[item.urgency] || item.urgency)}</p>${item.surgical_site ? `<p><strong>Sitio/lateralidad:</strong> ${escapeHtml(item.surgical_site)}</p>` : ""}${item.readiness_blockers ? `<p><strong>Bloqueos:</strong> ${escapeHtml(item.readiness_blockers)}</p>` : ""}${item.next_milestone ? `<p><strong>Próximo hito:</strong> ${escapeHtml(item.next_milestone)}</p>` : ""}</section>`;
  }).join("")}</div></article>`;
}

function renderVisitTrajectory(items) {
  if (!items?.length) return "";
  return `<section class="visit-trajectory"><h4>Trayectoria desde el ingreso</h4><ol>${items.map((item, index) => {
    const subjective = item.subjective ? `<p>${escapeHtml(item.subjective)}</p>` : "";
    const physical = item.physicalExam?.length ? `<p><strong>Examen:</strong> ${escapeHtml(item.physicalExam.join(" · "))}</p>` : "";
    const empty = !subjective && !physical ? '<p class="missing">Encuentro confirmado sin relato breve registrado.</p>' : "";
    const currentLabel = index === items.length - 1 ? '<span class="visit-trajectory__current">Más reciente</span>' : "";
    return `<li><article><header><div><time>${escapeHtml(formatDateTime(item.periodStart))}</time><strong>${escapeHtml(encounterTypeLabels[item.type] || item.type)}</strong></div>${currentLabel}</header>${subjective}${physical}${empty}</article></li>`;
  }).join("")}</ol><small>Orden cronológico; Ronda no interpreta mejoría ni deterioro.</small></section>`;
}

function renderVisitLaboratory(items) {
  if (!items?.length) return "";
  const sorted = [...items].sort((left, right) => {
    const leftOrder = visitLaboratoryGroupOrder.get(left.category) ?? visitLaboratoryGroupOrder.get("OTHER");
    const rightOrder = visitLaboratoryGroupOrder.get(right.category) ?? visitLaboratoryGroupOrder.get("OTHER");
    return leftOrder - rightOrder || String(left.analyte_name).localeCompare(String(right.analyte_name), "es");
  });
  const grouped = visitLaboratoryGroups.map(([category, label]) => {
    const groupItems = sorted.filter((item) => (visitLaboratoryGroupOrder.has(item.category) ? item.category : "OTHER") === category);
    if (!groupItems.length) return "";
    return `<section class="visit-lab-group" aria-label="${escapeHtml(label)}"><h5>${escapeHtml(label)}</h5><div class="visit-lab-list">${groupItems.map((item) => {
    const value = item.value_numeric ?? item.value_text;
    const displayedValue = value == null || value === "" ? '<span class="missing">Sin registrar</span>' : `<b>${escapeHtml(value)}</b>`;
    const unit = item.unit ? `<small>${escapeHtml(item.unit)}</small>` : '<small class="missing">Unidad sin registrar</small>';
    return `<div class="visit-lab-result"><strong>${escapeHtml(item.analyte_name)}</strong><span>${displayedValue}${unit}</span></div>`;
    }).join("")}</div></section>`;
  }).join("");
  return `<div class="visit-lab-groups">${grouped}</div>`;
}

function renderAdmissionProfileForVisit(episode) {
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

function renderVisitObjective(item) {
  const stateLabel = item.state === "PROPOSED" ? "" : ` · ${escapeHtml(objectiveStateLabels[item.state] || item.state)}`;
  return `Objetivo: ${escapeHtml(item.formulation)}${stateLabel}`;
}

function renderVisitCurrentTreatment(treatments, courses) {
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

function renderVisitTasks(items) {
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

function renderVisitSoap(drafts) {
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

function renderVisitEssentialMissing({ episode, one, two, current, action, drafts }) {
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

function renderSourceTrace(sentence) {
  const refs = sentence.sourceRefs || [];
  return `<details class="source-trace"><summary>${escapeHtml(sentence.text)}</summary><p>Origen confirmado</p><ul>${refs.map((ref) => `<li>${escapeHtml(ref.entityType)} · ${escapeHtml(ref.id)} · v${escapeHtml(ref.version)}</li>`).join("")}</ul></details>`;
}

function renderEvolutionCard(draft) {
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

function perioperativeReportedStatusOptions(current) {
  return Object.entries(perioperativeReportedStatusLabels).map(([value, label]) => `<option value="${value}" ${String(current || "") === value ? "selected" : ""}>${escapeHtml(label)}</option>`).join("");
}

function perioperativeStatusOptions(current) {
  const available = new Set([current, ...(perioperativeStatusTransitions[current] || [])]);
  return Object.entries(perioperativeStatusLabels).filter(([value]) => available.has(value)).map(([value, label]) => `<option value="${value}" ${current === value ? "selected" : ""}>${escapeHtml(label)}</option>`).join("");
}

function perioperativeUrgencyOptions(current) {
  return Object.entries(perioperativeUrgencyLabels).map(([value, label]) => `<option value="${value}" ${current === value ? "selected" : ""}>${escapeHtml(label)}</option>`).join("");
}

function treatmentKindOptions(current, requireChoice = false) {
  const options = Object.entries(treatmentKindLabels)
    .filter(([value]) => !requireChoice || value !== "NOT_RECORDED")
    .map(([value, label]) => `<option value="${value}" ${current === value ? "selected" : ""}>${escapeHtml(label)}</option>`)
    .join("");
  return `${requireChoice ? '<option value="" selected disabled>Seleccionar tipo</option>' : ""}${options}`;
}

function treatmentCategoryOptions(kind, current = "NOT_RECORDED") {
  const entries = Object.entries(treatmentCategoryDefinitions).filter(([code, [allowedKind]]) => (
    code === "NOT_RECORDED" || allowedKind === kind
  ));
  return entries.map(([code, [, label]]) => `<option value="${code}" ${current === code ? "selected" : ""}>${escapeHtml(label)}</option>`).join("");
}

function reconciliationDecisionOptions(current) {
  return Object.entries(reconciliationDecisionLabels).map(([value, label]) => `<option value="${value}" ${current === value ? "selected" : ""}>${escapeHtml(label)}</option>`).join("");
}

function linkedTreatmentOptions(treatments, current) {
  return `<option value="">Sin vincular</option>${(treatments || []).filter((item) => item.treatment_kind !== "NON_PHARMACOLOGICAL").map((item) => `<option value="${escapeHtml(item.id)}" ${current === item.id ? "selected" : ""}>${escapeHtml(item.name)} · ${escapeHtml(treatmentEffectiveStatusLabels[item.effective_status] || item.status)}</option>`).join("")}`;
}

function renderHospitalTreatmentCard(item) {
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

function renderMedicationReconciliationCard(item, treatments) {
  const homeDetails = [item.home_dose, item.home_route, item.home_frequency].filter(Boolean).map(escapeHtml).join(" · ");
  const reason = item.decision_reason ? `<p><strong>Motivo:</strong> ${escapeHtml(item.decision_reason)}</p>` : "";
  const linked = item.linked_treatment_name ? `<p><strong>Tratamiento hospitalario vinculado:</strong> ${escapeHtml(item.linked_treatment_name)}</p>` : '<p class="missing">Sin tratamiento hospitalario vinculado.</p>';
  return `<article class="reconciliation-card"><header><div><strong>${escapeHtml(item.medication_name)}</strong><span>${homeDetails || "Dosis, vía y frecuencia sin registrar"} · v${item.version}</span></div><span class="status-badge">${escapeHtml(reconciliationDecisionLabels[item.decision] || item.decision)}</span></header>${reason}${linked}<details><summary>Editar conciliación</summary><form data-reconciliation-update="${escapeHtml(item.id)}" data-version="${item.version}" class="compact-form"><label class="field field--wide"><span>Medicamento habitual</span><input name="medicationName" minlength="1" maxlength="200" value="${escapeHtml(item.medication_name)}" required /></label><label class="field"><span>Dosis habitual</span><input name="homeDose" maxlength="120" value="${escapeHtml(item.home_dose || "")}" /></label><label class="field"><span>Vía habitual</span><input name="homeRoute" maxlength="80" value="${escapeHtml(item.home_route || "")}" /></label><label class="field"><span>Frecuencia habitual</span><input name="homeFrequency" maxlength="120" value="${escapeHtml(item.home_frequency || "")}" /></label><label class="field"><span>Decisión</span><select name="decision">${reconciliationDecisionOptions(item.decision)}</select></label><label class="field"><span>Tratamiento vinculado <small>Opcional</small></span><select name="linkedTreatmentId">${linkedTreatmentOptions(treatments, item.linked_treatment_id)}</select></label><label class="field field--wide"><span>Motivo <small>Obligatorio si se suspende, retiene o sustituye</small></span><textarea name="decisionReason" maxlength="1000">${escapeHtml(item.decision_reason || "")}</textarea></label><label class="field field--wide"><span>Nota de cambio <small>Opcional</small></span><input name="changeReason" minlength="3" maxlength="500" /></label><p class="form-error" role="alert" hidden></p><div class="form-actions"><button class="button button--secondary" type="submit">Guardar conciliación</button><button class="text-button" data-reconciliation-history="${escapeHtml(item.id)}" type="button">Ver historial</button></div></form><div data-reconciliation-history-output="${escapeHtml(item.id)}" hidden></div></details></article>`;
}

function renderPerioperativeWorkspace(episode, perioperative) {
  const items = perioperative?.items || [];
  // Un procedimiento se lee en una línea: qué se hizo, cuándo y en qué día posoperatorio.
  // Los hallazgos y los eventos van debajo porque son texto clínico. Todo lo demás
  // —indicación, sitio, fecha programada, destino, bloqueos, próximo hito— es coordinación
  // previa, y la coordinación son pendientes: tienen responsable y fecha, y el centro de
  // pendientes ya sabe mostrarlos. Aquí quedan plegados, no borrados.
  const cards = items.map((item) => `<article class="perioperative-card" data-status="${escapeHtml(item.status)}">
    <header>
      <div>
        <strong>${escapeHtml(item.actual_procedure || item.planned_procedure)}</strong>
        <span>${escapeHtml(perioperativeStatusLabels[item.status] || item.status)} · ${item.performed_at ? escapeHtml(formatDateTime(item.performed_at)) : "fecha sin registrar"}${item.postoperative_day == null ? "" : ` · día ${escapeHtml(item.postoperative_day)} posoperatorio`}</span>
      </div>
      <span class="status-badge">${escapeHtml(perioperativeUrgencyLabels[item.urgency] || item.urgency)}</span>
    </header>
    <div class="procedure-narrative">
      <div><span>Hallazgos operatorios</span><p>${presentOrMissing(item.operative_findings)}</p></div>
      <div><span>Eventos o complicaciones informadas</span><p>${presentOrMissing(item.intraoperative_events)}</p></div>
    </div>
    <details class="procedure-secondary"><summary>Coordinación previa</summary>
      <p class="form-help">Lo que hay que conseguir antes de operar se sigue como pendiente, con responsable y fecha. Esto es solo el registro de lo acordado.</p>
      <div class="perioperative-core-grid">
        <div><span>Procedimiento planificado</span><strong>${presentOrMissing(item.planned_procedure)}</strong></div>
        <div><span>Indicación</span><strong>${presentOrMissing(item.indication)}</strong></div>
        <div><span>Sitio o lateralidad</span><strong>${presentOrMissing(item.surgical_site)}</strong></div>
        <div><span>Fecha programada</span><strong>${item.scheduled_at ? escapeHtml(formatDateTime(item.scheduled_at)) : '<span class="missing">Sin registrar</span>'}</strong></div>
        <div><span>Destino posoperatorio</span><strong>${presentOrMissing(item.postoperative_destination)}</strong></div>
        <div><span>Bloqueos actuales</span><strong>${presentOrMissing(item.readiness_blockers)}</strong></div>
        <div><span>Próximo hito</span><strong>${presentOrMissing(item.next_milestone)}</strong></div>
      </div>
    </details>
    <details class="perioperative-edit"><summary>Actualizar este proceso perioperatorio</summary>
      <form data-perioperative-update="${escapeHtml(item.id)}" data-version="${item.version}" class="perioperative-form">
        <details class="clinical-form-group" open><summary><span>1 · Procedimiento y hallazgos</span><small>Lo que se registra el día de la cirugía y en la visita siguiente</small></summary><div class="clinical-form-group__body form-grid">
          <label class="field field--wide"><span>Procedimiento planificado</span><input name="plannedProcedure" minlength="1" maxlength="500" value="${escapeHtml(item.planned_procedure)}" required /></label>
          <label class="field field--wide"><span>Procedimiento realizado</span><input name="actualProcedure" maxlength="1000" value="${escapeHtml(item.actual_procedure || "")}" /></label>
          <label class="field"><span>Estado</span><select name="status">${perioperativeStatusOptions(item.status)}</select></label>
          <label class="field"><span>Urgencia</span><select name="urgency">${perioperativeUrgencyOptions(item.urgency)}</select></label>
          <label class="field"><span>Inicio de operación</span><input name="performedAt" type="datetime-local" value="${escapeHtml(String(item.performed_at || "").slice(0, 16))}" /></label>
          <label class="field"><span>Término de operación</span><input name="endedAt" type="datetime-local" value="${escapeHtml(String(item.ended_at || "").slice(0, 16))}" /></label>
          <label class="field field--wide"><span>Hallazgos operatorios</span><textarea name="operativeFindings" rows="4" maxlength="12000">${escapeHtml(item.operative_findings || "")}</textarea></label>
          <label class="field field--wide"><span>Eventos o complicaciones intraoperatorias informadas</span><textarea name="intraoperativeEvents" rows="3" maxlength="8000">${escapeHtml(item.intraoperative_events || "")}</textarea></label>
        </div></details>
        <details class="clinical-form-group"><summary><span>2 · Coordinación y posoperatorio</span><small>Indicación, programación y continuidad inmediata</small></summary><div class="clinical-form-group__body form-grid">
          <label class="field field--wide"><span>Indicación escrita por el profesional</span><textarea name="indication" rows="2" maxlength="4000">${escapeHtml(item.indication || "")}</textarea></label>
          <label class="field"><span>Sitio o lateralidad</span><input name="surgicalSite" maxlength="500" value="${escapeHtml(item.surgical_site || "")}" /></label>
          <label class="field"><span>Fecha y hora programada</span><input name="scheduledAt" type="datetime-local" value="${escapeHtml(String(item.scheduled_at || "").slice(0, 16))}" /></label>
          <label class="field field--wide"><span>Bloqueos o pendientes para avanzar</span><textarea name="readinessBlockers" rows="2" maxlength="4000">${escapeHtml(item.readiness_blockers || "")}</textarea></label>
          <label class="field field--wide"><span>Próximo hito</span><textarea name="nextMilestone" rows="2" maxlength="4000">${escapeHtml(item.next_milestone || "")}</textarea></label>
          <label class="field"><span>Pérdida sanguínea estimada · ml</span><input name="estimatedBloodLossMl" type="number" min="0" max="100000" step="1" value="${item.estimated_blood_loss_ml ?? ""}" /></label>
          <label class="field"><span>Destino posoperatorio</span><input name="postoperativeDestination" maxlength="1000" value="${escapeHtml(item.postoperative_destination || "")}" /></label>
          <label class="field field--wide"><span>Muestras registradas</span><textarea name="specimens" rows="2" maxlength="4000">${escapeHtml(item.specimens || "")}</textarea></label>
          <label class="field field--wide"><span>Drenajes registrados</span><textarea name="drains" rows="2" maxlength="4000">${escapeHtml(item.drains || "")}</textarea></label>
          <label class="field field--wide"><span>Indicaciones posoperatorias escritas por el profesional</span><textarea name="postoperativeInstructions" rows="4" maxlength="12000">${escapeHtml(item.postoperative_instructions || "")}</textarea></label>
          <label class="field field--wide"><span>Motivo si se cancela</span><textarea name="cancellationReason" rows="2" maxlength="4000">${escapeHtml(item.cancellation_reason || "")}</textarea></label>
        </div></details>
        <details class="clinical-form-group"><summary><span>3 · Preparación preoperatoria</span><small>Divulgación secundaria; estados informados, no autorizaciones de Ronda</small></summary><div class="clinical-form-group__body form-grid perioperative-readiness-grid">
          <label class="field"><span>Evaluación anestésica informada</span><select name="anesthesiaAssessmentStatus">${perioperativeReportedStatusOptions(item.anesthesia_assessment_status)}</select></label>
          <label class="field"><span>Consentimiento informado por el profesional</span><select name="consentStatus">${perioperativeReportedStatusOptions(item.consent_status)}</select></label>
          <label class="field"><span>Lista institucional informada</span><select name="safetyChecklistStatus">${perioperativeReportedStatusOptions(item.safety_checklist_status)}</select></label>
          <label class="field field--wide"><span>Observaciones anestésicas registradas</span><textarea name="anesthesiaNotes" rows="2" maxlength="4000">${escapeHtml(item.anesthesia_notes || "")}</textarea></label>
          <label class="field field--wide"><span>Plan de ayuno</span><textarea name="fastingPlan" rows="2" maxlength="4000">${escapeHtml(item.fasting_plan || "")}</textarea></label>
          <label class="field field--wide"><span>Manejo antitrombótico perioperatorio</span><textarea name="antithromboticPlan" rows="2" maxlength="4000">${escapeHtml(item.antithrombotic_plan || "")}</textarea></label>
          <label class="field field--wide"><span>Plan de profilaxis antimicrobiana</span><textarea name="antimicrobialProphylaxisPlan" rows="2" maxlength="4000">${escapeHtml(item.antimicrobial_prophylaxis_plan || "")}</textarea></label>
          <label class="field field--wide"><span>Plan de prevención de TEV</span><textarea name="vteProphylaxisPlan" rows="2" maxlength="4000">${escapeHtml(item.vte_prophylaxis_plan || "")}</textarea></label>
          <label class="field field--wide"><span>Preparación sanguínea prevista</span><textarea name="bloodPreparationPlan" rows="2" maxlength="4000">${escapeHtml(item.blood_preparation_plan || "")}</textarea></label>
          <label class="field field--wide"><span>Evaluación de riesgo: herramienta y resultado</span><textarea name="riskAssessment" rows="2" maxlength="4000">${escapeHtml(item.risk_assessment || "")}</textarea></label>
          <label class="field field--wide"><span>Riesgos críticos anticipados</span><textarea name="criticalRisks" rows="2" maxlength="4000">${escapeHtml(item.critical_risks || "")}</textarea></label>
        </div></details>
        <p class="form-error" role="alert" hidden></p><div class="form-actions"><button class="button button--primary" type="submit">Guardar actualización perioperatoria</button><button class="text-button" data-perioperative-history="${escapeHtml(item.id)}" type="button">Ver historial</button></div>
      </form><div data-perioperative-history-output="${escapeHtml(item.id)}" hidden></div>
    </details>
  </article>`).join("");
  return `<section class="workspace-panel perioperative-workspace"><div class="panel-heading"><div><h3>Procedimientos</h3></div><span class="metric-pill">${cuenta(items.length, "procedimiento", "procedimientos")}</span></div>
    <p class="composition-contract"><strong>Herramienta de gestión:</strong> No reemplaza consentimiento, evaluación anestésica, lista institucional ni registro operatorio. Los estados “informados” describen lo escrito por el profesional y no autorizan una cirugía.</p>
    <!-- Crear pide lo mínimo para que exista la línea: qué se planificó y con qué urgencia.
         Lo demás se agrega después, cuando se sabe. -->
    <details class="perioperative-create"><summary>Registrar una cirugía o procedimiento</summary><form id="perioperative-create-form" class="compact-form"><label class="field field--wide"><span>Procedimiento planificado</span><input name="plannedProcedure" minlength="1" maxlength="500" required /></label><label class="field"><span>Urgencia</span><select name="urgency">${perioperativeUrgencyOptions("NOT_RECORDED")}</select></label><label class="field"><span>Fecha y hora programada</span><input name="scheduledAt" type="datetime-local" /></label><details class="advanced-options"><summary>Indicación y sitio</summary><div class="form-grid"><label class="field field--wide"><span>Indicación</span><textarea name="indication" rows="2" maxlength="4000"></textarea></label><label class="field field--wide"><span>Sitio o lateralidad</span><input name="surgicalSite" maxlength="500" /></label></div></details><p class="form-error" role="alert" hidden></p><button class="button button--secondary" type="submit">Registrar procedimiento</button></form></details>
    <div class="perioperative-list">${cards || '<p class="missing">No hay procedimientos registrados para esta hospitalización.</p>'}</div>
  </section>`;
}

function perioperativeUpdatePayload(form) {
  const data = new FormData(form);
  const bloodLoss = data.get("estimatedBloodLossMl");
  return {
    expectedVersion: Number(form.dataset.version), plannedProcedure: data.get("plannedProcedure"),
    indication: data.get("indication") || null, status: data.get("status"), urgency: data.get("urgency"),
    surgicalSite: data.get("surgicalSite") || null, scheduledAt: data.get("scheduledAt") || null,
    readinessBlockers: data.get("readinessBlockers") || null, nextMilestone: data.get("nextMilestone") || null,
    anesthesiaAssessmentStatus: data.get("anesthesiaAssessmentStatus") || null,
    anesthesiaNotes: data.get("anesthesiaNotes") || null, consentStatus: data.get("consentStatus") || null,
    safetyChecklistStatus: data.get("safetyChecklistStatus") || null, fastingPlan: data.get("fastingPlan") || null,
    antithromboticPlan: data.get("antithromboticPlan") || null,
    antimicrobialProphylaxisPlan: data.get("antimicrobialProphylaxisPlan") || null,
    vteProphylaxisPlan: data.get("vteProphylaxisPlan") || null, bloodPreparationPlan: data.get("bloodPreparationPlan") || null,
    riskAssessment: data.get("riskAssessment") || null, criticalRisks: data.get("criticalRisks") || null,
    actualProcedure: data.get("actualProcedure") || null, performedAt: data.get("performedAt") || null,
    endedAt: data.get("endedAt") || null, operativeFindings: data.get("operativeFindings") || null,
    intraoperativeEvents: data.get("intraoperativeEvents") || null,
    estimatedBloodLossMl: bloodLoss === "" ? null : Number(bloodLoss), specimens: data.get("specimens") || null,
    drains: data.get("drains") || null, postoperativeDestination: data.get("postoperativeDestination") || null,
    postoperativeInstructions: data.get("postoperativeInstructions") || null,
    cancellationReason: data.get("cancellationReason") || null,
  };
}

function bindPerioperativeHandlers(episode) {
  const root = elements.patientDialogContent;
  root.querySelector("#perioperative-create-form")?.addEventListener("submit", async (event) => {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form);
    await compositionMutation(form, `/api/episodes/${encodeURIComponent(episode.id)}/perioperative`, "POST", {
      plannedProcedure: data.get("plannedProcedure"), indication: data.get("indication") || null,
      urgency: data.get("urgency"), surgicalSite: data.get("surgicalSite") || null,
      scheduledAt: data.get("scheduledAt") || null,
    }, "Proceso perioperatorio creado sin completar datos no informados.", "perioperative");
  });
  root.querySelectorAll("[data-perioperative-update]").forEach((form) => form.addEventListener("submit", async (event) => {
    event.preventDefault();
    await compositionMutation(form, `/api/perioperative/${encodeURIComponent(form.dataset.perioperativeUpdate)}`, "PATCH", perioperativeUpdatePayload(form), "Registro perioperatorio actualizado; la versión anterior permanece en el historial.", "perioperative");
  }));
  root.querySelectorAll("[data-perioperative-history]").forEach((button) => button.addEventListener("click", async () => {
    const output = root.querySelector(`[data-perioperative-history-output="${CSS.escape(button.dataset.perioperativeHistory)}"]`);
    if (!output.hidden) { output.hidden = true; return; }
    output.hidden = false; output.innerHTML = '<div class="loading-card">Cargando historial…</div>';
    try {
      const history = await api(`/api/perioperative/${encodeURIComponent(button.dataset.perioperativeHistory)}/history`);
      output.innerHTML = `<ol class="revision-list">${history.revisions.map((revision) => `<li><strong>v${revision.version} · ${escapeHtml(revisionKindLabels[revision.change_kind] || revision.change_kind)}</strong><span>${escapeHtml(revision.change_reason)} · ${escapeHtml(revision.changed_by_name)} · ${escapeHtml(formatDateTime(revision.created_at))}</span></li>`).join("")}</ol>`;
    } catch (error) { output.innerHTML = `<p class="form-error">${escapeHtml(error.message)}</p>`; }
  }));
}

function renderCompositionWorkspace(episode, composition, perioperative = state.activePerioperative) {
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

async function compositionMutation(form, path, method, payload, message, scope = "composition") {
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

function evolutionEditedTexts(form) {
  return Object.fromEntries(["S", "O", "A", "P"].map((key) => [key, form.elements[`soap__${key}`]?.value || ""]));
}

function sameEvolutionTexts(item, expectedTexts) {
  return ["S", "O", "A", "P"].every((key) => item?.content?.sections?.[key]?.editedText === expectedTexts[key]);
}

function bindEvolutionDraftProtection(form) {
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

async function saveEvolutionReview(form) {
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

async function saveEvolutionCorrection(form, button) {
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

function evolutionPlainText(draft) {
  const labels = { S: "S — Subjetivo", O: "O — Objetivo", A: "A — Análisis", P: "P — Plan" };
  return ["S", "O", "A", "P"].map((key) => `${labels[key]}\n${draft.content.sections[key].editedText || "[Sin registrar]"}`).join("\n\n");
}

function imagingFormPayload(form) {
  const data = new FormData(form);
  return {
    studyType: data.get("studyType") || null,
    studyDatetime: data.get("studyDatetime") || null,
    workflowStatus: data.get("workflowStatus"),
    resultText: data.get("resultText") || null,
    relevantFinding: data.get("relevantFinding") === "on",
  };
}

function bindImagingDraftAutosave(form, episode) {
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

function treatmentFormPayload(form) {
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

function bindTreatmentRefinementForm(form) {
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
const treatmentDraftBaselines = new WeakMap();
const pendingTreatmentForms = new WeakSet();
// Todo formulario de la ficha queda protegido. Se excluye el editor del SOAP porque ya
// tiene su propio borrador recuperable en el servidor y su comparación exacta de texto:
// restaurarlo aquí duplicaría esa protección en lugar de reforzarla.
const treatmentDraftSelector = 'form:not([data-evolution-draft]):not([data-no-draft-capture])';

function treatmentDraftFields(form) {
  return [...form.querySelectorAll('input[name], select[name], textarea[name]')].map((field) => ({
    name: field.name, type: field.type, value: field.value, checked: field.checked,
  }));
}

// La clave debe sobrevivir a un re-render sin confundir dos formularios distintos: el id o
// los data-* identifican los formularios de tarjeta, y la sección contenedora distingue a
// los formularios de creación, que son únicos dentro de su panel.
function treatmentDraftKey(form, index = 0) {
  if (form.id) return form.id;
  const data = Object.entries(form.dataset).map(([key, value]) => `${key}=${value}`).join('|');
  if (data) return data;
  return `${form.closest('section')?.className || ''}::${form.className}::${index}`;
}

function captureTreatmentDrafts(episodeId) {
  const root = elements.patientDialogContent;
  if (root.dataset.episodeId !== episodeId) return [];
  return [...root.querySelectorAll(treatmentDraftSelector)].flatMap((form, index) => {
    const baseline = treatmentDraftBaselines.get(form);
    const fields = treatmentDraftFields(form);
    return baseline && JSON.stringify(fields) !== JSON.stringify(baseline)
      ? [{ key: treatmentDraftKey(form, index), fields, baseline, version: form.dataset.version }] : [];
  });
}

function restoreTreatmentDrafts(drafts) {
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

async function saveTreatmentWithDuplicateCheck(form, path, method, payload, message) {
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

function reconciliationPayload(form) {
  const data = new FormData(form);
  return {
    medicationName: data.get("medicationName"), homeDose: data.get("homeDose") || null,
    homeRoute: data.get("homeRoute") || null, homeFrequency: data.get("homeFrequency") || null,
    decision: data.get("decision"), decisionReason: data.get("decisionReason") || null,
    linkedTreatmentId: data.get("linkedTreatmentId") || null,
    ...(form.elements.changeReason ? { changeReason: data.get("changeReason") || null } : {}),
  };
}

function bindCompositionHandlers(episode, composition) {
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

function renderContinuityWorkspace(episode, continuity) {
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

function bindContinuityHandlers(episode) {
  const root = elements.patientDialogContent;
  root.querySelector("#mark-episode-reviewed")?.addEventListener("click", async (event) => {
    const button=event.currentTarget; button.disabled=true;
    try { await api(`/api/episodes/${encodeURIComponent(episode.id)}/review`, { method:"POST", body:JSON.stringify({ expectedVersion:Number(button.dataset.version), lastSeenAuditEventId:button.dataset.eventId || null }) }); await refreshEpisode(state.activeEpisodeId, "continuity"); toast("Cambios visibles marcados como revisados; cambios posteriores seguirán apareciendo."); }
    catch(error) { toast(error.message, true); button.disabled=false; }
  });
  root.querySelector("#handoff-form")?.addEventListener("submit", async (event) => { event.preventDefault(); const form=event.currentTarget; const data=new FormData(form); await compositionMutation(form, `/api/episodes/${encodeURIComponent(episode.id)}/handoffs`, "POST", { expectedResponsibilityVersion:Number(form.dataset.version), toUserId:data.get("toUserId"), summary:data.get("summary") }, "Traspaso auditado; ningún dato clínico fue reiniciado."); });
}

function formatDuration(seconds) {
  const value = Number(seconds || 0);
  if (value < 60) return `${value} s`;
  const minutes = Math.floor(value / 60);
  return `${minutes} min ${value % 60} s`;
}

function renderContingencyWorkspace(contingency) {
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

// Métricas del piloto, fuera de la ficha: se miran una vez al día, no en cada paciente.
function renderPilotMetrics(contingency) {
  const metrics = contingency?.metrics;
  if (!metrics) return "";
  return `<section class="workspace-panel"><div class="panel-heading"><div><h3>Medición del piloto</h3></div><span class="metric-pill">Local · sin telemetría</span></div>
    <div class="contingency-grid"><article><strong>Pendientes olvidados</strong><span>${metrics.forgottenOverdueOpenTasks}</span><small>Vencidos y aún abiertos en el equipo.</small></article><article><strong>Tiempo medio de preparación</strong><span>${formatDuration(metrics.teamAverageVisitPreparationSeconds)}</span><small>${cuenta(metrics.teamVisitPreparationSamples, "muestra ficticia completada", "muestras ficticias completadas")}.</small></article></div>
  </section>`;
}


async function openPrintable(url, auditPath) {
  const printWindow = window.open(url, "_blank");
  if (!printWindow) { toast("El navegador bloqueó la ventana de impresión; no se registró la exportación.", true); return; }
  printWindow.addEventListener("load", () => printWindow.print(), { once: true });
  try { await api(auditPath, { method: "POST", body: JSON.stringify({}) }); }
  catch(error) { toast(`La hoja se abrió, pero no fue posible auditar la exportación: ${error.message}`, true); }
}

function bindContingencyHandlers(episode) {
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

function evidenceDataList(items, emptyText) {
  if (!items?.length) return `<li class="muted">${escapeHtml(emptyText)}</li>`;
  return items.map((item) => `<li><strong>${escapeHtml(item.label)}</strong><span>${item.sourceType ? `${escapeHtml(item.sourceType)} · ` : ""}${item.required === true ? "Esencial" : item.required === false ? "Opcional" : "Confirmado"}</span></li>`).join("");
}

function renderEvidenceEvaluation(evaluation) {
  if (!evaluation) return '<p class="missing">Aún no se ha solicitado una evaluación para este paciente.</p>';
  const withheld = evaluation.status === "WITHHELD_MISSING_DATA";
  return `<article class="evidence-result" data-status="${escapeHtml(evaluation.status)}">
    <div class="evidence-result__heading"><div><span class="evidence-status">${withheld ? "PROPUESTA RETENIDA" : "PROPUESTA WARDOS"}</span><h4>${escapeHtml(evaluation.question)}</h4></div><span>${escapeHtml(formatDateTime(evaluation.createdAt))}</span></div>
    ${withheld ? '<p class="evidence-withheld"><strong>No se emite recomendación:</strong> faltan datos esenciales confirmados.</p>' : `<div class="evidence-recommendation"><strong>Recomendación separada del plan</strong><p>${escapeHtml(evaluation.recommendation)}</p><small>Fuerza: ${escapeHtml(evaluation.strength || "Sin registrar")}</small></div>`}
    <div class="evidence-data-grid"><div><h5>Datos usados</h5><ul>${evidenceDataList(evaluation.usedData, "Ningún dato confirmado utilizado")}</ul></div><div><h5>Datos ausentes</h5><ul>${evidenceDataList(evaluation.missingData, "No se identificaron datos ausentes")}</ul></div></div>
    <dl class="evidence-contract"><div><dt>Fuente</dt><dd>${escapeHtml(evaluation.source.title)} · v${escapeHtml(evaluation.source.cardVersion)} · ${escapeHtml(evaluation.source.cardRevisionDate)} · ${escapeHtml(evaluation.source.committeeStatus)}</dd></div><div><dt>MINSAL</dt><dd>${escapeHtml(evaluation.minsalConcordance)}</dd></div><div><dt>Beneficios y riesgos</dt><dd>${escapeHtml(evaluation.benefitsAndRisks)}</dd></div><div><dt>Urgencia</dt><dd>${escapeHtml(evaluation.urgency)}</dd></div></dl>
  </article>`;
}

function renderEvidenceWorkspace(evidence) {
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

function bindEvidenceHandlers(episode, evidence) {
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

function createWorkspaceDisclosure(root, id, title, description, nodes) {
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

function createPatientSectionDisclosure(node, index) {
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

function simplifyPatientWorkspace(root) {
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

const admissionPayloadFields = [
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

function admissionValue(episode, key) {
  return episode.admission_profile?.[key] ?? "";
}

function admissionTextarea(episode, name, label, rows = 3, maximum = 8000, placeholder = "") {
  return `<label class="field field--wide"><span>${escapeHtml(label)}</span><textarea name="${escapeHtml(name)}" rows="${rows}" maxlength="${maximum}" placeholder="${escapeHtml(placeholder)}">${escapeHtml(admissionValue(episode, name))}</textarea></label>`;
}

function admissionCompactInput(episode, name, label, maximum = 2000, placeholder = "") {
  return `<label class="field"><span>${escapeHtml(label)}</span><input name="${escapeHtml(name)}" maxlength="${maximum}" value="${escapeHtml(admissionValue(episode, name))}" placeholder="${escapeHtml(placeholder)}" /></label>`;
}

function admissionAllergyStatus(episode) {
  const value = String(admissionValue(episode, "allergiesWithReactions") || "").trim();
  if (!value) return "UNREGISTERED";
  return /^niega alergias/i.test(value) ? "NONE" : "KNOWN";
}

function admissionSectionState(episode, key) {
  return `<label class="admission-absence"><span>Si esta sección queda vacía</span>${absenceStateSelect(`${key}State`, intakeState(episode, key))}</label>`;
}

// Bloque D: lo que debe leerse sin desplegar nada. Las alergias van primero y, junto a
// ellas, el tratante y los problemas activos, que son el centro clínico de la ficha.
// Es una lectura derivada de lo registrado: no reemplaza la sección editable ni infiere nada.
function renderPatientContextStrip(episode, management) {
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

function renderCompleteAdmissionFields(episode) {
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

function bindAdmissionAllergyControl(form) {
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

function renderEpisode(episode, management = state.activeManagement, clinical = state.activeClinical, composition = state.activeComposition, perioperative = state.activePerioperative, continuity = state.activeContinuity, contingency = state.activeContingency, evidence = state.activeEvidence) {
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

async function refreshEpisode(episodeId = state.activeEpisodeId, scope = "everything") {
  if (!episodeId) return;
  const item = await loadEpisodeBundles(episodeId, EPISODE_SCOPES[scope] ?? EPISODE_BUNDLES);
  renderEpisode(item);
}

async function handleEpisodeEdit(event, episode) {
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

function bindEpisodeReconciliation(form) {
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

async function handleEpisodeTransition(event, episode) {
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

function renderAdmissionRevisionSnapshot(snapshot) {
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

async function loadEpisodeHistory(episodeId) {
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

async function managementMutation(form, path, method, payload, successMessage) {
  if (!form.reportValidity()) return null;
  const button = form.querySelector('button[type="submit"]');
  const errorElement = form.querySelector(".form-error");
  if (errorElement) errorElement.hidden = true;
  setBusy(button, true);
  try {
    const response = await api(path, { method, body: JSON.stringify(payload) });
    if (successMessage) toast(successMessage);
    await refreshEpisode(state.activeEpisodeId, "management");
    await Promise.all([loadCensus(), loadTasksCenter()]);
    return response.item;
  } catch (error) {
    if (errorElement) {
      errorElement.textContent = error.status === 409 ? `${error.message}. Se recargará la versión vigente.` : error.message;
      errorElement.hidden = false;
    } else toast(error.message, true);
    if (error.status === 409) setTimeout(() => refreshEpisode(state.activeEpisodeId, "management"), 1200);
    return null;
  } finally {
    setBusy(button, false);
  }
}

function bindManagementHandlers(episode) {
  const root = elements.patientDialogContent;
  root.querySelectorAll('[data-consultation-transition]').forEach(form => {
    const task = state.activeManagement?.tasks.find(item => item.id === form.dataset.consultationTransition);
    form.elements.responseSummary.value = task?.consultation?.response_summary || '';
  });
  root.querySelectorAll('[data-consultation-history]').forEach(button => button.addEventListener('click', async () => {
    const output = root.querySelector(`[data-consultation-history-output="${CSS.escape(button.dataset.consultationHistory)}"]`);
    if (!output.hidden) { output.hidden = true; button.textContent = 'Ver versiones'; return; }
    output.hidden = false; button.textContent = 'Ocultar versiones';
    output.textContent = 'Cargando historial…';
    try {
      const history = await api(`/api/tasks/${encodeURIComponent(button.dataset.consultationHistory)}/history`);
      output.innerHTML = `<ol class="revision-list">${history.consultationRevisions.map(item => `<li><strong>v${item.version} · ${escapeHtml(consultationStatusLabels[item.snapshot.paper_status])}</strong><span>${escapeHtml(item.change_reason)} · ${escapeHtml(item.actor_name)} · ${escapeHtml(formatDateTime(item.created_at))}</span>${item.snapshot.response_summary ? `<p>${escapeHtml(item.snapshot.response_summary)}</p>` : ''}</li>`).join('')}</ol>`;
    } catch (error) { output.textContent = error.message; }
  }));
  root.querySelector("#problem-create-form")?.addEventListener("submit", async (event) => {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form);
    await managementMutation(form, `/api/episodes/${encodeURIComponent(episode.id)}/problems`, "POST", { title: data.get("title"), problemType: data.get("problemType"), currentSummary: data.get("currentSummary") || null }, "Problema agregado en estado En evaluación.");
  });
  root.querySelectorAll("[data-problem-edit]").forEach((form) => form.addEventListener("submit", async (event) => {
    event.preventDefault(); const data = new FormData(form);
    await managementMutation(form, `/api/problems/${encodeURIComponent(form.dataset.problemEdit)}`, "PATCH", { expectedVersion: Number(form.dataset.version), currentSummary: data.get("currentSummary") || null, changeReason: data.get("changeReason") }, "Evaluación del problema corregida con nueva versión.");
  }));
  root.querySelectorAll("[data-problem-transition]").forEach((form) => form.addEventListener("submit", async (event) => {
    event.preventDefault(); const data = new FormData(form);
    await managementMutation(form, `/api/problems/${encodeURIComponent(form.dataset.problemTransition)}/transitions`, "POST", { expectedVersion: Number(form.dataset.version), targetStatus: data.get("targetStatus"), changeReason: data.get("changeReason") }, "Estado del problema actualizado.");
  }));
  root.querySelector("#objective-create-form")?.addEventListener("submit", async (event) => {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form);
    await managementMutation(form, `/api/episodes/${encodeURIComponent(episode.id)}/objectives`, "POST", { problemId: data.get("problemId"), formulation: data.get("formulation"), observableCriteria: data.get("observableCriteria") || null }, "Objetivo registrado.");
  });
  root.querySelectorAll("[data-objective-transition]").forEach((form) => form.addEventListener("submit", async (event) => {
    event.preventDefault(); const data = new FormData(form);
    await managementMutation(form, `/api/objectives/${encodeURIComponent(form.dataset.objectiveTransition)}/transitions`, "POST", { expectedVersion: Number(form.dataset.version), targetState: data.get("targetState"), changeReason: data.get("changeReason") }, "Objetivo evaluado con trazabilidad.");
  }));
  root.querySelector("#plan-create-form")?.addEventListener("submit", async (event) => {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form);
    await managementMutation(form, `/api/episodes/${encodeURIComponent(episode.id)}/plans`, "POST", { problemId: data.get("problemId") || null, text: data.get("text"), actionType: data.get("actionType"), conditionText: data.get("conditionText") || null }, "Plan registrado; no fue generado por Ronda.");
  });
  root.querySelectorAll("[data-plan-edit]").forEach((form) => form.addEventListener("submit", async (event) => {
    event.preventDefault(); const data = new FormData(form);
    await managementMutation(form, `/api/plans/${encodeURIComponent(form.dataset.planEdit)}`, "PATCH", { expectedVersion: Number(form.dataset.version), text: data.get("text"), changeReason: data.get("changeReason") }, "Plan corregido y versión anterior conservada.");
  }));
  const taskCreateForm = root.querySelector("#task-create-form");
  if (taskCreateForm) {
    taskCreateForm.querySelector('button[type="submit"]').textContent = "Registrar pendiente";
    const prioritySelect = taskCreateForm.querySelector('[name="priority"]');
    const priorityReason = taskCreateForm.querySelector('[name="priorityReason"]');
    const priorityReasonField = priorityReason?.closest("label");
    const ownerSelect = taskCreateForm.querySelector('[name="ownerUserId"]');
    prioritySelect.value = "ROUTINE";
    if (state.session?.user?.id) ownerSelect.value = state.session.user.id;
    const updatePriorityReason = () => {
      const needsReason = ["CRITICAL", "HIGH"].includes(prioritySelect.value);
      priorityReasonField.hidden = !needsReason;
      priorityReason.required = needsReason;
      if (!needsReason) priorityReason.value = "";
    };
    prioritySelect.addEventListener("change", updatePriorityReason);
    updatePriorityReason();
  }
  taskCreateForm?.addEventListener("submit", async (event) => {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form);
    await managementMutation(form, `/api/episodes/${encodeURIComponent(episode.id)}/tasks`, "POST", {
      problemId: data.get("problemId") || null, planEntryId: data.get("planEntryId") || null,
      title: data.get("title"), description: data.get("description") || null,
      ownerUserId: data.get("ownerUserId") || null,
      priority: data.get("priority"), priorityReason: data.get("priorityReason") || null,
      dueAt: data.get("dueAt") || null, source: data.get("planEntryId") ? "HUMAN_PLAN" : "USER",
      dependsOnTaskId: data.get("dependsOnTaskId") || null,
      startPending: true,
    }, "Pendiente registrado y visible en la visita.");
  });
  root.querySelectorAll("[data-task-edit]").forEach((form) => form.addEventListener("submit", async (event) => {
    event.preventDefault(); const data = new FormData(form);
    await managementMutation(form, `/api/tasks/${encodeURIComponent(form.dataset.taskEdit)}`, "PATCH", { expectedVersion: Number(form.dataset.version), ownerUserId: data.get("ownerUserId") || null, priority: data.get("priority"), priorityReason: data.get("priorityReason") || null, dueAt: data.get("dueAt") || null, changeReason: data.get("changeReason") }, "Tarea actualizada con nueva versión.");
  }));
  root.querySelectorAll("[data-task-transition]").forEach((form) => form.addEventListener("submit", async (event) => {
    event.preventDefault(); const data = new FormData(form);
    await managementMutation(form, `/api/tasks/${encodeURIComponent(form.dataset.taskTransition)}/transitions`, "POST", { expectedVersion: Number(form.dataset.version), targetStatus: data.get("targetStatus"), reason: data.get("reason") }, "Estado de la tarea actualizado sin eliminar historial.");
  }));
  root.querySelectorAll("[data-task-close]").forEach((form) => form.addEventListener("submit", async (event) => {
    event.preventDefault(); const data = new FormData(form); const taskId = form.dataset.taskClose;
    const closed = await managementMutation(form, `/api/tasks/${encodeURIComponent(taskId)}/transitions`, "POST", { expectedVersion: Number(form.dataset.version), targetStatus: "COMPLETED", closureNote: data.get("closureNote") || null }, null);
    if (!closed) return;
    toast("Tarea cerrada.", false, {
      label: "Deshacer",
      handler: async () => {
        await api(`/api/tasks/${encodeURIComponent(taskId)}/transitions`, { method: "POST", body: JSON.stringify({ expectedVersion: closed.version, targetStatus: "PENDING", reason: "Deshacer cierre inmediato" }) });
        await refreshEpisode(state.activeEpisodeId, "management");
        await Promise.all([loadCensus(), loadTasksCenter()]);
        toast("Cierre deshecho; la tarea volvió a Pendiente.");
      },
    });
  }));
  root.querySelector("#consultation-create-form")?.addEventListener("submit", async (event) => {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form);
    await managementMutation(form, `/api/episodes/${encodeURIComponent(episode.id)}/consultations`, "POST", { specialty: data.get("specialty"), questionText: data.get("questionText"), urgency: data.get("urgency"), ownerUserId: data.get("ownerUserId") || null, priority: data.get("urgency") === "URGENT" ? "HIGH" : "ROUTINE", priorityReason: data.get("urgency") === "URGENT" ? "Interconsulta marcada urgente por el usuario" : null }, "Interconsulta en papel creada como tarea de seguimiento.");
  });
  root.querySelectorAll("[data-consultation-transition]").forEach((form) => form.addEventListener("submit", async (event) => {
    event.preventDefault(); const data = new FormData(form);
    await managementMutation(form, `/api/consultations/${encodeURIComponent(form.dataset.consultationTransition)}/transitions`, "POST", { expectedVersion: Number(form.dataset.version), expectedTaskVersion: Number(form.dataset.taskVersion), targetStatus: data.get("targetStatus"), reason: data.get("reason"), responseSummary: data.get("responseSummary") || null, closureNote: data.get("closureNote") || null }, "Estado de la interconsulta actualizado; la trazabilidad en papel se conserva.");
  }));
}

async function loadTasksCenter() {
  if (!elements.taskCenterList) return;
  elements.taskCenterList.innerHTML = '<div class="loading-card">Cargando pendientes…</div>';
  try {
    const data = new FormData(elements.taskFilters);
    const response = await api(`/api/tasks?view=${encodeURIComponent(data.get("view") || "OPEN")}`);
    state.tasks = response.items;
    renderTasksCenter(response);
  } catch (error) {
    elements.taskCenterList.innerHTML = `<div class="loading-card">${escapeHtml(error.message)}</div>`;
  }
}

function renderTasksCenter(response) {
  const counters = response.counters;
  const alertTotal = counters.critical_count + counters.overdue_count;
  elements.globalTaskAlerts.hidden = alertTotal === 0;
  const plural = (total, singular, muchos) => `${total} ${total === 1 ? singular : muchos}`;
  elements.globalTaskAlerts.textContent = `${plural(counters.critical_count, "crítica", "críticas")} · ${plural(counters.overdue_count, "vencida", "vencidas")}`;
  elements.globalTaskAlerts.setAttribute("aria-label", `${counters.critical_count} tareas críticas y ${counters.overdue_count} vencidas. Abrir pendientes.`);
  elements.taskOpenCount.textContent = `${counters.open_count} abiertas`;
  elements.taskNewDefinition.textContent = response.newDefinition;
  elements.taskCounters.innerHTML = [
    ["Nuevas / borrador", counters.new_count], ["Críticas", counters.critical_count],
    ["Vencidas", counters.overdue_count], ["Sin asignación", counters.unassigned_count],
    ["En espera", counters.waiting_count],
  ].map(([label, value]) => `<article><strong>${value}</strong><span>${escapeHtml(label)}</span></article>`).join("");
  if (!response.items.length) {
    elements.taskCenterList.innerHTML = '<div class="empty-state compact"><h2>Sin tareas en esta vista</h2><p>No se interpreta como ausencia de trabajo clínico fuera de Ronda.</p></div>';
    return;
  }
  // Agrupado por paciente: un pendiente se resuelve yendo a ver a alguien, y cuando son
  // tres del mismo paciente se resuelven en una sola pasada. Una lista plana mezclada
  // obliga a reconstruir esa agrupación de cabeza en cada lectura.
  const porPaciente = new Map();
  response.items.forEach((task) => {
    const clave = task.episode_id || "sin-paciente";
    if (!porPaciente.has(clave)) {
      porPaciente.set(clave, { alias: task.display_alias || "Sin paciente", episodeId: task.episode_id, tasks: [] });
    }
    porPaciente.get(clave).tasks.push(task);
  });
  // El paciente con lo más urgente encabeza: vencido primero, después crítico, después
  // cuántos pendientes acumula.
  const grupos = [...porPaciente.values()].sort((left, right) => {
    const peso = (group) => [
      group.tasks.some(isTaskOverdue) ? 0 : 1,
      group.tasks.some((task) => task.priority === "CRITICAL") ? 0 : 1,
      -group.tasks.length,
    ];
    const [a1, a2, a3] = peso(left);
    const [b1, b2, b3] = peso(right);
    return a1 - b1 || a2 - b2 || a3 - b3 || String(left.alias).localeCompare(String(right.alias), "es");
  });
  elements.taskCenterList.innerHTML = grupos.map((group) => `<section class="task-group">
    <header class="task-group__header">
      <strong>${escapeHtml(group.alias)}</strong>
      <span>${cuenta(group.tasks.length, "pendiente", "pendientes")}</span>
      ${group.episodeId ? `<button class="text-button" data-open-task-episode="${escapeHtml(group.episodeId)}" type="button">Abrir paciente</button>` : ""}
    </header>
    ${group.tasks.map(renderTaskCenterCard).join("")}
  </section>`).join("");
  elements.taskCenterList.querySelectorAll("[data-open-task-episode]").forEach((button) => button.addEventListener("click", () => openEpisode(button.dataset.openTaskEpisode)));
}

// El paciente ya lo dice la cabecera del grupo, así que la tarjeta no lo repite: dice qué
// hay que hacer, para quién es y para cuándo.
function renderTaskCenterCard(task) {
  const overdue = isTaskOverdue(task);
  return `<article class="task-center-card" data-priority="${escapeHtml(task.priority)}" data-overdue="${overdue}">
    <div class="task-center-card__head">
      <h2>${escapeHtml(task.title)}</h2>
      <div class="task-badges">${task.priority === "ROUTINE" ? "" : `<span class="priority-badge" data-priority="${escapeHtml(task.priority)}">${escapeHtml(taskPriorityLabels[task.priority])}</span>`}<span class="status-badge">${escapeHtml(taskStatusLabels[task.status])}</span>${overdue ? '<span class="risk-badge is-overdue">Vencida</span>' : ""}</div>
    </div>
    <p>${escapeHtml(task.problem_title || "Sin problema vinculado")} · ${escapeHtml(task.owner_name || "Sin asignación")} · ${task.due_at ? escapeHtml(dueLabel(task.due_at)) : "Sin fecha límite"}</p>
  </article>`;
}

// Bloque B: Configuración global. Lo que se guarda aquí es del usuario dentro de su
// equipo —favoritos y unidad predeterminada—; el catálogo de exámenes sigue siendo del
// equipo y no se altera desde esta pantalla.
// Configuración por subpáginas: perfil, laboratorio, actividad y datos. Antes era una sola
// pantalla con todo apilado y había que desplazarse para llegar a lo de siempre.
const SETTINGS_TABS = ["profile", "laboratory", "activity", "data"];

async function loadSettings(tab = state.activeSettingsTab || "profile") {
  state.activeSettingsTab = SETTINGS_TABS.includes(tab) ? tab : "profile";
  document.querySelectorAll("[data-settings-tab]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.settingsTab === state.activeSettingsTab));
  });
  elements.settingsContent.innerHTML = '<div class="loading-card">Cargando…</div>';
  try {
    if (state.activeSettingsTab === "profile") return renderProfileSettings();
    if (state.activeSettingsTab === "activity") return loadActivity();
    if (state.activeSettingsTab === "data") return renderDataSettings();
    const data = await api("/api/lab-settings");
    renderSettings(data.analytes || [], data.panelTemplates || []);
  } catch (error) {
    elements.settingsContent.innerHTML = `<div class="loading-card">${escapeHtml(error.message)}</div>`;
  }
}

function renderProfileSettings() {
  const user = state.session?.user || {};
  elements.settingsContent.innerHTML = `
    <section class="workspace-panel">
      <div class="panel-heading"><div><h3>Tu perfil</h3></div></div>
      <p class="form-help">El nombre visible es el que queda como autor en cada registro y en la hoja impresa.</p>
      <form id="profile-form" class="compact-form">
        <label class="field"><span>Nombre visible</span><input name="displayName" minlength="2" maxlength="100" value="${escapeHtml(user.displayName || "")}" required /></label>
        <label class="field"><span>Correo</span><input value="${escapeHtml(user.email || "")}" disabled /><small>El correo identifica tu acceso y no se cambia desde aquí.</small></label>
        <p class="form-error" role="alert" hidden></p>
        <button class="button button--primary" type="submit">Guardar nombre</button>
      </form>
    </section>
    <section class="workspace-panel">
      <div class="panel-heading"><div><h3>Equipo</h3></div></div>
      <div class="data-list">
        <div class="data-row"><span>Equipo</span><span>${escapeHtml(state.session?.team?.name || "Sin registrar")}</span></div>
        <div class="data-row"><span>Acceso</span><span>${state.session?.localPilotAccess ? "Piloto local sin contraseña" : "Correo y contraseña"}</span></div>
      </div>
    </section>`;
  const form = elements.settingsContent.querySelector("#profile-form");
  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const error = form.querySelector(".form-error");
    const button = form.querySelector('button[type="submit"]');
    setBusy(button, true);
    try {
      const saved = await api("/api/profile", { method: "PATCH", body: JSON.stringify({ displayName: form.elements.displayName.value.trim() }) });
      state.session.user.displayName = saved.item.displayName;
      elements.userName.textContent = saved.item.displayName;
      toast("Nombre actualizado.");
    } catch (problem) {
      error.textContent = problem.message;
      error.hidden = false;
    } finally { setBusy(button, false); }
  });
}

function renderDataSettings() {
  elements.settingsContent.innerHTML = `
    <section class="workspace-panel">
      <div class="panel-heading"><div><h3>Datos y copias</h3></div></div>
      <p class="form-help">La base del piloto vive en un archivo de este computador. La copia se hace desde el escritorio con <strong>RESPALDAR_RONDA.cmd</strong>; esta pantalla solo declara dónde está.</p>
      <div class="data-list">
        <div class="data-row"><span>Política de datos</span><span>Solo pacientes ficticios</span></div>
        <div class="data-row"><span>Dónde se guarda</span><span>Archivo SQLite local, sin conexión a ninguna ficha hospitalaria</span></div>
        <div class="data-row"><span>Traspaso</span><span>Exportar un paciente se hace desde su ficha, en «Más opciones»</span></div>
      </div>
    </section>`;
}

function renderSettings(analytes, panels) {
  const favorites = analytes.filter((item) => item.favorite);
  const rows = analytes.map((item) => `<tr>
    <td><label class="settings-favorite"><input type="checkbox" name="favorite__${escapeHtml(item.id)}" ${item.favorite ? "checked" : ""} /><span>${escapeHtml(item.name)}</span></label></td>
    <td class="settings-category">${item.category ? escapeHtml(item.category) : '<span class="missing">Sin categoría</span>'}</td>
    <td><input class="settings-unit" name="unit__${escapeHtml(item.id)}" maxlength="60" value="${escapeHtml(item.default_unit || "")}" placeholder="Sin unidad" aria-label="Unidad predeterminada de ${escapeHtml(item.name)}" /></td>
    <input type="hidden" name="version__${escapeHtml(item.id)}" value="${item.preference_version}" />
  </tr>`).join("");
  const panelCards = panels.length ? panels.map((panel) => `<article class="settings-panel">
    <strong>${escapeHtml(panel.name)}</strong>
    <p>${(panel.items || []).map((item) => escapeHtml(item.name)).join(" · ") || '<span class="missing">Sin exámenes</span>'}</p>
  </article>`).join("") : '<p class="missing">No hay paneles definidos para este equipo.</p>';
  elements.settingsContent.innerHTML = `
    <section class="workspace-panel">
      <div class="panel-heading"><div><p class="eyebrow">Acceso rápido</p><h3>Exámenes favoritos</h3></div><span class="metric-pill">${favorites.length}</span></div>
      <p class="form-help">Los favoritos aparecen primero al registrar un resultado. Marcar uno no cambia nada para el resto del equipo.</p>
      <div class="settings-favorites">${favorites.length ? favorites.map((item) => `<span class="settings-chip">${escapeHtml(item.name)}${item.default_unit ? ` · ${escapeHtml(item.default_unit)}` : ""}</span>`).join("") : '<p class="missing">Todavía no marcaste ninguno.</p>'}</div>
    </section>
    <section class="workspace-panel">
      <div class="panel-heading"><div><p class="eyebrow">Preferencias personales</p><h3>Favoritos y unidades predeterminadas</h3></div><span class="metric-pill">${analytes.length} exámenes</span></div>
      <p class="form-help">La unidad se muestra junto al valor al registrar y siempre puedes cambiarla en ese momento.</p>
      ${analytes.length ? `<form id="settings-preferences-form">
        <div class="settings-table-wrap">
          <table class="settings-table">
            <thead><tr><th>Examen</th><th>Categoría</th><th>Unidad predeterminada</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
        <p class="form-error" role="alert" hidden></p>
        <button class="button button--primary" type="submit">Guardar preferencias</button>
      </form>` : '<p class="missing">El catálogo de exámenes de tu equipo está vacío. Agrega el primero desde el laboratorio de un paciente, en «Catálogo de exámenes», y volverá a aparecer aquí para marcarlo como favorito.</p>'}
    </section>
    <section class="workspace-panel">
      <div class="panel-heading"><div><p class="eyebrow">Captura por grupos</p><h3>Paneles frecuentes</h3></div><span class="metric-pill">${panels.length}</span></div>
      <p class="form-help">Los paneles pertenecen al equipo y se usan desde el laboratorio del paciente.</p>
      <div class="settings-panels">${panelCards}</div>
    </section>`;
  const form = elements.settingsContent.querySelector("#settings-preferences-form");
  if (!form) return;
  const baseline = new Map(analytes.map((item) => [item.id, { unit: item.default_unit || "", favorite: Boolean(item.favorite) }]));
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const errorElement = form.querySelector(".form-error");
    const button = form.querySelector('button[type="submit"]');
    errorElement.hidden = true;
    // Solo viajan los exámenes que realmente cambiaste: guardar no debe subir la versión
    // de doscientas preferencias que quedaron iguales.
    const entries = analytes.flatMap((item) => {
      const unit = form.elements[`unit__${item.id}`].value.trim();
      const favorite = form.elements[`favorite__${item.id}`].checked;
      const before = baseline.get(item.id);
      if (unit === before.unit && favorite === before.favorite) return [];
      return [{ analyteId: item.id, defaultUnit: unit || null, favorite, expectedVersion: Number(form.elements[`version__${item.id}`].value) }];
    });
    if (!entries.length) { toast("No hay cambios que guardar."); return; }
    setBusy(button, true);
    try {
      await api("/api/analyte-unit-preferences", { method: "PUT", body: JSON.stringify({ entries }) });
      toast("Preferencias guardadas para tu usuario.");
      await loadSettings();
    } catch (error) {
      errorElement.textContent = error.message;
      errorElement.hidden = false;
    } finally { setBusy(button, false); }
  });
}

// Algoritmos diagnósticos y terapéuticos.
//
// Primera versión deliberadamente pequeña: dos referencias escritas a mano para acordar la
// forma. Se construirá por patología quirúrgica, donde el manejo se parece entre casos.
//
// Lo que NUNCA hará este módulo: aplicarse a un paciente, compararse con su caso, aparecer
// dentro de la ficha como sugerencia, o mezclarse con el plan escrito por el profesional.
// Es material de consulta, como tener la guía abierta al lado. La decisión es del tratante.
const ALGORITHMS = [
  {
    id: "apendicitis-diagnostico",
    kind: "DIAGNOSTIC",
    area: "Cirugía general",
    title: "Apendicitis aguda · aproximación diagnóstica",
    source: "Estructura de referencia para el piloto. Pendiente de anclar a guía con fecha de revisión.",
    steps: [
      "Cuadro clínico: dolor migratorio, anorexia, náuseas, sensibilidad en fosa ilíaca derecha.",
      "Laboratorio habitual: hemograma, PCR. Orina completa para descartar causa urinaria.",
      "Puntajes clínicos (Alvarado, AIR) como apoyo a la decisión, nunca como decisión.",
      "Imagen según disponibilidad y paciente: ecografía o tomografía.",
      "Diagnósticos que se descartan en paralelo: ginecológico, urológico, adenitis mesentérica.",
    ],
  },
  {
    id: "colecistitis-manejo",
    kind: "THERAPEUTIC",
    area: "Cirugía digestiva",
    title: "Colecistitis aguda · esquema de manejo",
    source: "Estructura de referencia para el piloto. Pendiente de anclar a guía con fecha de revisión.",
    steps: [
      "Régimen cero, hidratación endovenosa y analgesia.",
      "Antimicrobiano según severidad y epidemiología local.",
      "Evaluar oportunidad quirúrgica: colecistectomía precoz frente a diferida.",
      "Criterios de colangitis asociada, que cambian el manejo y la urgencia.",
      "Qué controlar y con qué frecuencia mientras se decide.",
    ],
  },
];

function loadAlgorithms(kind = state.activeAlgorithmKind || "ALL") {
  state.activeAlgorithmKind = kind;
  document.querySelectorAll("[data-algorithm-kind]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.algorithmKind === kind));
  });
  const items = ALGORITHMS.filter((item) => kind === "ALL" || item.kind === kind);
  const list = document.querySelector("#algorithm-list");
  if (!list) return;
  list.innerHTML = items.length ? items.map((item) => `<details class="algorithm-card">
    <summary>
      <span class="algorithm-card__kind">${item.kind === "DIAGNOSTIC" ? "Diagnóstico" : "Terapéutico"}</span>
      <strong>${escapeHtml(item.title)}</strong>
      <small>${escapeHtml(item.area)}</small>
    </summary>
    <ol>${item.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ol>
    <p class="algorithm-card__source">${escapeHtml(item.source)}</p>
  </details>`).join("") : '<p class="missing">Todavía no hay algoritmos de este tipo.</p>';
}

// La actividad dejó de ser una vista del menú: vive dentro de Configuración, porque se
// consulta cuando hay una duda sobre un cambio, no todos los días.
async function loadActivity() {
  elements.settingsContent.innerHTML = `
    <section class="workspace-panel">
      <div class="panel-heading"><div><h3>Actividad</h3><p class="form-help">Cada cambio material conserva autor, fecha y entidad afectada.</p></div></div>
      <div id="activity-list" class="activity-list"><div class="loading-card">Cargando actividad…</div></div>
    </section>`;
  elements.activityList = elements.settingsContent.querySelector("#activity-list");
  try {
    const response = await api("/api/activity");
    renderActivity(response.items);
  } catch (error) {
    elements.activityList.innerHTML = `<div class="loading-card">${escapeHtml(error.message)}</div>`;
  }
}

function renderActivity(items) {
  if (!items.length) {
    elements.activityList.innerHTML = '<div class="loading-card">Aún no hay cambios registrados.</div>';
    return;
  }
  const actionLabels = {
    SESSION_STARTED: "Inicio de sesión",
    SESSION_ENDED: "Cierre de sesión",
    EPISODE_CREATED: "Paciente ficticio creado",
    EPISODE_UPDATED: "Ingreso del episodio actualizado",
    EPISODE_STATUS_CHANGED: "Estado del episodio modificado",
    ROUND_PRIORITY_CHANGED: "Prioridad de visita modificada",
    CLINICAL_PROBLEM_CREATED: "Problema clínico agregado",
    CLINICAL_PROBLEM_UPDATED: "Problema clínico corregido",
    CLINICAL_PROBLEM_STATUS_CHANGED: "Estado de problema modificado",
    DAILY_OBJECTIVE_CREATED: "Objetivo diario propuesto",
    DAILY_OBJECTIVE_UPDATED: "Objetivo diario corregido",
    DAILY_OBJECTIVE_STATE_CHANGED: "Objetivo diario evaluado",
    HUMAN_PLAN_CREATED: "Plan registrado",
    HUMAN_PLAN_UPDATED: "Plan corregido",
    HOSPITAL_TREATMENT_CREATED: "Tratamiento hospitalario registrado",
    HOSPITAL_TREATMENT_UPDATED: "Estado de tratamiento actualizado",
    HOSPITAL_TREATMENT_PAUSED: "Tratamiento suspendido temporalmente",
    HOSPITAL_TREATMENT_RESUMED: "Tratamiento reanudado",
    MEDICATION_RECONCILIATION_CREATED: "Conciliación de medicamento registrada",
    MEDICATION_RECONCILIATION_UPDATED: "Conciliación de medicamento actualizada",
    PERIOPERATIVE_RECORD_CREATED: "Proceso perioperatorio creado",
    PERIOPERATIVE_RECORD_UPDATED: "Proceso perioperatorio actualizado",
    CLINICAL_TASK_CREATED: "Tarea clínica creada",
    CLINICAL_TASK_UPDATED: "Tarea clínica actualizada",
    CLINICAL_TASK_STATUS_CHANGED: "Estado de tarea modificado",
    CLINICAL_TASK_DEPENDENCY_CREATED: "Dependencia de tarea creada",
    CLINICAL_TASK_RECONCILED: "Tarea reconciliada en transición",
    CONSULTATION_TASK_CREATED: "Interconsulta en papel creada",
    CONSULTATION_STATUS_CHANGED: "Interconsulta en papel actualizada",
    CLINICAL_ENCOUNTER_CREATED: "Encuentro clínico vacío creado",
    CLINICAL_ENCOUNTER_DRAFT_SAVED: "Borrador clínico guardado",
    CLINICAL_ENCOUNTER_CONFIRMED: "Encuentro clínico confirmado",
    CLINICAL_ENCOUNTER_CORRECTED: "Encuentro clínico corregido",
    CLINICAL_DEVICE_CREATED: "Dispositivo clínico registrado",
    CLINICAL_DEVICE_UPDATED: "Dispositivo clínico actualizado",
    DEVICE_TYPE_CREATED: "Tipo de dispositivo agregado",
    ANALYTE_CATALOG_CREATED: "Analito agregado",
    LAB_RESULT_CREATED: "Resultado de laboratorio registrado",
    LAB_RESULT_CORRECTED: "Resultado de laboratorio corregido",
    LAB_RESULT_STATUS_CHANGED: "Estado de laboratorio actualizado",
    LAB_PANEL_DRAFT_CREATED: "Borrador de panel creado",
    LAB_PANEL_DRAFT_SAVED: "Borrador de panel guardado",
    LAB_PANEL_CONFIRMED: "Panel de laboratorio confirmado",
    LAB_TEXT_EXTRACTION_PROPOSED: "Extracción de laboratorio propuesta",
    LAB_TEXT_EXTRACTION_CONFIRMED: "Extracción de laboratorio confirmada",
  };
  elements.activityList.innerHTML = items.map((item) => {
    const patient = item.after?.displayAlias ? ` · ${escapeHtml(item.after.displayAlias)}` : "";
    return `<article class="activity-item">
      <span class="activity-item__icon" aria-hidden="true">${item.action === "EPISODE_CREATED" ? "+" : "↻"}</span>
      <div><p><strong>${escapeHtml(actionLabels[item.action] || item.action)}</strong>${patient}</p><p class="activity-item__meta">${escapeHtml(item.actor_name || "Sistema")} · ${escapeHtml(item.entity_type)}</p></div>
      <time datetime="${escapeHtml(item.occurred_at)}">${escapeHtml(formatDateTime(item.occurred_at))}</time>
    </article>`;
  }).join("");
}

function formatDateTime(value) {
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
function dueLabel(value) {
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

function relativeTime(value) {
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

function isTaskOverdue(task) {
  return Boolean(task.due_at)
    && ["DRAFT", "PENDING", "IN_PROGRESS", "WAITING"].includes(task.status)
    && new Date(task.due_at).valueOf() < Date.now();
}

function activateView(view) {
  state.activeView = view;
  document.querySelectorAll(".view").forEach((section) => { section.hidden = section.id !== `${view}-view`; });
  document.querySelectorAll("[data-view]").forEach((button) => { button.classList.toggle("is-active", button.dataset.view === view); });
  if (view === "tasks") loadTasksCenter();
  if (view === "census") loadCensus();
  if (view === "settings") loadSettings();
  if (view === "algorithms") loadAlgorithms();
  elements.mainContent.focus({ preventScroll: true });
}

async function closeDialog(dialogId) {
  const dialog = document.getElementById(dialogId);
  if (dialogId === "patient-dialog") {
    await dialog?.querySelector("#imaging-create-form")?._flushImagingDraft?.();
    elements.appShell.classList.remove("patient-panel-open");
    elements.censusList.querySelectorAll(".patient-card.is-selected").forEach((card) => card.classList.remove("is-selected"));
    elements.censusList.querySelectorAll("[data-open-episode][aria-current]").forEach((button) => button.removeAttribute("aria-current"));
  }
  if (dialog?.open) dialog.close();
}

function toast(message, isError = false, action = null) {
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
const importarBoton = document.querySelector("#import-episode");
const importarArchivo = document.querySelector("#import-episode-file");
importarBoton?.addEventListener("click", () => importarArchivo.click());
importarArchivo?.addEventListener("change", async () => {
  const archivo = importarArchivo.files?.[0];
  if (!archivo) return;
  setBusy(importarBoton, true);
  try {
    const contenido = JSON.parse(await archivo.text());
    const resultado = await api("/api/episodes/import", { method: "POST", body: JSON.stringify(contenido) });
    const traido = Object.entries(resultado.imported)
      .filter(([, total]) => total > 0)
      .map(([que, total]) => `${total} ${que}`)
      .join(" · ");
    await loadCensus();
    // El resumen dice qué entró; lo que no viaja se explica al abrir el paciente.
    toast(`${resultado.episode.display_alias} importado. ${traido || "Sin datos adicionales"}.`, false, {
      label: "Abrir paciente",
      handler: () => openEpisode(resultado.episode.id),
    });
  } catch (error) {
    toast(error.message || "No fue posible leer el archivo", true);
  } finally {
    importarArchivo.value = "";
    setBusy(importarBoton, false);
  }
});
document.addEventListener("keydown", (event) => {
  const tag = document.activeElement?.tagName;
  if (event.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(tag)) {
    event.preventDefault();
    elements.globalPatientSearch?.elements.q.focus();
  }
});
document.querySelectorAll("#new-patient-top, #new-patient-empty").forEach((button) => button.addEventListener("click", openNewPatientDialog));
document.querySelectorAll("[data-close-dialog]").forEach((button) => button.addEventListener("click", () => closeDialog(button.dataset.closeDialog)));
document.querySelector("#settings-tabs")?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-settings-tab]");
  if (button) loadSettings(button.dataset.settingsTab);
});
document.querySelector("#algorithm-filter")?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-algorithm-kind]");
  if (button) loadAlgorithms(button.dataset.algorithmKind);
});
// Con la ficha abierta, el diálogo modal se queda con todos los clics y el menú de la
// izquierda no respondía: parecía que la aplicación se colgaba. Ir a otra vista cierra la
// ficha primero, que es lo que significa pedir otra vista.
document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", async () => {
  const open = document.querySelector("dialog[open]");
  if (open) await closeDialog(open.id);
  activateView(button.dataset.view);
}));
document.querySelectorAll("dialog").forEach((dialog) => {
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeDialog(dialog.id);
  });
  dialog.addEventListener("cancel", (event) => {
    if (dialog.id !== "patient-dialog") return;
    event.preventDefault();
    closeDialog(dialog.id);
  });
});

persistentPatientQuery.addEventListener("change", () => {
  if (elements.patientDialog.open) presentPatientWorkspace();
});

if ("serviceWorker" in navigator && (window.isSecureContext || location.hostname === "127.0.0.1" || location.hostname === "localhost")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/service-worker.js").catch(() => {}));
}

loadSession();
