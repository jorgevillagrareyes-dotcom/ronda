import { compositionMutation } from "./composicion.js";
import { perioperativeReportedStatusOptions, perioperativeStatusLabels, perioperativeStatusOptions, perioperativeUrgencyLabels, perioperativeUrgencyOptions, revisionKindLabels } from "./etiquetas.js";
import { api, cuenta, elements, escapeHtml, formatDateTime, presentOrMissing } from "./nucleo.js";

export const perioperativeStatusTransitions = {
  PLANNED: ["READY", "POSTPONED", "COMPLETED", "CANCELLED"],
  READY: ["PLANNED", "POSTPONED", "COMPLETED", "CANCELLED"],
  POSTPONED: ["PLANNED", "CANCELLED"], COMPLETED: ["CLOSED"], CANCELLED: [], CLOSED: [],
};

export function renderPerioperativeWorkspace(episode, perioperative) {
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

export function perioperativeUpdatePayload(form) {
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

export function bindPerioperativeHandlers(episode) {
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

