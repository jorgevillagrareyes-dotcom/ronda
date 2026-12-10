// Signos vitales: una toma con los valores que se tengan, fecha de hoy por defecto y hora
// opcional. Los límites solo atajan errores de tipeo; Ronda no marca valores alterados.

import type { Base } from "../db/sqlite";
import { exigirSinIdentificadores } from "../seguridad/identificadores";
import { ahora, ErrorDeDatos, hoy, nuevoId, registrar, texto } from "./comun";
import { obtenerEpisodio } from "./episodios";

export interface Signos {
  id: string;
  episodio_id: string;
  fecha: string;
  hora: string | null;
  pas: number | null;
  pad: number | null;
  fc: number | null;
  fr: number | null;
  temp: number | null;
  sat: number | null;
  oxigeno: string | null;
  creado: string;
}

type Clave = "pas" | "pad" | "fc" | "fr" | "temp" | "sat";

/** Parámetros con curva. La PA se grafica como sistólica y diastólica por separado. */
export const PARAMETROS: readonly { clave: Clave; nombre: string; corto: string; unidad: string; min: number; max: number; decimales: boolean }[] = [
  { clave: "pas", nombre: "Presión sistólica", corto: "PAS", unidad: "mmHg", min: 30, max: 300, decimales: false },
  { clave: "pad", nombre: "Presión diastólica", corto: "PAD", unidad: "mmHg", min: 10, max: 200, decimales: false },
  { clave: "fc", nombre: "Frecuencia cardíaca", corto: "FC", unidad: "lpm", min: 10, max: 300, decimales: false },
  { clave: "fr", nombre: "Frecuencia respiratoria", corto: "FR", unidad: "rpm", min: 3, max: 80, decimales: false },
  { clave: "temp", nombre: "Temperatura", corto: "T°", unidad: "°C", min: 25, max: 45, decimales: true },
  { clave: "sat", nombre: "Saturación de oxígeno", corto: "SatO₂", unidad: "%", min: 30, max: 100, decimales: false },
];

export type DatosSignos = Partial<Record<Clave | "fecha" | "hora" | "oxigeno" | "pa", string | number | null>>;

function numero(valor: unknown, p: (typeof PARAMETROS)[number]): number | null {
  const v = texto(valor);
  if (!v) return null;
  const n = Number(v.replace(",", "."));
  if (!Number.isFinite(n)) throw new ErrorDeDatos(`${p.nombre}: «${v}» no es un número.`);
  if (!p.decimales && !Number.isInteger(n)) throw new ErrorDeDatos(`${p.nombre}: escribe un número entero.`);
  if (n < p.min || n > p.max) throw new ErrorDeDatos(`${p.nombre}: ${v} ${p.unidad} parece un error de tipeo (se acepta entre ${p.min} y ${p.max}).`);
  return n;
}

/** Acepta la PA como «120/80» en un solo campo, o sistólica y diastólica por separado. */
function presion(datos: DatosSignos): [unknown, unknown] {
  const pa = texto(datos.pa);
  if (!pa) return [datos.pas, datos.pad];
  const m = /^(\d{2,3})\s*\/\s*(\d{2,3})$/.exec(pa);
  if (!m) throw new ErrorDeDatos("Escribe la presión como sistólica/diastólica, por ejemplo 120/80.");
  return [m[1], m[2]];
}

export function registrarSignos(base: Base, episodioId: string, datos: DatosSignos): Signos {
  obtenerEpisodio(base, episodioId);
  const fecha = texto(datos.fecha) ?? hoy();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha > hoy()) throw new ErrorDeDatos("La fecha de la toma no es válida o es futura.");
  const hora = texto(datos.hora);
  if (hora && !/^\d{2}:\d{2}$/.test(hora)) throw new ErrorDeDatos("La hora no es válida.");
  const [pas, pad] = presion(datos);
  const p = Object.fromEntries(PARAMETROS.map((x) => [x.clave, x]));
  const v = {
    pas: numero(pas, p.pas!),
    pad: numero(pad, p.pad!),
    fc: numero(datos.fc, p.fc!),
    fr: numero(datos.fr, p.fr!),
    temp: numero(datos.temp, p.temp!),
    sat: numero(datos.sat, p.sat!),
  };
  if ((v.pas === null) !== (v.pad === null)) throw new ErrorDeDatos("Escribe la presión completa: sistólica y diastólica.");
  if (v.pas !== null && v.pad !== null && v.pad >= v.pas) throw new ErrorDeDatos("La diastólica debe ser menor que la sistólica.");
  if (Object.values(v).every((x) => x === null)) throw new ErrorDeDatos("No hay ningún signo escrito.");
  const oxigeno = texto(datos.oxigeno, 80);
  exigirSinIdentificadores({ Oxígeno: oxigeno });
  const id = nuevoId();
  base.ejecutar("INSERT INTO signos (id, episodio_id, fecha, hora, pas, pad, fc, fr, temp, sat, oxigeno, creado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", [
    id, episodioId, fecha, hora, v.pas, v.pad, v.fc, v.fr, v.temp, v.sat, oxigeno, ahora(),
  ]);
  registrar(base, { episodio: episodioId, entidad: "signos", id, accion: "registrados", detalle: { fecha, hora } });
  return base.fila<Signos>("SELECT * FROM signos WHERE id = ?", [id])!;
}

export function eliminarSignos(base: Base, id: string): void {
  const s = base.fila<Signos>("SELECT * FROM signos WHERE id = ?", [id]);
  if (!s) throw new ErrorDeDatos("La toma no existe.");
  base.ejecutar("DELETE FROM signos WHERE id = ?", [id]);
  registrar(base, { episodio: s.episodio_id, entidad: "signos", id, accion: "eliminados", detalle: { texto: signosComoTexto(s) } });
}

/** Más recientes primero. */
export function listarSignos(base: Base, episodioId: string): Signos[] {
  return base.filas<Signos>("SELECT * FROM signos WHERE episodio_id = ? ORDER BY fecha DESC, hora IS NULL, hora DESC, creado DESC", [episodioId]);
}

const fmt = (n: number) => new Intl.NumberFormat("es-CL", { maximumFractionDigits: 1, useGrouping: false }).format(n);

/** «PA 120/80 mmHg · FC 88 lpm · …»: solo lo registrado. */
export function signosComoTexto(s: Signos, separador = " · "): string {
  return [
    s.pas !== null && s.pad !== null ? `PA ${s.pas}/${s.pad} mmHg` : null,
    s.fc !== null ? `FC ${s.fc} lpm` : null,
    s.fr !== null ? `FR ${s.fr} rpm` : null,
    s.temp !== null ? `T° ${fmt(s.temp)} °C` : null,
    s.sat !== null ? `SatO₂ ${s.sat} %${s.oxigeno ? ` con ${s.oxigeno}` : ""}` : s.oxigeno ? `O₂: ${s.oxigeno}` : null,
  ]
    .filter(Boolean)
    .join(separador);
}

/** Última toma de un día, para la evolución. */
export function signosDelDia(base: Base, episodioId: string, fecha = hoy()): Signos | null {
  return listarSignos(base, episodioId).find((s) => s.fecha === fecha) ?? null;
}
