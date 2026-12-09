import type { Base, Valor } from "../db/sqlite";

export function ahora(): string {
  return new Date().toISOString();
}

export function nuevoId(): string {
  return globalThis.crypto.randomUUID();
}

/** Texto recortado; vacío pasa a null para que la ausencia sea ausencia. */
export function texto(valor: unknown, maximo = 2000): string | null {
  if (valor === null || valor === undefined) return null;
  const limpio = String(valor).trim();
  if (!limpio) return null;
  if (limpio.length > maximo) throw new ErrorDeDatos(`El texto supera ${maximo} caracteres.`);
  return limpio;
}

export class ErrorDeDatos extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = "ErrorDeDatos";
  }
}

export class Conflicto extends Error {
  constructor() {
    super("Este dato cambió en otra ventana. Se recargó la versión vigente.");
    this.name = "Conflicto";
  }
}

export function registrar(
  base: Base,
  entrada: { episodio: string | null; entidad: string; id: string; accion: string; detalle?: Record<string, Valor | Valor[]> },
): void {
  base.ejecutar(
    "INSERT INTO historial (episodio_id, entidad, entidad_id, accion, detalle, ocurrido) VALUES (?, ?, ?, ?, ?, ?)",
    [entrada.episodio, entrada.entidad, entrada.id, entrada.accion, JSON.stringify(entrada.detalle ?? {}), ahora()],
  );
}

/** Fecha local de hoy, AAAA-MM-DD. */
export function hoy(fecha = new Date()): string {
  const d = new Date(fecha.getTime() - fecha.getTimezoneOffset() * 60_000);
  return d.toISOString().slice(0, 10);
}
