// Evolución SOAP. La evolución es del médico: Ronda solo arma un borrador con lo que ya
// está registrado (signos y laboratorio del día, problemas, planes, pendientes, indicaciones con
// día de antibiótico) y deja vacío lo que no puede saber, como el subjetivo y el examen
// físico. Nada se infiere ni se completa por su cuenta.

import type { Base } from "../db/sqlite";
import { exigirSinIdentificadores } from "../seguridad/identificadores";
import { ahora, Conflicto, ErrorDeDatos, hoy, nuevoId, registrar, texto } from "./comun";
import { diaHospitalizacion, obtenerEpisodio } from "./episodios";
import { diaDeTratamiento, listarIndicaciones } from "./indicaciones";
import { resumenDelDia } from "./laboratorio";
import { signosComoTexto, signosDelDia } from "./signos";
import { listarPendientes } from "./pendientes";
import { listarProblemas } from "./problemas";

export interface Evolucion {
  id: string;
  episodio_id: string;
  fecha: string;
  subjetivo: string | null;
  objetivo: string | null;
  analisis: string | null;
  plan: string | null;
  creado: string;
  actualizado: string;
  version: number;
}

export interface DatosEvolucion {
  fecha?: string | null;
  subjetivo?: string | null;
  objetivo?: string | null;
  analisis?: string | null;
  plan?: string | null;
}

export const PARTES = [
  ["subjetivo", "S", "Subjetivo"],
  ["objetivo", "O", "Objetivo"],
  ["analisis", "A", "Análisis"],
  ["plan", "P", "Plan"],
] as const;

/** Borrador hecho solo con datos registrados. El subjetivo queda siempre vacío. */
export function componerBorrador(base: Base, episodioId: string, fecha = hoy()): Required<DatosEvolucion> {
  const e = obtenerEpisodio(base, episodioId);
  const problemas = listarProblemas(base, episodioId).filter((p) => p.estado !== "RESUELTO");
  const pendientes = listarPendientes(base, episodioId);
  const lab = resumenDelDia(base, episodioId, fecha);
  const antibioticos = listarIndicaciones(base, episodioId).get("ANTIBIOTICOS");

  const signos = signosDelDia(base, episodioId, fecha);
  const objetivo = [
    signos ? `Signos vitales${signos.hora ? ` (${signos.hora})` : ""}: ${signosComoTexto(signos, ", ")}` : null,
    lab ? `Laboratorio: ${lab}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const dia = diaHospitalizacion(e, fecha);
  const analisis = [
    dia ? `Día ${dia} de hospitalización.` : null,
    ...problemas.map((p, i) => `${i + 1}. ${p.titulo}${p.resumen ? `: ${p.resumen}` : ""}`),
  ]
    .filter(Boolean)
    .join("\n");

  const diaAtb = antibioticos ? diaDeTratamiento(antibioticos.inicio, fecha) : null;
  const plan = [
    ...problemas.filter((p) => p.plan).map((p) => `- ${p.titulo}: ${p.plan!.replace(/\s*\n\s*/g, " ")}`),
    antibioticos ? `- Antibióticos: ${antibioticos.texto}${diaAtb ? ` (día ${diaAtb})` : ""}` : null,
    ...pendientes.map((p) => `- Pendiente: ${p.titulo}`),
  ]
    .filter(Boolean)
    .join("\n");

  return { fecha, subjetivo: "", objetivo, analisis, plan };
}

function normalizar(datos: DatosEvolucion) {
  const fecha = texto(datos.fecha) ?? hoy();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) throw new ErrorDeDatos("La fecha de la evolución no es válida.");
  if (fecha > hoy()) throw new ErrorDeDatos("La evolución no puede tener fecha futura.");
  const d = {
    fecha,
    subjetivo: texto(datos.subjetivo, 6000),
    objetivo: texto(datos.objetivo, 6000),
    analisis: texto(datos.analisis, 6000),
    plan: texto(datos.plan, 6000),
  };
  if (!d.subjetivo && !d.objetivo && !d.analisis && !d.plan) throw new ErrorDeDatos("La evolución está vacía.");
  exigirSinIdentificadores({ Subjetivo: d.subjetivo, Objetivo: d.objetivo, Análisis: d.analisis, Plan: d.plan });
  return d;
}

export function guardarEvolucion(base: Base, episodioId: string, datos: DatosEvolucion, existente?: { id: string; version: number }): Evolucion {
  obtenerEpisodio(base, episodioId);
  const d = normalizar(datos);
  const momento = ahora();
  if (existente) {
    const actual = obtenerEvolucion(base, existente.id);
    if (actual.version !== existente.version) throw new Conflicto();
    base.ejecutar("UPDATE evoluciones SET fecha = ?, subjetivo = ?, objetivo = ?, analisis = ?, plan = ?, actualizado = ?, version = version + 1 WHERE id = ?", [d.fecha, d.subjetivo, d.objetivo, d.analisis, d.plan, momento, existente.id]);
    registrar(base, { episodio: episodioId, entidad: "evolucion", id: existente.id, accion: "editada", detalle: { antes: evolucionComoTexto(actual) } });
    return obtenerEvolucion(base, existente.id);
  }
  const id = nuevoId();
  base.ejecutar("INSERT INTO evoluciones (id, episodio_id, fecha, subjetivo, objetivo, analisis, plan, creado, actualizado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", [id, episodioId, d.fecha, d.subjetivo, d.objetivo, d.analisis, d.plan, momento, momento]);
  registrar(base, { episodio: episodioId, entidad: "evolucion", id, accion: "escrita", detalle: { fecha: d.fecha } });
  return obtenerEvolucion(base, id);
}

export function obtenerEvolucion(base: Base, id: string): Evolucion {
  const e = base.fila<Evolucion>("SELECT * FROM evoluciones WHERE id = ?", [id]);
  if (!e) throw new ErrorDeDatos("La evolución no existe.");
  return e;
}

export function listarEvoluciones(base: Base, episodioId: string): Evolucion[] {
  return base.filas<Evolucion>("SELECT * FROM evoluciones WHERE episodio_id = ? ORDER BY fecha DESC, creado DESC", [episodioId]);
}

export function eliminarEvolucion(base: Base, id: string): void {
  const e = obtenerEvolucion(base, id);
  base.ejecutar("DELETE FROM evoluciones WHERE id = ?", [id]);
  registrar(base, { episodio: e.episodio_id, entidad: "evolucion", id, accion: "eliminada", detalle: { fecha: e.fecha, evolucion: evolucionComoTexto(e) } });
}

/** Texto para pegar en el registro oficial. Omite las partes vacías. */
export function evolucionComoTexto(e: Pick<Evolucion, "subjetivo" | "objetivo" | "analisis" | "plan">): string {
  return PARTES.filter(([clave]) => e[clave])
    .map(([clave, letra]) => `${letra}: ${e[clave]}`)
    .join("\n\n");
}
