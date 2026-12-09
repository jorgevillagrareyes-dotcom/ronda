// Evolución del día: se escribe sobre un borrador armado con lo registrado y se copia
// para pegar en el registro oficial.

import * as almacen from "../db/almacen";
import { hoy } from "../dominio/comun";
import type { Episodio } from "../dominio/episodios";
import { componerBorrador, eliminarEvolucion, evolucionComoTexto, guardarEvolucion, listarEvoluciones, PARTES, type Evolucion } from "../dominio/evolucion";
import { abrirDialogo, aviso, campo, fechaCorta, h, mensajeDeError } from "./dom";

async function copiar(e: Evolucion): Promise<void> {
  try {
    await navigator.clipboard.writeText(evolucionComoTexto(e));
    aviso("Evolución copiada. Pégala en el registro oficial y revísala ahí.");
  } catch {
    aviso("No se pudo copiar. Tu navegador no dio permiso.", "error");
  }
}

function cuerpo(e: Evolucion): HTMLElement {
  return h(
    "dl",
    { class: "soap" },
    ...PARTES.filter(([clave]) => e[clave]).map(([clave, letra, nombre]) => h("div", { class: "soap__parte" }, h("dt", { title: nombre }, letra), h("dd", { class: "texto-libre" }, e[clave]!))),
  );
}

let verAnteriores = false;

export function seccionEvolucion(ep: Episodio): HTMLElement {
  const evoluciones = listarEvoluciones(almacen.base(), ep.id);
  const deHoy = evoluciones.find((e) => e.fecha === hoy());
  const anteriores = evoluciones.filter((e) => e !== deHoy);
  const activo = ep.estado === "ACTIVO" || ep.estado === "TRASLADO";
  return h(
    "section",
    { class: "bloque", "aria-labelledby": "titulo-evolucion" },
    h(
      "div",
      { class: "bloque__cabecera" },
      h("h2", { id: "titulo-evolucion" }, "Evolución"),
      deHoy
        ? h(
            "div",
            { class: "botonera" },
            h("button", { type: "button", class: "boton boton--chico", onclick: () => void copiar(deHoy) }, "Copiar"),
            h("button", { type: "button", class: "boton boton--chico", onclick: () => escribir(ep, deHoy) }, "Editar"),
          )
        : activo
          ? h("button", { type: "button", class: "boton boton--chico boton--primario", onclick: () => escribir(ep, null) }, "Escribir la de hoy")
          : null,
    ),
    deHoy ? cuerpo(deHoy) : h("p", { class: "tenue" }, "Sin evolución hoy."),
    anteriores.length
      ? h(
          "details",
          { class: "cerrados", open: verAnteriores, ontoggle: (ev: Event) => (verAnteriores = (ev.target as HTMLDetailsElement).open) },
          h("summary", {}, `Anteriores (${anteriores.length})`),
          ...anteriores.map((e) =>
            h(
              "article",
              { class: "soap-anterior" },
              h(
                "div",
                { class: "bloque__cabecera" },
                h("h3", {}, fechaCorta(e.fecha)),
                h("div", { class: "botonera" }, h("button", { type: "button", class: "enlace", onclick: () => void copiar(e) }, "Copiar"), h("button", { type: "button", class: "enlace", onclick: () => escribir(ep, e) }, "Editar")),
              ),
              cuerpo(e),
            ),
          ),
        )
      : null,
  );
}

function escribir(ep: Episodio, existente: Evolucion | null): void {
  const borrador = existente ?? componerBorrador(almacen.base(), ep.id);
  abrirDialogo(existente ? `Evolución del ${fechaCorta(existente.fecha)}` : "Evolución de hoy", (cerrar) => {
    const fecha = h("input", { type: "date", name: "fecha", value: existente?.fecha ?? hoy(), max: hoy(), required: true });
    const areas = PARTES.map(([clave, letra, nombre]) => {
      const valor = borrador[clave] ?? "";
      const area = h("textarea", { name: clave, rows: Math.min(10, Math.max(3, valor.split("\n").length + 1)), maxlength: 6000 }, valor);
      return campo(`${letra} · ${nombre}`, area, clave === "subjetivo" && !existente ? "Lo que refiere el paciente. Ronda no lo escribe." : clave === "objetivo" && !existente ? "Agrega signos vitales y examen físico." : undefined);
    });
    let copiarAlGuardar = false;
    const formulario: HTMLFormElement = h(
      "form",
      {
        class: "formulario",
        onsubmit: async (ev: Event) => {
          ev.preventDefault();
          const datos = Object.fromEntries(new FormData(formulario).entries()) as Record<string, string>;
          try {
            const guardada = await almacen.cambiar((b) => guardarEvolucion(b, ep.id, datos, existente ? { id: existente.id, version: existente.version } : undefined));
            cerrar();
            if (copiarAlGuardar) await copiar(guardada);
            else aviso("Evolución guardada.");
          } catch (error) {
            aviso(mensajeDeError(error), "error");
          }
        },
      },
      existente ? null : h("p", { class: "formulario__nota" }, "Borrador armado solo con lo registrado: laboratorio de hoy, problemas, planes, antibióticos y pendientes. Corrígelo: la evolución es tuya."),
      campo("Fecha", fecha),
      ...areas,
      h(
        "div",
        { class: "formulario__acciones" },
        existente
          ? h(
              "button",
              {
                type: "button",
                class: "boton boton--peligro",
                style: "margin-right:auto",
                onclick: async () => {
                  if (!confirm("¿Eliminar esta evolución?")) return;
                  await almacen.cambiar((b) => eliminarEvolucion(b, existente.id));
                  cerrar();
                },
              },
              "Eliminar",
            )
          : null,
        h("button", { type: "button", class: "boton boton--tenue", onclick: cerrar }, "Cancelar"),
        h("button", { type: "submit", class: "boton", onclick: () => (copiarAlGuardar = true) }, "Guardar y copiar"),
        h("button", { type: "submit", class: "boton boton--primario", onclick: () => (copiarAlGuardar = false) }, "Guardar"),
      ),
    );
    return formulario;
  });
}
