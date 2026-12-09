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

export function abrirDialogo(titulo: string, contenido: (cerrar: () => void) => HTMLElement): void {
  const dialogo = h("dialog", { class: "dialogo", "aria-labelledby": "dialogo-titulo" });
  const cerrar = () => {
    dialogo.close();
    dialogo.remove();
  };
  dialogo.append(
    h(
      "div",
      { class: "dialogo__cabecera" },
      h("h2", { id: "dialogo-titulo" }, titulo),
      h("button", { type: "button", class: "boton-icono", "aria-label": "Cerrar", onclick: cerrar }, "×"),
    ),
    contenido(cerrar),
  );
  dialogo.addEventListener("close", () => dialogo.remove());
  document.body.append(dialogo);
  dialogo.showModal();
  dialogo.querySelector<HTMLElement>("input, select, textarea")?.focus();
}
