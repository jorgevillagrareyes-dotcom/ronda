// Estudios y procedimientos; cirugía con lista preoperatoria y protocolo, solo si se programó.

import * as almacen from "../db/almacen";
import { hoy } from "../dominio/comun";
import type { Episodio } from "../dominio/episodios";
import {
  actualizarEstudio,
  crearEstudio,
  eliminarEstudio,
  ESTUDIOS_FRECUENTES,
  listarEstudios,
  NOMBRE_ESTADO_ESTUDIO,
  NOMBRE_TIPO_ESTUDIO,
  type Estudio,
  type EstadoEstudio,
  type TipoEstudio,
} from "../dominio/estudios";
import {
  editarPreop,
  eliminarCirugia,
  faltantes,
  ITEMS_PREOP,
  listaDe,
  listarCirugias,
  marcarItem,
  programarCirugia,
  registrarOperatorio,
  reprogramarCirugia,
  suspenderCirugia,
  type Cirugia,
  type EstadoItem,
} from "../dominio/cirugias";
import { abrirDialogo, aviso, campo, datosDe, fechaCorta, h, mensajeDeError } from "./dom";

async function hacer<T>(trabajo: Parameters<typeof almacen.cambiar<T>>[0], mensaje?: string): Promise<boolean> {
  try {
    await almacen.cambiar(trabajo);
    if (mensaje) aviso(mensaje);
    return true;
  } catch (error) {
    aviso(mensajeDeError(error), "error");
    return false;
  }
}

const acciones = (cerrar: () => void, ...extra: (HTMLElement | null)[]) =>
  h("div", { class: "formulario__acciones" }, ...extra, h("button", { type: "button", class: "boton boton--tenue", onclick: cerrar }, "Cancelar"), h("button", { type: "submit", class: "boton boton--primario" }, "Guardar"));

function fechaHora(valor: string | null): string {
  if (!valor) return "";
  const [f, hora] = valor.split("T");
  return `${f === hoy() ? "hoy" : fechaCorta(f!)}${hora ? ` ${hora}` : ""}`;
}

// ── Estudios ───────────────────────────────────────────────────────────────────────

let verInformados = false;

export function seccionEstudios(e: Episodio): HTMLElement {
  const estudios = listarEstudios(almacen.base(), e.id);
  const esperando = estudios.filter((x) => x.estado === "SOLICITADO" || x.estado === "REALIZADO");
  const resto = estudios.filter((x) => x.estado === "INFORMADO" || x.estado === "CANCELADO");
  const relevantes = resto.filter((x) => x.relevante && x.estado === "INFORMADO");
  const otros = resto.filter((x) => !relevantes.includes(x));
  const activo = e.estado === "ACTIVO" || e.estado === "TRASLADO";
  return h(
    "section",
    { class: "bloque", "aria-labelledby": "titulo-estudios" },
    h(
      "div",
      { class: "bloque__cabecera" },
      h("h2", { id: "titulo-estudios" }, "Estudios y procedimientos"),
      activo ? h("button", { type: "button", class: "boton boton--chico", onclick: () => formularioEstudio(e, null) }, "+ Estudio") : null,
    ),
    estudios.length ? null : h("p", { class: "tenue" }, "Sin estudios registrados."),
    esperando.length || relevantes.length ? h("ul", { class: "lista-estudios" }, ...[...esperando, ...relevantes].map((x) => itemEstudio(e, x))) : null,
    otros.length
      ? h(
          "details",
          { class: "cerrados", open: verInformados, ontoggle: (ev: Event) => (verInformados = (ev.target as HTMLDetailsElement).open) },
          h("summary", {}, `Otros informados (${otros.length})`),
          h("ul", { class: "lista-estudios" }, ...otros.map((x) => itemEstudio(e, x))),
        )
      : null,
  );
}

function itemEstudio(e: Episodio, x: Estudio): HTMLElement {
  return h(
    "li",
    { class: `estudio estudio--${x.estado.toLowerCase()}` },
    h(
      "div",
      { class: "estudio__cabecera" },
      h("button", { type: "button", class: "enlace estudio__nombre", onclick: () => formularioEstudio(e, x) }, x.nombre),
      x.relevante ? h("span", { class: "etiqueta etiqueta--urgente" }, "Relevante") : null,
      h("span", { class: "etiqueta etiqueta--tenue" }, NOMBRE_ESTADO_ESTUDIO[x.estado]),
      x.fecha ? h("span", { class: "tenue" }, fechaCorta(x.fecha)) : null,
    ),
    x.informe ? h("p", { class: "texto-libre estudio__informe" }, x.informe) : null,
  );
}

export function formularioEstudio(e: Episodio, x: Estudio | null): void {
  abrirDialogo(x ? x.nombre : "Nuevo estudio o procedimiento", (cerrar) => {
    const formulario: HTMLFormElement = h(
      "form",
      {
        class: "formulario",
        onsubmit: async (ev: Event) => {
          ev.preventDefault();
          const d = datosDe(formulario);
          const ok = await hacer((b) => (x ? actualizarEstudio(b, x.id, x.version, d) : crearEstudio(b, e.id, d)), x ? "Estudio actualizado." : "Estudio anotado.");
          if (ok) cerrar();
        },
      },
      campo("Estudio o procedimiento", h("input", { name: "nombre", list: "lista-estudios", required: true, minlength: 2, maxlength: 200, value: x?.nombre ?? "", autocomplete: "off" })),
      h("datalist", { id: "lista-estudios" }, ...ESTUDIOS_FRECUENTES.map((n) => h("option", { value: n }))),
      h(
        "div",
        { class: "formulario__fila" },
        campo("Tipo", h("select", { name: "tipo" }, ...(Object.keys(NOMBRE_TIPO_ESTUDIO) as TipoEstudio[]).map((t) => h("option", { value: t, selected: (x?.tipo ?? "IMAGEN") === t }, NOMBRE_TIPO_ESTUDIO[t])))),
        campo("Estado", h("select", { name: "estado" }, ...(Object.keys(NOMBRE_ESTADO_ESTUDIO) as EstadoEstudio[]).map((t) => h("option", { value: t, selected: (x?.estado ?? "SOLICITADO") === t }, NOMBRE_ESTADO_ESTUDIO[t])))),
        campo("Fecha", h("input", { type: "date", name: "fecha", value: x?.fecha ?? "" })),
      ),
      campo("Informe (transcrito)", h("textarea", { name: "informe", rows: 5, maxlength: 12000 }, x?.informe ?? ""), "Copia la conclusión del informe. Ronda no la resume."),
      h("label", { class: "casilla" }, h("input", { type: "checkbox", name: "relevante", checked: !!x?.relevante }), " Hallazgo relevante: mostrarlo siempre arriba"),
      acciones(
        cerrar,
        x
          ? h(
              "button",
              {
                type: "button",
                class: "boton boton--peligro",
                style: "margin-right:auto",
                onclick: async () => {
                  if (!confirm(`¿Eliminar «${x.nombre}»?`)) return;
                  if (await hacer((b) => eliminarEstudio(b, x.id))) cerrar();
                },
              },
              "Eliminar",
            )
          : null,
      ),
    );
    return formulario;
  });
}

// ── Cirugía ────────────────────────────────────────────────────────────────────────

const NOMBRE_ITEM: Record<EstadoItem, string> = { LISTO: "Listo", PENDIENTE: "Pendiente", NO_APLICA: "No aplica" };

/** Solo existe si hay una cirugía registrada. */
export function seccionCirugias(e: Episodio): HTMLElement | null {
  const cirugias = listarCirugias(almacen.base(), e.id);
  if (!cirugias.length) return null;
  return h(
    "section",
    { class: "bloque", "aria-labelledby": "titulo-cirugia" },
    h("div", { class: "bloque__cabecera" }, h("h2", { id: "titulo-cirugia" }, "Cirugía")),
    ...cirugias.map((c) => tarjetaCirugia(e, c)),
  );
}

function tarjetaCirugia(e: Episodio, c: Cirugia): HTMLElement {
  const lista = listaDe(c);
  const falta = faltantes(c);
  const encabezado = h(
    "div",
    { class: "problema__cabecera" },
    h("h3", { class: "problema__titulo" }, c.procedimiento),
    c.caracter ? h("span", { class: "etiqueta" }, c.caracter === "URGENTE" ? "Urgente" : "Electiva") : null,
    h("span", { class: "etiqueta etiqueta--tenue" }, c.estado === "PROGRAMADA" ? (c.programada ? `Programada ${fechaHora(c.programada)}` : "Sin fecha") : c.estado === "REALIZADA" ? `Realizada ${fechaHora(c.realizada)}` : "Suspendida"),
  );
  if (c.estado === "REALIZADA") {
    return h(
      "article",
      { class: "problema" },
      encabezado,
      dato("Hallazgos", c.hallazgos),
      dato("Drenajes", c.drenajes),
      dato("Indicaciones postoperatorias", c.indicaciones_postop),
      h("div", { class: "botonera" }, h("button", { type: "button", class: "boton boton--chico boton--tenue", onclick: () => operatorio(c) }, "Editar protocolo")),
    );
  }
  if (c.estado === "SUSPENDIDA") {
    return h(
      "article",
      { class: "problema problema--resuelto" },
      encabezado,
      dato("Motivo", c.motivo_suspension),
      h(
        "div",
        { class: "botonera" },
        h("button", { type: "button", class: "boton boton--chico", onclick: () => void hacer((b) => reprogramarCirugia(b, c.id, c.version, null), "Cirugía de vuelta en programadas.") }, "Reprogramar"),
        h(
          "button",
          { type: "button", class: "boton boton--chico boton--peligro", onclick: async () => { if (confirm(`¿Eliminar «${c.procedimiento}»?`)) await hacer((b) => eliminarCirugia(b, c.id)); } },
          "Eliminar",
        ),
      ),
    );
  }
  return h(
    "article",
    { class: "problema", "data-tipo": "PRINCIPAL" },
    encabezado,
    c.notas_preop ? h("p", { class: "texto-libre problema__resumen" }, c.notas_preop) : null,
    h("p", { class: falta.length ? "alerta" : "tenue" }, falta.length ? `Falta registrar ${falta.length} de ${ITEMS_PREOP.length}` : "Lista preoperatoria registrada completa"),
    h(
      "ul",
      { class: "lista-preop" },
      ...ITEMS_PREOP.map(([clave, nombre]) =>
        h(
          "li",
          {},
          h("span", { class: lista[clave] ? "" : "falta" }, nombre),
          h(
            "div",
            { class: "segmentado segmentado--chico", role: "group", "aria-label": nombre },
            ...(["LISTO", "PENDIENTE", "NO_APLICA"] as EstadoItem[]).map((estado) =>
              h(
                "button",
                {
                  type: "button",
                  class: `segmentado__opcion preop--${estado.toLowerCase()}`,
                  "aria-pressed": lista[clave] === estado ? "true" : "false",
                  onclick: () => void hacer((b) => marcarItem(b, c.id, c.version, clave, lista[clave] === estado ? null : estado)),
                },
                NOMBRE_ITEM[estado],
              ),
            ),
          ),
        ),
      ),
    ),
    h("p", { class: "formulario__nota" }, "Registra lo que el equipo informa. Ronda no verifica ni decide si el paciente está apto."),
    h(
      "div",
      { class: "botonera" },
      h("button", { type: "button", class: "boton boton--chico boton--primario", onclick: () => operatorio(c) }, "Registrar cirugía realizada"),
      h("button", { type: "button", class: "boton boton--chico", onclick: () => programar(e, c) }, "Editar"),
      h("button", { type: "button", class: "boton boton--chico boton--tenue", onclick: () => suspender(c) }, "Suspender"),
    ),
  );
}

function dato(etiqueta: string, valor: string | null): HTMLElement {
  return h("div", { class: "problema__plan" }, h("span", { class: "rotulo" }, etiqueta), valor ? h("p", { class: "texto-libre" }, valor) : h("p", { class: "falta" }, "Sin registrar"));
}

export function programar(e: Episodio, c: Cirugia | null): void {
  abrirDialogo(c ? "Editar cirugía" : "Programar cirugía", (cerrar) => {
    const [fecha, hora] = (c?.programada ?? "").split("T");
    const formulario: HTMLFormElement = h(
      "form",
      {
        class: "formulario",
        onsubmit: async (ev: Event) => {
          ev.preventDefault();
          const d = datosDe(formulario);
          const datos = { ...d, programada: d.fecha ? (d.hora ? `${d.fecha}T${d.hora}` : d.fecha) : null };
          if (await hacer((b) => (c ? editarPreop(b, c.id, c.version, datos) : programarCirugia(b, e.id, datos)), c ? "Cirugía actualizada." : "Cirugía programada.")) cerrar();
        },
      },
      campo("Cirugía planificada", h("input", { name: "procedimiento", required: true, minlength: 2, maxlength: 300, value: c?.procedimiento ?? "", autocomplete: "off" })),
      h(
        "div",
        { class: "formulario__fila" },
        campo("Carácter", h("select", { name: "caracter" }, h("option", { value: "" }, "Sin registrar"), h("option", { value: "ELECTIVA", selected: c?.caracter === "ELECTIVA" }, "Electiva"), h("option", { value: "URGENTE", selected: c?.caracter === "URGENTE" }, "Urgente"))),
        campo("Fecha", h("input", { type: "date", name: "fecha", value: fecha ?? "" })),
        campo("Hora", h("input", { type: "time", name: "hora", value: hora ?? "" })),
      ),
      campo("Notas preoperatorias", h("textarea", { name: "notas_preop", rows: 3, maxlength: 4000 }, c?.notas_preop ?? ""), "Riesgos, coordinaciones, lo que el equipo debe saber."),
      acciones(cerrar),
    );
    return formulario;
  });
}

function operatorio(c: Cirugia): void {
  abrirDialogo("Cirugía realizada", (cerrar) => {
    const [fecha, hora] = (c.realizada ?? hoy()).split("T");
    const formulario: HTMLFormElement = h(
      "form",
      {
        class: "formulario",
        onsubmit: async (ev: Event) => {
          ev.preventDefault();
          const d = datosDe(formulario);
          if (await hacer((b) => registrarOperatorio(b, c.id, c.version, { ...d, realizada: d.hora ? `${d.fecha}T${d.hora}` : d.fecha }), "Cirugía registrada. El día postoperatorio se cuenta desde hoy.")) cerrar();
        },
      },
      campo("Cirugía realizada", h("input", { name: "procedimiento", required: true, value: c.procedimiento })),
      h("div", { class: "formulario__fila" }, campo("Fecha", h("input", { type: "date", name: "fecha", value: fecha ?? hoy(), max: hoy(), required: true })), campo("Hora", h("input", { type: "time", name: "hora", value: hora ?? "" }))),
      campo("Hallazgos", h("textarea", { name: "hallazgos", rows: 4, maxlength: 12000 }, c.hallazgos ?? "")),
      campo("Drenajes", h("textarea", { name: "drenajes", rows: 2, maxlength: 4000 }, c.drenajes ?? "")),
      campo("Indicaciones postoperatorias", h("textarea", { name: "indicaciones_postop", rows: 4, maxlength: 12000 }, c.indicaciones_postop ?? "")),
      acciones(cerrar),
    );
    return formulario;
  });
}

function suspender(c: Cirugia): void {
  const motivo = prompt(`¿Por qué se suspende «${c.procedimiento}»?`);
  if (motivo === null) return;
  void hacer((b) => suspenderCirugia(b, c.id, c.version, motivo), "Cirugía suspendida.");
}
