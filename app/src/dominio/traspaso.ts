// Traspaso entre integrantes. Cada interno tiene su propia Ronda (ADR-006), así que el
// traspaso viaja como un archivo cifrado con un código de un solo uso que se dicta en
// persona. Quien lo recibe lo importa: siempre crea un paciente nuevo, nunca sobrescribe.
//
// El archivo lleva el paciente completo y una nota de traspaso escrita por quien entrega.
// No lleva el historial de cambios: es del dispositivo de origen.

import type { Base, Fila } from "../db/sqlite";
import { VERSION_ESQUEMA } from "../db/esquema";
import { aleatorio, cifrar, derivarClave, descifrar, ITERACIONES, PinIncorrecto, sobreATexto, textoASobre } from "../seguridad/cripto";
import { exigirSinIdentificadores } from "../seguridad/identificadores";
import { ahora, ErrorDeDatos, nuevoId, registrar, texto } from "./comun";
import { SECCIONES } from "./indicaciones";
import { cambiarEstado, obtenerEpisodio, type Episodio } from "./episodios";

/** Tablas con columna episodio_id que viajan con el paciente, en orden de dependencia. */
export const TABLAS_DEL_PACIENTE = ["problemas", "pendientes", "indicaciones", "laboratorio", "evoluciones", "estudios", "cirugias", "signos", "traspasos"] as const;

const FORMATO = "RONDA-TRASPASO-1";
const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sin 0/O, 1/I/L

/** Código de 12 caracteres (≈59 bits) en tres grupos, fácil de dictar. */
export function nuevoCodigo(): string {
  const bytes = aleatorio(12);
  const letras = [...bytes].map((b) => ALFABETO[b % ALFABETO.length]).join("");
  return `${letras.slice(0, 4)}-${letras.slice(4, 8)}-${letras.slice(8, 12)}`;
}

function limpiarCodigo(codigo: string): string {
  return codigo.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export interface NotaTraspaso {
  persona?: string | null;
  resumen: string;
}

interface Paquete {
  formato: typeof FORMATO;
  esquema: number;
  exportado: string;
  nota: { persona: string | null; resumen: string };
  episodio: Fila;
  tablas: Record<string, Fila[]>;
}

function normalizarNota(nota: NotaTraspaso) {
  const resumen = texto(nota.resumen, 4000);
  if (!resumen || resumen.length < 3) throw new ErrorDeDatos("Escribe la nota de traspaso: situación, pendientes y qué vigilar.");
  const persona = texto(nota.persona, 80);
  exigirSinIdentificadores({ Nota: resumen, Persona: persona });
  return { persona, resumen };
}

/**
 * Prepara el archivo de traspaso. Registra el envío y, si se pide, saca al paciente de la
 * sala. Devuelve el contenido del archivo y el código para abrirlo.
 */
export async function exportarPaciente(
  base: Base,
  episodioId: string,
  nota: NotaTraspaso,
  opciones: { sacarDeLaSala?: boolean } = {},
): Promise<{ archivo: string; codigo: string; nombre: string }> {
  const episodio = obtenerEpisodio(base, episodioId);
  const n = normalizarNota(nota);
  const tablas: Record<string, Fila[]> = {};
  for (const tabla of TABLAS_DEL_PACIENTE) tablas[tabla] = base.filas(`SELECT * FROM ${tabla} WHERE episodio_id = ?`, [episodioId]);
  const paquete: Paquete = { formato: FORMATO, esquema: VERSION_ESQUEMA, exportado: ahora(), nota: n, episodio: episodio as unknown as Fila, tablas };

  const codigo = nuevoCodigo();
  const sal = aleatorio(16);
  const clave = await derivarClave(limpiarCodigo(codigo), sal);
  const sobre = await cifrar(clave, sal, new TextEncoder().encode(JSON.stringify(paquete)), ITERACIONES);

  base.transaccion(() => {
    base.ejecutar("INSERT INTO traspasos (id, episodio_id, direccion, persona, resumen, ocurrido) VALUES (?, ?, 'ENVIADO', ?, ?, ?)", [nuevoId(), episodioId, n.persona, n.resumen, ahora()]);
    registrar(base, { episodio: episodioId, entidad: "episodio", id: episodioId, accion: "traspaso_enviado", detalle: { persona: n.persona } });
    if (opciones.sacarDeLaSala && (episodio.estado === "ACTIVO" || episodio.estado === "TRASLADO")) {
      cambiarEstado(base, episodioId, episodio.version, "ENTREGADO");
    }
  });
  const archivo = sobreATexto(sobre).replace('"formato":"RONDA-RESPALDO-1"', `"formato":"${FORMATO}"`);
  const nombre = `ronda-traspaso-${episodio.alias.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "paciente"}.ronda-traspaso`;
  return { archivo, codigo, nombre };
}

export class CodigoIncorrecto extends Error {
  constructor() {
    super("El código no abre este traspaso. Revisa que esté completo.");
    this.name = "CodigoIncorrecto";
  }
}

/** Importa un traspaso: crea un paciente nuevo con todo lo que trae. */
export async function importarPaciente(base: Base, archivo: string, codigo: string): Promise<Episodio> {
  let crudo: { formato?: unknown };
  try {
    crudo = JSON.parse(archivo) as { formato?: unknown };
  } catch {
    throw new ErrorDeDatos("El archivo no es un traspaso de Ronda.");
  }
  if (crudo.formato !== FORMATO) throw new ErrorDeDatos("El archivo no es un traspaso de Ronda.");
  const sobre = textoASobre(archivo.replace(`"formato":"${FORMATO}"`, '"formato":"RONDA-RESPALDO-1"'));
  let paquete: Paquete;
  try {
    const clave = await derivarClave(limpiarCodigo(codigo), sobre.sal, sobre.iteraciones);
    paquete = JSON.parse(new TextDecoder().decode(await descifrar(clave, sobre))) as Paquete;
  } catch (error) {
    if (error instanceof PinIncorrecto) throw new CodigoIncorrecto();
    throw error;
  }
  if (paquete.esquema > VERSION_ESQUEMA) throw new ErrorDeDatos("El traspaso viene de una versión más nueva de Ronda. Actualiza la aplicación.");
  revisarPaquete(paquete);

  return base.transaccion(() => {
    const nuevo = nuevoId();
    const momento = ahora();
    const ids = new Map<string, string>([[String(paquete.episodio.id), nuevo]]);
    const columnas = (tabla: string) => new Set(base.filas<{ name: string }>(`PRAGMA table_info(${tabla})`).map((c) => c.name));

    // El paciente llega activo, sin prioridad (la prioridad es de cada médico) y con
    // identificadores nuevos: nunca reemplaza ni se fusiona con uno existente.
    insertar("episodios", { ...paquete.episodio, id: nuevo, estado: "ACTIVO", fecha_egreso: null, egresado: null, prioridad: null, creado: momento, actualizado: momento, version: 1 }, columnas("episodios"));
    for (const tabla of TABLAS_DEL_PACIENTE) {
      if (tabla === "traspasos") continue;
      const permitidas = columnas(tabla);
      for (const fila of paquete.tablas[tabla] ?? []) {
        const id = nuevoId();
        ids.set(String(fila.id), id);
        const copia: Fila = { ...fila, id, episodio_id: nuevo };
        if ("problema_id" in fila && fila.problema_id) copia.problema_id = ids.get(String(fila.problema_id)) ?? null;
        insertar(tabla, copia, permitidas);
      }
    }
    for (const t of paquete.tablas.traspasos ?? []) insertar("traspasos", { ...t, id: nuevoId(), episodio_id: nuevo }, columnas("traspasos"));
    base.ejecutar("INSERT INTO traspasos (id, episodio_id, direccion, persona, resumen, ocurrido) VALUES (?, ?, 'RECIBIDO', ?, ?, ?)", [
      nuevoId(),
      nuevo,
      paquete.nota.persona,
      paquete.nota.resumen,
      momento,
    ]);
    registrar(base, { episodio: nuevo, entidad: "episodio", id: nuevo, accion: "traspaso_recibido", detalle: { exportado: paquete.exportado } });
    return obtenerEpisodio(base, nuevo);
  });

  function insertar(tabla: string, fila: Fila, permitidas: Set<string>): void {
    const claves = Object.keys(fila).filter((k) => permitidas.has(k));
    const valores = claves.map((k) => {
      const v = fila[k];
      return v === undefined ? null : v;
    });
    base.ejecutar(`INSERT INTO ${tabla} (${claves.join(", ")}) VALUES (${claves.map(() => "?").join(", ")})`, valores);
  }
}

const LAFICHA = "https://jorgevillagrareyes-dotcom.github.io/laficha/";

/**
 * El archivo viene de otro dispositivo: no se confía en él. Se vuelven a aplicar las reglas
 * de escritura (sin RUT ni número de ficha en ningún texto) y se descartan los enlaces que
 * no sean a laficha, para que un archivo manipulado no meta datos identificables ni
 * enlaces a otros sitios.
 */
function revisarPaquete(paquete: Paquete): void {
  if (typeof paquete !== "object" || paquete === null || typeof paquete.episodio !== "object" || paquete.episodio === null) {
    throw new ErrorDeDatos("El traspaso está incompleto.");
  }
  const textos: Record<string, unknown> = { Nota: paquete.nota?.resumen, Persona: paquete.nota?.persona };
  const revisarFila = (tabla: string, fila: Fila) => {
    for (const [columna, valor] of Object.entries(fila)) if (typeof valor === "string" && columna !== "id" && !columna.endsWith("_id")) textos[`${tabla}.${columna}`] = valor;
  };
  revisarFila("paciente", paquete.episodio);
  for (const [tabla, filas] of Object.entries(paquete.tablas ?? {})) {
    if (!Array.isArray(filas)) throw new ErrorDeDatos("El traspaso está dañado.");
    for (const fila of filas) {
      if (typeof fila !== "object" || fila === null) throw new ErrorDeDatos("El traspaso está dañado.");
      if (typeof fila.laficha_url === "string" && !fila.laficha_url.startsWith(LAFICHA)) {
        fila.laficha_url = null;
        fila.laficha_titulo = null;
      }
      revisarFila(tabla, fila);
    }
  }
  exigirSinIdentificadores(textos);
  reubicarSeccionesRetiradas(paquete);
}

/** Un traspaso de una versión anterior puede traer secciones retiradas de la hoja. */
function reubicarSeccionesRetiradas(paquete: Paquete): void {
  const filas = paquete.tablas.indicaciones;
  if (!filas) return;
  const vigentes = new Set(SECCIONES.map((s) => s.codigo));
  const retiradas = filas.filter((f) => !vigentes.has(String(f.seccion)));
  if (!retiradas.length) return;
  const extra = retiradas.map((f) => String(f.texto ?? "").trim()).filter(Boolean).join("\n");
  const restantes = filas.filter((f) => vigentes.has(String(f.seccion)));
  const otros = restantes.find((f) => f.seccion === "OTROS_FARMACOS");
  if (extra && otros) otros.texto = `${String(otros.texto)}\n${extra}`.slice(0, 2000);
  else if (extra) restantes.push({ ...retiradas[0]!, seccion: "OTROS_FARMACOS", texto: extra.slice(0, 2000) });
  paquete.tablas.indicaciones = restantes;
}

export interface Traspaso {
  id: string;
  direccion: "ENVIADO" | "RECIBIDO";
  persona: string | null;
  resumen: string;
  ocurrido: string;
}

export function listarTraspasos(base: Base, episodioId: string): Traspaso[] {
  return base.filas<Traspaso>("SELECT id, direccion, persona, resumen, ocurrido FROM traspasos WHERE episodio_id = ? ORDER BY ocurrido DESC", [episodioId]);
}
