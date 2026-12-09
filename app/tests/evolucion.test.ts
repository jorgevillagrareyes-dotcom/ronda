import { beforeEach, describe, expect, it } from "vitest";
import { Base } from "../src/db/sqlite";
import { crearEpisodio } from "../src/dominio/episodios";
import { componerBorrador, eliminarEvolucion, evolucionComoTexto, guardarEvolucion, listarEvoluciones } from "../src/dominio/evolucion";
import { guardarIndicacion } from "../src/dominio/indicaciones";
import { registrarResultados } from "../src/dominio/laboratorio";
import { crearPendiente } from "../src/dominio/pendientes";
import { crearProblema } from "../src/dominio/problemas";
import { DatoIdentificable } from "../src/seguridad/identificadores";
import { Conflicto } from "../src/dominio/comun";

let base: Base;
let paciente: string;
beforeEach(async () => {
  base = await Base.abrir();
  paciente = crearEpisodio(base, { alias: "Cama 8", fecha_ingreso: "2026-12-07" }).id;
});

describe("borrador SOAP", () => {
  it("un ingreso vacío da un borrador vacío: nada se inventa", () => {
    const b = componerBorrador(base, crearEpisodio(base, { alias: "Nuevo" }).id, "2026-12-09");
    expect(b).toEqual({ fecha: "2026-12-09", subjetivo: "", objetivo: "", analisis: "", plan: "" });
  });

  it("se arma solo con lo registrado y el subjetivo queda vacío", () => {
    crearProblema(base, paciente, { titulo: "Neumonía", tipo: "PRINCIPAL", resumen: "Afebril desde ayer", plan: "Completar 7 días" });
    crearProblema(base, paciente, { titulo: "Hipokalemia", estado: "RESUELTO" });
    crearPendiente(base, paciente, { titulo: "Control de PCR" });
    guardarIndicacion(base, paciente, "ANTIBIOTICOS", "Ceftriaxona 2 g EV cada 24 h", "2026-12-07");
    registrarResultados(base, paciente, { fecha: "2026-12-09", filas: [{ codigo: "crp", valor: "85" }] });
    registrarResultados(base, paciente, { fecha: "2026-12-08", filas: [{ codigo: "hb", valor: "11" }] });
    const b = componerBorrador(base, paciente, "2026-12-09");
    expect(b.subjetivo).toBe("");
    expect(b.objetivo).toBe("Laboratorio: Proteína C reactiva 85 mg/L");
    expect(b.analisis).toBe("Día 3 de hospitalización.\n1. Neumonía: Afebril desde ayer");
    expect(b.plan).toBe("- Neumonía: Completar 7 días\n- Antibióticos: Ceftriaxona 2 g EV cada 24 h (día 3)\n- Pendiente: Control de PCR");
  });
});

describe("evolución guardada", () => {
  it("se guarda, se corrige con control de versión y se copia sin partes vacías", () => {
    const e = guardarEvolucion(base, paciente, { subjetivo: "Sin dolor", plan: "Alta mañana" });
    expect(() => guardarEvolucion(base, paciente, { plan: "x" }, { id: e.id, version: 9 })).toThrow(Conflicto);
    const corregida = guardarEvolucion(base, paciente, { subjetivo: "Sin dolor, tolera régimen", plan: "Alta mañana" }, { id: e.id, version: e.version });
    expect(evolucionComoTexto(corregida)).toBe("S: Sin dolor, tolera régimen\n\nP: Alta mañana");
    expect(listarEvoluciones(base, paciente)).toHaveLength(1);
    eliminarEvolucion(base, e.id);
    expect(listarEvoluciones(base, paciente)).toHaveLength(0);
  });

  it("no acepta vacía, futura ni con identificadores", () => {
    expect(() => guardarEvolucion(base, paciente, { subjetivo: "  " })).toThrow(/vacía/);
    expect(() => guardarEvolucion(base, paciente, { fecha: "2999-01-01", plan: "x" })).toThrow(/futura/);
    expect(() => guardarEvolucion(base, paciente, { objetivo: "RUT 12.345.678-5" })).toThrow(DatoIdentificable);
  });
});
