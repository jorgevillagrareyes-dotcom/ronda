import { beforeEach, describe, expect, it } from "vitest";
import { Base } from "../src/db/sqlite";
import { crearEpisodio } from "../src/dominio/episodios";
import { actualizarEstudio, crearEstudio, eliminarEstudio, listarEstudios } from "../src/dominio/estudios";
import {
  diaPostoperatorio,
  faltantes,
  listaDe,
  listarCirugias,
  marcarItem,
  programarCirugia,
  registrarOperatorio,
  reprogramarCirugia,
  suspenderCirugia,
} from "../src/dominio/cirugias";
import { exportarPaciente, importarPaciente } from "../src/dominio/traspaso";
import { DatoIdentificable } from "../src/seguridad/identificadores";

let base: Base;
let paciente: string;
beforeEach(async () => {
  base = await Base.abrir();
  paciente = crearEpisodio(base, { alias: "Cama 5" }).id;
});

describe("estudios y procedimientos", () => {
  it("lo que espera resultado va primero", () => {
    crearEstudio(base, paciente, { nombre: "Radiografía de tórax", estado: "INFORMADO", fecha: "2026-12-07", informe: "Sin consolidación" });
    crearEstudio(base, paciente, { nombre: "TAC de abdomen y pelvis con contraste" });
    crearEstudio(base, paciente, { nombre: "Paracentesis", tipo: "PROCEDIMIENTO", estado: "REALIZADO", fecha: "2026-12-08" });
    expect(listarEstudios(base, paciente).map((e) => e.estado)).toEqual(["SOLICITADO", "REALIZADO", "INFORMADO"]);
  });

  it("informado exige el informe; realizado no admite fecha futura", () => {
    expect(() => crearEstudio(base, paciente, { nombre: "TAC de tórax", estado: "INFORMADO" })).toThrow(/Transcribe el informe/);
    expect(() => crearEstudio(base, paciente, { nombre: "TAC de tórax", estado: "REALIZADO", fecha: "2999-01-01" })).toThrow(/futura/);
    expect(() => crearEstudio(base, paciente, { nombre: "TAC de tórax", informe: "Paciente RUT 12.345.678-5" })).toThrow(DatoIdentificable);
  });

  it("avanza con control de versión y conserva el hallazgo relevante", () => {
    const e = crearEstudio(base, paciente, { nombre: "Ecografía abdominal" });
    const informado = actualizarEstudio(base, e.id, e.version, { ...e, estado: "INFORMADO", fecha: "2026-12-09", informe: "Colelitiasis sin signos de colecistitis", relevante: "on" });
    expect(informado.relevante).toBe(1);
    expect(() => actualizarEstudio(base, e.id, e.version, { ...e })).toThrow(/cambió/);
    eliminarEstudio(base, e.id);
    expect(listarEstudios(base, paciente)).toHaveLength(0);
  });
});

describe("cirugía", () => {
  it("sin cirugía no hay perioperatorio", () => {
    expect(listarCirugias(base, paciente)).toEqual([]);
    expect(diaPostoperatorio(base, paciente)).toBeNull();
  });

  it("la lista parte sin registrar y un segundo toque desmarca", () => {
    let c = programarCirugia(base, paciente, { procedimiento: "Colecistectomía laparoscópica", caracter: "ELECTIVA", programada: "2026-12-10T08:00" });
    expect(faltantes(c)).toHaveLength(8);
    c = marcarItem(base, c.id, c.version, "consentimiento", "LISTO");
    c = marcarItem(base, c.id, c.version, "sangre", "NO_APLICA");
    expect(faltantes(c)).not.toContain("Consentimiento firmado");
    expect(faltantes(c)).toHaveLength(6);
    c = marcarItem(base, c.id, c.version, "consentimiento", null);
    expect(listaDe(c)).toEqual({ sangre: "NO_APLICA" });
  });

  it("suspender exige motivo; reprogramar la devuelve a programada", () => {
    let c = programarCirugia(base, paciente, { procedimiento: "Hernioplastía inguinal" });
    expect(() => suspenderCirugia(base, c.id, c.version, "")).toThrow(/por qué/);
    c = suspenderCirugia(base, c.id, c.version, "Sin cupo de pabellón");
    c = reprogramarCirugia(base, c.id, c.version, "2026-12-12");
    expect([c.estado, c.programada]).toEqual(["PROGRAMADA", "2026-12-12"]);
  });

  it("el día de la cirugía es el postoperatorio 0", () => {
    const c = programarCirugia(base, paciente, { procedimiento: "Apendicectomía laparoscópica", caracter: "URGENTE" });
    registrarOperatorio(base, c.id, c.version, { realizada: "2026-12-07T22:30", hallazgos: "Apéndice gangrenoso", drenajes: "Sin drenajes" });
    expect(diaPostoperatorio(base, paciente, "2026-12-07")).toEqual({ dia: 0, procedimiento: "Apendicectomía laparoscópica" });
    expect(diaPostoperatorio(base, paciente, "2026-12-09")?.dia).toBe(2);
    expect(() => registrarOperatorio(base, c.id, c.version + 1, { realizada: "2999-01-01" })).toThrow(/futura/);
  });

  it("estudios y cirugías viajan en el traspaso", async () => {
    crearEstudio(base, paciente, { nombre: "Ecografía abdominal" });
    const c = programarCirugia(base, paciente, { procedimiento: "Colecistectomía" });
    marcarItem(base, c.id, c.version, "ayuno", "LISTO");
    const { archivo, codigo } = await exportarPaciente(base, paciente, { resumen: "Preoperatorio" });
    const destino = await Base.abrir();
    const nuevo = await importarPaciente(destino, archivo, codigo);
    expect(listarEstudios(destino, nuevo.id)).toHaveLength(1);
    expect(listaDe(listarCirugias(destino, nuevo.id)[0]!)).toEqual({ ayuno: "LISTO" });
  });
});
