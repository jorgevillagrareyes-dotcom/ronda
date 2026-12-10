// Signos vitales en la ficha: última toma, anterior para comparar, registro rápido y curva
// por parámetro. Sin colores de «alterado»: la lectura es del médico.

import * as almacen from "../db/almacen";
import { hoy } from "../dominio/comun";
import type { Episodio } from "../dominio/episodios";
import type { Resultado } from "../dominio/laboratorio";
import { eliminarSignos, listarSignos, PARAMETROS, registrarSignos, signosComoTexto, type Signos } from "../dominio/signos";
import { abrirDialogo, aviso, campo, datosDe, h, mensajeDeError } from "./dom";
import { cuandoFue, grafico } from "./laboratorio";

export function seccionSignos(e: Episodio): HTMLElement {
  const tomas = listarSignos(almacen.base(), e.id);
  const [ultima, anterior] = tomas;
  const activo = e.estado === "ACTIVO" || e.estado === "TRASLADO";
  return h(
    "section",
    { class: "bloque", "aria-labelledby": "titulo-signos" },
    h(
      "div",
      { class: "bloque__cabecera" },
      h("h2", { id: "titulo-signos" }, "Signos vitales"),
      h(
        "div",
        { class: "botonera" },
        tomas.length > 1 ? h("button", { type: "button", class: "boton boton--chico", "aria-label": "Curvas de signos vitales", onclick: () => verCurvas(e) }, "Curvas") : null,
        activo ? h("button", { type: "button", class: "boton boton--chico", "aria-label": "Registrar signos vitales", onclick: () => registrar(e) }, "+ Registrar") : null,
      ),
    ),
    ultima
      ? h(
          "div",
          { class: "signos" },
          h("p", { class: "signos__ultima" }, h("span", { class: "rotulo" }, cuandoFue(ultima)), signosComoTexto(ultima)),
          anterior ? h("p", { class: "tenue signos__anterior" }, h("span", { class: "rotulo" }, `Antes · ${cuandoFue(anterior)}`), signosComoTexto(anterior)) : null,
        )
      : h("p", { class: "tenue" }, "Sin signos registrados."),
  );
}

function registrar(e: Episodio): void {
  abrirDialogo("Signos vitales", (cerrar) => {
    const ahora = new Date();
    const hora = `${String(ahora.getHours()).padStart(2, "0")}:${String(ahora.getMinutes()).padStart(2, "0")}`;
    const n = (name: string, etiqueta: string, ayuda?: string, decimal = false) =>
      campo(etiqueta, h("input", { name, inputmode: decimal ? "decimal" : "numeric", autocomplete: "off", class: "toma__valor" }), ayuda);
    const formulario: HTMLFormElement = h(
      "form",
      {
        class: "formulario",
        onsubmit: async (ev: Event) => {
          ev.preventDefault();
          try {
            await almacen.cambiar((b) => registrarSignos(b, e.id, datosDe(formulario)));
            aviso("Signos guardados.");
            cerrar();
          } catch (error) {
            aviso(mensajeDeError(error), "error");
          }
        },
      },
      h("div", { class: "formulario__fila" }, campo("Fecha", h("input", { type: "date", name: "fecha", value: hoy(), max: hoy(), required: true })), campo("Hora", h("input", { type: "time", name: "hora", value: hora }))),
      h(
        "div",
        { class: "formulario__fila formulario__fila--signos" },
        campo("PA (mmHg)", h("input", { name: "pa", inputmode: "numeric", autocomplete: "off", placeholder: "120/80", autofocus: true, class: "toma__valor" })),
        n("fc", "FC (lpm)"),
        n("fr", "FR (rpm)"),
        n("temp", "T° (°C)", undefined, true),
        n("sat", "SatO₂ (%)"),
      ),
      campo("Oxígeno", h("input", { name: "oxigeno", list: "lista-oxigeno", maxlength: 80, autocomplete: "off" }), "Ambiental, naricera 2 L/min, mascarilla…"),
      h("datalist", { id: "lista-oxigeno" }, ...["ambiental", "naricera 1 L/min", "naricera 2 L/min", "naricera 3 L/min", "mascarilla de recirculación", "Venturi 35 %", "cánula de alto flujo"].map((o) => h("option", { value: o }))),
      h("p", { class: "formulario__nota" }, "Escribe solo lo que tengas; lo vacío no se registra."),
      h("div", { class: "formulario__acciones" }, h("button", { type: "button", class: "boton boton--tenue", onclick: cerrar }, "Cancelar"), h("button", { type: "submit", class: "boton boton--primario" }, "Guardar")),
    );
    return formulario;
  });
}

/** Adapta una toma al formato de la curva de laboratorio para reutilizarla. */
function comoResultado(s: Signos, valor: number, unidad: string): Resultado {
  return { id: s.id, episodio_id: s.episodio_id, examen: "signos", nombre: "", valor, texto: null, unidad, fecha: s.fecha, hora: s.hora, creado: s.creado };
}

function verCurvas(e: Episodio): void {
  const tomas = [...listarSignos(almacen.base(), e.id)].reverse();
  abrirDialogo("Curvas de signos vitales", (cerrar) =>
    h(
      "div",
      { class: "formulario" },
      ...PARAMETROS.map((p) => {
        const serie = tomas.filter((t) => t[p.clave] !== null).map((t) => comoResultado(t, t[p.clave]!, p.unidad));
        if (serie.length < 2) return null;
        return h("section", { class: "curva" }, h("h3", {}, `${p.nombre} (${p.unidad})`), grafico(serie, p.unidad));
      }),
      h("h3", {}, "Tomas"),
      h(
        "ul",
        { class: "lista-simple lista-tomas" },
        ...[...tomas].reverse().map((t) =>
          h(
            "li",
            {},
            h("span", {}, h("strong", {}, cuandoFue(t)), ` ${signosComoTexto(t)}`),
            h(
              "button",
              {
                type: "button",
                class: "enlace enlace--peligro",
                onclick: async () => {
                  if (!confirm(`¿Eliminar la toma de ${cuandoFue(t)}?`)) return;
                  await almacen.cambiar((b) => eliminarSignos(b, t.id));
                  cerrar();
                },
              },
              "Eliminar",
            ),
          ),
        ),
      ),
    ),
  );
}
