// Pendientes e interconsultas.
//
// Un pendiente es trabajo que alguien tiene que hacer y que no debe olvidarse. Se
// simplificó el piloto: dos niveles de prioridad (urgente o no), tres estados y, para
// interconsultas en papel, tres etapas (por enviar, enviada, respondida).
// Cerrar no exige nota; cancelar sí, para que nadie crea que se hizo.

import type { Base } from "../db/sqlite";
import { exigirSinIdentificadores } from "../seguridad/identificadores";
import { ahora, Conflicto, ErrorDeDatos, nuevoId, registrar, texto } from "./comun";
import { obtenerEpisodio } from "./episodios";

export type EstadoPendiente = "PENDIENTE" | "HECHO" | "CANCELADO";
export type EtapaIC = "POR_ENVIAR" | "ENVIADA" | "RESPONDIDA";

export interface Pendiente {
  id: string;
  episodio_id: string;
  problema_id: string | null;
  titulo: string;
  detalle: string | null;
  tipo: "GENERAL" | "INTERCONSULTA";
  urgente: 0 | 1;
  vence: string | null;
  estado: EstadoPendiente;
  nota_cierre: string | null;
  especialidad: string | null;
  pregunta: string | null;
  etapa_ic: EtapaIC | null;
  respuesta: string | null;
  creado: string;
  actualizado: string;
  cerrado: string | null;
  version: number;
}

export interface PendienteConPaciente extends Pendiente {
  alias: string;
  ubicacion: string | null;
}

export interface DatosPendiente {
  titulo?: string | null;
  detalle?: string | null;
  problema_id?: string | null;
  urgente?: boolean | string | number | null;
  vence?: string | null;
  tipo?: string | null;
  especialidad?: string | null;
  pregunta?: string | null;
}

export const NOMBRE_ETAPA: Record<EtapaIC, string> = {
  POR_ENVIAR: "Por enviar",
  ENVIADA: "Enviada",
  RESPONDIDA: "Respondida",
};

function verdadero(valor: unknown): boolean {
  return valor === true || valor === 1 || valor === "1" || valor === "on" || valor === "true";
}

/** Acepta AAAA-MM-DD o AAAA-MM-DDTHH:MM (hora local). Se guarda tal cual. */
function vencimiento(valor: unknown): string | null {
  const v = texto(valor);
  if (!v) return null;
  if (!/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(v)) throw new ErrorDeDatos("La fecha del pendiente no es válida.");
  return v;
}

function normalizar(base: Base, episodioId: string, datos: DatosPendiente) {
  const tipo = texto(datos.tipo) === "INTERCONSULTA" ? "INTERCONSULTA" : "GENERAL";
  const especialidad = texto(datos.especialidad, 120);
  const pregunta = texto(datos.pregunta, 1000);
  let titulo = texto(datos.titulo, 180);
  if (tipo === "INTERCONSULTA") {
    if (!especialidad) throw new ErrorDeDatos("Indica la especialidad de la interconsulta.");
    titulo ??= `Interconsulta a ${especialidad}`;
  }
  if (!titulo || titulo.length < 2) throw new ErrorDeDatos("Escribe el pendiente.");
  const problema = texto(datos.problema_id);
  if (problema && !base.valor("SELECT 1 FROM problemas WHERE id = ? AND episodio_id = ?", [problema, episodioId])) {
    throw new ErrorDeDatos("El problema no pertenece a este paciente.");
  }
  const d = {
    titulo,
    detalle: texto(datos.detalle, 2000),
    problema_id: problema,
    urgente: verdadero(datos.urgente) ? 1 : 0,
    vence: vencimiento(datos.vence),
    tipo,
    especialidad: tipo === "INTERCONSULTA" ? especialidad : null,
    pregunta: tipo === "INTERCONSULTA" ? pregunta : null,
  };
  exigirSinIdentificadores({ Pendiente: d.titulo, Detalle: d.detalle, Especialidad: d.especialidad, Pregunta: d.pregunta });
  return d;
}

export function crearPendiente(base: Base, episodioId: string, datos: DatosPendiente): Pendiente {
  obtenerEpisodio(base, episodioId);
  const d = normalizar(base, episodioId, datos);
  const id = nuevoId();
  const momento = ahora();
  base.ejecutar(
    `INSERT INTO pendientes (id, episodio_id, problema_id, titulo, detalle, tipo, urgente, vence, especialidad, pregunta, etapa_ic, creado, actualizado)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, episodioId, d.problema_id, d.titulo, d.detalle, d.tipo, d.urgente, d.vence, d.especialidad, d.pregunta, d.tipo === "INTERCONSULTA" ? "POR_ENVIAR" : null, momento, momento],
  );
  registrar(base, { episodio: episodioId, entidad: "pendiente", id, accion: "creado", detalle: { titulo: d.titulo } });
  return obtenerPendiente(base, id);
}

export function obtenerPendiente(base: Base, id: string): Pendiente {
  const p = base.fila<Pendiente>("SELECT * FROM pendientes WHERE id = ?", [id]);
  if (!p) throw new ErrorDeDatos("El pendiente no existe.");
  return p;
}

function exigir(base: Base, id: string, version: number): Pendiente {
  const p = obtenerPendiente(base, id);
  if (p.version !== version) throw new Conflicto();
  return p;
}

export function actualizarPendiente(base: Base, id: string, version: number, datos: DatosPendiente): Pendiente {
  const actual = exigir(base, id, version);
  const d = normalizar(base, actual.episodio_id, { ...datos, tipo: actual.tipo });
  base.ejecutar(
    `UPDATE pendientes SET titulo = ?, detalle = ?, problema_id = ?, urgente = ?, vence = ?, especialidad = ?, pregunta = ?,
       actualizado = ?, version = version + 1 WHERE id = ?`,
    [d.titulo, d.detalle, d.problema_id, d.urgente, d.vence, d.especialidad, d.pregunta, ahora(), id],
  );
  registrar(base, { episodio: actual.episodio_id, entidad: "pendiente", id, accion: "editado" });
  return obtenerPendiente(base, id);
}

export function completarPendiente(base: Base, id: string, version: number, nota?: string | null): Pendiente {
  const actual = exigir(base, id, version);
  if (actual.estado !== "PENDIENTE") throw new ErrorDeDatos("El pendiente ya está cerrado.");
  const n = texto(nota, 1000);
  exigirSinIdentificadores({ Nota: n });
  const momento = ahora();
  base.ejecutar("UPDATE pendientes SET estado = 'HECHO', nota_cierre = ?, cerrado = ?, actualizado = ?, version = version + 1 WHERE id = ?", [n, momento, momento, id]);
  registrar(base, { episodio: actual.episodio_id, entidad: "pendiente", id, accion: "hecho" });
  return obtenerPendiente(base, id);
}

export function cancelarPendiente(base: Base, id: string, version: number, motivo: string): Pendiente {
  const actual = exigir(base, id, version);
  if (actual.estado !== "PENDIENTE") throw new ErrorDeDatos("El pendiente ya está cerrado.");
  const m = texto(motivo, 1000);
  if (!m) throw new ErrorDeDatos("Escribe por qué se cancela: así nadie cree que se hizo.");
  exigirSinIdentificadores({ Motivo: m });
  const momento = ahora();
  base.ejecutar("UPDATE pendientes SET estado = 'CANCELADO', nota_cierre = ?, cerrado = ?, actualizado = ?, version = version + 1 WHERE id = ?", [m, momento, momento, id]);
  registrar(base, { episodio: actual.episodio_id, entidad: "pendiente", id, accion: "cancelado" });
  return obtenerPendiente(base, id);
}

export function reabrirPendiente(base: Base, id: string, version: number): Pendiente {
  const actual = exigir(base, id, version);
  if (actual.estado === "PENDIENTE") return actual;
  base.ejecutar("UPDATE pendientes SET estado = 'PENDIENTE', cerrado = NULL, actualizado = ?, version = version + 1 WHERE id = ?", [ahora(), id]);
  registrar(base, { episodio: actual.episodio_id, entidad: "pendiente", id, accion: "reabierto", detalle: { nota_anterior: actual.nota_cierre } });
  return obtenerPendiente(base, id);
}

/**
 * Avanza la interconsulta. Al llegar a «Respondida» exige la respuesta transcrita; el
 * pendiente sigue abierto hasta que el médico la lee y lo marca hecho.
 */
export function avanzarInterconsulta(base: Base, id: string, version: number, etapa: EtapaIC, respuesta?: string | null): Pendiente {
  const actual = exigir(base, id, version);
  if (actual.tipo !== "INTERCONSULTA") throw new ErrorDeDatos("No es una interconsulta.");
  if (!(etapa in NOMBRE_ETAPA)) throw new ErrorDeDatos("Etapa no válida.");
  const r = texto(respuesta, 4000);
  if (etapa === "RESPONDIDA" && !r) throw new ErrorDeDatos("Transcribe la respuesta del especialista.");
  exigirSinIdentificadores({ Respuesta: r });
  base.ejecutar("UPDATE pendientes SET etapa_ic = ?, respuesta = ?, actualizado = ?, version = version + 1 WHERE id = ?", [
    etapa,
    etapa === "RESPONDIDA" ? r : actual.respuesta,
    ahora(),
    id,
  ]);
  registrar(base, { episodio: actual.episodio_id, entidad: "pendiente", id, accion: "interconsulta", detalle: { antes: actual.etapa_ic, despues: etapa } });
  return obtenerPendiente(base, id);
}

export function eliminarPendiente(base: Base, id: string): void {
  const actual = obtenerPendiente(base, id);
  base.ejecutar("DELETE FROM pendientes WHERE id = ?", [id]);
  registrar(base, { episodio: actual.episodio_id, entidad: "pendiente", id, accion: "eliminado", detalle: { titulo: actual.titulo } });
}

const ORDEN = "p.urgente DESC, p.vence IS NULL, p.vence, p.creado";

export function listarPendientes(base: Base, episodioId: string, incluirCerrados = false): Pendiente[] {
  return base.filas<Pendiente>(
    `SELECT p.* FROM pendientes p WHERE p.episodio_id = ? ${incluirCerrados ? "" : "AND p.estado = 'PENDIENTE'"}
     ORDER BY p.estado != 'PENDIENTE', ${ORDEN}`,
    [episodioId],
  );
}

/** Todos los pendientes abiertos de los pacientes en la sala. */
export function pendientesDeLaSala(base: Base): PendienteConPaciente[] {
  return base.filas<PendienteConPaciente>(
    `SELECT p.*, e.alias, e.ubicacion FROM pendientes p JOIN episodios e ON e.id = p.episodio_id
     WHERE p.estado = 'PENDIENTE' AND e.estado IN ('ACTIVO', 'TRASLADO')
     ORDER BY ${ORDEN}`,
  );
}

/** Vencido: la fecha (o fecha y hora) ya pasó. Un pendiente sin fecha nunca vence. */
export function estaVencido(p: Pick<Pendiente, "vence" | "estado">, ahoraLocal = new Date()): boolean {
  if (!p.vence || p.estado !== "PENDIENTE") return false;
  const limite = p.vence.length === 10 ? new Date(`${p.vence}T23:59:59`) : new Date(p.vence);
  return limite.getTime() < ahoraLocal.getTime();
}

export interface ResumenPendientes {
  abiertos: number;
  urgentes: number;
  vencidos: number;
  proximo: Pendiente | null;
}

export function resumenPorEpisodio(base: Base): Map<string, ResumenPendientes> {
  const mapa = new Map<string, ResumenPendientes>();
  for (const p of pendientesDeLaSala(base)) {
    const r = mapa.get(p.episodio_id) ?? { abiertos: 0, urgentes: 0, vencidos: 0, proximo: null };
    r.abiertos++;
    if (p.urgente) r.urgentes++;
    if (estaVencido(p)) r.vencidos++;
    r.proximo ??= p;
    mapa.set(p.episodio_id, r);
  }
  return mapa;
}
