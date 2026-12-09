import { describe, expect, it } from "vitest";
import { buscarEnLaficha, normalizar, totalPaginas } from "../src/dominio/laficha";

describe("laficha", () => {
  it("tiene el índice cargado", () => {
    expect(totalPaginas).toBeGreaterThan(300);
  });

  it("normaliza tildes y mayúsculas", () => {
    expect(normalizar("Neumonía Adquirida")).toBe("neumonia adquirida");
  });

  it("encuentra el resumen exacto primero", () => {
    expect(buscarEnLaficha("pancreatitis aguda")[0]?.titulo).toBe("Pancreatitis aguda");
    expect(buscarEnLaficha("Apendicitis")[0]?.titulo).toBe("Apendicitis aguda");
    expect(buscarEnLaficha("neumonia")[0]?.url).toMatch(/^https:\/\/jorgevillagrareyes-dotcom\.github\.io\/laficha\/.+\.html$/);
  });

  it("cubre especialidades distintas de cirugía", () => {
    for (const consulta of ["insuficiencia cardiaca", "preeclampsia", "delirium", "cetoacidosis"]) {
      expect(buscarEnLaficha(consulta).length, consulta).toBeGreaterThan(0);
    }
  });

  it("no devuelve nada con una consulta vacía o sin sentido", () => {
    expect(buscarEnLaficha("")).toEqual([]);
    expect(buscarEnLaficha("de la")).toEqual([]);
    expect(buscarEnLaficha("zzzqqq")).toEqual([]);
  });
});
