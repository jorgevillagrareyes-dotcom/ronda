// Hoja de sala para imprimir: una página compacta con todos los pacientes, para llevar
// en el bolsillo cuando no se puede usar el teléfono. Solo alias, nunca identificadores,
// y un recordatorio de destruirla al terminar el turno.

import * as almacen from "../db/almacen";
import { diaPostoperatorio, faltantes, listarCirugias } from "../dominio/cirugias";
import { hoy } from "../dominio/comun";
import { diaHospitalizacion, listarSala, type Orden } from "../dominio/episodios";
import { listarEstudios } from "../dominio/estudios";
import { diaDeTratamiento, listarIndicaciones } from "../dominio/indicaciones";
import { formatoValor, ultimosPorExamen } from "../dominio/laboratorio";
import { listarPendientes } from "../dominio/pendientes";
import { listarProblemas } from "../dominio/problemas";
import { listarSignos, signosComoTexto } from "../dominio/signos";
import { fechaLarga, h, vaciar } from "./dom";
import { cuando } from "./pendientes";

export function dibujarImpresion(contenedor: HTMLElement): void {
  const base = almacen.base();
  const orden = (localStorage.getItem("ronda-orden") as Orden | null) ?? "prioridad";
  const sala = listarSala(base, orden);
  vaciar(
    contenedor,
    h(
      "article",
      { class: "impresion" },
      h(
        "div",
        { class: "impresion__controles no-imprimir" },
        h("a", { href: "#/", class: "ficha__volver" }, "← Mi sala"),
        h("h1", { class: "titulo-seccion" }, "Hoja de sala"),
        h("p", { class: "tenue" }, "Revisa la vista previa y usa Imprimir. En el teléfono, el menú Compartir también permite guardarla como PDF."),
        h("button", { type: "button", class: "boton boton--primario", onclick: () => print() }, "Imprimir"),
      ),
      h("header", { class: "impresion__cabecera" }, h("strong", {}, "Ronda · Hoja de sala"), h("span", {}, `${fechaLarga()} · ${sala.length} pacientes`)),
      ...sala.map((e) => {
        const dia = diaHospitalizacion(e);
        const pop = diaPostoperatorio(base, e.id);
        const problemas = listarProblemas(base, e.id).filter((p) => p.estado !== "RESUELTO");
        const pendientes = listarPendientes(base, e.id);
        const lab = ultimosPorExamen(base, e.id).filter((u) => u.actual.valor !== null).slice(0, 10);
        const atb = listarIndicaciones(base, e.id).get("ANTIBIOTICOS");
        const diaAtb = atb ? diaDeTratamiento(atb.inicio) : null;
        const signos = listarSignos(base, e.id)[0];
        const estudios = listarEstudios(base, e.id).filter((x) => x.estado === "SOLICITADO" || x.estado === "REALIZADO");
        const cirugia = listarCirugias(base, e.id).find((c) => c.estado === "PROGRAMADA");
        const linea = [e.ubicacion, e.edad !== null ? `${e.edad} a` : null, dia ? `D${dia}` : null, pop ? `POP ${pop.dia}` : null, e.prioridad ? `Prioridad ${e.prioridad.toLowerCase()}` : null].filter(Boolean).join(" · ");
        return h(
          "section",
          { class: "impresion__paciente" },
          h("h2", {}, e.alias, linea ? h("small", {}, ` ${linea}`) : null),
          e.motivo ? h("p", { class: "impresion__motivo" }, e.motivo) : null,
          h(
            "div",
            { class: "impresion__columnas" },
            h(
              "div",
              {},
              h("h3", {}, "Problemas y plan"),
              problemas.length ? h("ol", {}, ...problemas.map((p) => h("li", {}, h("strong", {}, p.titulo), p.plan ? `: ${p.plan.replace(/\s*\n\s*/g, " ")}` : ""))) : h("p", {}, "—"),
              atb ? h("p", {}, h("strong", {}, "ATB: "), atb.texto, diaAtb ? ` (día ${diaAtb})` : "") : null,
              cirugia ? h("p", {}, h("strong", {}, "Cirugía: "), cirugia.procedimiento, cirugia.programada ? ` · ${cirugia.programada.replace("T", " ")}` : "", faltantes(cirugia).length ? ` · falta: ${faltantes(cirugia).join(", ")}` : "") : null,
            ),
            h(
              "div",
              {},
              h("h3", {}, "Pendientes"),
              pendientes.length || estudios.length
                ? h(
                    "ul",
                    { class: "impresion__casillas" },
                    ...pendientes.map((p) => h("li", {}, `${p.urgente ? "URGENTE · " : ""}${p.titulo}${p.vence ? ` (${cuando(p.vence)})` : ""}`)),
                    ...estudios.map((x) => h("li", {}, `${x.nombre}: ${x.estado === "SOLICITADO" ? "solicitado" : "falta informe"}`)),
                  )
                : h("p", {}, "—"),
              signos ? h("h3", {}, "Signos vitales") : null,
              signos ? h("p", {}, `${signos.fecha === hoy() ? "" : `${signos.fecha.slice(8)}/${signos.fecha.slice(5, 7)} `}${signos.hora ?? ""} ${signosComoTexto(signos)}`.trim()) : null,
              h("h3", {}, "Laboratorio"),
              lab.length
                ? h("p", { class: "impresion__lab" }, lab.map((u) => `${u.nombre} ${formatoValor(u.actual)}${u.actual.fecha === hoy() ? "" : ` (${u.actual.fecha.slice(8)}/${u.actual.fecha.slice(5, 7)})`}${u.anterior ? ` ← ${formatoValor(u.anterior)}` : ""}`).join(" · "))
                : h("p", {}, "—"),
            ),
          ),
          h("div", { class: "impresion__notas", "aria-hidden": "true" }),
        );
      }),
      h("footer", { class: "impresion__pie" }, "Datos clínicos sin identificadores. Destruye esta hoja al terminar el turno. Ronda no reemplaza el registro oficial."),
    ),
  );
}
