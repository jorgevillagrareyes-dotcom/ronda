import { describe, expect, it } from "vitest";
import { avisoDeNombre, buscarFicha, buscarRut, digitoVerificador, exigirSinIdentificadores } from "../src/seguridad/identificadores";

describe("RUT", () => {
  it("calcula el dígito verificador", () => {
    expect(digitoVerificador("12345678")).toBe("5");
    expect(digitoVerificador("11111111")).toBe("1");
    expect(digitoVerificador("10000013")).toBe("K");
  });

  it("detecta RUT válidos en cualquier formato", () => {
    for (const t of ["12.345.678-5", "12345678-5", "RUT 12345678 5", "123456785", "10.000.013-k", "7.654.321-6"]) {
      expect(buscarRut(t), t).not.toBeNull();
    }
  });

  it("no confunde valores clínicos con un RUT", () => {
    for (const t of ["Plaquetas 250000", "PA 120/80", "Leucocitos 12.500", "Hb 9,8", "12345678-4", "Cama 12-B", "INR 1.2"]) {
      expect(buscarRut(t), t).toBeNull();
    }
  });
});

describe("número de ficha", () => {
  it("detecta la ficha con su etiqueta", () => {
    expect(buscarFicha("Ficha 1234567")).not.toBeNull();
    expect(buscarFicha("N° ficha: 99887")).not.toBeNull();
    expect(buscarFicha("NHC 123456")).not.toBeNull();
  });

  it("no marca números sin etiqueta", () => {
    expect(buscarFicha("Creatinina 1234")).toBeNull();
  });
});

describe("guardado", () => {
  it("rechaza un campo con RUT y nombra el campo", () => {
    expect(() => exigirSinIdentificadores({ Motivo: "Colangitis, RUT 12.345.678-5" })).toThrow(/Motivo: parece contener un RUT/);
  });

  it("acepta campos sin identificadores", () => {
    expect(() => exigirSinIdentificadores({ Alias: "Cama 12", Motivo: "Pancreatitis aguda", Edad: 54 })).not.toThrow();
  });
});

describe("aviso de nombre", () => {
  it("avisa ante nombre y apellido", () => {
    expect(avisoDeNombre("María González")).not.toBeNull();
  });

  it("no avisa con alias clínicos", () => {
    for (const t of ["Cama 12", "Sr. Pancreatitis", "Colangitis 3B", "pop apendicitis", "Neumonía"]) {
      expect(avisoDeNombre(t), t).toBeNull();
    }
  });
});
