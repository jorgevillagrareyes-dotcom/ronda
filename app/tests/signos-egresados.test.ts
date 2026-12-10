import { beforeEach, describe, expect, it } from "vitest";
import { Base } from "../src/db/sqlite";
import { VERSION_ESQUEMA } from "../src/db/esquema";
import {
  cambiarEstado,
  cambiarPlazoEgresados,
  crearEpisodio,
  fechaDeBorrado,
  listarSala,
  obtenerEpisodio,
  plazoEgresados,
  purgarEgresados,
} from "../src/dominio/episodios";
import { componerBorrador } from "../src/dominio/evolucion";
import { registrarResultados } from "../src/dominio/laboratorio";
import { eliminarSignos, listarSignos, registrarSignos, signosComoTexto, signosDelDia } from "../src/dominio/signos";
import { exportarPaciente, importarPaciente } from "../src/dominio/traspaso";

let base: Base;
let paciente: string;
beforeEach(async () => {
  base = await Base.abrir();
  paciente = crearEpisodio(base, { alias: "Cama 2", fecha_ingreso: "2026-12-01" }).id;
});

describe("borrado automático de egresados", () => {
  it("por defecto se conservan 5 días y se borran al sexto", () => {
    expect(plazoEgresados(base)).toBe(5);
    expect(fechaDeBorrado("2026-12-01", 5)).toBe("2026-12-07");
    const e = obtenerEpisodio(base, paciente);
    cambiarEstado(base, paciente, e.version, "ALTA", "2026-12-01");
    expect(obtenerEpisodio(base, paciente).egresado).toBe("2026-12-01");
    expect(purgarEgresados(base, "2026-12-06")).toBe(0);
    expect(purgarEgresados(base, "2026-12-07")).toBe(1);
    expect(base.valor<number>("SELECT count(*) FROM episodios")).toBe(0);
  });

  it("borra con todo lo suyo, respeta el plazo elegido y nunca toca a los activos", () => {
    const activo = crearEpisodio(base, { alias: "Cama 9" });
    registrarSignos(base, paciente, { fc: 80 });
    const anulado = obtenerEpisodio(base, paciente);
    cambiarEstado(base, paciente, anulado.version, "ANULADO");
    cambiarPlazoEgresados(base, 14);
    const hoyMas = (dias: number) => { const d = new Date(); d.setDate(d.getDate() + dias); return d.toISOString().slice(0, 10); };
    expect(purgarEgresados(base, hoyMas(14))).toBe(0);
    expect(purgarEgresados(base, hoyMas(15))).toBe(1);
    expect(base.valor<number>("SELECT count(*) FROM signos")).toBe(0);
    expect(listarSala(base).map((e) => e.id)).toEqual([activo.id]);
    expect(() => cambiarPlazoEgresados(base, 3)).toThrow(/no válido/);
  });

  it("reingresar a un egresado lo saca del conteo", () => {
    let e = cambiarEstado(base, paciente, obtenerEpisodio(base, paciente).version, "ALTA", "2026-12-01");
    e = cambiarEstado(base, paciente, e.version, "ACTIVO");
    expect(e.egresado).toBeNull();
    expect(purgarEgresados(base, "2027-01-01")).toBe(0);
  });

  it("la migración pone fecha a los egresados que ya existían", async () => {
    const vieja = await Base.abrir();
    const id = crearEpisodio(vieja, { alias: "Viejo" }).id;
    vieja.ejecutar("UPDATE episodios SET estado = 'ALTA', fecha_egreso = '2026-12-02', egresado = NULL WHERE id = ?", [id]);
    vieja.ejecutar("ALTER TABLE episodios DROP COLUMN egresado; DROP TABLE signos;");
    vieja.ejecutar(`PRAGMA user_version = ${VERSION_ESQUEMA - 1}`);
    const nueva = await Base.abrir(vieja.exportar());
    expect(obtenerEpisodio(nueva, id).egresado).toBe("2026-12-02");
  });
});

describe("signos vitales", () => {
  it("acepta la PA como 120/80 y solo los valores que se tengan", () => {
    const s = registrarSignos(base, paciente, { pa: "120/80", fc: "88", temp: "37,2", sat: "95", oxigeno: "naricera 2 L/min" });
    expect([s.pas, s.pad, s.fc, s.fr, s.temp, s.sat]).toEqual([120, 80, 88, null, 37.2, 95]);
    expect(signosComoTexto(s)).toBe("PA 120/80 mmHg · FC 88 lpm · T° 37,2 °C · SatO₂ 95 % con naricera 2 L/min");
  });

  it("ataja errores de tipeo sin juzgar valores", () => {
    expect(() => registrarSignos(base, paciente, { fc: "880" })).toThrow(/error de tipeo/);
    expect(() => registrarSignos(base, paciente, { pa: "120" })).toThrow(/sistólica\/diastólica/);
    expect(() => registrarSignos(base, paciente, { pa: "80/120" })).toThrow(/menor/);
    expect(() => registrarSignos(base, paciente, { fr: "18,5" })).toThrow(/entero/);
    expect(() => registrarSignos(base, paciente, {})).toThrow(/ningún signo/);
    expect(registrarSignos(base, paciente, { temp: "39.4" }).temp).toBe(39.4);
  });

  it("la última toma del día entra al objetivo de la evolución, antes del laboratorio", () => {
    registrarSignos(base, paciente, { hora: "08:00", fc: "100" });
    registrarSignos(base, paciente, { hora: "20:00", pa: "110/70", fc: "92" });
    registrarResultados(base, paciente, { filas: [{ codigo: "crp", valor: "85" }] });
    expect(signosDelDia(base, paciente)?.hora).toBe("20:00");
    expect(componerBorrador(base, paciente).objetivo).toBe("Signos vitales (20:00): PA 110/70 mmHg, FC 92 lpm\nLaboratorio: Proteína C reactiva 85 mg/L");
  });

  it("se eliminan y viajan en el traspaso", async () => {
    const s = registrarSignos(base, paciente, { fc: 70 });
    registrarSignos(base, paciente, { fc: 75 });
    eliminarSignos(base, s.id);
    const { archivo, codigo } = await exportarPaciente(base, paciente, { resumen: "Estable" });
    const destino = await Base.abrir();
    const nuevo = await importarPaciente(destino, archivo, codigo);
    expect(listarSignos(destino, nuevo.id).map((x) => x.fc)).toEqual([75]);
    expect(obtenerEpisodio(destino, nuevo.id).egresado).toBeNull();
  });
});
