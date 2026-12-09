import { beforeEach, describe, expect, it } from "vitest";
import { Base } from "../src/db/sqlite";
import { crearEpisodio } from "../src/dominio/episodios";
import {
  buscarExamen,
  crearExamenPropio,
  eliminarResultado,
  examen,
  formatoValor,
  interpretarTexto,
  leerNumero,
  registrarResultados,
  resumenDelDia,
  serie,
  ultimosPorExamen,
} from "../src/dominio/laboratorio";
import { hoy } from "../src/dominio/comun";
import { exportarPaciente, importarPaciente } from "../src/dominio/traspaso";

let base: Base;
let paciente: string;
beforeEach(async () => {
  base = await Base.abrir();
  paciente = crearEpisodio(base, { alias: "Cama 4" }).id;
});

describe("búsqueda de exámenes", () => {
  it("encuentra por abreviatura de sala y por nombre cotidiano", () => {
    expect(buscarExamen(base, "pcr")[0]?.nombre).toBe("Proteína C reactiva");
    expect(buscarExamen(base, "GB")[0]?.nombre).toBe("Leucocitos");
    expect(buscarExamen(base, "creat")[0]?.nombre).toBe("Creatinina");
    expect(buscarExamen(base, "bilirrubina")[0]?.nombre).toBe("Bilirrubina total");
    expect(buscarExamen(base, "glucosa liq")[0]?.nombre).toBe("Glucosa en líquido");
    expect(buscarExamen(base, "")).toEqual([]);
  });

  it("el catálogo se extiende con exámenes propios", () => {
    const e = crearExamenPropio(base, { nombre: "Cortisol", unidad: "µg/dL" });
    expect(buscarExamen(base, "cortisol")[0]?.codigo).toBe(e.codigo);
    expect(() => crearExamenPropio(base, { nombre: "creatinina" })).toThrow(/ya existe/);
  });
});

describe("registro", () => {
  it("fecha de hoy por defecto, hora opcional, coma decimal y filas vacías ignoradas", () => {
    const r = registrarResultados(base, paciente, { filas: [{ codigo: "hb", valor: "11,2" }, { codigo: "crp", valor: "" }, { codigo: "creatinine", valor: "1.1" }] });
    expect(r.map((x) => [x.nombre, x.valor, x.unidad, x.fecha, x.hora])).toEqual([
      ["Hemoglobina", 11.2, "g/dL", hoy(), null],
      ["Creatinina", 1.1, "mg/dL", hoy(), null],
    ]);
    expect(formatoValor(r[0]!)).toBe("11,2");
  });

  it("rechaza texto en un examen numérico, fechas futuras y tomas vacías", () => {
    expect(() => registrarResultados(base, paciente, { filas: [{ codigo: "hb", valor: "bajo" }] })).toThrow(/no es un número/);
    expect(() => registrarResultados(base, paciente, { fecha: "2999-01-01", filas: [{ codigo: "hb", valor: "11" }] })).toThrow(/futuro/);
    expect(() => registrarResultados(base, paciente, { filas: [{ codigo: "hb", valor: " " }] })).toThrow(/ningún valor/);
    expect(leerNumero("1e5")).toBeNull();
  });

  it("los cultivos se registran como texto", () => {
    const [r] = registrarResultados(base, paciente, { filas: [{ codigo: "urine-culture", valor: "E. coli > 100.000 UFC/mL" }] });
    expect(r?.texto).toMatch(/E\. coli/);
  });

  it("la unidad cambiada queda como predeterminada para la próxima vez", () => {
    registrarResultados(base, paciente, { filas: [{ codigo: "crp", valor: "8,5", unidad: "mg/dL" }] });
    expect(examen(base, "crp").unidad).toBe("mg/dL");
  });
});

describe("tendencias", () => {
  it("último y anterior por examen, separados por unidad, en orden de toma", () => {
    registrarResultados(base, paciente, { fecha: "2026-12-07", filas: [{ codigo: "crp", valor: "180" }, { codigo: "hb", valor: "12" }] });
    registrarResultados(base, paciente, { fecha: "2026-12-08", hora: "06:00", filas: [{ codigo: "crp", valor: "120" }] });
    registrarResultados(base, paciente, { fecha: "2026-12-08", hora: "20:00", filas: [{ codigo: "crp", valor: "95" }] });
    registrarResultados(base, paciente, { fecha: "2026-12-08", filas: [{ codigo: "crp", valor: "9", unidad: "mg/dL" }] });
    const u = ultimosPorExamen(base, paciente);
    expect(u.map((x) => [x.nombre, x.unidad, x.actual.valor, x.anterior?.valor ?? null, x.cantidad])).toEqual([
      ["Hemoglobina", "g/dL", 12, null, 1],
      ["Proteína C reactiva", "mg/dL", 9, null, 1],
      ["Proteína C reactiva", "mg/L", 95, 120, 3],
    ]);
    const s = serie(base, paciente, "crp");
    expect(s.get("mg/L")?.map((r) => r.valor)).toEqual([180, 120, 95]);
  });

  it("el resumen del día alimenta la evolución y eliminar lo saca", () => {
    const [hb] = registrarResultados(base, paciente, { filas: [{ codigo: "crp", valor: "85" }, { codigo: "hb", valor: "11,2" }] });
    expect(resumenDelDia(base, paciente)).toBe("Hemoglobina 11,2 g/dL · Proteína C reactiva 85 mg/L");
    eliminarResultado(base, hb!.id);
    expect(resumenDelDia(base, paciente)).toBe("Hemoglobina 11,2 g/dL");
  });
});

describe("texto pegado", () => {
  it("reconoce abreviaturas y nombres seguidos de un número; lo demás se lista", () => {
    const r = interpretarTexto(base, "Hb 11,2  GB: 14.3 PCR=85\ncrea 1.1 Na 138 K 4,1 pCO2 35 foo 3 Lactato 2");
    expect(r.filas.map((f) => [f.nombre, f.valor])).toEqual([
      ["Hemoglobina", "11.2"],
      ["Leucocitos", "14.3"],
      ["Proteína C reactiva", "85"],
      ["Creatinina", "1.1"],
      ["Sodio", "138"],
      ["Potasio", "4.1"],
      ["pCO2", "35"],
      ["Lactato", "2"],
    ]);
    expect(r.sinReconocer).toEqual(["foo 3"]);
  });
});

describe("traspaso", () => {
  it("el laboratorio viaja con el paciente", async () => {
    registrarResultados(base, paciente, { filas: [{ codigo: "hb", valor: "10" }] });
    const { archivo, codigo } = await exportarPaciente(base, paciente, { resumen: "Estable" });
    const destino = await Base.abrir();
    const nuevo = await importarPaciente(destino, archivo, codigo);
    expect(ultimosPorExamen(destino, nuevo.id).map((u) => u.actual.valor)).toEqual([10]);
  });
});
