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
  // 2 · estado ENTREGADO (traspaso), problemas con plan, pendientes e interconsultas,
  //     indicaciones y plantillas
  `
  CREATE TABLE episodios_nueva (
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
    estado TEXT NOT NULL DEFAULT 'ACTIVO' CHECK (estado IN ('ACTIVO', 'TRASLADO', 'ALTA', 'ANULADO', 'ENTREGADO')),
    fecha_egreso TEXT,
    prioridad TEXT CHECK (prioridad IS NULL OR prioridad IN ('ALTA', 'MEDIA', 'BAJA')),
    creado TEXT NOT NULL,
    actualizado TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
  ) STRICT;
  INSERT INTO episodios_nueva SELECT * FROM episodios;
  DROP TABLE episodios;
  ALTER TABLE episodios_nueva RENAME TO episodios;
  CREATE INDEX episodios_estado_idx ON episodios(estado, prioridad);
  CREATE TABLE problemas (
    id TEXT PRIMARY KEY,
    episodio_id TEXT NOT NULL REFERENCES episodios(id) ON DELETE CASCADE,
    titulo TEXT NOT NULL CHECK (length(trim(titulo)) BETWEEN 2 AND 160),
    tipo TEXT NOT NULL DEFAULT 'OTRO' CHECK (tipo IN ('PRINCIPAL', 'COMORBILIDAD', 'COMPLICACION', 'OTRO')),
    estado TEXT NOT NULL DEFAULT 'ACTIVO' CHECK (estado IN ('ACTIVO', 'EN_ESTUDIO', 'RESUELTO')),
    resumen TEXT,
    plan TEXT,
    laficha_url TEXT,
    laficha_titulo TEXT,
    orden INTEGER NOT NULL DEFAULT 0,
    creado TEXT NOT NULL,
    actualizado TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1
  ) STRICT;
  CREATE INDEX problemas_episodio_idx ON problemas(episodio_id, estado, orden);

  CREATE TABLE pendientes (
    id TEXT PRIMARY KEY,
    episodio_id TEXT NOT NULL REFERENCES episodios(id) ON DELETE CASCADE,
    problema_id TEXT REFERENCES problemas(id) ON DELETE SET NULL,
    titulo TEXT NOT NULL CHECK (length(trim(titulo)) BETWEEN 2 AND 180),
    detalle TEXT,
    tipo TEXT NOT NULL DEFAULT 'GENERAL' CHECK (tipo IN ('GENERAL', 'INTERCONSULTA')),
    urgente INTEGER NOT NULL DEFAULT 0 CHECK (urgente IN (0, 1)),
    vence TEXT,
    estado TEXT NOT NULL DEFAULT 'PENDIENTE' CHECK (estado IN ('PENDIENTE', 'HECHO', 'CANCELADO')),
    nota_cierre TEXT,
    especialidad TEXT,
    pregunta TEXT,
    etapa_ic TEXT CHECK (etapa_ic IS NULL OR etapa_ic IN ('POR_ENVIAR', 'ENVIADA', 'RESPONDIDA')),
    respuesta TEXT,
    creado TEXT NOT NULL,
    actualizado TEXT NOT NULL,
    cerrado TEXT,
    version INTEGER NOT NULL DEFAULT 1,
    CHECK (tipo = 'GENERAL' OR (especialidad IS NOT NULL AND etapa_ic IS NOT NULL))
  ) STRICT;
  CREATE INDEX pendientes_episodio_idx ON pendientes(episodio_id, estado, vence);
  CREATE INDEX pendientes_abiertos_idx ON pendientes(estado, urgente, vence);

  CREATE TABLE indicaciones (
    id TEXT PRIMARY KEY,
    episodio_id TEXT NOT NULL REFERENCES episodios(id) ON DELETE CASCADE,
    seccion TEXT NOT NULL,
    texto TEXT NOT NULL CHECK (length(trim(texto)) BETWEEN 1 AND 2000),
    inicio TEXT,
    actualizado TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1,
    UNIQUE (episodio_id, seccion)
  ) STRICT;

  CREATE TABLE plantillas (
    id TEXT PRIMARY KEY,
    nombre TEXT NOT NULL CHECK (length(trim(nombre)) BETWEEN 2 AND 160),
    nombre_normal TEXT NOT NULL UNIQUE,
    notas TEXT,
    creado TEXT NOT NULL,
    actualizado TEXT NOT NULL
  ) STRICT;

  CREATE TABLE plantilla_secciones (
    plantilla_id TEXT NOT NULL REFERENCES plantillas(id) ON DELETE CASCADE,
    seccion TEXT NOT NULL,
    texto TEXT NOT NULL CHECK (length(trim(texto)) BETWEEN 1 AND 2000),
    PRIMARY KEY (plantilla_id, seccion)
  ) STRICT;

  CREATE TABLE traspasos (
    id TEXT PRIMARY KEY,
    episodio_id TEXT NOT NULL REFERENCES episodios(id) ON DELETE CASCADE,
    direccion TEXT NOT NULL CHECK (direccion IN ('ENVIADO', 'RECIBIDO')),
    persona TEXT,
    resumen TEXT NOT NULL,
    ocurrido TEXT NOT NULL
  ) STRICT;
  `,
  // 3 · laboratorio y exámenes propios
  `
  CREATE TABLE examenes_propios (
    codigo TEXT PRIMARY KEY,
    nombre TEXT NOT NULL CHECK (length(trim(nombre)) BETWEEN 1 AND 80),
    nombre_normal TEXT NOT NULL UNIQUE,
    tipo TEXT NOT NULL CHECK (tipo IN ('N', 'T')),
    unidad TEXT
  ) STRICT;

  CREATE TABLE laboratorio (
    id TEXT PRIMARY KEY,
    episodio_id TEXT NOT NULL REFERENCES episodios(id) ON DELETE CASCADE,
    examen TEXT NOT NULL,
    nombre TEXT NOT NULL,
    valor REAL,
    texto TEXT,
    unidad TEXT,
    fecha TEXT NOT NULL,
    hora TEXT,
    creado TEXT NOT NULL,
    CHECK ((valor IS NULL) != (texto IS NULL))
  ) STRICT;
  CREATE INDEX laboratorio_episodio_idx ON laboratorio(episodio_id, examen, fecha, hora);
  `,
  // 4 · evoluciones escritas por el médico
  `
  CREATE TABLE evoluciones (
    id TEXT PRIMARY KEY,
    episodio_id TEXT NOT NULL REFERENCES episodios(id) ON DELETE CASCADE,
    fecha TEXT NOT NULL,
    subjetivo TEXT,
    objetivo TEXT,
    analisis TEXT,
    plan TEXT,
    creado TEXT NOT NULL,
    actualizado TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1,
    CHECK (coalesce(subjetivo, objetivo, analisis, plan) IS NOT NULL)
  ) STRICT;
  CREATE INDEX evoluciones_episodio_idx ON evoluciones(episodio_id, fecha);
  `,
  // 5 · estudios y procedimientos; cirugías (perioperatorio condicional)
  `
  CREATE TABLE estudios (
    id TEXT PRIMARY KEY,
    episodio_id TEXT NOT NULL REFERENCES episodios(id) ON DELETE CASCADE,
    tipo TEXT NOT NULL CHECK (tipo IN ('IMAGEN', 'PROCEDIMIENTO', 'OTRO')),
    nombre TEXT NOT NULL CHECK (length(trim(nombre)) BETWEEN 2 AND 200),
    estado TEXT NOT NULL DEFAULT 'SOLICITADO' CHECK (estado IN ('SOLICITADO', 'REALIZADO', 'INFORMADO', 'CANCELADO')),
    fecha TEXT,
    informe TEXT,
    relevante INTEGER NOT NULL DEFAULT 0 CHECK (relevante IN (0, 1)),
    creado TEXT NOT NULL,
    actualizado TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1
  ) STRICT;
  CREATE INDEX estudios_episodio_idx ON estudios(episodio_id, estado);

  CREATE TABLE cirugias (
    id TEXT PRIMARY KEY,
    episodio_id TEXT NOT NULL REFERENCES episodios(id) ON DELETE CASCADE,
    procedimiento TEXT NOT NULL CHECK (length(trim(procedimiento)) BETWEEN 2 AND 300),
    caracter TEXT CHECK (caracter IS NULL OR caracter IN ('ELECTIVA', 'URGENTE')),
    programada TEXT,
    estado TEXT NOT NULL DEFAULT 'PROGRAMADA' CHECK (estado IN ('PROGRAMADA', 'REALIZADA', 'SUSPENDIDA')),
    lista TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(lista)),
    notas_preop TEXT,
    realizada TEXT,
    hallazgos TEXT,
    drenajes TEXT,
    indicaciones_postop TEXT,
    motivo_suspension TEXT,
    creado TEXT NOT NULL,
    actualizado TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1
  ) STRICT;
  CREATE INDEX cirugias_episodio_idx ON cirugias(episodio_id, estado);
  `,
  // 6 · se retira la sección «Protección gástrica» de la hoja de indicaciones. Lo ya
  //     escrito no se pierde: pasa a «Otros fármacos» (al final, si ya había texto).
  `
  UPDATE indicaciones
     SET texto = substr(texto || char(10) || (SELECT g.texto FROM indicaciones g WHERE g.episodio_id = indicaciones.episodio_id AND g.seccion = 'PROTECCION_GASTRICA'), 1, 2000),
         version = version + 1
   WHERE seccion = 'OTROS_FARMACOS'
     AND EXISTS (SELECT 1 FROM indicaciones g WHERE g.episodio_id = indicaciones.episodio_id AND g.seccion = 'PROTECCION_GASTRICA');
  DELETE FROM indicaciones
   WHERE seccion = 'PROTECCION_GASTRICA'
     AND EXISTS (SELECT 1 FROM indicaciones o WHERE o.episodio_id = indicaciones.episodio_id AND o.seccion = 'OTROS_FARMACOS');
  UPDATE indicaciones SET seccion = 'OTROS_FARMACOS', version = version + 1 WHERE seccion = 'PROTECCION_GASTRICA';

  UPDATE plantilla_secciones
     SET texto = substr(texto || char(10) || (SELECT g.texto FROM plantilla_secciones g WHERE g.plantilla_id = plantilla_secciones.plantilla_id AND g.seccion = 'PROTECCION_GASTRICA'), 1, 2000)
   WHERE seccion = 'OTROS_FARMACOS'
     AND EXISTS (SELECT 1 FROM plantilla_secciones g WHERE g.plantilla_id = plantilla_secciones.plantilla_id AND g.seccion = 'PROTECCION_GASTRICA');
  DELETE FROM plantilla_secciones
   WHERE seccion = 'PROTECCION_GASTRICA'
     AND EXISTS (SELECT 1 FROM plantilla_secciones o WHERE o.plantilla_id = plantilla_secciones.plantilla_id AND o.seccion = 'OTROS_FARMACOS');
  UPDATE plantilla_secciones SET seccion = 'OTROS_FARMACOS' WHERE seccion = 'PROTECCION_GASTRICA';
  `,
  // 7 · fecha en que el paciente salió de la sala (para el borrado automático) y signos vitales
  `
  ALTER TABLE episodios ADD COLUMN egresado TEXT;
  UPDATE episodios SET egresado = COALESCE(fecha_egreso, substr(actualizado, 1, 10))
   WHERE estado IN ('ALTA', 'ANULADO', 'ENTREGADO');

  CREATE TABLE signos (
    id TEXT PRIMARY KEY,
    episodio_id TEXT NOT NULL REFERENCES episodios(id) ON DELETE CASCADE,
    fecha TEXT NOT NULL,
    hora TEXT,
    pas INTEGER CHECK (pas IS NULL OR pas BETWEEN 30 AND 300),
    pad INTEGER CHECK (pad IS NULL OR pad BETWEEN 10 AND 200),
    fc INTEGER CHECK (fc IS NULL OR fc BETWEEN 10 AND 300),
    fr INTEGER CHECK (fr IS NULL OR fr BETWEEN 3 AND 80),
    temp REAL CHECK (temp IS NULL OR temp BETWEEN 25 AND 45),
    sat INTEGER CHECK (sat IS NULL OR sat BETWEEN 30 AND 100),
    oxigeno TEXT,
    creado TEXT NOT NULL,
    CHECK (coalesce(pas, pad, fc, fr, temp, sat) IS NOT NULL),
    CHECK ((pas IS NULL) = (pad IS NULL))
  ) STRICT;
  CREATE INDEX signos_episodio_idx ON signos(episodio_id, fecha, hora);
  `,
];

export const VERSION_ESQUEMA = MIGRACIONES.length;

export function migrar(base: Base): void {
  const actual = base.valor<number>("PRAGMA user_version") ?? 0;
  if (actual > MIGRACIONES.length) {
    throw new Error("Esta base viene de una versión más nueva de Ronda. Actualiza la aplicación antes de abrirla.");
  }
  if (actual === MIGRACIONES.length) return;
  // Reconstruir una tabla (DROP + RENAME) con las claves foráneas activas borraría en
  // cascada lo que depende de ella. Se apagan durante la migración y se verifica al final.
  // PRAGMA foreign_keys no tiene efecto dentro de una transacción: va fuera.
  base.ejecutar("PRAGMA foreign_keys = OFF");
  try {
    for (let n = actual; n < MIGRACIONES.length; n++) {
      base.transaccion(() => {
        base.ejecutar(MIGRACIONES[n]!);
        const rotas = base.filas("PRAGMA foreign_key_check");
        if (rotas.length) throw new Error(`La migración ${n + 1} dejó referencias rotas.`);
        base.ejecutar(`PRAGMA user_version = ${n + 1}`);
      });
    }
  } finally {
    base.ejecutar("PRAGMA foreign_keys = ON");
  }
}
