// Modo visita: los pacientes de la sala en el orden elegido, uno por pantalla, con lo
// que se mira al pie de la cama. Se avanza con Siguiente/Anterior o con las flechas.

import * as almacen from "../db/almacen";
import { diaHospitalizacion, listarSala, type Episodio, type Orden } from "../dominio/episodios";
import { evolucionComoTexto, listarEvoluciones } from "../dominio/evolucion";
import { diaDeTratamiento, listarIndicaciones } from "../dominio/indicaciones";
import { formatoValor, ultimosPorExamen } from "../dominio/laboratorio";
import { listarPendientes } from "../dominio/pendientes";
import { listarProblemas } from "../dominio/problemas";
import { listarSignos, signosComoTexto } from "../dominio/signos";
import { diaPostoperatorio, faltantes, listarCirugias } from "../dominio/cirugias";
import { listarEstudios, NOMBRE_ESTADO_ESTUDIO } from "../dominio/estudios";
import { hoy } from "../dominio/comun";
import { h, vaciar } from "./dom";
import { itemPendiente } from "./pendientes";
import { ir } from "./rutas";
import { controlPrioridad } from "./sala";

let teclado: ((ev: KeyboardEvent) => void) | null = null;

export function dibujarVisita(contenedor: HTMLElement, id: string | null): void {
  const orden = (localStorage.getItem("ronda-orden") as Orden | null) ?? "prioridad";
  const sala = listarSala(almacen.base(), orden);
  if (teclado) removeEventListener("keydown", teclado);
  teclado = null;
  if (!sala.length) {
    vaciar(contenedor, h("div", { class: "vacio vacio--detalle" }, h("p", {}, "No hay pacientes en la sala."), h("a", { href: "#/", class: "boton" }, "Volver a Mi sala")));
    return;
  }
  const indice = Math.max(0, sala.findIndex((e) => e.id === id));
  const e = sala[indice]!;
  const anterior = sala[indice - 1];
  const siguiente = sala[indice + 1];

  teclado = (ev: KeyboardEvent) => {
    if ((ev.target as HTMLElement).closest("input, textarea, select, dialog")) return;
    if (ev.key === "ArrowRight" && siguiente) ir(`/visita/${siguiente.id}`);
    if (ev.key === "ArrowLeft" && anterior) ir(`/visita/${anterior.id}`);
  };
  addEventListener("keydown", teclado);

  vaciar(
    contenedor,
    h(
      "article",
      { class: "ficha visita", "aria-labelledby": "visita-alias" },
      h(
        "nav",
        { class: "visita__barra", "aria-label": "Recorrer la sala" },
        h("button", { type: "button", class: "boton boton--chico", disabled: !anterior, onclick: () => anterior && ir(`/visita/${anterior.id}`) }, "← Anterior"),
        h("span", { class: "visita__posicion" }, `${indice + 1} de ${sala.length}`),
        h("button", { type: "button", class: "boton boton--chico boton--primario", disabled: !siguiente, onclick: () => siguiente && ir(`/visita/${siguiente.id}`) }, "Siguiente →"),
      ),
      cabecera(e),
      contenido(e),
      h("p", { class: "visita__pie" }, h("a", { href: `#/p/${e.id}` }, "Abrir la ficha completa"), " · ", h("a", { href: "#/" }, "Terminar la visita")),
    ),
  );
}

function cabecera(e: Episodio): HTMLElement {
  const dia = diaHospitalizacion(e);
  const pop = diaPostoperatorio(almacen.base(), e.id);
  const linea = [e.ubicacion, e.edad !== null ? `${e.edad} años` : null, dia ? `Día ${dia}` : null, pop ? `POP ${pop.dia} de ${pop.procedimiento}` : null, e.motivo].filter(Boolean).join(" · ");
  return h(
    "header",
    { class: "ficha__cabecera" },
    h("h1", { id: "visita-alias", class: "ficha__alias" }, e.alias),
    linea ? h("p", { class: "ficha__linea" }, linea) : null,
    h("div", { class: "ficha__prioridad" }, h("span", { class: "rotulo" }, "Prioridad"), controlPrioridad(e)),
  );
}

function contenido(e: Episodio): HTMLElement {
  const base = almacen.base();
  const problemas = listarProblemas(base, e.id).filter((p) => p.estado !== "RESUELTO");
  const pendientes = listarPendientes(base, e.id);
  const nombres = new Map(problemas.map((p) => [p.id, p.titulo]));
  // Solo lo que cambió: exámenes con más de un valor o tomados hoy.
  const lab = ultimosPorExamen(base, e.id).filter((u) => u.actual.fecha === hoy() || u.anterior);
  const atb = listarIndicaciones(base, e.id).get("ANTIBIOTICOS");
  const diaAtb = atb ? diaDeTratamiento(atb.inicio) : null;
  const evolucion = listarEvoluciones(base, e.id).find((x) => x.fecha === hoy());
  const [signos, signosAntes] = listarSignos(base, e.id);
  const estudios = listarEstudios(base, e.id).filter((x) => x.estado === "SOLICITADO" || x.estado === "REALIZADO" || (x.relevante && x.estado === "INFORMADO"));
  const programada = listarCirugias(base, e.id).find((c) => c.estado === "PROGRAMADA");

  const bloque = (titulo: string, ...hijos: (HTMLElement | null | false)[]) => h("section", { class: "bloque visita__bloque" }, h("h2", {}, titulo), ...hijos);

  return h(
    "div",
    { class: "visita__contenido" },
    bloque(
      `Pendientes${pendientes.length ? ` (${pendientes.length})` : ""}`,
      pendientes.length ? h("ul", { class: "lista-pendientes" }, ...pendientes.map((p) => itemPendiente(p, { problemas: nombres }))) : h("p", { class: "tenue" }, "Sin pendientes abiertos."),
    ),
    programada
      ? bloque(
          "Cirugía programada",
          h("p", {}, h("strong", {}, programada.procedimiento), programada.programada ? ` · ${programada.programada.replace("T", " ")}` : " · sin fecha"),
          faltantes(programada).length ? h("p", { class: "alerta" }, `Falta registrar: ${faltantes(programada).join(", ")}.`) : h("p", { class: "tenue" }, "Lista preoperatoria registrada completa."),
        )
      : null,
    bloque(
      "Problemas y plan",
      problemas.length
        ? h(
            "ol",
            { class: "visita__problemas" },
            ...problemas.map((p) => h("li", {}, h("strong", {}, p.titulo), p.resumen ? h("span", { class: "tenue" }, ` · ${p.resumen}`) : null, p.plan ? h("p", { class: "texto-libre" }, p.plan) : h("p", { class: "falta" }, "Sin plan escrito"))),
          )
        : h("p", { class: "tenue" }, "Sin problemas registrados."),
    ),
    bloque(
      "Signos vitales",
      signos ? h("p", {}, h("strong", {}, `${signos.fecha === hoy() ? "Hoy" : signos.fecha}${signos.hora ? ` ${signos.hora}` : ""}: `), signosComoTexto(signos)) : h("p", { class: "tenue" }, "Sin signos registrados."),
      signosAntes ? h("p", { class: "tenue" }, `Antes: ${signosComoTexto(signosAntes)}`) : null,
    ),
    bloque(
      "Laboratorio",
      lab.length
        ? h(
            "ul",
            { class: "visita__lab" },
            ...lab.map((u) =>
              h(
                "li",
                {},
                h("span", {}, u.nombre),
                h("strong", {}, formatoValor(u.actual), u.unidad ? h("small", {}, ` ${u.unidad}`) : null),
                u.anterior ? h("span", { class: "tenue" }, `antes ${formatoValor(u.anterior)}`) : h("span", { class: "tenue" }, "hoy"),
              ),
            ),
          )
        : h("p", { class: "tenue" }, "Sin exámenes nuevos ni para comparar."),
      atb ? h("p", {}, h("strong", {}, "Antibióticos: "), atb.texto, diaAtb ? ` (día ${diaAtb})` : h("span", { class: "falta" }, " (sin fecha de inicio)")) : null,
    ),
    estudios.length
      ? bloque(
          "Estudios",
          h("ul", { class: "visita__lab" }, ...estudios.map((x) => h("li", {}, h("span", {}, x.nombre), h("strong", {}, x.relevante ? "Relevante" : ""), h("span", { class: "tenue" }, NOMBRE_ESTADO_ESTUDIO[x.estado])))),
        )
      : null,
    bloque("Evolución de hoy", evolucion ? h("p", { class: "texto-libre" }, evolucionComoTexto(evolucion)) : h("p", { class: "tenue" }, "Aún no escrita.")),
  );
}
