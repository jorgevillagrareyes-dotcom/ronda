// Pendientes en la ficha y en el centro de pendientes de la sala.
//
// Lo más frecuente es anotar un pendiente rápido durante la visita: una línea y Enter.
// Fecha, urgencia, problema e interconsulta quedan a un toque, sin obligar a llenarlos.

import * as almacen from "../db/almacen";
import { hoy } from "../dominio/comun";
import type { Episodio } from "../dominio/episodios";
import {
  avanzarInterconsulta,
  cancelarPendiente,
  completarPendiente,
  crearPendiente,
  actualizarPendiente,
  eliminarPendiente,
  estaVencido,
  listarPendientes,
  NOMBRE_ETAPA,
  pendientesDeLaSala,
  reabrirPendiente,
  type Pendiente,
  type PendienteConPaciente,
} from "../dominio/pendientes";
import type { Problema } from "../dominio/problemas";
import { listarProblemas } from "../dominio/problemas";
import { abrirDialogo, aviso, campo, datosDe, fechaCorta, h, mensajeDeError, vaciar } from "./dom";

const ESPECIALIDADES = [
  "Medicina Interna", "Cirugía General", "Cirugía Digestiva", "Cardiología", "Neurología", "Nefrología",
  "Infectología", "Gastroenterología", "Endocrinología", "Hematología", "Oncología", "Neumología",
  "Traumatología", "Urología", "Ginecología", "Psiquiatría", "Geriatría", "Dermatología",
  "Otorrinolaringología", "Oftalmología", "Nutrición", "Kinesiología", "Fonoaudiología", "Trabajo social",
  "Cuidados paliativos", "UCI", "Anestesia",
];

async function hacer(trabajo: Parameters<typeof almacen.cambiar>[0], mensaje?: string): Promise<boolean> {
  try {
    await almacen.cambiar(trabajo);
    if (mensaje) aviso(mensaje);
    return true;
  } catch (error) {
    aviso(mensajeDeError(error), "error");
    return false;
  }
}

/** «hoy 14:00», «mañana», «ayer», «9 dic». */
export function cuando(vence: string): string {
  const [fecha, hora] = vence.split("T") as [string, string | undefined];
  const d = Math.round((Date.parse(fecha) - Date.parse(hoy())) / 86_400_000);
  const dia = d === 0 ? "hoy" : d === 1 ? "mañana" : d === -1 ? "ayer" : fechaCorta(fecha);
  return hora ? `${dia} ${hora}` : dia;
}

export function itemPendiente(p: Pendiente | PendienteConPaciente, opciones: { problemas?: Map<string, string>; conPaciente?: boolean } = {}): HTMLElement {
  const abierto = p.estado === "PENDIENTE";
  const vencido = estaVencido(p);
  const problema = p.problema_id ? opciones.problemas?.get(p.problema_id) : null;
  const paciente = opciones.conPaciente && "alias" in p ? p : null;
  const meta = [
    p.urgente && abierto ? h("span", { class: "etiqueta etiqueta--urgente" }, "Urgente") : null,
    p.vence ? h("span", { class: vencido ? "alerta" : "" }, vencido ? `Venció ${cuando(p.vence)}` : `Para ${cuando(p.vence)}`) : null,
    p.etapa_ic ? h("span", { class: "etiqueta" }, NOMBRE_ETAPA[p.etapa_ic]) : null,
    problema ? h("span", {}, problema) : null,
    !abierto ? h("span", {}, p.estado === "HECHO" ? "Hecho" : "Cancelado", p.nota_cierre ? `: ${p.nota_cierre}` : "") : null,
  ].filter(Boolean) as HTMLElement[];

  return h(
    "li",
    { class: `pendiente${abierto ? "" : " pendiente--cerrado"}${vencido ? " pendiente--vencido" : ""}`, "data-urgente": p.urgente ? "1" : "0" },
    abierto
      ? h("button", {
          type: "button",
          class: "pendiente__marca",
          "aria-label": `Marcar hecho: ${p.titulo}`,
          title: "Marcar hecho",
          onclick: () => void hacer((b) => completarPendiente(b, p.id, p.version), `Hecho: ${p.titulo}`),
        })
      : h("span", { class: "pendiente__marca pendiente__marca--hecha", "aria-hidden": "true" }, p.estado === "HECHO" ? "✓" : "–"),
    h(
      "div",
      { class: "pendiente__cuerpo" },
      paciente ? h("a", { class: "pendiente__paciente", href: `#/p/${p.episodio_id}` }, paciente.alias, paciente.ubicacion ? ` · ${paciente.ubicacion}` : "") : null,
      h("span", { class: "pendiente__titulo" }, p.titulo),
      p.pregunta ? h("span", { class: "pendiente__detalle" }, `Pregunta: ${p.pregunta}`) : null,
      p.respuesta ? h("span", { class: "pendiente__detalle" }, `Respuesta: ${p.respuesta}`) : null,
      p.detalle ? h("span", { class: "pendiente__detalle" }, p.detalle) : null,
      meta.length ? h("span", { class: "pendiente__meta" }, ...meta) : null,
    ),
    h("button", { type: "button", class: "boton-icono pendiente__mas", "aria-label": `Opciones de ${p.titulo}`, onclick: () => opcionesDe(p) }, "⋯"),
  );
}

function opcionesDe(p: Pendiente): void {
  abrirDialogo(p.titulo, (cerrar) => {
    const accion = (texto: string, fn: () => void | Promise<void>, clase = "boton") =>
      h("button", { type: "button", class: clase, onclick: async () => { await fn(); } }, texto);
    const acciones: HTMLElement[] = [];
    if (p.estado === "PENDIENTE") {
      if (p.tipo === "INTERCONSULTA" && p.etapa_ic === "POR_ENVIAR") {
        acciones.push(accion("Marcar enviada", async () => { if (await hacer((b) => avanzarInterconsulta(b, p.id, p.version, "ENVIADA"))) cerrar(); }, "boton boton--primario"));
      }
      if (p.tipo === "INTERCONSULTA" && p.etapa_ic !== "RESPONDIDA") {
        acciones.push(accion("Registrar respuesta", () => { cerrar(); registrarRespuesta(p); }, "boton boton--primario"));
      }
      acciones.push(
        accion("Hecho con nota", () => { cerrar(); cerrarConNota(p, "hecho"); }),
        accion("Editar", () => { cerrar(); formularioPendiente(p.episodio_id, p); }),
        accion("Cancelar pendiente", () => { cerrar(); cerrarConNota(p, "cancelar"); }, "boton boton--tenue"),
      );
    } else {
      acciones.push(accion("Reabrir", async () => { if (await hacer((b) => reabrirPendiente(b, p.id, p.version), "Pendiente reabierto.")) cerrar(); }));
    }
    acciones.push(
      accion("Eliminar", async () => {
        if (!confirm(`¿Eliminar «${p.titulo}»? Si no se hizo, es mejor cancelarlo con un motivo.`)) return;
        if (await hacer((b) => eliminarPendiente(b, p.id), "Pendiente eliminado.")) cerrar();
      }, "boton boton--peligro"),
    );
    return h("div", { class: "formulario" }, h("div", { class: "menu-acciones" }, ...acciones));
  });
}

function cerrarConNota(p: Pendiente, modo: "hecho" | "cancelar"): void {
  abrirDialogo(modo === "hecho" ? "Marcar hecho" : "Cancelar pendiente", (cerrar) => {
    const nota = h("textarea", { name: "nota", rows: 3, maxlength: 1000, required: modo === "cancelar" });
    return h(
      "form",
      {
        class: "formulario",
        onsubmit: async (ev: Event) => {
          ev.preventDefault();
          const ok = await hacer((b) => (modo === "hecho" ? completarPendiente(b, p.id, p.version, nota.value) : cancelarPendiente(b, p.id, p.version, nota.value)), modo === "hecho" ? "Pendiente hecho." : "Pendiente cancelado.");
          if (ok) cerrar();
        },
      },
      h("p", { class: "formulario__nota" }, p.titulo),
      campo(modo === "hecho" ? "Resultado o nota (opcional)" : "Por qué se cancela", nota, modo === "cancelar" ? "Así nadie cree que se hizo." : undefined),
      h("div", { class: "formulario__acciones" }, h("button", { type: "button", class: "boton boton--tenue", onclick: cerrar }, "Volver"), h("button", { type: "submit", class: "boton boton--primario" }, "Guardar")),
    );
  });
}

function registrarRespuesta(p: Pendiente): void {
  abrirDialogo(`Respuesta de ${p.especialidad ?? "la interconsulta"}`, (cerrar) => {
    const respuesta = h("textarea", { name: "respuesta", rows: 6, maxlength: 4000, required: true });
    return h(
      "form",
      {
        class: "formulario",
        onsubmit: async (ev: Event) => {
          ev.preventDefault();
          if (await hacer((b) => avanzarInterconsulta(b, p.id, p.version, "RESPONDIDA", respuesta.value), "Respuesta registrada. El pendiente sigue abierto hasta que la revises.")) cerrar();
        },
      },
      p.pregunta ? h("p", { class: "formulario__nota" }, `Pregunta: ${p.pregunta}`) : null,
      campo("Respuesta, transcrita", respuesta, "Copia lo que indicó el especialista. Ronda no la resume."),
      h("div", { class: "formulario__acciones" }, h("button", { type: "button", class: "boton boton--tenue", onclick: cerrar }, "Volver"), h("button", { type: "submit", class: "boton boton--primario" }, "Guardar")),
    );
  });
}

/** Formulario completo: pendiente general o interconsulta, nuevo o existente. */
export function formularioPendiente(episodioId: string, existente: Pendiente | null, tipo: "GENERAL" | "INTERCONSULTA" = existente?.tipo ?? "GENERAL", problemaId?: string): void {
  const problemas = listarProblemas(almacen.base(), episodioId).filter((p) => p.estado !== "RESUELTO" || p.id === existente?.problema_id);
  const ic = tipo === "INTERCONSULTA";
  const [fecha, hora] = (existente?.vence ?? "").split("T");
  abrirDialogo(existente ? "Editar pendiente" : ic ? "Nueva interconsulta" : "Nuevo pendiente", (cerrar) => {
    const formulario = h(
      "form",
      {
        class: "formulario",
        onsubmit: async (ev: Event) => {
          ev.preventDefault();
          const d = datosDe(formulario);
          const vence = d.fecha ? (d.hora ? `${d.fecha}T${d.hora}` : d.fecha) : null;
          const datos = { ...d, vence, urgente: d.urgente === "on", tipo };
          const ok = await hacer((b) => (existente ? actualizarPendiente(b, existente.id, existente.version, datos) : crearPendiente(b, episodioId, datos)), existente ? "Pendiente actualizado." : ic ? "Interconsulta anotada." : "Pendiente anotado.");
          if (ok) cerrar();
        },
      },
      ic
        ? [
            campo("Especialidad", h("input", { name: "especialidad", list: "lista-especialidades", required: true, maxlength: 120, value: existente?.especialidad ?? "" })),
            h("datalist", { id: "lista-especialidades" }, ...ESPECIALIDADES.map((e) => h("option", { value: e }))),
            campo("Pregunta al especialista", h("textarea", { name: "pregunta", rows: 3, maxlength: 1000 }, existente?.pregunta ?? "")),
          ]
        : campo("Qué hay que hacer", h("input", { name: "titulo", required: true, minlength: 2, maxlength: 180, value: existente?.titulo ?? "", autocomplete: "off" })),
      h(
        "div",
        { class: "formulario__fila" },
        campo("Para cuándo", h("input", { type: "date", name: "fecha", value: fecha ?? "" })),
        campo("Hora (opcional)", h("input", { type: "time", name: "hora", value: hora ?? "" })),
      ),
      h("label", { class: "casilla" }, h("input", { type: "checkbox", name: "urgente", checked: !!existente?.urgente }), " Urgente"),
      problemas.length
        ? campo(
            "Problema",
            h(
              "select",
              { name: "problema_id" },
              h("option", { value: "" }, "Ninguno"),
              ...problemas.map((p) => h("option", { value: p.id, selected: p.id === (existente?.problema_id ?? problemaId) }, p.titulo)),
            ),
          )
        : null,
      campo("Detalle (opcional)", h("textarea", { name: "detalle", rows: 2, maxlength: 2000 }, existente?.detalle ?? "")),
      h("div", { class: "formulario__acciones" }, h("button", { type: "button", class: "boton boton--tenue", onclick: cerrar }, "Cancelar"), h("button", { type: "submit", class: "boton boton--primario" }, "Guardar")),
    );
    return formulario;
  });
}

let verCerrados = false;

export function seccionPendientes(e: Episodio, problemas: Problema[]): HTMLElement {
  const todos = listarPendientes(almacen.base(), e.id, true);
  const abiertos = todos.filter((p) => p.estado === "PENDIENTE");
  const cerrados = todos.filter((p) => p.estado !== "PENDIENTE").sort((a, b) => (b.cerrado ?? "").localeCompare(a.cerrado ?? ""));
  const nombres = new Map(problemas.map((p) => [p.id, p.titulo]));
  const activo = e.estado === "ACTIVO" || e.estado === "TRASLADO";

  const rapido = h("input", { name: "titulo", placeholder: "Anotar un pendiente y Enter", "aria-label": "Nuevo pendiente", maxlength: 180, autocomplete: "off", id: `rapido-${e.id}` });
  const formulario = h(
    "form",
    {
      class: "pendiente-rapido",
      onsubmit: async (ev: Event) => {
        ev.preventDefault();
        if (!rapido.value.trim()) return;
        const titulo = rapido.value;
        if (await hacer((b) => crearPendiente(b, e.id, { titulo }))) document.getElementById(`rapido-${e.id}`)?.focus();
      },
    },
    rapido,
    h("button", { type: "submit", class: "boton boton--chico" }, "Agregar"),
  );

  return h(
    "section",
    { class: "bloque", "aria-labelledby": "titulo-pendientes" },
    h(
      "div",
      { class: "bloque__cabecera" },
      h("h2", { id: "titulo-pendientes" }, "Pendientes", abiertos.length ? h("span", { class: "contador" }, String(abiertos.length)) : null),
      activo
        ? h(
            "div",
            { class: "botonera" },
            h("button", { type: "button", class: "boton boton--chico", onclick: () => formularioPendiente(e.id, null, "GENERAL") }, "Con fecha…"),
            h("button", { type: "button", class: "boton boton--chico", onclick: () => formularioPendiente(e.id, null, "INTERCONSULTA") }, "+ Interconsulta"),
          )
        : null,
    ),
    activo ? formulario : null,
    abiertos.length ? h("ul", { class: "lista-pendientes" }, ...abiertos.map((p) => itemPendiente(p, { problemas: nombres }))) : h("p", { class: "tenue" }, "Sin pendientes abiertos."),
    cerrados.length
      ? h(
          "details",
          { class: "cerrados", open: verCerrados, ontoggle: (ev: Event) => (verCerrados = (ev.target as HTMLDetailsElement).open) },
          h("summary", {}, `Cerrados (${cerrados.length})`),
          h("ul", { class: "lista-pendientes" }, ...cerrados.map((p) => itemPendiente(p, { problemas: nombres }))),
        )
      : null,
  );
}

/** Todos los pendientes abiertos de la sala, para recorrerlos de una vez. */
export function dibujarCentroPendientes(contenedor: HTMLElement): void {
  const todos = pendientesDeLaSala(almacen.base());
  const hoyMismo = hoy();
  const grupos: [string, PendienteConPaciente[]][] = [
    ["Vencidos", todos.filter((p) => estaVencido(p))],
    ["Urgentes", todos.filter((p) => p.urgente && !estaVencido(p))],
    ["Para hoy", todos.filter((p) => !p.urgente && !estaVencido(p) && p.vence?.slice(0, 10) === hoyMismo)],
    ["Interconsultas", todos.filter((p) => !p.urgente && !estaVencido(p) && p.vence?.slice(0, 10) !== hoyMismo && p.tipo === "INTERCONSULTA")],
    ["Más adelante o sin fecha", todos.filter((p) => !p.urgente && !estaVencido(p) && p.vence?.slice(0, 10) !== hoyMismo && p.tipo !== "INTERCONSULTA")],
  ];
  vaciar(
    contenedor,
    h(
      "article",
      { class: "ficha" },
      h(
        "header",
        { class: "ficha__cabecera" },
        h("a", { href: "#/", class: "ficha__volver" }, "← Mi sala"),
        h("h1", { class: "ficha__alias" }, "Pendientes de la sala"),
        h("p", { class: "ficha__linea" }, todos.length ? `${todos.length} abiertos` : "No hay pendientes abiertos."),
      ),
      ...grupos
        .filter(([, lista]) => lista.length)
        .map(([titulo, lista]) =>
          h("section", { class: "bloque" }, h("h2", {}, titulo, h("span", { class: "contador" }, String(lista.length))), h("ul", { class: "lista-pendientes" }, ...lista.map((p) => itemPendiente(p, { conPaciente: true })))),
        ),
    ),
  );
}
