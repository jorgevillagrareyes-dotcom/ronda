import { ALGORITHMS, SETTINGS_TABS } from "./etiquetas.js";
import { api, elements, escapeHtml, formatDateTime, setBusy, state, toast } from "./nucleo.js";

export async function loadSettings(tab = state.activeSettingsTab || "profile") {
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

export function renderProfileSettings() {
  const user = state.session?.user || {};
  elements.settingsContent.innerHTML = `
    <section class="workspace-panel">
      <div class="panel-heading"><div><h3>Tu perfil</h3></div></div>
      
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

export function renderDataSettings() {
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

export function renderSettings(analytes, panels) {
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
      <div class="settings-favorites">${favorites.length ? favorites.map((item) => `<span class="settings-chip">${escapeHtml(item.name)}${item.default_unit ? ` · ${escapeHtml(item.default_unit)}` : ""}</span>`).join("") : '<p class="missing">Todavía no marcaste ninguno.</p>'}</div>
    </section>
    <section class="workspace-panel">
      <div class="panel-heading"><div><p class="eyebrow">Preferencias personales</p><h3>Favoritos y unidades predeterminadas</h3></div><span class="metric-pill">${analytes.length} exámenes</span></div>
      
      ${analytes.length ? `<form id="settings-preferences-form">
        <div class="settings-table-wrap">
          <table class="settings-table">
            <thead><tr><th>Examen</th><th>Categoría</th><th>Unidad predeterminada</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
        <p class="form-error" role="alert" hidden></p>
        <button class="button button--primary" type="submit">Guardar preferencias</button>
      </form>` : '<p class="missing">El catálogo de exámenes de tu equipo está vacío. Agrega el primero más abajo, en «Agregar un examen».</p>'}
    </section>
    <section class="workspace-panel">
      <div class="panel-heading"><div><p class="eyebrow">Captura por grupos</p><h3>Paneles frecuentes</h3></div><span class="metric-pill">${panels.length}</span></div>
      <div class="settings-panels">${panelCards}</div>
    </section>
    <section class="workspace-panel">
      <div class="panel-heading"><div><p class="eyebrow">Catálogo</p><h3>Agregar un examen</h3></div></div>
      <form id="settings-analyte-form" class="compact-form">
        <label class="field"><span>Nombre</span><input name="name" maxlength="120" required /></label>
        <label class="field"><span>Tipo de resultado</span><select name="resultType"><option value="QUANTITATIVE">Numérico</option><option value="QUALITATIVE">Cualitativo</option><option value="ORDINAL">Por categorías</option><option value="TEXT">Texto</option></select></label>
        <label class="field"><span>Categoría</span><input name="category" maxlength="80" /></label>
        <label class="field"><span>Unidad predeterminada</span><input name="defaultUnit" maxlength="60" /></label>
        <p class="form-error" role="alert" hidden></p>
        <button class="button button--secondary" type="submit">Agregar examen</button>
      </form>
    </section>`;
  // El catálogo se administra donde se administran las preferencias, no dentro de la ficha
  // de un paciente: agregar un examen es trabajo de configuración, no de la visita.
  const analyteForm = elements.settingsContent.querySelector("#settings-analyte-form");
  analyteForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const errorElement = analyteForm.querySelector(".form-error");
    const button = analyteForm.querySelector('button[type="submit"]');
    errorElement.hidden = true;
    setBusy(button, true);
    try {
      const data = new FormData(analyteForm);
      await api("/api/analytes", {
        method: "POST",
        body: JSON.stringify({
          name: data.get("name"), resultType: data.get("resultType"),
          category: data.get("category") || null, defaultUnit: data.get("defaultUnit") || null,
        }),
      });
      toast("Examen agregado al catálogo del equipo.");
      await loadSettings();
    } catch (problem) {
      errorElement.textContent = problem.message;
      errorElement.hidden = false;
      setBusy(button, false);
    }
  });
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

export function loadAlgorithms(kind = state.activeAlgorithmKind || "ALL") {
  state.activeAlgorithmKind = kind;
  document.querySelectorAll("[data-algorithm-kind]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.algorithmKind === kind));
  });
  const list = document.querySelector("#algorithm-list");
  if (!list) return;
  if (kind === "INDICATIONS") return loadIndicationTemplates(list);
  const items = ALGORITHMS.filter((item) => kind === "ALL" || item.kind === kind);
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

// Indicaciones tipo por patología: las escribe el equipo y se copian a un paciente solo
// cuando alguien lo pide. Nunca pisan una indicación ya escrita, así que la plantilla
// jamás reemplaza lo que un profesional dictó para ese paciente.
export async function loadIndicationTemplates(list) {
  list.innerHTML = '<div class="loading-card">Cargando…</div>';
  try {
    state.indicationTemplates = await api("/api/indication-templates");
  } catch (error) {
    list.innerHTML = `<div class="loading-card">${escapeHtml(error.message)}</div>`;
    return;
  }
  renderIndicationTemplates(list);
}

function templateEditor(template, sections) {
  const escrito = new Map((template?.entries || []).map((entry) => [entry.sectionCode, entry.text]));
  let grupo = null;
  const filas = sections.map((section) => {
    const encabezado = section.group === grupo ? "" : `<p class="indication-group">${escapeHtml(section.groupLabel)}</p>`;
    grupo = section.group;
    return `${encabezado}<label class="indication-row${escrito.has(section.code) ? " is-written" : ""}">
      <span class="indication-row__label">${escapeHtml(section.label)}</span>
      <textarea name="section__${escapeHtml(section.code)}" rows="1" maxlength="2000">${escapeHtml(escrito.get(section.code) || "")}</textarea>
    </label>`;
  }).join("");
  return `<label class="field"><span>Patología</span><input name="name" minlength="2" maxlength="160" value="${escapeHtml(template?.name || "")}" placeholder="Ej.: colecistectomía laparoscópica" required /></label>
    <label class="field"><span>Nota <small>Opcional</small></span><input name="notes" maxlength="500" value="${escapeHtml(template?.notes || "")}" /></label>
    <div class="indication-form">${filas}</div>`;
}

export function renderIndicationTemplates(list) {
  const data = state.indicationTemplates || { items: [], sections: [] };
  const tarjetas = data.items.map((template) => `<details class="algorithm-card" data-template-card="${escapeHtml(template.id)}">
    <summary>
      <span class="algorithm-card__kind">Indicaciones</span>
      <strong>${escapeHtml(template.name)}</strong>
      <small>${escapeHtml(template.notes || `${template.entries.length} secciones`)}</small>
    </summary>
    <ul class="template-preview">${template.entries.map((entry) => `<li><span>${escapeHtml(entry.sectionLabel)}</span><span>${escapeHtml(entry.text)}</span></li>`).join("")}</ul>
    <details class="template-edit"><summary>Editar</summary>
      <form data-template-update="${escapeHtml(template.id)}" data-version="${template.version}" class="compact-form">
        ${templateEditor(template, data.sections)}
        <p class="form-error" role="alert" hidden></p>
        <div class="form-actions">
          <button class="button button--secondary" type="submit">Guardar</button>
          <button class="button button--ghost" data-template-delete="${escapeHtml(template.id)}" type="button">Eliminar</button>
        </div>
      </form>
    </details>
  </details>`).join("");
  list.innerHTML = `<details class="algorithm-card template-create" id="indication-template-create">
      <summary><span class="algorithm-card__kind">Nueva</span><strong>Agregar una patología</strong><small>Las indicaciones que casi siempre repites</small></summary>
      <form id="indication-template-create-form" class="compact-form">
        ${templateEditor(null, data.sections)}
        <p class="form-error" role="alert" hidden></p>
        <button class="button button--primary" type="submit">Guardar indicaciones tipo</button>
      </form>
    </details>
    ${tarjetas || '<p class="missing">Todavía no hay indicaciones tipo. Agrega la primera patología que manejes siempre igual.</p>'}`;
  bindIndicationTemplates(list);
}

function templatePayload(form) {
  const data = new FormData(form);
  const entries = {};
  for (const [campo, valor] of data.entries()) {
    if (!campo.startsWith("section__")) continue;
    const texto = String(valor).trim();
    if (texto) entries[campo.slice(9)] = texto;
  }
  return { name: data.get("name"), notes: data.get("notes") || null, entries };
}

function bindIndicationTemplates(list) {
  const guardar = async (form, path, method, extra = {}) => {
    const error = form.querySelector(".form-error");
    const button = form.querySelector('button[type="submit"]');
    error.hidden = true;
    if (!form.reportValidity()) return;
    setBusy(button, true);
    try {
      await api(path, { method, body: JSON.stringify({ ...templatePayload(form), ...extra }) });
      toast("Indicaciones tipo guardadas.");
      await loadIndicationTemplates(list);
    } catch (problem) {
      error.textContent = problem.message;
      error.hidden = false;
      setBusy(button, false);
    }
  };
  list.querySelector("#indication-template-create-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    return guardar(event.currentTarget, "/api/indication-templates", "POST");
  });
  list.querySelectorAll("[data-template-update]").forEach((form) => form.addEventListener("submit", (event) => {
    event.preventDefault();
    return guardar(form, `/api/indication-templates/${encodeURIComponent(form.dataset.templateUpdate)}`, "PUT", {
      expectedVersion: Number(form.dataset.version),
    });
  }));
  list.querySelectorAll("[data-template-delete]").forEach((button) => button.addEventListener("click", async () => {
    setBusy(button, true, "Eliminando…");
    try {
      await api(`/api/indication-templates/${encodeURIComponent(button.dataset.templateDelete)}`, { method: "DELETE" });
      toast("Indicaciones tipo eliminadas.");
      await loadIndicationTemplates(list);
    } catch (problem) {
      toast(problem.message, true);
      setBusy(button, false);
    }
  }));
}

// La actividad dejó de ser una vista del menú: vive dentro de Configuración, porque se
// consulta cuando hay una duda sobre un cambio, no todos los días.
export async function loadActivity() {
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

export function renderActivity(items) {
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

