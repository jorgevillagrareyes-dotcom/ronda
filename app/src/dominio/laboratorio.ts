// Laboratorio: búsqueda por nombre cotidiano, fecha de hoy por defecto, hora opcional,
// unidad editable junto al valor y curvas por examen y unidad.
//
// Ronda no define rangos de referencia ni marca valores como altos o bajos: muestra el
// valor, el anterior y la curva. La lectura es del médico.

import { ALIAS, CATALOGO } from "../datos/examenes";
import type { Base } from "../db/sqlite";
import { exigirSinIdentificadores } from "../seguridad/identificadores";
import { ahora, ErrorDeDatos, hoy, nuevoId, registrar, texto } from "./comun";
import { obtenerEpisodio } from "./episodios";
import { normalizar } from "./laficha";

export interface Examen {
  codigo: string;
  nombre: string;
  grupo: string;
  tipo: "N" | "T";
  unidad: string | null;
  propio?: boolean;
}

export const GRUPOS = ["Hemograma", "Inflamación", "Renal", "Electrolitos", "Gases", "Hepático", "Coagulación", "Bioquímica", "Orina", "Microbiología", "Líquidos", "Otros"];

const DEL_CATALOGO: Examen[] = CATALOGO.map(([codigo, nombre, grupo, tipo, unidad]) => ({ codigo, nombre, grupo, tipo, unidad }));

function unidadPreferida(base: Base, codigo: string): string | null | undefined {
  const v = base.valor<string>("SELECT valor FROM ajustes WHERE clave = ?", [`unidad:${codigo}`]);
  return v === undefined ? undefined : v || null;
}

export function examenes(base: Base): Examen[] {
  const propios = base.filas<Examen>("SELECT codigo, nombre, 'Otros' AS grupo, tipo, unidad FROM examenes_propios").map((e) => ({ ...e, propio: true }));
  return [...DEL_CATALOGO, ...propios].map((e) => {
    const preferida = unidadPreferida(base, e.codigo);
    return preferida === undefined ? e : { ...e, unidad: preferida };
  });
}

export function examen(base: Base, codigo: string): Examen {
  const e = examenes(base).find((x) => x.codigo === codigo);
  if (!e) throw new ErrorDeDatos("Ese examen no está en el catálogo.");
  return e;
}

/** Abreviatura exacta primero, luego nombres que empiezan por lo escrito, los cortos antes. */
export function buscarExamen(base: Base, consulta: string, limite = 8): Examen[] {
  const q = normalizar(consulta).trim();
  if (!q) return [];
  const todos = examenes(base);
  const porAlias = ALIAS[q.replace(/\s+/g, "")];
  const puntaje = (e: Examen): number => {
    const n = normalizar(e.nombre);
    if (e.codigo === porAlias) return 0;
    if (n === q) return 1;
    if (n.startsWith(q)) return 2;
    const palabras = q.split(/\s+/);
    if (palabras.every((p) => n.split(/\s+/).some((w) => w.startsWith(p)))) return 3;
    if (n.includes(q)) return 4;
    return 99;
  };
  return todos
    .map((e) => [puntaje(e), e] as const)
    .filter(([p]) => p < 99)
    .sort((a, b) => a[0] - b[0] || a[1].nombre.length - b[1].nombre.length)
    .slice(0, limite)
    .map(([, e]) => e);
}

export function crearExamenPropio(base: Base, datos: { nombre: string; tipo?: "N" | "T"; unidad?: string | null }): Examen {
  const nombre = texto(datos.nombre, 80);
  if (!nombre) throw new ErrorDeDatos("Escribe el nombre del examen.");
  const normal = normalizar(nombre);
  if (examenes(base).some((e) => normalizar(e.nombre) === normal)) throw new ErrorDeDatos("Ese examen ya existe en el catálogo.");
  exigirSinIdentificadores({ Examen: nombre });
  const codigo = `propio-${nuevoId()}`;
  base.ejecutar("INSERT INTO examenes_propios (codigo, nombre, nombre_normal, tipo, unidad) VALUES (?, ?, ?, ?, ?)", [codigo, nombre, normal, datos.tipo ?? "N", texto(datos.unidad, 30)]);
  return examen(base, codigo);
}

/** «12,5» y «12.5» valen lo mismo. Devuelve null si no es un número. */
export function leerNumero(valor: string): number | null {
  const limpio = valor.trim().replace(/\s/g, "").replace(",", ".");
  if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(limpio)) return null;
  return Number(limpio);
}

export interface FilaResultado {
  codigo: string;
  valor: string;
  unidad?: string | null;
}

export interface Resultado {
  id: string;
  episodio_id: string;
  examen: string;
  nombre: string;
  valor: number | null;
  texto: string | null;
  unidad: string | null;
  fecha: string;
  hora: string | null;
  creado: string;
}

/**
 * Registra varios resultados de una misma toma. Las filas sin valor se ignoran: un campo
 * vacío no es un resultado. Si la unidad cambió, queda como la nueva predeterminada.
 */
export function registrarResultados(base: Base, episodioId: string, toma: { fecha?: string | null; hora?: string | null; filas: FilaResultado[] }): Resultado[] {
  obtenerEpisodio(base, episodioId);
  const fecha = texto(toma.fecha) ?? hoy();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) throw new ErrorDeDatos("La fecha del examen no es válida.");
  if (fecha > hoy()) throw new ErrorDeDatos("La fecha del examen no puede estar en el futuro.");
  const hora = texto(toma.hora);
  if (hora && !/^\d{2}:\d{2}$/.test(hora)) throw new ErrorDeDatos("La hora del examen no es válida.");
  const filas = toma.filas.filter((f) => f.valor.trim() !== "");
  if (!filas.length) throw new ErrorDeDatos("No hay ningún valor escrito.");

  const momento = ahora();
  const ids: string[] = [];
  for (const f of filas) {
    const e = examen(base, f.codigo);
    const unidad = f.unidad === undefined ? e.unidad : texto(f.unidad, 30);
    let valor: number | null = null;
    let t: string | null = null;
    if (e.tipo === "N") {
      valor = leerNumero(f.valor);
      if (valor === null) throw new ErrorDeDatos(`${e.nombre}: «${f.valor}» no es un número.`);
    } else {
      t = texto(f.valor, 2000);
      exigirSinIdentificadores({ [e.nombre]: t });
    }
    const id = nuevoId();
    base.ejecutar("INSERT INTO laboratorio (id, episodio_id, examen, nombre, valor, texto, unidad, fecha, hora, creado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", [id, episodioId, e.codigo, e.nombre, valor, t, unidad, fecha, hora, momento]);
    ids.push(id);
    if (unidad !== e.unidad) base.ejecutar("INSERT INTO ajustes (clave, valor) VALUES (?, ?) ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor", [`unidad:${e.codigo}`, unidad ?? ""]);
  }
  registrar(base, { episodio: episodioId, entidad: "laboratorio", id: ids[0]!, accion: "registrado", detalle: { examenes: filas.length, fecha } });
  return ids.map((id) => base.fila<Resultado>("SELECT * FROM laboratorio WHERE id = ?", [id])!);
}

export function eliminarResultado(base: Base, id: string): void {
  const r = base.fila<Resultado>("SELECT * FROM laboratorio WHERE id = ?", [id]);
  if (!r) throw new ErrorDeDatos("El resultado no existe.");
  base.ejecutar("DELETE FROM laboratorio WHERE id = ?", [id]);
  registrar(base, { episodio: r.episodio_id, entidad: "laboratorio", id, accion: "eliminado", detalle: { examen: r.nombre, valor: r.valor ?? r.texto, fecha: r.fecha } });
}

export interface Interpretacion {
  filas: { codigo: string; nombre: string; valor: string; unidad: string | null }[];
  sinReconocer: string[];
}

/**
 * Lee texto pegado o dictado, como «Hb 11,2 GB 14.300 PCR 85 crea 1.1». Solo reconoce
 * abreviaturas y nombres del catálogo seguidos de un número; lo demás queda listado como
 * no reconocido. El resultado es un borrador: el médico lo revisa antes de guardar.
 */
export function interpretarTexto(base: Base, entrada: string): Interpretacion {
  const todos = examenes(base).filter((e) => e.tipo === "N");
  const porNombre = new Map(todos.map((e) => [normalizar(e.nombre), e]));
  const porCodigo = new Map(todos.map((e) => [e.codigo, e]));
  const resultado: Interpretacion = { filas: [], sinReconocer: [] };
  const patron = /([a-zñ][a-zñ0-9 ]*?)(?:\s*[:=]\s*|\s+)([-+]?\d+(?:[.,]\d+)?)/g;
  // Aquí no sirve normalizar(): borra la coma y el punto decimales.
  const limpio = entrada.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[;\n\t|/()]+/g, " ");
  for (const m of limpio.matchAll(patron)) {
    const nombre = m[1]!.trim();
    const valor = m[2]!;
    const e = porCodigo.get(ALIAS[nombre.replace(/\s+/g, "")] ?? "") ?? porNombre.get(nombre);
    if (e) resultado.filas.push({ codigo: e.codigo, nombre: e.nombre, valor: valor.replace(",", "."), unidad: e.unidad });
    else resultado.sinReconocer.push(`${nombre} ${valor}`);
  }
  return resultado;
}

function momento(r: Pick<Resultado, "fecha" | "hora" | "creado">): string {
  return `${r.fecha}T${r.hora ?? "99:99"}|${r.creado}`;
}

export interface Ultimo {
  examen: string;
  nombre: string;
  grupo: string;
  unidad: string | null;
  actual: Resultado;
  anterior: Resultado | null;
  cantidad: number;
}

/** Último valor de cada examen (y unidad), con el anterior para comparar. */
export function ultimosPorExamen(base: Base, episodioId: string): Ultimo[] {
  const todos = base.filas<Resultado>("SELECT * FROM laboratorio WHERE episodio_id = ?", [episodioId]).sort((a, b) => momento(b).localeCompare(momento(a)));
  const grupos = new Map(examenes(base).map((e) => [e.codigo, e.grupo]));
  const mapa = new Map<string, Ultimo>();
  for (const r of todos) {
    const clave = `${r.examen}|${r.unidad ?? ""}`;
    const u = mapa.get(clave);
    if (!u) mapa.set(clave, { examen: r.examen, nombre: r.nombre, grupo: grupos.get(r.examen) ?? "Otros", unidad: r.unidad, actual: r, anterior: null, cantidad: 1 });
    else {
      u.anterior ??= r;
      u.cantidad++;
    }
  }
  // Orden del catálogo; si un examen tiene dos unidades, primero la más reciente.
  return [...mapa.values()].sort((a, b) => GRUPOS.indexOf(a.grupo) - GRUPOS.indexOf(b.grupo) || CATALOGO.findIndex((c) => c[0] === a.examen) - CATALOGO.findIndex((c) => c[0] === b.examen) || momento(b.actual).localeCompare(momento(a.actual)));
}

/** Serie de un examen en orden cronológico, separada por unidad. */
export function serie(base: Base, episodioId: string, codigo: string): Map<string, Resultado[]> {
  const filas = base.filas<Resultado>("SELECT * FROM laboratorio WHERE episodio_id = ? AND examen = ?", [episodioId, codigo]).sort((a, b) => momento(a).localeCompare(momento(b)));
  const porUnidad = new Map<string, Resultado[]>();
  for (const r of filas) {
    const clave = r.unidad ?? "";
    porUnidad.set(clave, [...(porUnidad.get(clave) ?? []), r]);
  }
  return porUnidad;
}

/** «12,5» con coma decimal, sin ceros de más. */
export function formatoValor(r: Pick<Resultado, "valor" | "texto">): string {
  if (r.valor === null) return r.texto ?? "";
  return new Intl.NumberFormat("es-CL", { maximumFractionDigits: 3, useGrouping: false }).format(r.valor);
}

/** Resultados de un día, para la evolución: «Hb 11,2 g/dL · PCR 85 mg/L». */
export function resumenDelDia(base: Base, episodioId: string, fecha = hoy()): string {
  const filas = base.filas<Resultado>("SELECT * FROM laboratorio WHERE episodio_id = ? AND fecha = ? ORDER BY hora, creado", [episodioId, fecha]);
  const orden = new Map(CATALOGO.map((c, i) => [c[0], i]));
  return filas
    .sort((a, b) => (orden.get(a.examen) ?? 999) - (orden.get(b.examen) ?? 999))
    .map((r) => `${r.nombre} ${formatoValor(r)}${r.unidad ? ` ${r.unidad}` : ""}`)
    .join(" · ");
}
