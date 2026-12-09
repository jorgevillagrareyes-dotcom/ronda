// Almacén: une la base en memoria con la bóveda cifrada.
//
// - crear(pin): primera apertura, base vacía cifrada con el PIN nuevo.
// - abrir(pin): descifra la copia guardada; si está dañada intenta las anteriores.
// - cambiar(trabajo): ejecuta el cambio en una transacción y guarda de inmediato.
// - bloquear(): olvida la clave y cierra la base; volver exige el PIN.

import * as boveda from "./boveda";
import { aleatorio, cifrar, derivarClave, descifrar, ITERACIONES, PinIncorrecto, problemaDelPin, type Sobre } from "../seguridad/cripto";
import { Base } from "./sqlite";

interface Abierta {
  base: Base;
  clave: CryptoKey;
  sal: Uint8Array;
  iteraciones: number;
}

let abierta: Abierta | null = null;
let recuperada: string | null = null;

/** Si al abrir se recuperó una copia anterior, su fecha; se informa una sola vez. */
export function copiaRecuperada(): string | null {
  const valor = recuperada;
  recuperada = null;
  return valor;
}
let cola: Promise<void> = Promise.resolve();
const oyentes = new Set<() => void>();

export function estaAbierta(): boolean {
  return abierta !== null;
}

export function base(): Base {
  if (!abierta) throw new Error("Ronda está bloqueada.");
  return abierta.base;
}

export function alCambiar(oyente: () => void): () => void {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}

export async function crear(pin: string): Promise<void> {
  const problema = problemaDelPin(pin);
  if (problema) throw new Error(problema);
  if (await boveda.existe()) throw new Error("Ya existe una base en este dispositivo.");
  const sal = aleatorio(16);
  const clave = await derivarClave(pin, sal);
  abierta = { base: await Base.abrir(), clave, sal, iteraciones: ITERACIONES };
  await guardar();
  void boveda.pedirPersistencia();
}

export async function abrir(pin: string): Promise<void> {
  const actual = await boveda.leer();
  if (!actual) throw new Error("No hay una base en este dispositivo.");
  const clave = await derivarClave(pin, actual.sal, actual.iteraciones);
  // AES-GCM no distingue un PIN equivocado de una copia dañada: ambos fallan al
  // descifrar. Por eso se prueban todas las copias (comparten sal y PIN, porque cambiar
  // el PIN las borra). Si ninguna descifra, el PIN es incorrecto; si una anterior abre,
  // el PIN era correcto y la copia actual estaba dañada: se recupera la anterior.
  let ultimoError: unknown = null;
  for (const copia of boveda.copiasDisponibles) {
    const registro = copia === "actual" ? actual : await boveda.leer(copia);
    if (!registro) continue;
    try {
      const bytes = await descifrar(clave, registro);
      const abiertaBase = await Base.abrir(bytes);
      abierta = { base: abiertaBase, clave, sal: actual.sal, iteraciones: actual.iteraciones };
      if (copia !== "actual") {
        recuperada = registro.guardado;
        await guardar(); // la copia recuperada pasa a ser la actual
      }
      void boveda.pedirPersistencia();
      return;
    } catch (error) {
      if (!(error instanceof PinIncorrecto) || !ultimoError) ultimoError = error;
    }
  }
  throw ultimoError ?? new Error("No se pudo abrir la base.");
}

/** Guarda la base cifrada. Las escrituras se encolan para que nunca se pisen. */
export function guardar(): Promise<void> {
  const estado = abierta;
  if (!estado) return Promise.resolve();
  const bytes = estado.base.exportar();
  cola = cola
    .catch(() => undefined)
    .then(async () => {
      const sobre = await cifrar(estado.clave, estado.sal, bytes, estado.iteraciones);
      await boveda.escribir(sobre);
    });
  return cola;
}

/** Ejecuta un cambio en una transacción, lo guarda y avisa a la interfaz. */
export async function cambiar<T>(trabajo: (base: Base) => T): Promise<T> {
  const b = base();
  const resultado = b.transaccion(() => trabajo(b));
  await guardar();
  for (const oyente of oyentes) oyente();
  return resultado;
}

/**
 * Para trabajo asíncrono que maneja su propia transacción (por ejemplo, el traspaso,
 * que cifra antes de escribir): guarda y avisa a la interfaz.
 */
export async function trasCambiar<T>(trabajo: (base: Base) => Promise<T>): Promise<T> {
  const resultado = await trabajo(base());
  await guardar();
  for (const oyente of oyentes) oyente();
  return resultado;
}

export async function bloquear(): Promise<void> {
  await cola.catch(() => undefined);
  abierta?.base.cerrar();
  abierta = null;
}

/** Sobre cifrado con la clave actual, para descargar como respaldo. */
export async function sobreDeRespaldo(): Promise<Sobre> {
  const estado = abierta;
  if (!estado) throw new Error("Ronda está bloqueada.");
  return cifrar(estado.clave, estado.sal, estado.base.exportar(), estado.iteraciones);
}

/**
 * Reemplaza la base de este dispositivo por la de un respaldo. Exige el PIN con que se
 * cifró el respaldo; desde entonces ese PIN abre Ronda en este dispositivo.
 */
export async function restaurar(sobre: Sobre, pin: string): Promise<void> {
  const clave = await derivarClave(pin, sobre.sal, sobre.iteraciones);
  const bytes = await descifrar(clave, sobre);
  const nueva = await Base.abrir(bytes);
  await bloquear();
  await boveda.borrarTodo();
  abierta = { base: nueva, clave, sal: sobre.sal, iteraciones: sobre.iteraciones };
  await guardar();
}

export async function cambiarPin(actual: string, nuevo: string): Promise<void> {
  const estado = abierta;
  if (!estado) throw new Error("Ronda está bloqueada.");
  const registro = await boveda.leer();
  if (!registro) throw new Error("No hay una base en este dispositivo.");
  await descifrar(await derivarClave(actual, registro.sal, registro.iteraciones), registro);
  const problema = problemaDelPin(nuevo);
  if (problema) throw new Error(problema);
  const sal = aleatorio(16);
  abierta = { ...estado, clave: await derivarClave(nuevo, sal), sal, iteraciones: ITERACIONES };
  await boveda.borrarTodo(); // las copias anteriores usaban el PIN viejo
  await guardar();
}

export async function borrarTodo(): Promise<void> {
  await bloquear();
  await boveda.borrarTodo();
}
