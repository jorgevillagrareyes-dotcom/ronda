// Esquema de Ronda instalable. Cada migración se aplica una vez, en orden, y el número
// de la última aplicada vive en PRAGMA user_version.
//
// Depurado respecto del piloto 0.9.0 (ADR-006): sin organizaciones, equipos, usuarios ni
// sesiones, porque hay un solo usuario. Las ~30 tablas de revisiones se reemplazan por
// una sola tabla `historial`, que conserva qué cambió y cuándo sin mostrarlo en la ficha.

import type { Base } from "./sqlite";

const MIGRACIONES: string[] = [
  // 1 · episodios, historial y ajustes
  `
  CREATE TABLE episodios (
    id TEXT PRIMARY KEY,
    alias TEXT NOT NULL CHECK (length(trim(alias)) BETWEEN 1 AND 60),
    edad INTEGER CHECK (edad IS NULL OR edad BETWEEN 0 AND 120),
    sexo TEXT CHECK (sexo IS NULL OR sexo IN ('F', 'M', 'X')),
    ubicacion TEXT,
    servicio TEXT,
    via TEXT CHECK (via IS NULL OR via IN ('URGENCIA', 'ELECTIVO')),
    fecha_ingreso TEXT,
    motivo TEXT,
    tratante TEXT,
    estado TEXT NOT NULL DEFAULT 'ACTIVO' CHECK (estado IN ('ACTIVO', 'TRASLADO', 'ALTA', 'ANULADO')),
    fecha_egreso TEXT,
    prioridad TEXT CHECK (prioridad IS NULL OR prioridad IN ('ALTA', 'MEDIA', 'BAJA')),
    creado TEXT NOT NULL,
    actualizado TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
  ) STRICT;
  CREATE INDEX episodios_estado_idx ON episodios(estado, prioridad);

  CREATE TABLE historial (
    id INTEGER PRIMARY KEY,
    episodio_id TEXT REFERENCES episodios(id) ON DELETE CASCADE,
    entidad TEXT NOT NULL,
    entidad_id TEXT NOT NULL,
    accion TEXT NOT NULL,
    detalle TEXT NOT NULL DEFAULT '{}',
    ocurrido TEXT NOT NULL
  ) STRICT;
  CREATE INDEX historial_episodio_idx ON historial(episodio_id, ocurrido DESC);

  CREATE TABLE ajustes (
    clave TEXT PRIMARY KEY,
    valor TEXT NOT NULL
  ) STRICT;
  `,
];

export const VERSION_ESQUEMA = MIGRACIONES.length;

export function migrar(base: Base): void {
  const actual = base.valor<number>("PRAGMA user_version") ?? 0;
  if (actual > MIGRACIONES.length) {
    throw new Error("Esta base viene de una versión más nueva de Ronda. Actualiza la aplicación antes de abrirla.");
  }
  for (let n = actual; n < MIGRACIONES.length; n++) {
    base.transaccion(() => {
      base.ejecutar(MIGRACIONES[n]!);
      base.ejecutar(`PRAGMA user_version = ${n + 1}`);
    });
  }
}
