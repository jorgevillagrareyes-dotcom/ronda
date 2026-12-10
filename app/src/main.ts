import "./estilos/ronda.css";
import * as almacen from "./db/almacen";
import { listarSala, purgarEgresados } from "./dominio/episodios";
import { descargarRespaldo, diasDesdeRespaldo, dibujarAjustes } from "./ui/ajustes";
import { aviso, fechaLarga, h, mensajeDeError, vaciar } from "./ui/dom";
import { dibujarFicha } from "./ui/ficha";
import { dibujarCentroPendientes } from "./ui/pendientes";
import { dibujarVisita } from "./ui/visita";
import { dibujarImpresion } from "./ui/imprimir";
import { pendientesDeLaSala } from "./dominio/pendientes";
import { mostrarPin } from "./ui/pin";
import { rutaActual } from "./ui/rutas";
import { dibujarSala, nuevoPaciente } from "./ui/sala";

const raiz = document.getElementById("app")!;
const BLOQUEO_MS = 5 * 60_000; // ADR-006: bloqueo tras 5 minutos sin uso

let ultimaActividad = Date.now();

async function bloquear(): Promise<void> {
  if (!almacen.estaAbierta()) return;
  document.querySelectorAll("dialog").forEach((d) => d.remove());
  await almacen.bloquear();
  await mostrarPin(raiz, montar);
}

function vigilarInactividad(): void {
  const marcar = () => (ultimaActividad = Date.now());
  for (const evento of ["pointerdown", "keydown", "scroll", "touchstart"]) addEventListener(evento, marcar, { passive: true, capture: true });
  setInterval(() => {
    if (almacen.estaAbierta() && Date.now() - ultimaActividad > BLOQUEO_MS) void bloquear();
  }, 15_000);
  // Al volver a la app después de dejarla en segundo plano, el tiempo también cuenta.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && Date.now() - ultimaActividad > BLOQUEO_MS) void bloquear();
    if (document.visibilityState === "hidden") void almacen.guardar();
  });
}

function cabecera(): HTMLElement {
  return h(
    "header",
    { class: "cabecera" },
    h("a", { href: "#/", class: "cabecera__marca", "aria-label": "Ronda, Mi sala" }, h("img", { src: `${import.meta.env.BASE_URL}iconos/icono.svg`, alt: "", width: 28, height: 28 }), h("span", { class: "solo-ancho" }, "Ronda")),
    h("span", { class: "cabecera__fecha" }, fechaLarga()),
    h(
      "nav",
      { class: "cabecera__acciones", "aria-label": "Acciones" },
      h("button", { type: "button", class: "boton boton--primario", onclick: nuevoPaciente }, h("span", { "aria-hidden": "true" }, "+ "), h("span", { class: "solo-ancho" }, "Nuevo paciente"), h("span", { class: "solo-angosto" }, "Nuevo")),
      h("a", { href: "#/pendientes", class: "boton boton--tenue", id: "enlace-pendientes" }, "Pendientes"),
      h("a", { href: "#/ajustes", class: "boton boton--tenue" }, "Ajustes"),
      h("button", { type: "button", class: "boton boton--tenue", onclick: () => void bloquear(), title: "Bloquear ahora" }, "Bloquear"),
    ),
  );
}

function recordatorioRespaldo(): HTMLElement | null {
  const dias = diasDesdeRespaldo();
  const hayPacientes = listarSala(almacen.base()).length > 0;
  if (!hayPacientes || (dias !== null && dias < 3)) return null;
  return h(
    "div",
    { class: "franja", role: "status" },
    h("span", {}, dias === null ? "Aún no tienes un respaldo de tus pacientes." : `Tu último respaldo es de hace ${dias} días.`),
    h("button", { type: "button", class: "boton boton--chico", onclick: () => descargarRespaldo().then(dibujar) }, "Descargar respaldo"),
  );
}

let principal: HTMLElement;
let lateral: HTMLElement;
let detalle: HTMLElement;

/** Recuerda el campo con foco para devolverlo tras redibujar (se guarda al salir de un campo). */
function recordarFoco(): (() => void) {
  const activo = document.activeElement as HTMLInputElement | HTMLTextAreaElement | null;
  const id = activo?.id;
  if (!id || document.querySelector("dialog[open]")) return () => undefined;
  const inicio = "selectionStart" in activo ? activo.selectionStart : null;
  return () => {
    const nuevo = document.getElementById(id) as HTMLInputElement | HTMLTextAreaElement | null;
    if (!nuevo || nuevo === activo) return;
    nuevo.focus({ preventScroll: true });
    if (inicio !== null && "setSelectionRange" in nuevo && nuevo.type !== "date" && nuevo.type !== "time") {
      try { nuevo.setSelectionRange(inicio, inicio); } catch { /* campos sin selección */ }
    }
  };
}

function dibujar(): void {
  if (!almacen.estaAbierta()) return;
  const restaurar = recordarFoco();
  const ruta = rutaActual();
  const seleccionado = ruta.vista === "paciente" || ruta.vista === "visita" ? ruta.id : null;
  principal.dataset.vista = ruta.vista;
  vaciar(principal.querySelector(".franja-zona")!, recordatorioRespaldo());
  dibujarSala(lateral, seleccionado);
  if (ruta.vista === "paciente") dibujarFicha(detalle, ruta.id);
  else if (ruta.vista === "ajustes" || ruta.vista === "egresados") dibujarAjustes(detalle);
  else if (ruta.vista === "pendientes") dibujarCentroPendientes(detalle);
  else if (ruta.vista === "visita") dibujarVisita(detalle, ruta.id);
  else if (ruta.vista === "imprimir") dibujarImpresion(detalle);
  else
    vaciar(
      detalle,
      h("div", { class: "vacio vacio--detalle" }, h("p", {}, "Elige un paciente de Mi sala para ver su ficha.")),
    );
  if (ruta.vista === "egresados") document.getElementById("egresados")?.scrollIntoView();
  const abiertos = pendientesDeLaSala(almacen.base()).length;
  const enlace = document.getElementById("enlace-pendientes");
  if (enlace) {
    enlace.textContent = abiertos ? `Pendientes ${abiertos}` : "Pendientes";
    enlace.setAttribute("aria-current", ruta.vista === "pendientes" ? "page" : "false");
  }
  restaurar();
}

let desuscribir: (() => void) | null = null;

function montar(): void {
  ultimaActividad = Date.now();
  lateral = h("section", { class: "sala", "aria-label": "Mi sala" });
  detalle = h("section", { class: "detalle", "aria-live": "polite" });
  principal = h("main", { class: "principal" }, h("div", { class: "franja-zona" }), h("div", { class: "columnas" }, lateral, detalle));
  vaciar(raiz, cabecera(), principal);
  desuscribir?.();
  desuscribir = almacen.alCambiar(dibujar);
  dibujar();
  void borrarEgresadosVencidos();
}

/** ADR-006: al abrir Ronda se borran los egresados cuyo plazo ya venció. */
async function borrarEgresadosVencidos(): Promise<void> {
  try {
    // Sin vencidos no se escribe nada: así abrir Ronda no rota las copias de seguridad.
    if (!purgarEgresados(almacen.base(), undefined, true)) return;
    const borrados = await almacen.cambiar((b) => purgarEgresados(b));
    if (borrados) aviso(`Se ${borrados === 1 ? "borró 1 egresado" : `borraron ${borrados} egresados`} con el plazo vencido.`);
  } catch (error) {
    aviso(mensajeDeError(error), "error");
  }
}

addEventListener("hashchange", () => {
  dibujar();
  if (rutaActual().vista !== "sala") window.scrollTo({ top: 0 });
});

vigilarInactividad();
void mostrarPin(raiz, montar);

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
}
