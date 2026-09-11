import { api, cuenta, elements, escapeHtml, setBusy, state, toast } from "./nucleo.js";
import { refreshEpisode } from "./paciente.js";

// Cada sección se guarda sola al salir del campo, y solo si cambió. Un botón «guardar
// indicaciones» obligaría a recordar apretarlo al final de catorce campos.
export function bindIndicationSheet(root, episode) {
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
export function renderIndicationsForVisit(indications) {
  const entries = indications?.entries || [];
  if (!entries.length) return '<div class="visit-indications"><h4>Indicaciones</h4><p class="visit-none">Sin indicaciones escritas.</p></div>';
  return `<div class="visit-indications"><h4>Indicaciones</h4><ul>${entries.map((entry) => `<li><span class="visit-indications__label">${escapeHtml(entry.sectionLabel)}</span><span>${escapeHtml(entry.text)}</span></li>`).join("")}</ul></div>`;
}

