// Ficha del paciente, en el orden de la visita: lo que falta hacer, los problemas con su
// plan, el laboratorio, la evolución del día, las indicaciones y los datos del ingreso.

import * as almacen from "../db/almacen";
import { actualizarEpisodio, cambiarEstado, diaHospitalizacion, eliminarEpisodio, obtenerEpisodio, type Episodio, type Estado } from "../dominio/episodios";
import { buscarEnLaficha, type PaginaLaficha } from "../dominio/laficha";
import { aviso, fechaCorta, h, mensajeDeError, vaciar } from "./dom";
import { abrirDialogo, formularioEpisodio } from "./formularioEpisodio";
import { ir } from "./rutas";
import { seccionIndicaciones } from "./indicaciones";
import { seccionLaboratorio } from "./laboratorio";
import { seccionSignos } from "./signos";
import { seccionEvolucion } from "./evolucion";
import { programar, seccionCirugias, seccionEstudios } from "./estudios";
import { diaPostoperatorio } from "../dominio/cirugias";
import { seccionPendientes } from "./pendientes";
import { seccionProblemas } from "./problemas";
import { controlPrioridad } from "./sala";
import { entregar, seccionTraspasos } from "./traspaso";
import { listarProblemas } from "../dominio/problemas";

const VIA: Record<string, string> = { URGENCIA: "Urgencia", ELECTIVO: "Electivo" };
const SEXO: Record<string, string> = { F: "Femenino", M: "Masculino", X: "Otro" };

export function dibujarFicha(contenedor: HTMLElement, id: string): void {
  let e: Episodio;
  try {
    e = obtenerEpisodio(almacen.base(), id);
  } catch {
    vaciar(contenedor, h("div", { class: "vacio" }, h("p", {}, "Este paciente ya no existe."), h("a", { href: "#/", class: "boton" }, "Volver a Mi sala")));
    return;
  }
  const dia = diaHospitalizacion(e);
  const problemas = listarProblemas(almacen.base(), e.id);
  const pop = diaPostoperatorio(almacen.base(), e.id);
  const linea = [
    e.edad !== null ? `${e.edad} años` : null,
    e.sexo ? SEXO[e.sexo] : null,
    dia ? `Día ${dia} de hospitalización` : null,
    pop ? `Postoperatorio día ${pop.dia}` : null,
    e.estado !== "ACTIVO" ? nombreEstado(e.estado) : null,
  ]
    .filter(Boolean)
    .join(" · ");

  vaciar(
    contenedor,
    h(
      "article",
      { class: "ficha", "aria-labelledby": "ficha-alias" },
      h(
        "header",
        { class: "ficha__cabecera" },
        h("a", { href: "#/", class: "ficha__volver" }, "← Mi sala"),
        h("h1", { id: "ficha-alias", class: "ficha__alias" }, e.alias),
        linea ? h("p", { class: "ficha__linea" }, linea) : null,
        e.estado === "ACTIVO" || e.estado === "TRASLADO" ? h("div", { class: "ficha__prioridad" }, h("span", { class: "rotulo" }, "Prioridad de visita"), controlPrioridad(e)) : null,
      ),
      seccionTraspasos(e),
      seccionPendientes(e, problemas),
      seccionProblemas(e, problemas),
      seccionCirugias(e),
      seccionSignos(e),
      seccionLaboratorio(e),
      seccionEstudios(e),
      seccionEvolucion(e),
      seccionIndicaciones(e),
      h(
        "section",
        { class: "bloque", "aria-labelledby": "titulo-datos" },
        h(
          "div",
          { class: "bloque__cabecera" },
          h("h2", { id: "titulo-datos" }, "Datos del ingreso"),
          h("button", { type: "button", class: "boton boton--chico", onclick: () => editar(e) }, "Editar"),
        ),
        h(
          "dl",
          { class: "datos" },
          dato("Motivo", e.motivo),
          dato("Servicio", e.servicio),
          dato("Cama o ubicación", e.ubicacion),
          dato("Vía de ingreso", e.via ? VIA[e.via] : null),
          dato("Fecha de ingreso", e.fecha_ingreso ? fechaCorta(e.fecha_ingreso) : null),
          dato("Médico tratante", e.tratante),
          e.fecha_egreso ? dato("Fecha de egreso", fechaCorta(e.fecha_egreso)) : null,
        ),
      ),
      seccionLaficha(e),
      seccionEstado(e),
    ),
  );
}

function dato(etiqueta: string, valor: string | null | undefined): HTMLElement {
  return h("div", { class: "datos__par" }, h("dt", {}, etiqueta), h("dd", { class: valor ? "" : "falta" }, valor ?? "Sin registrar"));
}

function enlaceLaficha(p: PaginaLaficha): HTMLElement {
  return h(
    "li",
    {},
    h("a", { href: p.url, target: "_blank", rel: "noopener noreferrer", class: "enlace-laficha" }, h("span", {}, p.titulo), h("small", {}, p.especialidad)),
  );
}

function seccionLaficha(e: Episodio): HTMLElement {
  const sugeridas = e.motivo ? buscarEnLaficha(e.motivo, 3, true) : [];
  const resultados = h("ul", { class: "lista-laficha" });
  const buscador = h("input", { type: "search", placeholder: "Buscar un tema en laficha", "aria-label": "Buscar un tema en laficha", autocomplete: "off" });
  buscador.addEventListener("input", () => vaciar(resultados, ...buscarEnLaficha(buscador.value, 6).map(enlaceLaficha)));
  return h(
    "section",
    { class: "bloque", "aria-labelledby": "titulo-laficha" },
    h("div", { class: "bloque__cabecera" }, h("h2", { id: "titulo-laficha" }, "En laficha")),
    sugeridas.length
      ? h("ul", { class: "lista-laficha" }, ...sugeridas.map(enlaceLaficha))
      : h("p", { class: "tenue" }, e.motivo ? "No hay un resumen que coincida con el motivo." : "Registra el motivo para ver el resumen que corresponde."),
    buscador,
    resultados,
  );
}

function nombreEstado(estado: Estado): string {
  return { ACTIVO: "Activo", TRASLADO: "En traslado", ALTA: "De alta", ANULADO: "Anulado", ENTREGADO: "Entregado" }[estado];
}

function seccionEstado(e: Episodio): HTMLElement {
  const accion = (texto: string, estado: Estado, clase = "boton") =>
    h(
      "button",
      {
        type: "button",
        class: clase,
        onclick: async () => {
          const pregunta = {
            ALTA: `¿Dar de alta a ${e.alias}? Saldrá de Mi sala y quedará en Egresados.`,
            ANULADO: `¿Anular a ${e.alias}? Úsalo si se ingresó por error.`,
            TRASLADO: `¿Marcar a ${e.alias} en traslado?`,
            ACTIVO: `¿Volver a activar a ${e.alias}?`,
            ENTREGADO: "",
          }[estado];
          if (!confirm(pregunta)) return;
          try {
            await almacen.cambiar((b) => cambiarEstado(b, e.id, e.version, estado));
            if (estado === "ALTA" || estado === "ANULADO") ir("/");
          } catch (error) {
            aviso(mensajeDeError(error), "error");
          }
        },
      },
      texto,
    );
  const acciones: HTMLElement[] = [];
  const botonEntregar = h("button", { type: "button", class: "boton", onclick: () => entregar(e) }, "Entregar a otro integrante");
  const botonCirugia = h("button", { type: "button", class: "boton", onclick: () => programar(e, null) }, "Programar cirugía");
  if (e.estado === "ACTIVO") acciones.push(accion("Dar de alta", "ALTA", "boton boton--primario"), botonEntregar, botonCirugia, accion("Traslado", "TRASLADO"), accion("Anular", "ANULADO", "boton boton--tenue"));
  if (e.estado === "TRASLADO") acciones.push(accion("Dar de alta", "ALTA", "boton boton--primario"), botonEntregar, accion("Sigue en la sala", "ACTIVO"));
  if (e.estado === "ALTA" || e.estado === "ANULADO" || e.estado === "ENTREGADO") {
    acciones.push(
      accion("Reingresar a Mi sala", "ACTIVO"),
      h(
        "button",
        {
          type: "button",
          class: "boton boton--peligro",
          onclick: async () => {
            if (!confirm(`¿Eliminar a ${e.alias} para siempre? No se puede deshacer.`)) return;
            await almacen.cambiar((b) => eliminarEpisodio(b, e.id));
            ir("/egresados");
          },
        },
        "Eliminar",
      ),
    );
  }
  return h("section", { class: "bloque bloque--acciones", "aria-label": "Estado del paciente" }, ...acciones);
}

function editar(e: Episodio): void {
  abrirDialogo(`Editar ${e.alias}`, (cerrar) =>
    formularioEpisodio(
      e,
      async (datos) => {
        try {
          await almacen.cambiar((b) => actualizarEpisodio(b, e.id, e.version, datos as never));
          cerrar();
        } catch (error) {
          aviso(mensajeDeError(error), "error");
        }
      },
      cerrar,
    ),
  );
}
