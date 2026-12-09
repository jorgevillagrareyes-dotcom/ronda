import { beforeEach, describe, expect, it } from "vitest";
import * as almacen from "../src/db/almacen";
import * as boveda from "../src/db/boveda";
import { PinIncorrecto, sobreATexto, textoASobre } from "../src/seguridad/cripto";
import { crearEpisodio, listarSala } from "../src/dominio/episodios";

const PIN = "482915";

beforeEach(async () => {
  await almacen.borrarTodo();
});

describe("almacén cifrado", () => {
  it("rechaza PIN débiles", async () => {
    await expect(almacen.crear("1234")).rejects.toThrow(/entre 6 y 12/);
    await expect(almacen.crear("111111")).rejects.toThrow(/repetir/);
    await expect(almacen.crear("123456")).rejects.toThrow(/secuencia/);
  });

  it("guarda cifrado y vuelve a abrir con el PIN", async () => {
    await almacen.crear(PIN);
    await almacen.cambiar((b) => crearEpisodio(b, { alias: "Cama 12", motivo: "Pancreatitis aguda" }));
    await almacen.bloquear();

    const registro = await boveda.leer();
    const crudo = new TextDecoder().decode(registro!.datos);
    expect(crudo).not.toContain("Pancreatitis");
    expect(crudo).not.toContain("SQLite format");

    await almacen.abrir(PIN);
    expect(listarSala(almacen.base()).map((e) => e.alias)).toEqual(["Cama 12"]);
  });

  it("un PIN equivocado no abre", async () => {
    await almacen.crear(PIN);
    await almacen.bloquear();
    await expect(almacen.abrir("739164")).rejects.toBeInstanceOf(PinIncorrecto);
    expect(almacen.estaAbierta()).toBe(false);
  });

  it("si la copia actual está dañada, abre la anterior", async () => {
    await almacen.crear(PIN);
    await almacen.cambiar((b) => crearEpisodio(b, { alias: "Cama 3" }));
    const buena = await boveda.leer();
    // Simula una copia anterior buena y una actual con un byte alterado.
    const { put } = await import("./ayuda");
    await put("anterior-1", { ...buena!, guardado: new Date(0).toISOString() });
    const dañada = { ...buena!, datos: buena!.datos.slice() };
    dañada.datos[10] = (dañada.datos[10]! + 1) % 256;
    await put("actual", dañada);
    await almacen.bloquear();
    await expect(almacen.abrir("739164")).rejects.toBeInstanceOf(PinIncorrecto);
    await almacen.abrir(PIN);
    expect(almacen.copiaRecuperada()).toBe(new Date(0).toISOString());
    expect(listarSala(almacen.base()).map((e) => e.alias)).toEqual(["Cama 3"]);
  });

  it("el respaldo se restaura con su PIN y no con otro", async () => {
    await almacen.crear(PIN);
    await almacen.cambiar((b) => crearEpisodio(b, { alias: "Cama 7" }));
    const texto = sobreATexto(await almacen.sobreDeRespaldo());
    expect(texto).not.toContain("Cama 7");
    await almacen.borrarTodo();

    await expect(almacen.restaurar(textoASobre(texto), "739164")).rejects.toBeInstanceOf(PinIncorrecto);
    await almacen.restaurar(textoASobre(texto), PIN);
    expect(listarSala(almacen.base()).map((e) => e.alias)).toEqual(["Cama 7"]);
    await almacen.bloquear();
    await almacen.abrir(PIN);
    expect(listarSala(almacen.base())).toHaveLength(1);
  });

  it("cambiar el PIN deja fuera al anterior", async () => {
    await almacen.crear(PIN);
    await almacen.cambiarPin(PIN, "905172");
    await almacen.bloquear();
    await expect(almacen.abrir(PIN)).rejects.toBeInstanceOf(PinIncorrecto);
    await almacen.abrir("905172");
    expect(almacen.estaAbierta()).toBe(true);
  });
});
