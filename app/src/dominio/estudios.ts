// Estudios de imagen y procedimientos: solicitado → realizado → informado. El informe se
// transcribe; Ronda no lo resume ni lo interpreta. «Relevante» lo marca el médico.

import type { Base } from "../db/sqlite";
import { exigirSinIdentificadores } from "../seguridad/identificadores";
import { ahora, Conflicto, ErrorDeDatos, hoy, nuevoId, registrar, texto } from "./comun";
import { obtenerEpisodio } from "./episodios";

export type TipoEstudio = "IMAGEN" | "PROCEDIMIENTO" | "OTRO";
export type EstadoEstudio = "SOLICITADO" | "REALIZADO" | "INFORMADO" | "CANCELADO";

export interface Estudio {
  id: string;
  episodio_id: string;
  tipo: TipoEstudio;
  nombre: string;
  estado: EstadoEstudio;
  fecha: string | null;
  informe: string | null;
  relevante: 0 | 1;
  creado: string;
  actualizado: string;
  version: number;
}

export const NOMBRE_TIPO_ESTUDIO: Record<TipoEstudio, string> = { IMAGEN: "Imagen", PROCEDIMIENTO: "Procedimiento", OTRO: "Otro" };
export const NOMBRE_ESTADO_ESTUDIO: Record<EstadoEstudio, string> = { SOLICITADO: "Solicitado", REALIZADO: "Realizado, sin informe", INFORMADO: "Informado", CANCELADO: "Cancelado" };

/** Nombres frecuentes para escribir menos; se puede escribir cualquier otro. */
export const ESTUDIOS_FRECUENTES = [
  "Radiografía de tórax", "Ecografía abdominal", "TAC de abdomen y pelvis con contraste", "TAC de tórax", "AngioTAC de tórax",
  "TAC de cerebro sin contraste", "Resonancia magnética", "Colangiorresonancia", "Ecocardiograma", "Ecografía Doppler venosa",
  "Electrocardiograma", "Endoscopía digestiva alta", "Colonoscopía", "ERCP", "Paracentesis", "Toracocentesis",
  "Punción lumbar", "Biopsia", "Instalación de catéter venoso central", "Instalación de sonda nasogástrica",
];

export interface DatosEstudio {
  tipo?: string | null;
  nombre?: string | null;
  estado?: string | null;
  fecha?: string | null;
  informe?: string | null;
  relevante?: boolean | string | number | null;
}

function normalizar(datos: DatosEstudio) {
  const nombre = texto(datos.nombre, 200);
  if (!nombre || nombre.length < 2) throw new ErrorDeDatos("Escribe qué estudio o procedimiento es.");
  const tipo = (texto(datos.tipo) ?? "IMAGEN") as TipoEstudio;
  if (!(tipo in NOMBRE_TIPO_ESTUDIO)) throw new ErrorDeDatos("Tipo de estudio no válido.");
  const estado = (texto(datos.estado) ?? "SOLICITADO") as EstadoEstudio;
  if (!(estado in NOMBRE_ESTADO_ESTUDIO)) throw new ErrorDeDatos("Estado de estudio no válido.");
  const fecha = texto(datos.fecha);
  if (fecha && !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) throw new ErrorDeDatos("La fecha no es válida.");
  if (fecha && estado !== "SOLICITADO" && fecha > hoy()) throw new ErrorDeDatos("Un estudio realizado no puede tener fecha futura.");
  const informe = texto(datos.informe, 12000);
  if (estado === "INFORMADO" && !informe) throw new ErrorDeDatos("Transcribe el informe o deja el estudio como realizado.");
  const relevante = datos.relevante === true || datos.relevante === 1 || datos.relevante === "1" || datos.relevante === "on" ? 1 : 0;
  exigirSinIdentificadores({ Estudio: nombre, Informe: informe });
  return { tipo, nombre, estado, fecha, informe, relevante };
}

export function crearEstudio(base: Base, episodioId: string, datos: DatosEstudio): Estudio {
  obtenerEpisodio(base, episodioId);
  const d = normalizar(datos);
  const id = nuevoId();
  const momento = ahora();
  base.ejecutar(
    "INSERT INTO estudios (id, episodio_id, tipo, nombre, estado, fecha, informe, relevante, creado, actualizado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [id, episodioId, d.tipo, d.nombre, d.estado, d.fecha, d.informe, d.relevante, momento, momento],
  );
  registrar(base, { episodio: episodioId, entidad: "estudio", id, accion: "creado", detalle: { nombre: d.nombre, estado: d.estado } });
  return obtenerEstudio(base, id);
}

export function obtenerEstudio(base: Base, id: string): Estudio {
  const e = base.fila<Estudio>("SELECT * FROM estudios WHERE id = ?", [id]);
  if (!e) throw new ErrorDeDatos("El estudio no existe.");
  return e;
}

export function actualizarEstudio(base: Base, id: string, version: number, datos: DatosEstudio): Estudio {
  const actual = obtenerEstudio(base, id);
  if (actual.version !== version) throw new Conflicto();
  const d = normalizar(datos);
  base.ejecutar(
    "UPDATE estudios SET tipo = ?, nombre = ?, estado = ?, fecha = ?, informe = ?, relevante = ?, actualizado = ?, version = version + 1 WHERE id = ?",
    [d.tipo, d.nombre, d.estado, d.fecha, d.informe, d.relevante, ahora(), id],
  );
  registrar(base, { episodio: actual.episodio_id, entidad: "estudio", id, accion: "editado", detalle: { antes: actual.estado, despues: d.estado } });
  return obtenerEstudio(base, id);
}

export function eliminarEstudio(base: Base, id: string): void {
  const actual = obtenerEstudio(base, id);
  base.ejecutar("DELETE FROM estudios WHERE id = ?", [id]);
  registrar(base, { episodio: actual.episodio_id, entidad: "estudio", id, accion: "eliminado", detalle: { nombre: actual.nombre } });
}

/** Lo que espera resultado primero; luego los informados, los más recientes arriba. */
export function listarEstudios(base: Base, episodioId: string): Estudio[] {
  return base.filas<Estudio>(
    `SELECT * FROM estudios WHERE episodio_id = ?
     ORDER BY CASE estado WHEN 'SOLICITADO' THEN 0 WHEN 'REALIZADO' THEN 1 WHEN 'INFORMADO' THEN 2 ELSE 3 END,
              COALESCE(fecha, creado) DESC`,
    [episodioId],
  );
}
