// Mi sala: los pacientes activos, ordenados para la visita.

import * as almacen from "../db/almacen";
import { cambiarPrioridad, crearEpisodio, diaHospitalizacion, listarSala, type Episodio, type Orden, type Prioridad } from "../dominio/episodios";
import { aviso, h, mensajeDeError, vaciar } from "./dom";
import { abrirDialogo, formularioEpisodio } from "./formularioEpisodio";
import { ir } from "./rutas";
import { resumenPorEpisodio, type ResumenPendientes } from "../dominio/pendientes";
import { recibir } from "./traspaso";
import { diaPostoperatorio } from "../dominio/cirugias";

let orden: Orden = (localStorage.getItem("ronda-orden") as Orden | null) ?? "prioridad";

const NOMBRE_PRIORIDAD: Record<Prioridad, string> = { ALTA: "Alta", MEDIA: "Media", BAJA: "Baja" };

export function controlPrioridad(episodio: Episodio): HTMLElement {
  return h(
    "div",
    { class: "segmentado", role: "group", "aria-label": `Prioridad de visita de ${episodio.alias}` },
    ...(["ALTA", "MEDIA", "BAJA"] as Prioridad[]).map((p) =>
      h(
        "button",
        {
          type: "button",
          class: `segmentado__opcion prioridad--${p.toLowerCase()}`,
          "aria-pressed": episodio.prioridad === p ? "true" : "false",
          onclick: async (e: Event) => {
            e.stopPropagation();
            try {
              await almacen.cambiar((b) => cambiarPrioridad(b, episodio.id, episodio.prioridad === p ? null : p));
            } catch (error) {
              aviso(mensajeDeError(error), "error");
            }
          },
        },
        NOMBRE_PRIORIDAD[p],
      ),
    ),
  );
}

export function nuevoPaciente(): void {
  abrirDialogo("Nuevo paciente", (cerrar) =>
    formularioEpisodio(
      null,
      async (datos) => {
        try {
          const episodio = await almacen.cambiar((b) => crearEpisodio(b, datos as never));
          cerrar();
          ir(`/p/${episodio.id}`);
          aviso(`${episodio.alias} ingresado.`);
        } catch (error) {
          aviso(mensajeDeError(error), "error");
        }
      },
      cerrar,
    ),
  );
}

export function dibujarSala(contenedor: HTMLElement, seleccionado: string | null): void {
  const episodios = listarSala(almacen.base(), orden);
  const pendientes = resumenPorEpisodio(almacen.base());
  const conteo = episodios.length;
  const ordenes: [Orden, string][] = [
    ["prioridad", "Prioridad"],
    ["ubicacion", "Cama"],
    ["dia", "Día"],
    ["alias", "Alias"],
  ];
  vaciar(
    contenedor,
    h(
      "div",
      { class: "sala__cabecera" },
      h("h1", { class: "titulo-seccion" }, "Mi sala"),
      h("p", { class: "tenue" }, conteo === 0 ? "Sin pacientes activos." : `${conteo} ${conteo === 1 ? "paciente" : "pacientes"}`),
      conteo
        ? h(
            "div",
            { class: "botonera" },
            h("a", { href: `#/visita/${episodios[0]!.id}`, class: "boton boton--primario boton--chico" }, "Iniciar visita"),
            h("a", { href: "#/imprimir", class: "boton boton--chico" }, "Hoja para imprimir"),
          )
        : null,
      conteo > 1
        ? h(
            "div",
            { class: "segmentado segmentado--chico", role: "group", "aria-label": "Ordenar por" },
            ...ordenes.map(([valor, texto]) =>
              h(
                "button",
                {
                  type: "button",
                  class: "segmentado__opcion",
                  "aria-pressed": orden === valor ? "true" : "false",
                  onclick: () => {
                    orden = valor;
                    localStorage.setItem("ronda-orden", valor);
                    dibujarSala(contenedor, seleccionado);
                  },
                },
                texto,
              ),
            ),
          )
        : null,
    ),
    conteo === 0
      ? h(
          "div",
          { class: "vacio" },
          h("p", {}, "Ingresa a tu primer paciente con un alias que no lo identifique: la cama, el diagnóstico o una sigla."),
          h("button", { type: "button", class: "boton boton--primario", onclick: nuevoPaciente }, "+ Nuevo paciente"),
          h("button", { type: "button", class: "enlace", onclick: recibir }, "Recibir un paciente de otro integrante"),
        )
      : h("ul", { class: "lista-pacientes" }, ...episodios.map((e) => tarjeta(e, e.id === seleccionado, pendientes.get(e.id)))),
  );
}

function resumen(r: ResumenPendientes | undefined): HTMLElement | null {
  if (!r) return null;
  const partes = [`${r.abiertos} ${r.abiertos === 1 ? "pendiente" : "pendientes"}`, r.vencidos ? `${r.vencidos} ${r.vencidos === 1 ? "vencido" : "vencidos"}` : null, r.urgentes ? `${r.urgentes} ${r.urgentes === 1 ? "urgente" : "urgentes"}` : null];
  return h("span", { class: `tarjeta-paciente__pendientes${r.vencidos || r.urgentes ? " alerta" : ""}` }, partes.filter(Boolean).join(" · "));
}

function tarjeta(e: Episodio, activo: boolean, pendientes?: ResumenPendientes): HTMLElement {
  const dia = diaHospitalizacion(e);
  const pop = diaPostoperatorio(almacen.base(), e.id);
  const meta = [e.edad !== null ? `${e.edad} años` : null, dia ? `Día ${dia}` : null, pop ? `POP ${pop.dia}` : null, e.ubicacion, e.servicio].filter(Boolean).join(" · ");
  return h(
    "li",
    {},
    h(
      "article",
      {
        class: `tarjeta-paciente${activo ? " es-activa" : ""}`,
        "data-prioridad": e.prioridad ?? "NINGUNA",
      },
      h(
        "a",
        { class: "tarjeta-paciente__enlace", href: `#/p/${e.id}`, "aria-current": activo ? "page" : null },
        h("span", { class: "tarjeta-paciente__alias" }, e.alias, e.estado === "TRASLADO" ? h("span", { class: "etiqueta" }, "Traslado") : null),
        h("span", { class: e.motivo ? "tarjeta-paciente__motivo" : "tarjeta-paciente__motivo falta" }, e.motivo ?? "Motivo sin registrar"),
        meta ? h("span", { class: "tarjeta-paciente__meta" }, meta) : null,
        resumen(pendientes),
      ),
      controlPrioridad(e),
    ),
  );
}
