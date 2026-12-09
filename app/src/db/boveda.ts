// Bóveda: guarda en IndexedDB la base SQLite cifrada. Nada se guarda sin cifrar.
//
// Conserva la copia actual y las dos anteriores: si una escritura queda a medias o una
// versión se corrompe, Ronda puede abrir la anterior en vez de perderlo todo.

import type { Sobre } from "../seguridad/cripto";

const NOMBRE = "ronda";
const ALMACEN = "boveda";
const COPIAS = ["actual", "anterior-1", "anterior-2"] as const;

export interface Registro extends Sobre {
  guardado: string;
}

function abrir(): Promise<IDBDatabase> {
  return new Promise((resolver, rechazar) => {
    const pedido = indexedDB.open(NOMBRE, 1);
    pedido.onupgradeneeded = () => pedido.result.createObjectStore(ALMACEN);
    pedido.onsuccess = () => resolver(pedido.result);
    pedido.onerror = () => rechazar(pedido.error);
  });
}

async function transaccion<T>(modo: IDBTransactionMode, trabajo: (almacen: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await abrir();
  try {
    return await new Promise<T | undefined>((resolver, rechazar) => {
      const tx = db.transaction(ALMACEN, modo);
      const pedido = trabajo(tx.objectStore(ALMACEN));
      tx.oncomplete = () => resolver(pedido ? pedido.result : undefined);
      tx.onerror = () => rechazar(tx.error);
      tx.onabort = () => rechazar(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function leer(copia: (typeof COPIAS)[number] = "actual"): Promise<Registro | undefined> {
  return transaccion<Registro>("readonly", (a) => a.get(copia));
}

export async function existe(): Promise<boolean> {
  return (await leer()) !== undefined;
}

/** Escribe la copia nueva rotando las anteriores, en una sola transacción. */
export async function escribir(sobre: Sobre): Promise<void> {
  const db = await abrir();
  try {
    await new Promise<void>((resolver, rechazar) => {
      const tx = db.transaction(ALMACEN, "readwrite");
      const almacen = tx.objectStore(ALMACEN);
      const actual = almacen.get("actual");
      actual.onsuccess = () => {
        const previo = actual.result as Registro | undefined;
        const anterior1 = almacen.get("anterior-1");
        anterior1.onsuccess = () => {
          // Rota como máximo una vez por minuto, para que las copias anteriores
          // representen estados distintos y no tres guardados del mismo segundo.
          if (previo && Date.now() - Date.parse(previo.guardado) > 60_000) {
            if (anterior1.result) almacen.put(anterior1.result, "anterior-2");
            almacen.put(previo, "anterior-1");
          }
          almacen.put({ ...sobre, guardado: new Date().toISOString() } satisfies Registro, "actual");
        };
      };
      tx.oncomplete = () => resolver();
      tx.onerror = () => rechazar(tx.error);
      tx.onabort = () => rechazar(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function borrarTodo(): Promise<void> {
  await transaccion("readwrite", (a) => a.clear());
}

export const copiasDisponibles = COPIAS;

/** Pide al navegador que no borre la bóveda cuando falte espacio. */
export async function pedirPersistencia(): Promise<boolean> {
  if (!navigator.storage?.persist) return false;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}
