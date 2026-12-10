// Laboratorio en la ficha: últimos valores con el anterior, registro rápido por nombre
// cotidiano o texto pegado, y curva por examen. Sin rangos ni colores de «alterado».

import * as almacen from "../db/almacen";
import { hoy } from "../dominio/comun";
import type { Episodio } from "../dominio/episodios";
import {
  buscarExamen,
  crearExamenPropio,
  eliminarResultado,
  examen,
  formatoValor,
  interpretarTexto,
  registrarResultados,
  serie,
  ultimosPorExamen,
  type Examen,
  type Resultado,
} from "../dominio/laboratorio";
import { abrirDialogo, aviso, campo, fechaCorta, h, mensajeDeError, vaciar } from "./dom";

const FRECUENTES = ["hb", "wbc", "platelets", "crp", "creatinine", "bun", "sodium", "potassium", "glucose", "bilirubin-total", "lactate"];
const SVG = "http://www.w3.org/2000/svg";

export function cuandoFue(r: Pick<Resultado, "fecha" | "hora">): string {
  return `${r.fecha === hoy() ? "hoy" : fechaCorta(r.fecha)}${r.hora ? ` ${r.hora}` : ""}`;
}

function cambio(actual: Resultado, anterior: Resultado | null): string {
  if (!anterior || actual.valor === null || anterior.valor === null) return "";
  if (actual.valor === anterior.valor) return "=";
  return actual.valor > anterior.valor ? "↑" : "↓";
}

export function seccionLaboratorio(e: Episodio): HTMLElement {
  const ultimos = ultimosPorExamen(almacen.base(), e.id);
  const activo = e.estado === "ACTIVO" || e.estado === "TRASLADO";
  const grupos = [...new Set(ultimos.map((u) => u.grupo))];
  return h(
    "section",
    { class: "bloque", "aria-labelledby": "titulo-laboratorio" },
    h(
      "div",
      { class: "bloque__cabecera" },
      h("h2", { id: "titulo-laboratorio" }, "Laboratorio"),
      activo
        ? h(
            "div",
            { class: "botonera" },
            h("button", { type: "button", class: "boton boton--chico", onclick: () => pegarTexto(e) }, "Pegar texto"),
            h("button", { type: "button", class: "boton boton--chico", "aria-label": "Registrar exámenes", onclick: () => registrar(e) }, "+ Registrar"),
          )
        : null,
    ),
    ultimos.length
      ? h(
          "table",
          { class: "tabla-lab" },
          h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Examen"), h("th", { scope: "col" }, "Último"), h("th", { scope: "col" }, "Anterior"))),
          ...grupos.map((g) =>
            h(
              "tbody",
              {},
              h("tr", { class: "tabla-lab__grupo" }, h("th", { colspan: 3, scope: "colgroup" }, g)),
              ...ultimos
                .filter((u) => u.grupo === g)
                .map((u) =>
                  h(
                    "tr",
                    {},
                    h(
                      "th",
                      { scope: "row" },
                      u.cantidad > 1 || u.actual.valor !== null
                        ? h("button", { type: "button", class: "enlace", onclick: () => verCurva(e, u.examen), "aria-label": `Ver evolución de ${u.nombre}` }, u.nombre)
                        : u.nombre,
                    ),
                    h(
                      "td",
                      {},
                      h("span", { class: "tabla-lab__valor" }, formatoValor(u.actual), u.unidad ? h("small", {}, ` ${u.unidad}`) : null),
                      h("small", { class: "tenue" }, ` ${cuandoFue(u.actual)}`),
                    ),
                    h(
                      "td",
                      { class: "tenue" },
                      u.anterior ? [h("span", { "aria-hidden": "true" }, `${cambio(u.actual, u.anterior)} `), `${formatoValor(u.anterior)} · ${cuandoFue(u.anterior)}`] : "—",
                    ),
                  ),
                ),
            ),
          ),
        )
      : h("p", { class: "tenue" }, "Sin exámenes registrados."),
  );
}

interface FilaEditable {
  examen: Examen;
  valor: string;
  unidad: string | null;
}

/** Registro de una toma: fecha de hoy, hora opcional, uno o varios exámenes. */
export function registrar(e: Episodio, iniciales: FilaEditable[] = [], noReconocidos: string[] = []): void {
  abrirDialogo("Registrar exámenes", (cerrar) => {
    const filas: FilaEditable[] = [...iniciales];
    const fecha = h("input", { type: "date", name: "fecha", value: hoy(), max: hoy(), required: true });
    const hora = h("input", { type: "time", name: "hora" });
    const buscador = h("input", { type: "search", placeholder: "Hb, PCR, creatinina…", "aria-label": "Buscar examen", autocomplete: "off", id: "buscar-examen", autofocus: !iniciales.length });
    const resultados = h("div", { class: "chips", role: "group", "aria-label": "Exámenes encontrados" });
    const lista = h("div", { class: "toma" });

    const agregar = (ex: Examen) => {
      if (!filas.some((f) => f.examen.codigo === ex.codigo)) filas.push({ examen: ex, valor: "", unidad: ex.unidad });
      buscador.value = "";
      dibujarResultados();
      dibujarFilas();
      lista.querySelector<HTMLInputElement>(`[data-codigo="${ex.codigo}"]`)?.focus();
    };

    const dibujarResultados = () => {
      const q = buscador.value.trim();
      const encontrados = q ? buscarExamen(almacen.base(), q, 6) : FRECUENTES.map((c) => examen(almacen.base(), c));
      vaciar(
        resultados,
        ...encontrados.map((ex) => h("button", { type: "button", class: "chip", onclick: () => agregar(ex) }, ex.nombre)),
        q && !encontrados.some((x) => x.nombre.toLowerCase() === q.toLowerCase())
          ? h(
              "button",
              {
                type: "button",
                class: "chip chip--nuevo",
                onclick: async () => {
                  try {
                    const nuevo = await almacen.cambiar((b) => crearExamenPropio(b, { nombre: q }));
                    agregar(nuevo);
                  } catch (error) {
                    aviso(mensajeDeError(error), "error");
                  }
                },
              },
              `+ Agregar «${q}» al catálogo`,
            )
          : null,
      );
    };

    const dibujarFilas = () => {
      vaciar(
        lista,
        filas.length
          ? filas.map((f, i) => {
              const valor =
                f.examen.tipo === "N"
                  ? h("input", { inputmode: "decimal", value: f.valor, "data-codigo": f.examen.codigo, "aria-label": `Valor de ${f.examen.nombre}`, autocomplete: "off", class: "toma__valor" })
                  : h("textarea", { rows: 2, "data-codigo": f.examen.codigo, "aria-label": `Resultado de ${f.examen.nombre}`, class: "toma__valor" }, f.valor);
              valor.addEventListener("input", () => (f.valor = valor.value));
              const unidad = h("input", { value: f.unidad ?? "", "aria-label": `Unidad de ${f.examen.nombre}`, class: "toma__unidad", autocomplete: "off", placeholder: "unidad" });
              unidad.addEventListener("input", () => (f.unidad = unidad.value.trim() || null));
              return h(
                "div",
                { class: "toma__fila" },
                h("span", { class: "toma__nombre" }, f.examen.nombre),
                valor,
                f.examen.tipo === "N" ? unidad : null,
                h("button", { type: "button", class: "boton-icono", "aria-label": `Quitar ${f.examen.nombre}`, onclick: () => { filas.splice(i, 1); dibujarFilas(); } }, "×"),
              );
            })
          : h("p", { class: "tenue" }, "Busca un examen o toca uno de los frecuentes."),
      );
    };

    buscador.addEventListener("input", dibujarResultados);
    buscador.addEventListener("keydown", (ev) => {
      if (ev.key !== "Enter") return;
      ev.preventDefault();
      const primero = buscarExamen(almacen.base(), buscador.value, 1)[0];
      if (primero) agregar(primero);
    });
    dibujarResultados();
    dibujarFilas();

    return h(
      "form",
      {
        class: "formulario",
        onsubmit: async (ev: Event) => {
          ev.preventDefault();
          try {
            const guardados = await almacen.cambiar((b) =>
              registrarResultados(b, e.id, { fecha: fecha.value, hora: hora.value, filas: filas.map((f) => ({ codigo: f.examen.codigo, valor: f.valor, unidad: f.unidad })) }),
            );
            aviso(`${guardados.length} ${guardados.length === 1 ? "resultado guardado" : "resultados guardados"}.`);
            cerrar();
          } catch (error) {
            aviso(mensajeDeError(error), "error");
          }
        },
      },
      h("div", { class: "formulario__fila" }, campo("Fecha de la toma", fecha), campo("Hora (opcional)", hora)),
      noReconocidos.length ? h("p", { class: "formulario__nota alerta" }, `No se reconoció: ${noReconocidos.join(", ")}. Agrégalos a mano si corresponde.`) : null,
      campo("Agregar examen", buscador),
      resultados,
      lista,
      h("div", { class: "formulario__acciones" }, h("button", { type: "button", class: "boton boton--tenue", onclick: cerrar }, "Cancelar"), h("button", { type: "submit", class: "boton boton--primario" }, "Guardar")),
    );
  });
}

function pegarTexto(e: Episodio): void {
  abrirDialogo("Pegar resultados", (cerrar) => {
    const area = h("textarea", { rows: 6, placeholder: "Hb 11,2  GB 14,3  PCR 85  crea 1,1  Na 138  K 4,1", "aria-label": "Texto con resultados" });
    return h(
      "form",
      {
        class: "formulario",
        onsubmit: (ev: Event) => {
          ev.preventDefault();
          const r = interpretarTexto(almacen.base(), area.value);
          if (!r.filas.length) {
            aviso("No se reconoció ningún examen con su valor.", "error");
            return;
          }
          cerrar();
          registrar(
            e,
            r.filas.map((f) => ({ examen: examen(almacen.base(), f.codigo), valor: f.valor.replace(".", ","), unidad: f.unidad })),
            r.sinReconocer,
          );
        },
      },
      h("p", { class: "formulario__nota" }, "Pega o escribe los resultados como los anotas: abreviatura y valor. Ronda arma la lista y tú la revisas antes de guardar."),
      area,
      h("div", { class: "formulario__acciones" }, h("button", { type: "button", class: "boton boton--tenue", onclick: cerrar }, "Cancelar"), h("button", { type: "submit", class: "boton boton--primario" }, "Revisar")),
    );
  });
}

function verCurva(e: Episodio, codigo: string): void {
  const series = serie(almacen.base(), e.id, codigo);
  const nombre = [...series.values()][0]?.[0]?.nombre ?? "Examen";
  abrirDialogo(nombre, (cerrar) =>
    h(
      "div",
      { class: "formulario" },
      ...[...series.entries()].map(([unidad, filas]) =>
        h(
          "section",
          { class: "curva" },
          series.size > 1 ? h("h3", {}, unidad || "Sin unidad") : null,
          filas.some((f) => f.valor !== null) && filas.length > 1 ? grafico(filas, unidad) : null,
          h(
            "table",
            { class: "tabla-lab" },
            h("caption", { class: "oculto-visual" }, `Valores de ${nombre}${unidad ? ` en ${unidad}` : ""}`),
            h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Toma"), h("th", { scope: "col" }, "Valor"), h("th", { scope: "col" }, h("span", { class: "oculto-visual" }, "Acciones")))),
            h(
              "tbody",
              {},
              ...[...filas].reverse().map((r) =>
                h(
                  "tr",
                  {},
                  h("td", {}, cuandoFue(r)),
                  h("td", {}, formatoValor(r), unidad ? h("small", {}, ` ${unidad}`) : null),
                  h(
                    "td",
                    {},
                    h(
                      "button",
                      {
                        type: "button",
                        class: "enlace enlace--peligro",
                        onclick: async () => {
                          if (!confirm(`¿Eliminar ${nombre} ${formatoValor(r)} del ${cuandoFue(r)}?`)) return;
                          await almacen.cambiar((b) => eliminarResultado(b, r.id));
                          cerrar();
                          if (serie(almacen.base(), e.id, codigo).size) verCurva(e, codigo);
                        },
                      },
                      "Eliminar",
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

/** Curva de una sola serie: línea de 2 px, puntos de 8 px, eje recesivo, valor al tocar. */
export function grafico(filas: Resultado[], unidad: string): HTMLElement {
  const puntos = filas.filter((f) => f.valor !== null) as (Resultado & { valor: number })[];
  const ancho = Math.max(300, Math.min(560, window.innerWidth - 48)); // texto del eje a tamaño real
  const alto = 200;
  const m = { arriba: 16, derecha: 56, abajo: 28, izquierda: 44 };
  const valores = puntos.map((p) => p.valor);
  let min = Math.min(...valores);
  let max = Math.max(...valores);
  if (min === max) {
    min -= Math.abs(min) * 0.1 || 1;
    max += Math.abs(max) * 0.1 || 1;
  }
  const margen = (max - min) * 0.12;
  min -= margen;
  max += margen;
  const x = (i: number) => m.izquierda + (puntos.length === 1 ? 0 : (i / (puntos.length - 1)) * (ancho - m.izquierda - m.derecha));
  const y = (v: number) => m.arriba + (1 - (v - min) / (max - min)) * (alto - m.arriba - m.abajo);
  const fmt = (v: number) => new Intl.NumberFormat("es-CL", { maximumSignificantDigits: 3 }).format(v);

  const el = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, texto?: string) => {
    const n = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    if (texto !== undefined) n.textContent = texto;
    return n;
  };
  const svg = el("svg", { viewBox: `0 0 ${ancho} ${alto}`, class: "grafico", role: "img", "aria-label": `Curva con ${puntos.length} valores${unidad ? ` en ${unidad}` : ""}; la tabla de abajo tiene los mismos datos.` });
  const marcas = [min + margen, (min + max) / 2, max - margen];
  for (const v of marcas) {
    svg.append(el("line", { x1: m.izquierda, x2: ancho - m.derecha, y1: y(v), y2: y(v), class: "grafico__rejilla" }));
    svg.append(el("text", { x: m.izquierda - 6, y: y(v) + 4, class: "grafico__eje", "text-anchor": "end" }, fmt(v)));
  }
  const primero = puntos[0]!;
  const ultimo = puntos[puntos.length - 1]!;
  svg.append(el("text", { x: x(0), y: alto - 8, class: "grafico__eje", "text-anchor": "start" }, cuandoFue(primero)));
  if (puntos.length > 1) svg.append(el("text", { x: x(puntos.length - 1), y: alto - 8, class: "grafico__eje", "text-anchor": "end" }, cuandoFue(ultimo)));
  svg.append(el("polyline", { points: puntos.map((p, i) => `${x(i)},${y(p.valor)}`).join(" "), class: "grafico__linea" }));
  puntos.forEach((p, i) => svg.append(el("circle", { cx: x(i), cy: y(p.valor), r: 4, class: "grafico__punto" })));
  svg.append(el("text", { x: x(puntos.length - 1) + 8, y: y(ultimo.valor) + 4, class: "grafico__etiqueta" }, fmt(ultimo.valor)));

  // Capa de lectura: al pasar o tocar, el punto más cercano muestra valor y toma.
  const guia = el("line", { y1: m.arriba, y2: alto - m.abajo, class: "grafico__guia", visibility: "hidden" });
  const marca = el("circle", { r: 6, class: "grafico__marca", visibility: "hidden" });
  svg.append(guia, marca);
  const globo = h("div", { class: "grafico__globo", hidden: true, role: "status" });
  const caja = h("div", { class: "grafico-caja" }, svg as unknown as HTMLElement, globo);
  const mostrar = (clientX: number) => {
    const r = svg.getBoundingClientRect();
    const px = ((clientX - r.left) / r.width) * ancho;
    let i = 0;
    for (let j = 1; j < puntos.length; j++) if (Math.abs(x(j) - px) < Math.abs(x(i) - px)) i = j;
    const p = puntos[i]!;
    for (const n of [guia]) n.setAttribute("x1", String(x(i))), n.setAttribute("x2", String(x(i)));
    marca.setAttribute("cx", String(x(i)));
    marca.setAttribute("cy", String(y(p.valor)));
    guia.setAttribute("visibility", "visible");
    marca.setAttribute("visibility", "visible");
    globo.textContent = `${formatoValor(p)}${unidad ? ` ${unidad}` : ""} · ${cuandoFue(p)}`;
    globo.hidden = false;
    globo.style.left = `${(x(i) / ancho) * 100}%`;
    globo.style.top = `${(y(p.valor) / alto) * 100}%`;
  };
  const ocultar = () => {
    guia.setAttribute("visibility", "hidden");
    marca.setAttribute("visibility", "hidden");
    globo.hidden = true;
  };
  svg.addEventListener("pointermove", (ev) => mostrar(ev.clientX));
  svg.addEventListener("pointerdown", (ev) => mostrar(ev.clientX));
  svg.addEventListener("pointerleave", ocultar);
  return caja;
}
