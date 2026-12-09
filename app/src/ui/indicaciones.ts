// Hoja de indicaciones. Cada sección se guarda al salir del campo; vaciarla la borra.
// Las plantillas solo llenan secciones vacías y avisan cuáles respetaron.

import * as almacen from "../db/almacen";
import type { Episodio } from "../dominio/episodios";
import {
  aplicarPlantilla,
  diaDeTratamiento,
  eliminarPlantilla,
  enlaceLaficha,
  guardarIndicacion,
  guardarPlantilla,
  hojaComoTexto,
  listarIndicaciones,
  listarPlantillas,
  plantillaDesdePaciente,
  SECCIONES,
  type Grupo,
  type Plantilla,
} from "../dominio/indicaciones";
import { hoy } from "../dominio/comun";
import { abrirDialogo, aviso, campo, h, mensajeDeError } from "./dom";

const abiertas = new Set<string>();

function filas(texto: string): number {
  return Math.min(8, Math.max(1, texto.split("\n").length, Math.ceil(texto.length / 60)));
}

export function seccionIndicaciones(e: Episodio): HTMLElement {
  const hoja = listarIndicaciones(almacen.base(), e.id);
  const editable = e.estado === "ACTIVO" || e.estado === "TRASLADO";
  const grupos = [...new Set(SECCIONES.map((s) => s.grupo))] as Grupo[];
  const plantillas = listarPlantillas(almacen.base());

  const guardar = async (codigo: string, texto: string, inicio: string | null) => {
    try {
      await almacen.cambiar((b) => guardarIndicacion(b, e.id, codigo, texto, inicio));
    } catch (error) {
      aviso(mensajeDeError(error), "error");
    }
  };

  const secciones = grupos.map((grupo) =>
    h(
      "fieldset",
      { class: "hoja__grupo" },
      h("legend", {}, grupo),
      ...SECCIONES.filter((s) => s.grupo === grupo).map((s) => {
        const actual = hoja.get(s.codigo);
        const url = enlaceLaficha(s);
        const area = h("textarea", { id: `ind-${s.codigo}`, rows: filas(actual?.texto ?? ""), maxlength: 2000, placeholder: s.ayuda, disabled: !editable }, actual?.texto ?? "");
        const fecha = s.cuentaDias ? h("input", { type: "date", id: `ind-${s.codigo}-inicio`, max: hoy(), value: actual?.inicio ?? "", "aria-label": `Inicio de ${s.nombre}`, disabled: !editable }) : null;
        area.addEventListener("input", () => (area.rows = filas(area.value)));
        const alCambiar = () => {
          if (area.value.trim() === (actual?.texto ?? "") && (fecha?.value || null) === (actual?.inicio ?? null)) return;
          void guardar(s.codigo, area.value, fecha?.value || null);
        };
        area.addEventListener("change", alCambiar);
        fecha?.addEventListener("change", alCambiar);
        const dia = s.cuentaDias ? diaDeTratamiento(actual?.inicio ?? null) : null;
        return h(
          "div",
          { class: `hoja__seccion${actual ? " hoja__seccion--llena" : ""}` },
          h(
            "div",
            { class: "hoja__rotulo" },
            h("label", { for: `ind-${s.codigo}` }, s.nombre),
            dia ? h("span", { class: "etiqueta" }, `Día ${dia}`) : null,
            url ? h("a", { href: url, target: "_blank", rel: "noopener noreferrer", class: "enlace-externo enlace-externo--chico" }, "laficha") : null,
          ),
          area,
          fecha ? h("label", { class: "hoja__inicio" }, "Inicio ", fecha, actual && !actual.inicio ? h("small", { class: "falta" }, " sin fecha, no se cuentan días") : null) : null,
        );
      }),
    ),
  );

  const selector = h("select", { "aria-label": "Plantilla" }, h("option", { value: "" }, plantillas.length ? "Aplicar plantilla…" : "Sin plantillas"), ...plantillas.map((p) => h("option", { value: p.id }, p.nombre)));
  selector.disabled = !plantillas.length;
  selector.addEventListener("change", async () => {
    const id = selector.value;
    if (!id) return;
    try {
      const r = await almacen.cambiar((b) => aplicarPlantilla(b, e.id, id));
      const partes = [r.copiadas.length ? `Se agregaron ${r.copiadas.length} secciones.` : "No se agregó nada.", r.respetadas.length ? `Se respetó lo que ya tenías en ${r.respetadas.join(", ")}.` : ""];
      aviso(partes.join(" ").trim());
    } catch (error) {
      aviso(mensajeDeError(error), "error");
    }
  });

  const llenas = hoja.size;
  return h(
    "details",
    {
      class: "bloque bloque--plegable",
      open: abiertas.has(e.id),
      ontoggle: (ev: Event) => ((ev.target as HTMLDetailsElement).open ? abiertas.add(e.id) : abiertas.delete(e.id)),
    },
    h("summary", {}, h("h2", { id: "titulo-indicaciones" }, "Indicaciones"), h("span", { class: "tenue" }, llenas ? `${llenas} ${llenas === 1 ? "sección" : "secciones"}` : "Hoja vacía")),
    h(
      "div",
      { class: "botonera" },
      editable ? selector : null,
      h(
        "button",
        {
          type: "button",
          class: "boton boton--chico",
          disabled: !llenas,
          onclick: async () => {
            try {
              await navigator.clipboard.writeText(hojaComoTexto(almacen.base(), e.id));
              aviso("Hoja copiada. Pégala en el sistema del hospital y revísala ahí.");
            } catch {
              aviso("No se pudo copiar. Tu navegador no dio permiso.", "error");
            }
          },
        },
        "Copiar hoja",
      ),
      h(
        "button",
        {
          type: "button",
          class: "boton boton--chico boton--tenue",
          disabled: !llenas,
          onclick: () => {
            const nombre = prompt("Nombre de la plantilla (por ejemplo, la patología):", e.motivo ?? "");
            if (!nombre) return;
            almacen
              .cambiar((b) => plantillaDesdePaciente(b, e.id, nombre))
              .then((p) => aviso(`Plantilla «${p.nombre}» guardada.`))
              .catch((error: unknown) => aviso(mensajeDeError(error), "error"));
          },
        },
        "Guardar como plantilla",
      ),
    ),
    h("p", { class: "formulario__nota" }, "Escribe solo lo indicado. Lo que dejes vacío no aparece en la hoja. Se guarda al salir de cada campo."),
    h("div", { class: "hoja" }, ...secciones),
  );
}

/** Lista y edición de plantillas, en Ajustes. */
export function seccionPlantillas(): HTMLElement {
  const plantillas = listarPlantillas(almacen.base());
  return h(
    "section",
    { class: "bloque", "aria-labelledby": "titulo-plantillas" },
    h("div", { class: "bloque__cabecera" }, h("h2", { id: "titulo-plantillas" }, "Plantillas de indicaciones"), h("button", { type: "button", class: "boton boton--chico", onclick: () => editarPlantilla(null) }, "+ Plantilla")),
    h("p", { class: "tenue" }, "Tus indicaciones tipo por patología. Al aplicarlas solo llenan secciones vacías; revísalas para cada paciente."),
    plantillas.length
      ? h(
          "ul",
          { class: "lista-simple lista-simple--acciones" },
          ...plantillas.map((p) =>
            h("li", {}, h("button", { type: "button", class: "enlace", onclick: () => editarPlantilla(p) }, p.nombre), h("span", { class: "tenue" }, ` · ${Object.keys(p.secciones).length} secciones`)),
          ),
        )
      : h("p", { class: "tenue" }, "Aún no tienes plantillas. También puedes guardar la hoja de un paciente como plantilla."),
  );
}

function editarPlantilla(p: Plantilla | null): void {
  abrirDialogo(p ? `Plantilla: ${p.nombre}` : "Nueva plantilla", (cerrar) => {
    const nombre = h("input", { name: "nombre", required: true, minlength: 2, maxlength: 160, value: p?.nombre ?? "" });
    const areas = SECCIONES.map((s) => [s.codigo, h("textarea", { rows: filas(p?.secciones[s.codigo] ?? ""), maxlength: 2000, placeholder: s.ayuda }, p?.secciones[s.codigo] ?? "")] as const);
    return h(
      "form",
      {
        class: "formulario",
        onsubmit: async (ev: Event) => {
          ev.preventDefault();
          try {
            await almacen.cambiar((b) => guardarPlantilla(b, { id: p?.id, nombre: nombre.value, secciones: Object.fromEntries(areas.map(([c, a]) => [c, a.value])) }));
            aviso("Plantilla guardada.");
            cerrar();
          } catch (error) {
            aviso(mensajeDeError(error), "error");
          }
        },
      },
      campo("Nombre", nombre),
      ...areas.map(([codigo, area]) => campo(SECCIONES.find((s) => s.codigo === codigo)!.nombre, area)),
      h(
        "div",
        { class: "formulario__acciones" },
        p
          ? h(
              "button",
              {
                type: "button",
                class: "boton boton--peligro",
                style: "margin-right:auto",
                onclick: async () => {
                  if (!confirm(`¿Eliminar la plantilla «${p.nombre}»? Las hojas donde ya se aplicó no cambian.`)) return;
                  await almacen.cambiar((b) => eliminarPlantilla(b, p.id));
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
  });
}
