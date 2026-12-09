// Construcción del DOM sin innerHTML: el texto del usuario siempre entra como texto,
// nunca como HTML, así que no hay forma de inyectar marcado.

type Hijo = Node | string | number | null | undefined | false;
type Atributos = Record<string, string | number | boolean | null | undefined | ((e: Event) => void)>;

export function h<K extends keyof HTMLElementTagNameMap>(etiqueta: K, atributos: Atributos = {}, ...hijos: (Hijo | Hijo[])[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(etiqueta);
  for (const [nombre, valor] of Object.entries(atributos)) {
    if (valor === null || valor === undefined || valor === false) continue;
    if (typeof valor === "function") {
      el.addEventListener(nombre.replace(/^on/, "").toLowerCase(), valor as EventListener);
    } else if (nombre === "class") {
      el.className = String(valor);
    } else if (valor === true) {
      el.setAttribute(nombre, "");
    } else {
      el.setAttribute(nombre, String(valor));
    }
  }
  for (const hijo of hijos.flat()) {
    if (hijo === null || hijo === undefined || hijo === false) continue;
    el.append(hijo instanceof Node ? hijo : String(hijo));
  }
  return el;
}

export function vaciar(el: Element, ...hijos: (Hijo | Hijo[])[]): void {
  el.replaceChildren();
  for (const hijo of hijos.flat()) {
    if (hijo === null || hijo === undefined || hijo === false) continue;
    el.append(hijo instanceof Node ? hijo : String(hijo));
  }
}

let temporizador: number | undefined;

/** Mensaje breve en la parte inferior; los errores se anuncian al lector de pantalla. */
export function aviso(mensaje: string, tipo: "ok" | "error" = "ok"): void {
  const zona = document.getElementById("aviso");
  if (!zona) return;
  zona.textContent = mensaje;
  zona.dataset.tipo = tipo;
  zona.setAttribute("role", tipo === "error" ? "alert" : "status");
  zona.hidden = false;
  window.clearTimeout(temporizador);
  temporizador = window.setTimeout(() => (zona.hidden = true), tipo === "error" ? 7000 : 3500);
}

export function mensajeDeError(error: unknown): string {
  return error instanceof Error ? error.message : "Ocurrió un error inesperado.";
}

/** Lee un formulario como objeto de textos. */
export function datosDe(formulario: HTMLFormElement): Record<string, string> {
  const datos: Record<string, string> = {};
  for (const [clave, valor] of new FormData(formulario).entries()) datos[clave] = String(valor);
  return datos;
}

const FORMATO_FECHA = new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "short" });
const FORMATO_DIA = new Intl.DateTimeFormat("es-CL", { weekday: "long", day: "numeric", month: "long" });

export function fechaCorta(iso: string): string {
  return FORMATO_FECHA.format(new Date(`${iso.slice(0, 10)}T12:00:00`));
}

export function fechaLarga(fecha = new Date()): string {
  const texto = FORMATO_DIA.format(fecha);
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function campo(etiqueta: string, control: HTMLElement, ayuda?: string): HTMLLabelElement {
  return h("label", { class: "campo" }, h("span", { class: "campo__etiqueta" }, etiqueta), control, ayuda ? h("small", { class: "campo__ayuda" }, ayuda) : null);
}

let dialogos = 0;

/** El control equivalente en la pantalla redibujada: mismo tipo, texto y etiqueta. */
function equivalente(original: HTMLElement): HTMLElement | null {
  if (original.isConnected) return original;
  const etiqueta = original.getAttribute("aria-label");
  const texto = original.textContent;
  return [...document.querySelectorAll<HTMLElement>(original.tagName)].find((el) => el.getAttribute("aria-label") === etiqueta && el.textContent === texto && !el.closest("dialog")) ?? null;
}

/**
 * Diálogo modal nativo: atrapa el foco, se cierra con Escape y, al cerrarse, devuelve el
 * foco al control que lo abrió (o a su equivalente si la pantalla se redibujó).
 */
export function abrirDialogo(titulo: string, contenido: (cerrar: () => void) => HTMLElement): void {
  const id = `dialogo-titulo-${++dialogos}`;
  const origen = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
  const dialogo = h("dialog", { class: "dialogo", "aria-labelledby": id });
  const devolverFoco = () => {
    if (!origen || document.querySelector("dialog[open]")) return;
    const destino = equivalente(origen) ?? document.querySelector<HTMLElement>("main h1");
    if (destino?.tagName === "H1") destino.tabIndex = -1;
    destino?.focus({ preventScroll: true });
  };
  const cerrar = () => {
    if (dialogo.open) dialogo.close();
    dialogo.remove();
  };
  dialogo.append(
    h(
      "div",
      { class: "dialogo__cabecera" },
      h("h2", { id }, titulo),
      h("button", { type: "button", class: "boton-icono", "aria-label": "Cerrar", onclick: cerrar }, "×"),
    ),
    contenido(cerrar),
  );
  dialogo.addEventListener("close", () => {
    dialogo.remove();
    // Tras el cierre la interfaz puede redibujarse; se espera un cuadro antes de enfocar.
    requestAnimationFrame(devolverFoco);
  });
  document.body.append(dialogo);
  dialogo.showModal();
  (dialogo.querySelector<HTMLElement>("[autofocus]") ?? dialogo.querySelector<HTMLElement>("input:not([type=hidden]), select, textarea"))?.focus();
}
