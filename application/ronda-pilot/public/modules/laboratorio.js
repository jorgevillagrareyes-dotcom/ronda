import { visitLaboratoryGroupOrder, visitLaboratoryGroups } from "./etiquetas.js";
import { escapeHtml, renderTrendSvg, sampleDatetimeFromForm, todayInputValue } from "./nucleo.js";

export function renderVisitTrends(trends) {
  if (!trends?.length) return "";
  const cards = trends.map((trend) => {
    const latest = trend.points?.at(-1);
    return `<article class="visit-trend-card"><strong>${escapeHtml(trend.analyteName)}</strong>${renderTrendSvg(trend)}<small>${latest ? `${escapeHtml(latest.value)} ${escapeHtml(trend.unit || "")}${latest.delta == null ? "" : ` · Δ ${latest.delta > 0 ? "+" : ""}${escapeHtml(latest.delta.toFixed(2))}`}` : "Sin registrar"}</small></article>`;
  }).join("");
  return `<details class="visit-trends-disclosure"><summary><span>Curvas de tendencia</span><small>${trends.length} ${trends.length === 1 ? "examen" : "exámenes"} · desplegar</small></summary><div class="visit-trend-grid">${cards}</div><p>Las curvas muestran cambio numérico; no infieren mejoría ni deterioro.</p></details>`;
}

export function renderLabSampleFields(value, defaultToday = false) {
  const original = value || '';
  const date = original.slice(0, 10) || (defaultToday ? todayInputValue() : '');
  const time = original.includes('T') ? original.slice(11, 16) : '';
  return `<label class="field"><span>Fecha de muestra</span><input name="sampleDate" type="date" value="${escapeHtml(date)}" /></label><label class="field"><span>Hora de muestra · opcional</span><input name="sampleTime" type="time" value="${escapeHtml(time)}" /></label><input name="originalSampleDatetime" type="hidden" value="${escapeHtml(original)}" />`;
}

export function panelPayload(form, draft) {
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

export function renderVisitLaboratory(items) {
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

