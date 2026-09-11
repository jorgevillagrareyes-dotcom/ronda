import { activateView, loadCensus, openNewPatientDialog } from "./modules/censo.js";
import { api, closeDialog, elements, importarArchivo, importarBoton, setBusy, toast } from "./modules/nucleo.js";
import { openEpisode, persistentPatientQuery, presentPatientWorkspace } from "./modules/paciente.js";
import { loadSession } from "./modules/sesion.js";
import { loadAlgorithms, loadSettings } from "./modules/vistas.js";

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
