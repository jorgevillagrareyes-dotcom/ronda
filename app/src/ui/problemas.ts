// Problemas y plan. El plan es del médico; laficha queda a un toque para revisar el tema,
// pero su contenido no se copia al plan.

import * as almacen from "../db/almacen";
import type { Episodio } from "../dominio/episodios";
import { buscarEnLaficha } from "../dominio/laficha";
import { listarPendientes } from "../dominio/pendientes";
import {
  actualizarProblema,
  crearProblema,
  eliminarProblema,
  NOMBRE_ESTADO,
  NOMBRE_TIPO,
  type EstadoProblema,
  type Problema,
  type TipoProblema,
} from "../dominio/problemas";
import { abrirDialogo, aviso, campo, datosDe, h, mensajeDeError, vaciar } from "./dom";
import { formularioPendiente } from "./pendientes";

let verResueltos = false;

export function seccionProblemas(e: Episodio, problemas: Problema[]): HTMLElement {
  const vigentes = problemas.filter((p) => p.estado !== "RESUELTO");
  const resueltos = problemas.filter((p) => p.estado === "RESUELTO");
  const abiertos = listarPendientes(almacen.base(), e.id);
  const activo = e.estado === "ACTIVO" || e.estado === "TRASLADO";
  return h(
    "section",
    { class: "bloque", "aria-labelledby": "titulo-problemas" },
    h(
      "div",
      { class: "bloque__cabecera" },
      h("h2", { id: "titulo-problemas" }, "Problemas y plan"),
      activo ? h("button", { type: "button", class: "boton boton--chico", onclick: () => formularioProblema(e, null) }, "+ Problema") : null,
    ),
    vigentes.length
      ? h("ol", { class: "lista-problemas" }, ...vigentes.map((p) => tarjetaProblema(e, p, abiertos.filter((x) => x.problema_id === p.id).length)))
      : h("p", { class: "tenue" }, problemas.length ? "Todos los problemas están resueltos." : "Sin problemas registrados. Anota el principal para ordenar el plan."),
    resueltos.length
      ? h(
          "details",
          { class: "cerrados", open: verResueltos, ontoggle: (ev: Event) => (verResueltos = (ev.target as HTMLDetailsElement).open) },
          h("summary", {}, `Resueltos (${resueltos.length})`),
          h("ol", { class: "lista-problemas" }, ...resueltos.map((p) => tarjetaProblema(e, p, 0))),
        )
      : null,
  );
}

function tarjetaProblema(e: Episodio, p: Problema, pendientes: number): HTMLElement {
  return h(
    "li",
    { class: `problema problema--${p.estado.toLowerCase()}`, "data-tipo": p.tipo },
    h(
      "div",
      { class: "problema__cabecera" },
      h("h3", { class: "problema__titulo" }, p.titulo),
      p.tipo !== "OTRO" ? h("span", { class: "etiqueta" }, NOMBRE_TIPO[p.tipo]) : null,
      p.estado !== "ACTIVO" ? h("span", { class: "etiqueta etiqueta--tenue" }, NOMBRE_ESTADO[p.estado]) : null,
      h("button", { type: "button", class: "boton boton--chico boton--tenue problema__editar", "aria-label": `Editar ${p.titulo}`, onclick: () => formularioProblema(e, p) }, "Editar"),
    ),
    p.resumen ? h("p", { class: "problema__resumen" }, p.resumen) : null,
    h("div", { class: "problema__plan" }, h("span", { class: "rotulo" }, "Plan"), p.plan ? h("p", { class: "texto-libre" }, p.plan) : h("p", { class: "falta" }, "Sin plan escrito")),
    h(
      "div",
      { class: "problema__pie" },
      p.laficha_url ? h("a", { href: p.laficha_url, target: "_blank", rel: "noopener noreferrer", class: "enlace-externo" }, p.laficha_titulo ?? "Ver en laficha") : null,
      pendientes ? h("span", { class: "tenue" }, `${pendientes} ${pendientes === 1 ? "pendiente" : "pendientes"}`) : null,
      p.estado !== "RESUELTO" && (e.estado === "ACTIVO" || e.estado === "TRASLADO")
        ? h("button", { type: "button", class: "enlace", onclick: () => formularioPendiente(e.id, null, "GENERAL", p.id) }, "+ pendiente")
        : null,
    ),
  );
}

export function formularioProblema(e: Episodio, existente: Problema | null): void {
  abrirDialogo(existente ? "Editar problema" : "Nuevo problema", (cerrar) => {
    let url = existente?.laficha_url ?? "";
    let tituloLaficha = existente?.laficha_titulo ?? "";
    const titulo = h("input", { name: "titulo", required: true, minlength: 2, maxlength: 160, value: existente?.titulo ?? "", autocomplete: "off" });
    const sugerencias = h("div", { class: "sugerencias-laficha" });
    const dibujarSugerencias = () => {
      const elegido = url
        ? h("p", { class: "formulario__nota" }, "Enlazado a laficha: ", h("strong", {}, tituloLaficha), " ", h("button", { type: "button", class: "enlace", onclick: () => { url = ""; tituloLaficha = ""; dibujarSugerencias(); } }, "Quitar"))
        : null;
      const opciones = url ? [] : buscarEnLaficha(titulo.value, 3, true);
      vaciar(
        sugerencias,
        elegido,
        opciones.length
          ? h(
              "div",
              { class: "chips", role: "group", "aria-label": "Enlazar a laficha" },
              h("span", { class: "tenue" }, "Enlazar a laficha:"),
              ...opciones.map((o) => h("button", { type: "button", class: "chip", onclick: () => { url = o.url; tituloLaficha = o.titulo; dibujarSugerencias(); } }, o.titulo)),
            )
          : null,
      );
    };
    titulo.addEventListener("input", dibujarSugerencias);
    dibujarSugerencias();

    const formulario: HTMLFormElement = h(
      "form",
      {
        class: "formulario",
        onsubmit: async (ev: Event) => {
          ev.preventDefault();
          const d = { titulo: "", ...datosDe(formulario), laficha_url: url || null, laficha_titulo: tituloLaficha || null };
          try {
            await almacen.cambiar((b) => (existente ? actualizarProblema(b, existente.id, existente.version, d) : crearProblema(b, e.id, d)));
            cerrar();
          } catch (error) {
            aviso(mensajeDeError(error), "error");
          }
        },
      },
      campo("Problema", titulo, "Diagnóstico, síndrome o problema activo, como lo escribirías en la evolución."),
      sugerencias,
      h(
        "div",
        { class: "formulario__fila" },
        campo("Tipo", h("select", { name: "tipo" }, ...(Object.keys(NOMBRE_TIPO) as TipoProblema[]).map((t) => h("option", { value: t, selected: (existente?.tipo ?? "OTRO") === t }, NOMBRE_TIPO[t])))),
        campo("Estado", h("select", { name: "estado" }, ...(Object.keys(NOMBRE_ESTADO) as EstadoProblema[]).map((t) => h("option", { value: t, selected: (existente?.estado ?? "ACTIVO") === t }, NOMBRE_ESTADO[t])))),
      ),
      campo("Resumen (opcional)", h("textarea", { name: "resumen", rows: 2, maxlength: 2000 }, existente?.resumen ?? ""), "Cómo está hoy: lo que ayuda a decidir."),
      campo("Plan", h("textarea", { name: "plan", rows: 4, maxlength: 4000 }, existente?.plan ?? ""), "Lo que decidió el equipo. Los pendientes concretos van en Pendientes."),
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
                  if (!confirm(`¿Eliminar «${existente.titulo}»? Si ya no está activo, márcalo como resuelto.`)) return;
                  await almacen.cambiar((b) => eliminarProblema(b, existente.id));
                  cerrar();
                },
              },
              "Eliminar",
            )
          : null,
        h("button", { type: "button", class: "boton boton--tenue", onclick: cerrar }, "Cancelar"),
        h("button", { type: "submit", class: "boton boton--primario" }, "Guardar"),
      ),
    );
    return formulario;
  });
}
