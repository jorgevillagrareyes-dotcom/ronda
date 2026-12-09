// Episodios: un paciente hospitalizado, identificado solo por un alias.

import type { Base } from "../db/sqlite";
import { exigirSinIdentificadores } from "../seguridad/identificadores";
import { ahora, Conflicto, ErrorDeDatos, hoy, nuevoId, registrar, texto } from "./comun";

export type Estado = "ACTIVO" | "TRASLADO" | "ALTA" | "ANULADO" | "ENTREGADO";
export type Prioridad = "ALTA" | "MEDIA" | "BAJA";
export type Via = "URGENCIA" | "ELECTIVO";

export interface Episodio {
  id: string;
  alias: string;
  edad: number | null;
  sexo: "F" | "M" | "X" | null;
  ubicacion: string | null;
  servicio: string | null;
  via: Via | null;
  fecha_ingreso: string | null;
  motivo: string | null;
  tratante: string | null;
  estado: Estado;
  fecha_egreso: string | null;
  prioridad: Prioridad | null;
  creado: string;
  actualizado: string;
  version: number;
}

export interface DatosEpisodio {
  alias: string;
  edad?: number | string | null;
  sexo?: string | null;
  ubicacion?: string | null;
  servicio?: string | null;
  via?: string | null;
  fecha_ingreso?: string | null;
  motivo?: string | null;
  tratante?: string | null;
}

function normalizar(datos: DatosEpisodio) {
  const alias = texto(datos.alias, 60);
  if (!alias) throw new ErrorDeDatos("El alias es obligatorio.");
  let edad: number | null = null;
  if (datos.edad !== null && datos.edad !== undefined && String(datos.edad).trim() !== "") {
    edad = Number(datos.edad);
    if (!Number.isInteger(edad) || edad < 0 || edad > 120) throw new ErrorDeDatos("La edad debe ser un número entero entre 0 y 120.");
  }
  const sexo = texto(datos.sexo);
  if (sexo && !["F", "M", "X"].includes(sexo)) throw new ErrorDeDatos("Sexo no válido.");
  const via = texto(datos.via);
  if (via && !["URGENCIA", "ELECTIVO"].includes(via)) throw new ErrorDeDatos("Vía de ingreso no válida.");
  const fecha = texto(datos.fecha_ingreso);
  if (fecha && (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha > hoy())) throw new ErrorDeDatos("La fecha de ingreso no puede ser futura.");
  const limpio = {
    alias,
    edad,
    sexo,
    ubicacion: texto(datos.ubicacion, 40),
    servicio: texto(datos.servicio, 60),
    via,
    fecha_ingreso: fecha,
    motivo: texto(datos.motivo, 300),
    tratante: texto(datos.tratante, 80),
  };
  exigirSinIdentificadores({
    Alias: limpio.alias,
    Ubicación: limpio.ubicacion,
    Servicio: limpio.servicio,
    Motivo: limpio.motivo,
    Tratante: limpio.tratante,
  });
  return limpio;
}

export function crearEpisodio(base: Base, datos: DatosEpisodio): Episodio {
  const d = normalizar(datos);
  const id = nuevoId();
  const momento = ahora();
  base.ejecutar(
    `INSERT INTO episodios (id, alias, edad, sexo, ubicacion, servicio, via, fecha_ingreso, motivo, tratante, creado, actualizado)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, d.alias, d.edad, d.sexo, d.ubicacion, d.servicio, d.via, d.fecha_ingreso, d.motivo, d.tratante, momento, momento],
  );
  registrar(base, { episodio: id, entidad: "episodio", id, accion: "creado" });
  return obtenerEpisodio(base, id);
}

export function obtenerEpisodio(base: Base, id: string): Episodio {
  const fila = base.fila<Episodio>("SELECT * FROM episodios WHERE id = ?", [id]);
  if (!fila) throw new ErrorDeDatos("El paciente no existe.");
  return fila;
}

function exigirVersion(actual: Episodio, version: number): void {
  if (actual.version !== version) throw new Conflicto();
}

export function actualizarEpisodio(base: Base, id: string, version: number, datos: DatosEpisodio): Episodio {
  const actual = obtenerEpisodio(base, id);
  exigirVersion(actual, version);
  const d = normalizar(datos);
  base.ejecutar(
    `UPDATE episodios SET alias = ?, edad = ?, sexo = ?, ubicacion = ?, servicio = ?, via = ?, fecha_ingreso = ?,
       motivo = ?, tratante = ?, actualizado = ?, version = version + 1 WHERE id = ?`,
    [d.alias, d.edad, d.sexo, d.ubicacion, d.servicio, d.via, d.fecha_ingreso, d.motivo, d.tratante, ahora(), id],
  );
  const cambiados = (Object.keys(d) as (keyof typeof d)[]).filter((k) => d[k] !== actual[k]);
  registrar(base, { episodio: id, entidad: "episodio", id, accion: "editado", detalle: { campos: cambiados } });
  return obtenerEpisodio(base, id);
}

/** Prioridad de visita: un toque, sin motivo obligatorio. null = sin priorizar. */
export function cambiarPrioridad(base: Base, id: string, prioridad: Prioridad | null): Episodio {
  if (prioridad !== null && !["ALTA", "MEDIA", "BAJA"].includes(prioridad)) throw new ErrorDeDatos("Prioridad no válida.");
  const actual = obtenerEpisodio(base, id);
  if (actual.prioridad === prioridad) return actual;
  base.ejecutar("UPDATE episodios SET prioridad = ?, actualizado = ?, version = version + 1 WHERE id = ?", [prioridad, ahora(), id]);
  registrar(base, { episodio: id, entidad: "episodio", id, accion: "prioridad", detalle: { antes: actual.prioridad, despues: prioridad } });
  return obtenerEpisodio(base, id);
}

const TRANSICIONES: Record<Estado, Estado[]> = {
  ACTIVO: ["TRASLADO", "ALTA", "ANULADO", "ENTREGADO"],
  TRASLADO: ["ACTIVO", "ALTA", "ENTREGADO"],
  ALTA: ["ACTIVO"],
  ANULADO: ["ACTIVO"],
  ENTREGADO: ["ACTIVO"],
};

export function cambiarEstado(base: Base, id: string, version: number, estado: Estado, fecha?: string | null): Episodio {
  const actual = obtenerEpisodio(base, id);
  exigirVersion(actual, version);
  if (!TRANSICIONES[actual.estado].includes(estado)) {
    throw new ErrorDeDatos(`No se puede pasar de ${actual.estado.toLowerCase()} a ${estado.toLowerCase()}.`);
  }
  const egreso = estado === "ALTA" ? (texto(fecha) ?? hoy()) : null;
  base.ejecutar("UPDATE episodios SET estado = ?, fecha_egreso = ?, actualizado = ?, version = version + 1 WHERE id = ?", [
    estado,
    egreso,
    ahora(),
    id,
  ]);
  registrar(base, { episodio: id, entidad: "episodio", id, accion: "estado", detalle: { antes: actual.estado, despues: estado } });
  return obtenerEpisodio(base, id);
}

export type Orden = "prioridad" | "ubicacion" | "dia" | "alias";

const ORDEN_SQL: Record<Orden, string> = {
  // Alta, media, baja y al final los sin priorizar; dentro de cada grupo, por cama.
  prioridad: "CASE prioridad WHEN 'ALTA' THEN 0 WHEN 'MEDIA' THEN 1 WHEN 'BAJA' THEN 2 ELSE 3 END, ubicacion COLLATE NOCASE, alias COLLATE NOCASE",
  ubicacion: "ubicacion IS NULL, ubicacion COLLATE NOCASE, alias COLLATE NOCASE",
  dia: "fecha_ingreso IS NULL, fecha_ingreso, alias COLLATE NOCASE",
  alias: "alias COLLATE NOCASE",
};

export function listarSala(base: Base, orden: Orden = "prioridad", estados: Estado[] = ["ACTIVO", "TRASLADO"]): Episodio[] {
  const marcas = estados.map(() => "?").join(", ");
  return base.filas<Episodio>(`SELECT * FROM episodios WHERE estado IN (${marcas}) ORDER BY ${ORDEN_SQL[orden]}`, estados);
}

/** Día de hospitalización: el día del ingreso es el día 1. Sin fecha, no hay día. */
export function diaHospitalizacion(episodio: Pick<Episodio, "fecha_ingreso" | "fecha_egreso">, referencia = hoy()): number | null {
  if (!episodio.fecha_ingreso) return null;
  const fin = episodio.fecha_egreso ?? referencia;
  const dias = Math.round((Date.parse(fin) - Date.parse(episodio.fecha_ingreso)) / 86_400_000);
  return dias >= 0 ? dias + 1 : null;
}

export function eliminarEpisodio(base: Base, id: string): void {
  obtenerEpisodio(base, id);
  base.ejecutar("DELETE FROM episodios WHERE id = ?", [id]);
}
