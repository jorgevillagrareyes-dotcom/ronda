// Formulario de datos del paciente: se usa para ingresar y para editar.

import type { Episodio } from "../dominio/episodios";
import { hoy } from "../dominio/comun";
import { avisoDeNombre } from "../seguridad/identificadores";
import { campo, h } from "./dom";

export const SERVICIOS = [
  "Medicina Interna",
  "Cirugía",
  "Ginecología y Obstetricia",
  "Pediatría",
  "Traumatología",
  "Neurología",
  "Cardiología",
  "Urología",
  "Psiquiatría",
  "UCI",
  "UTI",
  "Urgencia",
];

export function formularioEpisodio(episodio: Episodio | null, alEnviar: (datos: Record<string, string>) => void, alCancelar: () => void): HTMLFormElement {
  const v = (clave: keyof Episodio): string => (episodio?.[clave] ?? "") as string;
  const alias = h("input", { name: "alias", required: true, maxlength: 60, value: v("alias"), autocomplete: "off", placeholder: "Ej.: Cama 12, Colangitis 3B" });
  const avisoAlias = h("small", { class: "campo__aviso", hidden: true, role: "status" });
  alias.addEventListener("input", () => {
    const aviso = avisoDeNombre(alias.value);
    avisoAlias.textContent = aviso ?? "";
    avisoAlias.hidden = !aviso;
  });

  const seleccion = (nombre: string, opciones: [string, string][], actual: string) =>
    h("select", { name: nombre }, ...opciones.map(([valor, texto]) => h("option", { value: valor, selected: valor === actual }, texto)));

  const formulario = h(
    "form",
    {
      class: "formulario",
      onsubmit: (e: Event) => {
        e.preventDefault();
        const datos: Record<string, string> = {};
        for (const [k, val] of new FormData(formulario).entries()) datos[k] = String(val);
        alEnviar(datos);
      },
    },
    h(
      "p",
      { class: "formulario__nota" },
      "Sin nombre, RUT ni número de ficha. Ronda rechaza un RUT o número de ficha en cualquier campo.",
    ),
    h("label", { class: "campo" }, h("span", { class: "campo__etiqueta" }, "Alias"), alias, avisoAlias),
    h(
      "div",
      { class: "formulario__fila" },
      campo("Edad", h("input", { name: "edad", type: "number", inputmode: "numeric", min: 0, max: 120, value: v("edad") })),
      campo(
        "Sexo",
        seleccion(
          "sexo",
          [
            ["", "—"],
            ["F", "Femenino"],
            ["M", "Masculino"],
            ["X", "Otro"],
          ],
          v("sexo"),
        ),
      ),
      campo("Cama o ubicación", h("input", { name: "ubicacion", maxlength: 40, value: v("ubicacion"), autocomplete: "off" })),
    ),
    h(
      "div",
      { class: "formulario__fila" },
      campo("Servicio", h("input", { name: "servicio", list: "lista-servicios", maxlength: 60, value: v("servicio"), autocomplete: "off" })),
      campo(
        "Vía de ingreso",
        seleccion(
          "via",
          [
            ["", "—"],
            ["URGENCIA", "Urgencia"],
            ["ELECTIVO", "Electivo"],
          ],
          v("via"),
        ),
      ),
      campo("Fecha de ingreso", h("input", { name: "fecha_ingreso", type: "date", max: hoy(), value: episodio ? v("fecha_ingreso") : hoy() })),
    ),
    h("datalist", { id: "lista-servicios" }, ...SERVICIOS.map((s) => h("option", { value: s }))),
    campo("Motivo de hospitalización", h("input", { name: "motivo", maxlength: 300, value: v("motivo"), autocomplete: "off", placeholder: "Ej.: Pancreatitis aguda biliar" })),
    campo("Médico tratante", h("input", { name: "tratante", maxlength: 80, value: v("tratante"), autocomplete: "off" })),
    h(
      "div",
      { class: "formulario__acciones" },
      h("button", { type: "button", class: "boton", onclick: alCancelar }, "Cancelar"),
      h("button", { type: "submit", class: "boton boton--primario" }, episodio ? "Guardar" : "Ingresar paciente"),
    ),
  );
  return formulario;
}

/** Diálogo modal nativo: Escape lo cierra y el foco vuelve a donde estaba. */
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
