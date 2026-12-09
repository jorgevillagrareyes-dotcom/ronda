// Perioperatorio condicional: solo aparece si al paciente se le programa una cirugía.
// La lista preoperatoria registra lo que el equipo informa como listo; Ronda no verifica
// ni decide si el paciente está apto. Lo no marcado se muestra como no registrado.

import type { Base } from "../db/sqlite";
import { exigirSinIdentificadores } from "../seguridad/identificadores";
import { ahora, Conflicto, ErrorDeDatos, hoy, nuevoId, registrar, texto } from "./comun";
import { obtenerEpisodio } from "./episodios";

export type EstadoCirugia = "PROGRAMADA" | "REALIZADA" | "SUSPENDIDA";
export type EstadoItem = "PENDIENTE" | "LISTO" | "NO_APLICA";

export const ITEMS_PREOP = [
  ["ayuno", "Ayuno indicado"],
  ["consentimiento", "Consentimiento firmado"],
  ["anestesia", "Evaluación de anestesia"],
  ["examenes", "Exámenes preoperatorios"],
  ["sangre", "Reserva de sangre"],
  ["antitromboticos", "Manejo de anticoagulantes y antiagregantes"],
  ["profilaxis", "Profilaxis antibiótica"],
  ["marcacion", "Marcación del sitio"],
] as const;

export type ClaveItem = (typeof ITEMS_PREOP)[number][0];
export type Lista = Partial<Record<ClaveItem, EstadoItem>>;

export interface Cirugia {
  id: string;
  episodio_id: string;
  procedimiento: string;
  caracter: "ELECTIVA" | "URGENTE" | null;
  programada: string | null;
  estado: EstadoCirugia;
  lista: string;
  notas_preop: string | null;
  realizada: string | null;
  hallazgos: string | null;
  drenajes: string | null;
  indicaciones_postop: string | null;
  motivo_suspension: string | null;
  creado: string;
  actualizado: string;
  version: number;
}

export function listaDe(c: Pick<Cirugia, "lista">): Lista {
  try {
    return JSON.parse(c.lista) as Lista;
  } catch {
    return {};
  }
}

function fechaHora(valor: unknown, etiqueta: string): string | null {
  const v = texto(valor);
  if (!v) return null;
  if (!/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(v)) throw new ErrorDeDatos(`${etiqueta} no es válida.`);
  return v;
}

export interface DatosCirugia {
  procedimiento?: string | null;
  caracter?: string | null;
  programada?: string | null;
  notas_preop?: string | null;
}

export function programarCirugia(base: Base, episodioId: string, datos: DatosCirugia): Cirugia {
  obtenerEpisodio(base, episodioId);
  const procedimiento = texto(datos.procedimiento, 300);
  if (!procedimiento || procedimiento.length < 2) throw new ErrorDeDatos("Escribe la cirugía planificada.");
  const caracter = texto(datos.caracter);
  if (caracter && caracter !== "ELECTIVA" && caracter !== "URGENTE") throw new ErrorDeDatos("Carácter no válido.");
  const notas = texto(datos.notas_preop, 4000);
  exigirSinIdentificadores({ Cirugía: procedimiento, Notas: notas });
  const id = nuevoId();
  const momento = ahora();
  base.ejecutar("INSERT INTO cirugias (id, episodio_id, procedimiento, caracter, programada, notas_preop, creado, actualizado) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", [
    id, episodioId, procedimiento, caracter, fechaHora(datos.programada, "La fecha programada"), notas, momento, momento,
  ]);
  registrar(base, { episodio: episodioId, entidad: "cirugia", id, accion: "programada", detalle: { procedimiento } });
  return obtenerCirugia(base, id);
}

export function obtenerCirugia(base: Base, id: string): Cirugia {
  const c = base.fila<Cirugia>("SELECT * FROM cirugias WHERE id = ?", [id]);
  if (!c) throw new ErrorDeDatos("La cirugía no existe.");
  return c;
}

function exigir(base: Base, id: string, version: number): Cirugia {
  const c = obtenerCirugia(base, id);
  if (c.version !== version) throw new Conflicto();
  return c;
}

export function editarPreop(base: Base, id: string, version: number, datos: DatosCirugia): Cirugia {
  const actual = exigir(base, id, version);
  const procedimiento = texto(datos.procedimiento, 300) ?? actual.procedimiento;
  const caracter = texto(datos.caracter);
  if (caracter && caracter !== "ELECTIVA" && caracter !== "URGENTE") throw new ErrorDeDatos("Carácter no válido.");
  const notas = texto(datos.notas_preop, 4000);
  exigirSinIdentificadores({ Cirugía: procedimiento, Notas: notas });
  base.ejecutar("UPDATE cirugias SET procedimiento = ?, caracter = ?, programada = ?, notas_preop = ?, actualizado = ?, version = version + 1 WHERE id = ?", [
    procedimiento, caracter, fechaHora(datos.programada, "La fecha programada"), notas, ahora(), id,
  ]);
  registrar(base, { episodio: actual.episodio_id, entidad: "cirugia", id, accion: "editada" });
  return obtenerCirugia(base, id);
}

/** Cambia un ítem de la lista. Tocar el mismo estado otra vez lo deja sin registrar. */
export function marcarItem(base: Base, id: string, version: number, clave: ClaveItem, estado: EstadoItem | null): Cirugia {
  const actual = exigir(base, id, version);
  if (!ITEMS_PREOP.some(([k]) => k === clave)) throw new ErrorDeDatos("Ítem no válido.");
  const lista = listaDe(actual);
  if (estado) lista[clave] = estado;
  else delete lista[clave];
  base.ejecutar("UPDATE cirugias SET lista = ?, actualizado = ?, version = version + 1 WHERE id = ?", [JSON.stringify(lista), ahora(), id]);
  registrar(base, { episodio: actual.episodio_id, entidad: "cirugia", id, accion: "lista", detalle: { clave, estado } });
  return obtenerCirugia(base, id);
}

export interface DatosOperatorio {
  realizada?: string | null;
  procedimiento?: string | null;
  hallazgos?: string | null;
  drenajes?: string | null;
  indicaciones_postop?: string | null;
}

export function registrarOperatorio(base: Base, id: string, version: number, datos: DatosOperatorio): Cirugia {
  const actual = exigir(base, id, version);
  const realizada = fechaHora(datos.realizada, "La fecha de la cirugía") ?? hoy();
  if (realizada.slice(0, 10) > hoy()) throw new ErrorDeDatos("La cirugía realizada no puede tener fecha futura.");
  const d = {
    procedimiento: texto(datos.procedimiento, 300) ?? actual.procedimiento,
    hallazgos: texto(datos.hallazgos, 12000),
    drenajes: texto(datos.drenajes, 4000),
    indicaciones_postop: texto(datos.indicaciones_postop, 12000),
  };
  exigirSinIdentificadores({ Cirugía: d.procedimiento, Hallazgos: d.hallazgos, Drenajes: d.drenajes, Indicaciones: d.indicaciones_postop });
  base.ejecutar(
    "UPDATE cirugias SET estado = 'REALIZADA', realizada = ?, procedimiento = ?, hallazgos = ?, drenajes = ?, indicaciones_postop = ?, motivo_suspension = NULL, actualizado = ?, version = version + 1 WHERE id = ?",
    [realizada, d.procedimiento, d.hallazgos, d.drenajes, d.indicaciones_postop, ahora(), id],
  );
  registrar(base, { episodio: actual.episodio_id, entidad: "cirugia", id, accion: "realizada", detalle: { realizada } });
  return obtenerCirugia(base, id);
}

export function suspenderCirugia(base: Base, id: string, version: number, motivo: string): Cirugia {
  const actual = exigir(base, id, version);
  if (actual.estado !== "PROGRAMADA") throw new ErrorDeDatos("Solo se suspende una cirugía programada.");
  const m = texto(motivo, 2000);
  if (!m) throw new ErrorDeDatos("Escribe por qué se suspende.");
  exigirSinIdentificadores({ Motivo: m });
  base.ejecutar("UPDATE cirugias SET estado = 'SUSPENDIDA', motivo_suspension = ?, actualizado = ?, version = version + 1 WHERE id = ?", [m, ahora(), id]);
  registrar(base, { episodio: actual.episodio_id, entidad: "cirugia", id, accion: "suspendida" });
  return obtenerCirugia(base, id);
}

export function reprogramarCirugia(base: Base, id: string, version: number, programada: string | null): Cirugia {
  const actual = exigir(base, id, version);
  base.ejecutar("UPDATE cirugias SET estado = 'PROGRAMADA', programada = ?, actualizado = ?, version = version + 1 WHERE id = ?", [fechaHora(programada, "La fecha programada"), ahora(), id]);
  registrar(base, { episodio: actual.episodio_id, entidad: "cirugia", id, accion: "reprogramada" });
  return obtenerCirugia(base, id);
}

export function eliminarCirugia(base: Base, id: string): void {
  const actual = obtenerCirugia(base, id);
  base.ejecutar("DELETE FROM cirugias WHERE id = ?", [id]);
  registrar(base, { episodio: actual.episodio_id, entidad: "cirugia", id, accion: "eliminada", detalle: { procedimiento: actual.procedimiento } });
}

export function listarCirugias(base: Base, episodioId: string): Cirugia[] {
  return base.filas<Cirugia>(
    `SELECT * FROM cirugias WHERE episodio_id = ?
     ORDER BY CASE estado WHEN 'PROGRAMADA' THEN 0 WHEN 'REALIZADA' THEN 1 ELSE 2 END, COALESCE(realizada, programada, creado) DESC`,
    [episodioId],
  );
}

/** Día postoperatorio de la última cirugía realizada: el día de la cirugía es el día 0. */
export function diaPostoperatorio(base: Base, episodioId: string, referencia = hoy()): { dia: number; procedimiento: string } | null {
  const c = base.fila<Cirugia>("SELECT * FROM cirugias WHERE episodio_id = ? AND estado = 'REALIZADA' ORDER BY realizada DESC LIMIT 1", [episodioId]);
  if (!c?.realizada) return null;
  const dia = Math.round((Date.parse(referencia) - Date.parse(c.realizada.slice(0, 10))) / 86_400_000);
  return dia >= 0 ? { dia, procedimiento: c.procedimiento } : null;
}

/** Ítems marcados como pendientes o aún sin registrar, para mostrar qué falta. */
export function faltantes(c: Cirugia): string[] {
  const lista = listaDe(c);
  return ITEMS_PREOP.filter(([k]) => lista[k] !== "LISTO" && lista[k] !== "NO_APLICA").map(([, nombre]) => nombre);
}
