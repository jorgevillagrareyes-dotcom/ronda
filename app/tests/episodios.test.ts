import { beforeEach, describe, expect, it } from "vitest";
import { Base } from "../src/db/sqlite";
import { VERSION_ESQUEMA } from "../src/db/esquema";
import { Conflicto } from "../src/dominio/comun";
import {
  actualizarEpisodio,
  cambiarEstado,
  cambiarPrioridad,
  crearEpisodio,
  diaHospitalizacion,
  listarSala,
} from "../src/dominio/episodios";
import { DatoIdentificable } from "../src/seguridad/identificadores";

let base: Base;
beforeEach(async () => {
  base = await Base.abrir();
});

describe("esquema", () => {
  it("queda en la última versión y sobrevive a exportar y reabrir", async () => {
    expect(base.valor<number>("PRAGMA user_version")).toBe(VERSION_ESQUEMA);
    crearEpisodio(base, { alias: "Cama 1" });
    const copia = await Base.abrir(base.exportar());
    expect(listarSala(copia)).toHaveLength(1);
  });
});

describe("episodios", () => {
  it("un paciente nuevo empieza vacío: solo lo que se escribió", () => {
    const e = crearEpisodio(base, { alias: "  Cama 4  ", motivo: "", edad: "" });
    expect(e.alias).toBe("Cama 4");
    expect(e.motivo).toBeNull();
    expect(e.edad).toBeNull();
    expect(e.prioridad).toBeNull();
    expect(e.estado).toBe("ACTIVO");
  });

  it("acepta cualquier servicio", () => {
    for (const servicio of ["Medicina Interna", "Cirugía", "Ginecología", "Pediatría", "UCI"]) {
      crearEpisodio(base, { alias: `Caso ${servicio}`, servicio });
    }
    expect(listarSala(base)).toHaveLength(5);
  });

  it("rechaza un RUT en cualquier campo y no guarda nada", () => {
    expect(() => crearEpisodio(base, { alias: "Cama 2", motivo: "RUT 12.345.678-5" })).toThrow(DatoIdentificable);
    expect(listarSala(base)).toHaveLength(0);
  });

  it("valida edad y fecha", () => {
    expect(() => crearEpisodio(base, { alias: "x", edad: 130 })).toThrow(/edad/);
    expect(() => crearEpisodio(base, { alias: "x", fecha_ingreso: "2999-01-01" })).toThrow(/futura/);
  });

  it("ordena por prioridad y deja al final los sin priorizar", () => {
    const a = crearEpisodio(base, { alias: "A" });
    const b = crearEpisodio(base, { alias: "B" });
    const c = crearEpisodio(base, { alias: "C" });
    cambiarPrioridad(base, c.id, "ALTA");
    cambiarPrioridad(base, b.id, "BAJA");
    expect(listarSala(base).map((e) => e.alias)).toEqual(["C", "B", "A"]);
    cambiarPrioridad(base, c.id, null);
    expect(listarSala(base).map((e) => e.alias)).toEqual(["B", "A", "C"]);
    expect(a.prioridad).toBeNull();
  });

  it("detecta ediciones simultáneas", () => {
    const e = crearEpisodio(base, { alias: "Cama 9" });
    actualizarEpisodio(base, e.id, e.version, { alias: "Cama 10" });
    expect(() => actualizarEpisodio(base, e.id, e.version, { alias: "Cama 11" })).toThrow(Conflicto);
  });

  it("el alta saca al paciente de la sala y deja la fecha de egreso", () => {
    const e = crearEpisodio(base, { alias: "Cama 5", fecha_ingreso: "2026-12-01" });
    const alta = cambiarEstado(base, e.id, e.version, "ALTA", "2026-12-05");
    expect(alta.fecha_egreso).toBe("2026-12-05");
    expect(diaHospitalizacion(alta)).toBe(5);
    expect(listarSala(base)).toHaveLength(0);
    expect(() => cambiarEstado(base, e.id, alta.version, "TRASLADO")).toThrow(/No se puede/);
  });

  it("cuenta el día de hospitalización desde 1", () => {
    expect(diaHospitalizacion({ fecha_ingreso: "2026-12-09", fecha_egreso: null }, "2026-12-09")).toBe(1);
    expect(diaHospitalizacion({ fecha_ingreso: "2026-12-01", fecha_egreso: null }, "2026-12-09")).toBe(9);
    expect(diaHospitalizacion({ fecha_ingreso: null, fecha_egreso: null })).toBeNull();
  });

  it("deja rastro en el historial", () => {
    const e = crearEpisodio(base, { alias: "Cama 6" });
    cambiarPrioridad(base, e.id, "MEDIA");
    const acciones = base.filas<{ accion: string }>("SELECT accion FROM historial WHERE episodio_id = ? ORDER BY id", [e.id]);
    expect(acciones.map((a) => a.accion)).toEqual(["creado", "prioridad"]);
  });
});
