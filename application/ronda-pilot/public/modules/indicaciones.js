import { api, cuenta, escapeHtml, setBusy, state, toast } from "./nucleo.js";
import { refreshEpisode } from "./paciente.js";

// Cada sección se guarda sola al salir del campo, y solo si cambió. Un botón «guardar
// indicaciones» obligaría a recordar apretarlo al final de dieciséis campos.
export function bindIndicationSheet(root, episode) {
  const aplicar = root.querySelector("#indication-template-apply");
  aplicar?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const fallo = aplicar.querySelector(".form-error");
    const boton = aplicar.querySelector('button[type="submit"]');
    fallo.hidden = true;
    setBusy(boton, true, "Copiando…");
    try {
      const respuesta = await api(`/api/episodes/${encodeURIComponent(episode.id)}/indications/apply-template`, {
        method: "POST",
        body: JSON.stringify({ templateId: aplicar.elements.templateId.value }),
      });
      const { applied, kept } = respuesta.item;
      // Decir qué se copió y qué se respetó: quien aprieta el botón es responsable de lo
      // que quede escrito, y no puede serlo si no sabe qué cambió.
      const conservadas = kept.length ? ` Se respetó lo ya escrito en ${kept.join(", ")}.` : "";
      toast(applied.length
        ? `Copiado a ${applied.join(", ")}. Revisa y ajusta a este paciente.${conservadas}`
        : `No se copió nada: ya estaba escrito.${conservadas}`, !applied.length);
      await refreshEpisode(episode.id, "indications");
    } catch (problema) {
      fallo.textContent = problema.message;
      fallo.hidden = false;
      setBusy(boton, false);
    }
  });

  const form = root.querySelector("#indication-form");
  if (!form) return;
  const error = form.querySelector(".form-error");

  const guardar = async (field, payload) => {
    field.disabled = true;
    try {
      const saved = await api(`/api/episodes/${encodeURIComponent(episode.id)}/indications`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      const row = field.closest(".indication-row");
      row?.querySelectorAll("[data-indication-section], [data-indication-start]").forEach((sibling) => {
        sibling.dataset.version = String(saved.item.version || 0);
      });
      row?.classList.toggle("is-written", Boolean(payload.text));
      // Guardar sin avisar deja la duda de si se guardó. Un aviso flotante por cada una de
      // dieciséis secciones sería peor: la fila se marca un segundo y vuelve a su sitio.
      row?.classList.add("is-saved");
      setTimeout(() => row?.classList.remove("is-saved"), 1200);
      error.hidden = true;
      // No se recarga la ficha entera. Con dieciséis secciones eso son dieciséis
      // reconstrucciones del espacio del paciente, y una de ellas alcanzó a reemplazar el
      // campo siguiente mientras se escribía: el guardado de esa sección se perdía.
      applySavedIndication(saved.item, payload.sectionCode, payload.text);
      return saved.item;
    } catch (problem) {
      error.textContent = problem.message || "No fue posible guardar la indicación";
      error.hidden = false;
      return null;
    } finally {
      field.disabled = false;
    }
  };

  form.querySelectorAll("[data-indication-section]").forEach((field) => {
    const original = field.value;
    field.addEventListener("blur", async () => {
      const text = field.value.trim();
      if (text === original.trim()) return;
      await guardar(field, {
        sectionCode: field.dataset.indicationSection,
        text,
        expectedVersion: Number(field.dataset.version) || undefined,
      });
    });
  });

  // La fecha de inicio es lo único que permite decir «día 3». No se deduce del texto ni del
  // día en que se escribió la línea, así que se pregunta una vez y queda.
  form.querySelectorAll("[data-indication-start]").forEach((field) => {
    const original = field.value;
    field.addEventListener("change", async () => {
      if (field.value === original) return;
      const code = field.dataset.indicationStart;
      const texto = form.querySelector(`[data-indication-section="${CSS.escape(code)}"]`);
      const saved = await guardar(field, {
        sectionCode: code,
        text: (texto?.value || "").trim(),
        startedOn: field.value || null,
        expectedVersion: Number(field.dataset.version) || undefined,
      });
      const etiqueta = field.closest(".indication-row")?.querySelector("[data-indication-day]");
      if (etiqueta) etiqueta.textContent = saved?.dayOfTreatment ? `día ${saved.dayOfTreatment}` : "";
    });
  });
}

// Mantiene la hoja en memoria al día tras guardar una sección, conservando el orden fijo,
// y refresca Modo visita solo si está a la vista.
export function applySavedIndication(item, sectionCode, text) {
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
      started_on: item.startedOn ?? null,
      dayOfTreatment: item.dayOfTreatment ?? null,
    });
  }
  entries.sort((left, right) => orden.indexOf(left.section_code) - orden.indexOf(right.section_code));
  hoja.entries = entries;
  hoja.writtenCount = entries.length;
  const visita = document.querySelector(".visit-indications");
  if (visita) visita.outerHTML = renderIndicationsForVisit(hoja);
}

// Hoja de indicaciones. El orden es fijo y es el punto: quien la llena no decide dónde va
// cada cosa, la busca siempre en el mismo lugar. Una sección vacía no se muestra al leer.
export function renderIndicationSheet(indications) {
  const sections = indications?.sections || [];
  if (!sections.length) return "";
  const written = new Map((indications.entries || []).map((entry) => [entry.section_code, entry]));
  let grupoActual = null;
  const rows = sections.map((section) => {
    const entry = written.get(section.code);
    const encabezado = section.group === grupoActual
      ? ""
      : `<p class="indication-group">${escapeHtml(section.groupLabel)}</p>`;
    grupoActual = section.group;
    const inicio = section.countsDays
      ? `<span class="indication-row__start"><input type="date" aria-label="Inicio de ${escapeHtml(section.label)}" value="${escapeHtml(entry?.started_on || "")}" data-indication-start="${escapeHtml(section.code)}" data-version="${entry?.version || 0}" /><b data-indication-day>${entry?.dayOfTreatment ? `día ${escapeHtml(entry.dayOfTreatment)}` : ""}</b></span>`
      : "";
    return `${encabezado}<label class="indication-row${entry ? " is-written" : ""}" data-indication-row="${escapeHtml(section.code)}">
      <span class="indication-row__label">${escapeHtml(section.label)}</span>
      <textarea name="indication__${escapeHtml(section.code)}" rows="1" maxlength="2000" placeholder="${escapeHtml(section.hint)}" data-indication-section="${escapeHtml(section.code)}" data-version="${entry?.version || 0}">${escapeHtml(entry?.text || "")}</textarea>
      ${inicio}
    </label>`;
  }).join("");
  // Las indicaciones tipo son un punto de partida escrito por el equipo, no una sugerencia
  // de Ronda. Solo llenan lo que está vacío, y lo que quede escrito hay que revisarlo.
  const plantillas = state.indicationTemplates?.items || [];
  const tipo = plantillas.length
    ? `<form id="indication-template-apply" class="indication-template-apply">
        <label class="field"><span>Partir de una indicación tipo</span><select name="templateId">${plantillas.map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)}</option>`).join("")}</select></label>
        <button class="button button--ghost" type="submit">Copiar a las secciones vacías</button>
        <p class="form-error" role="alert" hidden></p>
      </form>`
    : "";
  return `<section class="workspace-panel indication-panel"><div class="panel-heading"><div><p class="eyebrow">Indicaciones</p><h3>Hoja de indicaciones del día</h3></div><span class="metric-pill">${cuenta(indications.writtenCount || 0, "sección escrita", "secciones escritas")}</span></div>
    ${tipo}
    <form id="indication-form" class="indication-form" data-no-draft-capture>${rows}<p class="form-error" hidden></p></form>
  </section>`;
}

// Lo mismo en modo lectura: solo lo escrito, en el orden fijo.
export function renderIndicationsForVisit(indications) {
  const entries = indications?.entries || [];
  if (!entries.length) return '<div class="visit-indications"><h4>Indicaciones</h4><p class="visit-none">Sin indicaciones escritas.</p></div>';
  return `<div class="visit-indications"><h4>Indicaciones</h4><ul>${entries.map((entry) => `<li><span class="visit-indications__label">${escapeHtml(entry.sectionLabel)}</span><span>${escapeHtml(entry.text)}${entry.dayOfTreatment ? ` <b class="visit-indications__day">día ${escapeHtml(entry.dayOfTreatment)}</b>` : ""}</span></li>`).join("")}</ul></div>`;
}
