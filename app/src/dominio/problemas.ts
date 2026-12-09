// Problemas del paciente, cada uno con su plan escrito por el médico.
//
// Simplificado respecto del piloto: los objetivos diarios y el plan humano separado se
// funden en un solo campo «plan» por problema. El plan es siempre texto del médico:
// Ronda nunca lo escribe ni lo sugiere (ADR-002).

import type { Base } from "../db/sqlite";
import { exigirSinIdentificadores } from "../seguridad/identificadores";
import { ahora, Conflicto, ErrorDeDatos, nuevoId, registrar, texto } from "./comun";
import { obtenerEpisodio } from "./episodios";

export type TipoProblema = "PRINCIPAL" | "COMORBILIDAD" | "COMPLICACION" | "OTRO";
export type EstadoProblema = "ACTIVO" | "EN_ESTUDIO" | "RESUELTO";

export interface Problema {
  id: string;
  episodio_id: string;
  titulo: string;
  tipo: TipoProblema;
  estado: EstadoProblema;
  resumen: string | null;
  plan: string | null;
  laficha_url: string | null;
  laficha_titulo: string | null;
  orden: number;
  creado: string;
  actualizado: string;
  version: number;
}

export interface DatosProblema {
  titulo: string;
  tipo?: string | null;
  estado?: string | null;
  resumen?: string | null;
  plan?: string | null;
  laficha_url?: string | null;
  laficha_titulo?: string | null;
}

export const NOMBRE_TIPO: Record<TipoProblema, string> = {
  PRINCIPAL: "Principal",
  COMORBILIDAD: "Comorbilidad",
  COMPLICACION: "Complicación",
  OTRO: "Otro",
};

export const NOMBRE_ESTADO: Record<EstadoProblema, string> = {
  ACTIVO: "Activo",
  EN_ESTUDIO: "En estudio",
  RESUELTO: "Resuelto",
};

const LAFICHA = "https://jorgevillagrareyes-dotcom.github.io/laficha/";

function normalizar(datos: DatosProblema) {
  const titulo = texto(datos.titulo, 160);
  if (!titulo || titulo.length < 2) throw new ErrorDeDatos("Escribe el problema.");
  const tipo = (texto(datos.tipo) ?? "OTRO") as TipoProblema;
  if (!(tipo in NOMBRE_TIPO)) throw new ErrorDeDatos("Tipo de problema no válido.");
  const estado = (texto(datos.estado) ?? "ACTIVO") as EstadoProblema;
  if (!(estado in NOMBRE_ESTADO)) throw new ErrorDeDatos("Estado de problema no válido.");
  const url = texto(datos.laficha_url, 400);
  // Solo se aceptan enlaces a laficha: el enlace se abre fuera de Ronda.
  if (url && !url.startsWith(LAFICHA)) throw new ErrorDeDatos("El enlace debe ser a laficha.");
  const d = {
    titulo,
    tipo,
    estado,
    resumen: texto(datos.resumen, 2000),
    plan: texto(datos.plan, 4000),
    laficha_url: url,
    laficha_titulo: url ? texto(datos.laficha_titulo, 200) : null,
  };
  exigirSinIdentificadores({ Problema: d.titulo, Resumen: d.resumen, Plan: d.plan });
  return d;
}

export function crearProblema(base: Base, episodioId: string, datos: DatosProblema): Problema {
  obtenerEpisodio(base, episodioId);
  const d = normalizar(datos);
  const id = nuevoId();
  const momento = ahora();
  const orden = (base.valor<number>("SELECT COALESCE(MAX(orden), 0) + 1 FROM problemas WHERE episodio_id = ?", [episodioId]) ?? 1);
  // Un solo problema principal: el nuevo principal desplaza al anterior a «Otro».
  if (d.tipo === "PRINCIPAL") {
    base.ejecutar("UPDATE problemas SET tipo = 'OTRO', version = version + 1, actualizado = ? WHERE episodio_id = ? AND tipo = 'PRINCIPAL'", [momento, episodioId]);
  }
  base.ejecutar(
    `INSERT INTO problemas (id, episodio_id, titulo, tipo, estado, resumen, plan, laficha_url, laficha_titulo, orden, creado, actualizado)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, episodioId, d.titulo, d.tipo, d.estado, d.resumen, d.plan, d.laficha_url, d.laficha_titulo, d.tipo === "PRINCIPAL" ? 0 : orden, momento, momento],
  );
  registrar(base, { episodio: episodioId, entidad: "problema", id, accion: "creado", detalle: { titulo: d.titulo } });
  return obtenerProblema(base, id);
}

export function obtenerProblema(base: Base, id: string): Problema {
  const p = base.fila<Problema>("SELECT * FROM problemas WHERE id = ?", [id]);
  if (!p) throw new ErrorDeDatos("El problema no existe.");
  return p;
}

export function actualizarProblema(base: Base, id: string, version: number, datos: DatosProblema): Problema {
  const actual = obtenerProblema(base, id);
  if (actual.version !== version) throw new Conflicto();
  const d = normalizar(datos);
  const momento = ahora();
  if (d.tipo === "PRINCIPAL" && actual.tipo !== "PRINCIPAL") {
    base.ejecutar("UPDATE problemas SET tipo = 'OTRO', version = version + 1, actualizado = ? WHERE episodio_id = ? AND tipo = 'PRINCIPAL'", [momento, actual.episodio_id]);
  }
  base.ejecutar(
    `UPDATE problemas SET titulo = ?, tipo = ?, estado = ?, resumen = ?, plan = ?, laficha_url = ?, laficha_titulo = ?,
       actualizado = ?, version = version + 1 WHERE id = ?`,
    [d.titulo, d.tipo, d.estado, d.resumen, d.plan, d.laficha_url, d.laficha_titulo, momento, id],
  );
  const cambiados = (Object.keys(d) as (keyof typeof d)[]).filter((k) => d[k] !== actual[k]);
  registrar(base, { episodio: actual.episodio_id, entidad: "problema", id, accion: "editado", detalle: { campos: cambiados } });
  return obtenerProblema(base, id);
}

/** Guarda solo el plan: se usa al escribir el plan del día sin abrir el formulario completo. */
export function guardarPlan(base: Base, id: string, version: number, plan: string): Problema {
  const actual = obtenerProblema(base, id);
  return actualizarProblema(base, id, version, { ...actual, plan });
}

export function eliminarProblema(base: Base, id: string): void {
  const actual = obtenerProblema(base, id);
  base.ejecutar("DELETE FROM problemas WHERE id = ?", [id]);
  registrar(base, { episodio: actual.episodio_id, entidad: "problema", id, accion: "eliminado", detalle: { titulo: actual.titulo } });
}

/** Activos y en estudio primero (el principal arriba), resueltos al final. */
export function listarProblemas(base: Base, episodioId: string): Problema[] {
  return base.filas<Problema>(
    `SELECT * FROM problemas WHERE episodio_id = ?
     ORDER BY estado = 'RESUELTO', tipo != 'PRINCIPAL', orden, creado`,
    [episodioId],
  );
}
