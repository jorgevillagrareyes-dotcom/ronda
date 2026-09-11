import { pathwayLabels, priorityLabels } from "./etiquetas.js";
import { loadTasksCenter } from "./gestion.js";
import { api, dueLabel, elements, escapeHtml, setBusy, state, toast } from "./nucleo.js";
import { openEpisode, refreshEpisode } from "./paciente.js";
import { loadAlgorithms, loadSettings } from "./vistas.js";

export async function loadCensus() {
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

export function priorityQuickControl(episode, location = "census") {
  const options = [["HIGH", "Alta"], ["MEDIUM", "Media"], ["LOW", "Baja"]];
  return `<div class="priority-quick-control" data-priority-control data-location="${escapeHtml(location)}" data-episode-id="${escapeHtml(episode.id)}" data-version="${episode.priority_version}" aria-label="Prioridad de visita"><span>Prioridad</span><div>${options.map(([value, label]) => `<button type="button" data-set-episode-priority="${value}" aria-pressed="${episode.priority === value}">${label}</button>`).join("")}</div></div>`;
}

export function bindPriorityQuickControls(root) {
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

export function renderCensus() {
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

export function openNewPatientDialog() {
  elements.newPatientForm.reset();
  elements.newPatientError.hidden = true;
  elements.newPatientForm.querySelectorAll("[aria-invalid]").forEach((input) => input.removeAttribute("aria-invalid"));
  const dateInput = elements.newPatientForm.elements.admissionDate;
  dateInput.max = new Date().toISOString().slice(0, 10);
  elements.newPatientDialog.showModal();
  requestAnimationFrame(() => elements.newPatientForm.elements.displayAlias.focus());
}

export async function handleNewPatient(event) {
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

export function activateView(view) {
  state.activeView = view;
  document.querySelectorAll(".view").forEach((section) => { section.hidden = section.id !== `${view}-view`; });
  document.querySelectorAll("[data-view]").forEach((button) => { button.classList.toggle("is-active", button.dataset.view === view); });
  if (view === "tasks") loadTasksCenter();
  if (view === "census") loadCensus();
  if (view === "settings") loadSettings();
  if (view === "algorithms") loadAlgorithms();
  elements.mainContent.focus({ preventScroll: true });
}

