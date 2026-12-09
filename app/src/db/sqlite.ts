// SQLite en el navegador, en memoria. La persistencia la hace la bóveda: después de cada
// cambio, la base completa se exporta, se cifra con la clave del PIN y se guarda.
//
// Se eligió memoria + instantánea cifrada (y no OPFS) porque OPFS exige cabeceras
// COOP/COEP que GitHub Pages no permite configurar, y porque así la base nunca toca el
// disco sin cifrar.

import sqlite3InitModule from "@sqlite.org/sqlite-wasm";
import { migrar } from "./esquema";

type Sqlite3 = Awaited<ReturnType<typeof sqlite3InitModule>>;
type DB = InstanceType<Sqlite3["oo1"]["DB"]>;
export type Valor = string | number | null;
export type Fila = Record<string, Valor>;

function vacio(parametros: Valor[] | Record<string, Valor>): boolean {
  return Array.isArray(parametros) ? parametros.length === 0 : Object.keys(parametros).length === 0;
}

let modulo: Promise<Sqlite3> | null = null;
function cargar(): Promise<Sqlite3> {
  modulo ??= sqlite3InitModule();
  return modulo;
}

export class Base {
  private constructor(
    private readonly sqlite3: Sqlite3,
    private readonly db: DB,
  ) {}

  /** Abre una base vacía o la reconstruye desde los bytes de una exportación. */
  static async abrir(bytes?: Uint8Array): Promise<Base> {
    const sqlite3 = await cargar();
    const db = new sqlite3.oo1.DB(":memory:", "c");
    if (bytes && bytes.byteLength > 0) {
      const puntero = sqlite3.wasm.allocFromTypedArray(bytes);
      const capi = sqlite3.capi;
      const rc = capi.sqlite3_deserialize(
        db.pointer!,
        "main",
        puntero,
        bytes.byteLength,
        bytes.byteLength,
        capi.SQLITE_DESERIALIZE_FREEONCLOSE | capi.SQLITE_DESERIALIZE_RESIZEABLE,
      );
      db.checkRc(rc);
    }
    db.exec("PRAGMA foreign_keys = ON;");
    const base = new Base(sqlite3, db);
    const integridad = base.valor<string>("PRAGMA integrity_check");
    if (integridad !== "ok") throw new Error(`La base está dañada: ${integridad}`);
    migrar(base);
    return base;
  }

  exportar(): Uint8Array {
    return this.sqlite3.capi.sqlite3_js_db_export(this.db.pointer!);
  }

  ejecutar(sql: string, parametros: Valor[] | Record<string, Valor> = []): void {
    if (vacio(parametros)) this.db.exec(sql);
    else this.db.exec({ sql, bind: parametros as never });
  }

  filas<T = Fila>(sql: string, parametros: Valor[] | Record<string, Valor> = []): T[] {
    return this.db.selectObjects(sql, vacio(parametros) ? undefined : (parametros as never)) as T[];
  }

  fila<T = Fila>(sql: string, parametros: Valor[] | Record<string, Valor> = []): T | undefined {
    return this.filas<T>(sql, parametros)[0];
  }

  valor<T extends Valor = Valor>(sql: string, parametros: Valor[] = []): T | undefined {
    const fila = this.db.selectArray(sql, vacio(parametros) ? undefined : (parametros as never));
    return (fila?.[0] ?? undefined) as T | undefined;
  }

  /** Ejecuta trabajo en una transacción: todo o nada. */
  transaccion<T>(trabajo: () => T): T {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const resultado = trabajo();
      this.db.exec("COMMIT");
      return resultado;
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }

  cerrar(): void {
    this.db.close();
  }
}
