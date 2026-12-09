// Hoja de indicaciones: secciones en orden fijo, se llena de arriba abajo, cada sección
// es texto libre del médico. Lo vacío no se indica. Los antibióticos llevan fecha de
// inicio, que es lo único que permite decir «día 3»: sin fecha no hay día.
//
// Cada sección enlaza a su página de «Indicaciones al hospitalizado» en laficha, con las
// opciones respaldadas por guías. Ronda no propone el contenido.

import type { Base } from "../db/sqlite";
import { exigirSinIdentificadores } from "../seguridad/identificadores";
import { ahora, ErrorDeDatos, hoy, nuevoId, registrar, texto } from "./comun";
import { obtenerEpisodio } from "./episodios";
import { normalizar } from "./laficha";

const LAFICHA = "https://jorgevillagrareyes-dotcom.github.io/laficha/indicaciones/";

export type Grupo = "Cuidados" | "Fármacos" | "Enfermería" | "Otros";

export interface Seccion {
  codigo: string;
  nombre: string;
  ayuda: string;
  grupo: Grupo;
  cuentaDias: boolean;
  laficha: string | null;
}

export const SECCIONES: readonly Seccion[] = [
  { codigo: "REPOSO", nombre: "Reposo", ayuda: "Absoluto, relativo, levantar asistido", grupo: "Cuidados", cuentaDias: false, laficha: "reposo" },
  { codigo: "REGIMEN", nombre: "Régimen", ayuda: "Cero, líquido, blando, común, por sonda", grupo: "Cuidados", cuentaDias: false, laficha: "regimen" },
  { codigo: "OXIGENO", nombre: "Oxígeno", ayuda: "Ambiental, naricera, mascarilla, meta de saturación", grupo: "Cuidados", cuentaDias: false, laficha: "oxigeno" },
  { codigo: "VOLEMIZACION", nombre: "Volemización", ayuda: "Suero, volumen y velocidad", grupo: "Cuidados", cuentaDias: false, laficha: "fluidoterapia" },
  { codigo: "ANTIBIOTICOS", nombre: "Antibióticos", ayuda: "Fármaco, dosis, vía y frecuencia", grupo: "Fármacos", cuentaDias: true, laficha: "antibioticos" },
  { codigo: "ANALGESIA", nombre: "Analgesia", ayuda: "Esquema fijo y de rescate", grupo: "Fármacos", cuentaDias: false, laficha: "analgesia" },
  { codigo: "ANTIEMETICOS", nombre: "Antieméticos", ayuda: "Fijo o condicional, con la condición escrita", grupo: "Fármacos", cuentaDias: false, laficha: null },
  { codigo: "PROTECCION_GASTRICA", nombre: "Protección gástrica", ayuda: "Fármaco, dosis y vía", grupo: "Fármacos", cuentaDias: false, laficha: null },
  { codigo: "TROMBOPROFILAXIS", nombre: "Profilaxis tromboembólica", ayuda: "Farmacológica o mecánica, o por qué se omite", grupo: "Fármacos", cuentaDias: false, laficha: "tromboprofilaxis" },
  { codigo: "INSULINA", nombre: "Insulina y glicemia", ayuda: "Esquema basal, corrección y controles", grupo: "Fármacos", cuentaDias: false, laficha: "insulina" },
  { codigo: "CRONICOS", nombre: "Patologías de base", ayuda: "Lo habitual que se mantiene o se suspende", grupo: "Fármacos", cuentaDias: false, laficha: "cronicos" },
  { codigo: "OTROS_FARMACOS", nombre: "Otros fármacos", ayuda: "Lo que no calza en las secciones anteriores", grupo: "Fármacos", cuentaDias: false, laficha: null },
  { codigo: "SIGNOS", nombre: "Control de signos", ayuda: "Frecuencia y qué se controla, a quién avisar", grupo: "Enfermería", cuentaDias: false, laficha: "enfermeria" },
  { codigo: "AISLAMIENTO", nombre: "Aislamiento", ayuda: "Tipo de precaución y motivo", grupo: "Enfermería", cuentaDias: false, laficha: "enfermeria" },
  { codigo: "CURACIONES", nombre: "Curaciones, drenajes y sondas", ayuda: "Frecuencia, tipo y manejo del débito", grupo: "Enfermería", cuentaDias: false, laficha: "enfermeria" },
  { codigo: "KINESIOTERAPIA", nombre: "Kinesioterapia", ayuda: "Respiratoria, motora, frecuencia", grupo: "Enfermería", cuentaDias: false, laficha: "enfermeria" },
  { codigo: "OTROS", nombre: "Otros", ayuda: "Exámenes, preparación, avisos", grupo: "Otros", cuentaDias: false, laficha: null },
];

const POR_CODIGO = new Map(SECCIONES.map((s) => [s.codigo, s]));

export function seccion(codigo: string): Seccion {
  const s = POR_CODIGO.get(codigo);
  if (!s) throw new ErrorDeDatos("Sección de indicaciones no válida.");
  return s;
}

export function enlaceLaficha(s: Seccion): string | null {
  return s.laficha ? `${LAFICHA}${s.laficha}.html` : null;
}

export interface Indicacion {
  id: string;
  episodio_id: string;
  seccion: string;
  texto: string;
  inicio: string | null;
  actualizado: string;
  version: number;
}

export function listarIndicaciones(base: Base, episodioId: string): Map<string, Indicacion> {
  const filas = base.filas<Indicacion>("SELECT * FROM indicaciones WHERE episodio_id = ?", [episodioId]);
  return new Map(filas.map((f) => [f.seccion, f]));
}

/**
 * Escribe una sección. Vaciarla la borra: para quien lee la hoja, esa indicación no está.
 * Devuelve la indicación guardada o null si quedó vacía.
 */
export function guardarIndicacion(base: Base, episodioId: string, codigo: string, contenido: string, inicio?: string | null): Indicacion | null {
  obtenerEpisodio(base, episodioId);
  const s = seccion(codigo);
  const t = texto(contenido, 2000);
  const fecha = texto(inicio);
  if (fecha) {
    if (!s.cuentaDias) throw new ErrorDeDatos("Esta sección no lleva fecha de inicio.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) throw new ErrorDeDatos("La fecha de inicio no es válida.");
    if (fecha > hoy()) throw new ErrorDeDatos("La fecha de inicio no puede estar en el futuro.");
  }
  exigirSinIdentificadores({ [s.nombre]: t });
  const actual = base.fila<Indicacion>("SELECT * FROM indicaciones WHERE episodio_id = ? AND seccion = ?", [episodioId, codigo]);
  if (!t) {
    if (actual) {
      base.ejecutar("DELETE FROM indicaciones WHERE id = ?", [actual.id]);
      registrar(base, { episodio: episodioId, entidad: "indicacion", id: actual.id, accion: "borrada", detalle: { seccion: codigo, texto: actual.texto } });
    }
    return null;
  }
  if (actual) {
    if (actual.texto === t && actual.inicio === fecha) return actual;
    base.ejecutar("UPDATE indicaciones SET texto = ?, inicio = ?, actualizado = ?, version = version + 1 WHERE id = ?", [t, fecha, ahora(), actual.id]);
    registrar(base, { episodio: episodioId, entidad: "indicacion", id: actual.id, accion: "editada", detalle: { seccion: codigo, antes: actual.texto } });
    return base.fila<Indicacion>("SELECT * FROM indicaciones WHERE id = ?", [actual.id])!;
  }
  const id = nuevoId();
  base.ejecutar("INSERT INTO indicaciones (id, episodio_id, seccion, texto, inicio, actualizado) VALUES (?, ?, ?, ?, ?, ?)", [id, episodioId, codigo, t, fecha, ahora()]);
  registrar(base, { episodio: episodioId, entidad: "indicacion", id, accion: "escrita", detalle: { seccion: codigo } });
  return base.fila<Indicacion>("SELECT * FROM indicaciones WHERE id = ?", [id])!;
}

/** Día de antibiótico: el día de inicio es el día 1. */
export function diaDeTratamiento(inicio: string | null, referencia = hoy()): number | null {
  if (!inicio) return null;
  const dias = Math.round((Date.parse(referencia) - Date.parse(inicio)) / 86_400_000);
  return dias >= 0 ? dias + 1 : null;
}

// Plantillas: indicaciones tipo por patología, escritas por el propio médico.

export interface Plantilla {
  id: string;
  nombre: string;
  notas: string | null;
  secciones: Record<string, string>;
}

export function listarPlantillas(base: Base): Plantilla[] {
  const plantillas = base.filas<{ id: string; nombre: string; notas: string | null }>("SELECT id, nombre, notas FROM plantillas ORDER BY nombre COLLATE NOCASE");
  const secciones = base.filas<{ plantilla_id: string; seccion: string; texto: string }>("SELECT * FROM plantilla_secciones");
  return plantillas.map((p) => ({
    ...p,
    secciones: Object.fromEntries(secciones.filter((s) => s.plantilla_id === p.id).map((s) => [s.seccion, s.texto])),
  }));
}

export function guardarPlantilla(base: Base, datos: { id?: string | null; nombre: string; notas?: string | null; secciones: Record<string, string> }): Plantilla {
  const nombre = texto(datos.nombre, 160);
  if (!nombre || nombre.length < 2) throw new ErrorDeDatos("Ponle nombre a la plantilla, por ejemplo la patología.");
  const normal = normalizar(nombre);
  const id = texto(datos.id) ?? nuevoId();
  const repetida = base.valor<string>("SELECT id FROM plantillas WHERE nombre_normal = ? AND id != ?", [normal, id]);
  if (repetida) throw new ErrorDeDatos("Ya existe una plantilla con ese nombre.");
  const secciones = Object.entries(datos.secciones)
    .map(([codigo, t]) => [seccion(codigo).codigo, texto(t, 2000)] as const)
    .filter((par): par is readonly [string, string] => par[1] !== null);
  if (!secciones.length) throw new ErrorDeDatos("La plantilla no tiene ninguna indicación.");
  exigirSinIdentificadores({ Nombre: nombre, ...Object.fromEntries(secciones) });
  const momento = ahora();
  const existe = base.valor("SELECT 1 FROM plantillas WHERE id = ?", [id]);
  if (existe) {
    base.ejecutar("UPDATE plantillas SET nombre = ?, nombre_normal = ?, notas = ?, actualizado = ? WHERE id = ?", [nombre, normal, texto(datos.notas, 1000), momento, id]);
    base.ejecutar("DELETE FROM plantilla_secciones WHERE plantilla_id = ?", [id]);
  } else {
    base.ejecutar("INSERT INTO plantillas (id, nombre, nombre_normal, notas, creado, actualizado) VALUES (?, ?, ?, ?, ?, ?)", [id, nombre, normal, texto(datos.notas, 1000), momento, momento]);
  }
  for (const [codigo, t] of secciones) base.ejecutar("INSERT INTO plantilla_secciones (plantilla_id, seccion, texto) VALUES (?, ?, ?)", [id, codigo, t]);
  return listarPlantillas(base).find((p) => p.id === id)!;
}

export function eliminarPlantilla(base: Base, id: string): void {
  base.ejecutar("DELETE FROM plantillas WHERE id = ?", [id]);
}

/** Guarda la hoja actual de un paciente como plantilla nueva. */
export function plantillaDesdePaciente(base: Base, episodioId: string, nombre: string): Plantilla {
  const hoja = listarIndicaciones(base, episodioId);
  return guardarPlantilla(base, { nombre, secciones: Object.fromEntries([...hoja].map(([c, i]) => [c, i.texto])) });
}

export interface ResultadoPlantilla {
  copiadas: string[];
  respetadas: string[];
}

/**
 * Aplica una plantilla. Solo escribe en secciones vacías: la plantilla se redactó para
 * una patología, no para este paciente, y no puede pisar lo que el médico ya indicó.
 */
export function aplicarPlantilla(base: Base, episodioId: string, plantillaId: string): ResultadoPlantilla {
  const plantilla = listarPlantillas(base).find((p) => p.id === plantillaId);
  if (!plantilla) throw new ErrorDeDatos("La plantilla no existe.");
  const hoja = listarIndicaciones(base, episodioId);
  const resultado: ResultadoPlantilla = { copiadas: [], respetadas: [] };
  for (const s of SECCIONES) {
    const t = plantilla.secciones[s.codigo];
    if (!t) continue;
    if (hoja.has(s.codigo)) {
      resultado.respetadas.push(s.nombre);
    } else {
      guardarIndicacion(base, episodioId, s.codigo, t);
      resultado.copiadas.push(s.nombre);
    }
  }
  registrar(base, { episodio: episodioId, entidad: "plantilla", id: plantillaId, accion: "aplicada", detalle: { nombre: plantilla.nombre, copiadas: resultado.copiadas } });
  return resultado;
}

/** Texto plano de la hoja, en orden, para copiar al sistema del hospital. */
export function hojaComoTexto(base: Base, episodioId: string): string {
  const hoja = listarIndicaciones(base, episodioId);
  const lineas: string[] = [];
  let n = 1;
  for (const s of SECCIONES) {
    const i = hoja.get(s.codigo);
    if (!i) continue;
    const dia = s.cuentaDias ? diaDeTratamiento(i.inicio) : null;
    lineas.push(`${n++}. ${s.nombre}: ${i.texto}${dia ? ` (día ${dia})` : ""}`);
  }
  return lineas.join("\n");
}
