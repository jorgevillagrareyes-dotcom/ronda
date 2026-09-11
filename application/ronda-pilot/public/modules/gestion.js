import { loadCensus } from "./censo.js";
import { consultationStatusLabels, objectiveStateLabels, problemStatusLabels, problemTypeLabels, renderSelectOptions, taskPriorityLabels, taskStatusLabels } from "./etiquetas.js";
import { api, cuenta, dueLabel, elements, escapeHtml, formatDateTime, isTaskOverdue, relativeTime, setBusy, state, toast } from "./nucleo.js";
import { openEpisode, refreshEpisode } from "./paciente.js";

export function problemTransitionTargets(status) {
  return { EVALUATING: ["ACTIVE", "RESOLVED", "INACTIVE_ERROR"], ACTIVE: ["EVALUATING", "RESOLVED", "INACTIVE_ERROR"], RESOLVED: ["ACTIVE", "EVALUATING"], INACTIVE_ERROR: ["EVALUATING"] }[status] || [];
}

export function objectiveTransitionTargets(status) {
  return { PROPOSED: ["ACTIVE", "CANCELLED"], ACTIVE: ["MET", "NOT_MET", "REFRAMED", "CANCELLED"], MET: [], NOT_MET: [], REFRAMED: [], CANCELLED: [] }[status] || [];
}

export function taskTransitionTargets(status) {
  return {
    DRAFT: ["PENDING", "CANCELLED"],
    PENDING: ["IN_PROGRESS", "WAITING", "COMPLETED", "CANCELLED", "NOT_DONE"],
    IN_PROGRESS: ["PENDING", "WAITING", "COMPLETED", "CANCELLED", "NOT_DONE"],
    WAITING: ["PENDING", "IN_PROGRESS", "COMPLETED", "CANCELLED", "NOT_DONE"],
    COMPLETED: ["PENDING"], CANCELLED: ["PENDING"], NOT_DONE: ["PENDING"],
  }[status] || [];
}

export function consultationTransitionTargets(status) {
  return {
    DRAFTING: ["PAPER_READY", "CANCELLED"], PAPER_READY: ["DELIVERED", "CANCELLED", "NOT_DONE"],
    DELIVERED: ["RECEIVED", "REJECTED", "NOT_DONE", "CANCELLED"], RECEIVED: ["AWAITING_EVALUATION", "REJECTED", "CANCELLED"],
    AWAITING_EVALUATION: ["RESPONSE_AVAILABLE", "NOT_DONE", "CANCELLED"], RESPONSE_AVAILABLE: ["RESPONSE_REVIEWED"],
    RESPONSE_REVIEWED: ["CLOSED"], CLOSED: [], REJECTED: [], NOT_DONE: [], CANCELLED: [],
  }[status] || [];
}

export function renderConsultationDetails(task) {
  const consult = task.consultation;
  return `<div class="consultation-strip"><strong>Interconsulta en papel: ${escapeHtml(consultationStatusLabels[consult.paper_status])}</strong><span>Entregar no equivale a recibir respuesta.</span></div>${consult.response_summary ? `<p><strong>Respuesta registrada:</strong> ${escapeHtml(consult.response_summary)}</p>` : ''}<details><summary>Historial de interconsulta</summary><button type="button" class="text-button" data-consultation-history="${escapeHtml(task.id)}">Ver versiones</button><div data-consultation-history-output="${escapeHtml(task.id)}" hidden></div></details>`;
}

export function renderManagementWorkspace(episode, management, clinical = state.activeClinical) {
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

export async function managementMutation(form, path, method, payload, successMessage) {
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

export function bindManagementHandlers(episode) {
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

export async function loadTasksCenter() {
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

export function renderTasksCenter(response) {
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
export function renderTaskCenterCard(task) {
  const overdue = isTaskOverdue(task);
  return `<article class="task-center-card" data-priority="${escapeHtml(task.priority)}" data-overdue="${overdue}">
    <div class="task-center-card__head">
      <h2>${escapeHtml(task.title)}</h2>
      <div class="task-badges">${task.priority === "ROUTINE" ? "" : `<span class="priority-badge" data-priority="${escapeHtml(task.priority)}">${escapeHtml(taskPriorityLabels[task.priority])}</span>`}<span class="status-badge">${escapeHtml(taskStatusLabels[task.status])}</span>${overdue ? '<span class="risk-badge is-overdue">Vencida</span>' : ""}</div>
    </div>
    <p>${escapeHtml(task.problem_title || "Sin problema vinculado")} · ${escapeHtml(task.owner_name || "Sin asignación")} · ${task.due_at ? escapeHtml(dueLabel(task.due_at)) : "Sin fecha límite"}</p>
  </article>`;
}

