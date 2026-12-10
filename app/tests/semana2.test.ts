import { beforeEach, describe, expect, it } from "vitest";
import { Base } from "../src/db/sqlite";
import { VERSION_ESQUEMA } from "../src/db/esquema";
import { cambiarEstado, crearEpisodio, listarSala, obtenerEpisodio } from "../src/dominio/episodios";
import { actualizarProblema, crearProblema, eliminarProblema, guardarPlan, listarProblemas } from "../src/dominio/problemas";
import {
  avanzarInterconsulta,
  cancelarPendiente,
  completarPendiente,
  crearPendiente,
  estaVencido,
  listarPendientes,
  pendientesDeLaSala,
  reabrirPendiente,
  resumenPorEpisodio,
} from "../src/dominio/pendientes";
import {
  aplicarPlantilla,
  diaDeTratamiento,
  guardarIndicacion,
  guardarPlantilla,
  hojaComoTexto,
  listarIndicaciones,
  plantillaDesdePaciente,
  SECCIONES,
} from "../src/dominio/indicaciones";
import { CodigoIncorrecto, exportarPaciente, importarPaciente, listarTraspasos, nuevoCodigo } from "../src/dominio/traspaso";
import { DatoIdentificable } from "../src/seguridad/identificadores";
import { hoy } from "../src/dominio/comun";

let base: Base;
let paciente: string;
beforeEach(async () => {
  base = await Base.abrir();
  paciente = crearEpisodio(base, { alias: "Cama 8", motivo: "Neumonía", fecha_ingreso: "2026-12-01" }).id;
});

describe("migración", () => {
  it("una base de la semana 1 sube de versión sin perder pacientes ni historial", async () => {
    // Base con solo la migración 1, como la que ya está publicada.
    const vieja = await Base.abrir();
    vieja.ejecutar("PRAGMA user_version = 1");
    vieja.ejecutar("DROP TABLE IF EXISTS signos; DROP TABLE IF EXISTS cirugias; DROP TABLE IF EXISTS estudios; DROP TABLE IF EXISTS evoluciones; DROP TABLE IF EXISTS laboratorio; DROP TABLE IF EXISTS examenes_propios; DROP TABLE IF EXISTS traspasos; DROP TABLE IF EXISTS plantilla_secciones; DROP TABLE IF EXISTS plantillas; DROP TABLE IF EXISTS indicaciones; DROP TABLE IF EXISTS pendientes; DROP TABLE IF EXISTS problemas;");
    // Rehace episodios con la restricción antigua para simular la tabla real de la v1.
    vieja.ejecutar(`PRAGMA foreign_keys = OFF; DROP TABLE episodios; CREATE TABLE episodios (
      id TEXT PRIMARY KEY, alias TEXT NOT NULL, edad INTEGER, sexo TEXT, ubicacion TEXT, servicio TEXT, via TEXT,
      fecha_ingreso TEXT, motivo TEXT, tratante TEXT,
      estado TEXT NOT NULL DEFAULT 'ACTIVO' CHECK (estado IN ('ACTIVO', 'TRASLADO', 'ALTA', 'ANULADO')),
      fecha_egreso TEXT, prioridad TEXT, creado TEXT NOT NULL, actualizado TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1) STRICT;
      DELETE FROM historial; PRAGMA foreign_keys = ON;`);
    crearEpisodio(vieja, { alias: "Antiguo" });
    const historialAntes = vieja.valor<number>("SELECT count(*) FROM historial");
    const migrada = await Base.abrir(vieja.exportar());
    expect(migrada.valor<number>("PRAGMA user_version")).toBe(VERSION_ESQUEMA);
    expect(listarSala(migrada).map((e) => e.alias)).toEqual(["Antiguo"]);
    expect(migrada.valor<number>("SELECT count(*) FROM historial")).toBe(historialAntes);
    expect(migrada.valor<number>("PRAGMA foreign_keys")).toBe(1);
  });
});

describe("problemas", () => {
  it("un solo principal; el nuevo desplaza al anterior", () => {
    crearProblema(base, paciente, { titulo: "Neumonía", tipo: "PRINCIPAL" });
    crearProblema(base, paciente, { titulo: "Diabetes tipo 2", tipo: "COMORBILIDAD" });
    crearProblema(base, paciente, { titulo: "Sepsis de foco pulmonar", tipo: "PRINCIPAL" });
    const lista = listarProblemas(base, paciente);
    expect(lista.filter((p) => p.tipo === "PRINCIPAL").map((p) => p.titulo)).toEqual(["Sepsis de foco pulmonar"]);
    expect(lista[0]?.titulo).toBe("Sepsis de foco pulmonar");
  });

  it("resueltos al final y plan del médico", () => {
    const a = crearProblema(base, paciente, { titulo: "Hipokalemia" });
    crearProblema(base, paciente, { titulo: "Neumonía", tipo: "PRINCIPAL" });
    actualizarProblema(base, a.id, a.version, { titulo: "Hipokalemia", estado: "RESUELTO" });
    const b = listarProblemas(base, paciente)[0]!;
    guardarPlan(base, b.id, b.version, "Completar 7 días de antibiótico");
    expect(listarProblemas(base, paciente).map((p) => [p.titulo, p.plan])).toEqual([
      ["Neumonía", "Completar 7 días de antibiótico"],
      ["Hipokalemia", null],
    ]);
  });

  it("solo acepta enlaces a laficha y rechaza identificadores", () => {
    expect(() => crearProblema(base, paciente, { titulo: "Neumonía", laficha_url: "https://otro.sitio/pagina" })).toThrow(/laficha/);
    expect(() => crearProblema(base, paciente, { titulo: "Neumonía", plan: "Avisar a ficha 1234567" })).toThrow(DatoIdentificable);
  });

  it("eliminar un problema deja sus pendientes sin problema", () => {
    const p = crearProblema(base, paciente, { titulo: "Neumonía" });
    crearPendiente(base, paciente, { titulo: "Control de PCR", problema_id: p.id });
    eliminarProblema(base, p.id);
    expect(listarPendientes(base, paciente)[0]?.problema_id).toBeNull();
  });
});

describe("pendientes", () => {
  it("urgentes primero, luego por fecha, sin fecha al final", () => {
    crearPendiente(base, paciente, { titulo: "Sin fecha" });
    crearPendiente(base, paciente, { titulo: "Mañana", vence: "2099-01-02" });
    crearPendiente(base, paciente, { titulo: "Hoy", vence: "2099-01-01" });
    crearPendiente(base, paciente, { titulo: "Urgente", urgente: true });
    expect(listarPendientes(base, paciente).map((p) => p.titulo)).toEqual(["Urgente", "Hoy", "Mañana", "Sin fecha"]);
  });

  it("cancelar exige motivo; hecho no", () => {
    const a = crearPendiente(base, paciente, { titulo: "TAC de tórax" });
    expect(() => cancelarPendiente(base, a.id, a.version, "")).toThrow(/por qué/);
    const cancelado = cancelarPendiente(base, a.id, a.version, "Se cambió a radiografía");
    expect(cancelado.estado).toBe("CANCELADO");
    const b = crearPendiente(base, paciente, { titulo: "Hemocultivos" });
    expect(completarPendiente(base, b.id, b.version).estado).toBe("HECHO");
    expect(listarPendientes(base, paciente)).toHaveLength(0);
    expect(listarPendientes(base, paciente, true)).toHaveLength(2);
    const reabierto = reabrirPendiente(base, b.id, b.version + 1);
    expect(reabierto.estado).toBe("PENDIENTE");
  });

  it("vence al terminar el día si no tiene hora", () => {
    expect(estaVencido({ vence: "2026-12-09", estado: "PENDIENTE" }, new Date("2026-12-09T20:00:00"))).toBe(false);
    expect(estaVencido({ vence: "2026-12-09", estado: "PENDIENTE" }, new Date("2026-12-10T00:30:00"))).toBe(true);
    expect(estaVencido({ vence: "2026-12-09T14:00", estado: "PENDIENTE" }, new Date("2026-12-09T15:00:00"))).toBe(true);
    expect(estaVencido({ vence: "2026-12-01", estado: "HECHO" }, new Date("2026-12-09T15:00:00"))).toBe(false);
  });

  it("interconsulta: por enviar, enviada, respondida con respuesta transcrita", () => {
    const ic = crearPendiente(base, paciente, { tipo: "INTERCONSULTA", especialidad: "Infectología", pregunta: "¿Ajuste de antibiótico?" });
    expect(ic.titulo).toBe("Interconsulta a Infectología");
    expect(ic.etapa_ic).toBe("POR_ENVIAR");
    const enviada = avanzarInterconsulta(base, ic.id, ic.version, "ENVIADA");
    expect(() => avanzarInterconsulta(base, ic.id, enviada.version, "RESPONDIDA")).toThrow(/Transcribe/);
    const respondida = avanzarInterconsulta(base, ic.id, enviada.version, "RESPONDIDA", "Cambiar a ceftriaxona");
    expect(respondida.respuesta).toBe("Cambiar a ceftriaxona");
    expect(respondida.estado).toBe("PENDIENTE"); // sigue abierta hasta que el médico la lee
    expect(() => crearPendiente(base, paciente, { tipo: "INTERCONSULTA" })).toThrow(/especialidad/);
  });

  it("la sala solo muestra pendientes de pacientes activos", () => {
    const otro = crearEpisodio(base, { alias: "Cama 9" });
    crearPendiente(base, paciente, { titulo: "Ecografía", urgente: 1 });
    crearPendiente(base, otro.id, { titulo: "Hemograma" });
    cambiarEstado(base, otro.id, otro.version, "ALTA");
    expect(pendientesDeLaSala(base).map((p) => p.titulo)).toEqual(["Ecografía"]);
    expect(resumenPorEpisodio(base).get(paciente)).toMatchObject({ abiertos: 1, urgentes: 1 });
  });
});

describe("indicaciones", () => {
  it("vaciar una sección la borra y la hoja sale en orden", () => {
    guardarIndicacion(base, paciente, "ANALGESIA", "Paracetamol 1 g EV cada 8 h");
    guardarIndicacion(base, paciente, "REGIMEN", "Régimen liviano");
    guardarIndicacion(base, paciente, "ANTIBIOTICOS", "Ceftriaxona 2 g EV cada 24 h", "2026-12-07");
    guardarIndicacion(base, paciente, "OTROS", "x");
    guardarIndicacion(base, paciente, "OTROS", "   ");
    expect([...listarIndicaciones(base, paciente).keys()].sort()).toEqual(["ANALGESIA", "ANTIBIOTICOS", "REGIMEN"]);
    const texto = hojaComoTexto(base, paciente);
    expect(texto.split("\n")[0]).toBe("1. Régimen: Régimen liviano");
    expect(texto).toMatch(/2\. Antibióticos: Ceftriaxona .* \(día \d+\)/);
  });

  it("solo antibióticos llevan fecha de inicio, nunca futura", () => {
    expect(() => guardarIndicacion(base, paciente, "ANALGESIA", "Paracetamol", "2026-12-01")).toThrow(/no lleva fecha/);
    expect(() => guardarIndicacion(base, paciente, "ANTIBIOTICOS", "Ceftriaxona", "2999-01-01")).toThrow(/futuro/);
    expect(diaDeTratamiento("2026-12-07", "2026-12-09")).toBe(3);
    expect(diaDeTratamiento(null)).toBeNull();
  });

  it("toda sección con página en laficha apunta a una existente", () => {
    const paginas = ["reposo", "regimen", "oxigeno", "fluidoterapia", "antibioticos", "analgesia", "tromboprofilaxis", "insulina", "cronicos", "enfermeria"];
    for (const s of SECCIONES) if (s.laficha) expect(paginas, s.codigo).toContain(s.laficha);
  });

  it("la plantilla solo llena secciones vacías y dice qué respetó", () => {
    guardarIndicacion(base, paciente, "REGIMEN", "Régimen cero");
    const p = guardarPlantilla(base, { nombre: "Neumonía adquirida en la comunidad", secciones: { REGIMEN: "Régimen liviano", ANTIBIOTICOS: "Ceftriaxona 2 g EV cada 24 h", OXIGENO: "Naricera para saturación 92-96 %" } });
    const r = aplicarPlantilla(base, paciente, p.id);
    expect(r.copiadas).toEqual(["Oxígeno", "Antibióticos"]);
    expect(r.respetadas).toEqual(["Régimen"]);
    expect(listarIndicaciones(base, paciente).get("REGIMEN")?.texto).toBe("Régimen cero");
    expect(() => guardarPlantilla(base, { nombre: "neumonia adquirida en la comunidad", secciones: { OTROS: "x" } })).toThrow(/Ya existe/);
  });

  it("la hoja de un paciente se guarda como plantilla", () => {
    guardarIndicacion(base, paciente, "REPOSO", "Relativo");
    const p = plantillaDesdePaciente(base, paciente, "Postoperatorio habitual");
    expect(p.secciones).toEqual({ REPOSO: "Relativo" });
  });
});

describe("traspaso", () => {
  it("el código es dictable", () => {
    expect(nuevoCodigo()).toMatch(/^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  });

  it("viaja cifrado con todo el paciente y llega como paciente nuevo", async () => {
    const neumonia = crearProblema(base, paciente, { titulo: "Neumonía", tipo: "PRINCIPAL", plan: "7 días de antibiótico" });
    crearPendiente(base, paciente, { titulo: "Control de PCR", problema_id: neumonia.id, urgente: 1 });
    guardarIndicacion(base, paciente, "ANTIBIOTICOS", "Ceftriaxona 2 g EV cada 24 h", "2026-12-07");
    const { archivo, codigo } = await exportarPaciente(base, paciente, { persona: "Interna de turno", resumen: "Estable. Vigilar fiebre." }, { sacarDeLaSala: true });

    expect(archivo).not.toContain("Neumonía");
    expect(archivo).not.toContain("Ceftriaxona");
    expect(obtenerEpisodio(base, paciente).estado).toBe("ENTREGADO");
    expect(listarSala(base)).toHaveLength(0);

    const destino = await Base.abrir();
    await expect(importarPaciente(destino, archivo, "AAAA-BBBB-CCCC")).rejects.toBeInstanceOf(CodigoIncorrecto);
    const recibido = await importarPaciente(destino, archivo, codigo.toLowerCase().replace(/-/g, " "));
    expect(recibido.id).not.toBe(paciente);
    expect(recibido.alias).toBe("Cama 8");
    expect(recibido.prioridad).toBeNull();
    const problemas = listarProblemas(destino, recibido.id);
    expect(problemas.map((p) => p.plan)).toEqual(["7 días de antibiótico"]);
    expect(listarPendientes(destino, recibido.id)[0]?.problema_id).toBe(problemas[0]?.id);
    expect(listarIndicaciones(destino, recibido.id).get("ANTIBIOTICOS")?.inicio).toBe("2026-12-07");
    expect(listarTraspasos(destino, recibido.id).map((t) => [t.direccion, t.resumen])).toEqual([
      ["RECIBIDO", "Estable. Vigilar fiebre."],
    ]);

    // Importarlo dos veces crea dos pacientes: nunca sobrescribe.
    await importarPaciente(destino, archivo, codigo);
    expect(listarSala(destino)).toHaveLength(2);
  });

  it("exige nota y no acepta un archivo cualquiera", async () => {
    await expect(exportarPaciente(base, paciente, { resumen: "" })).rejects.toThrow(/nota de traspaso/);
    await expect(importarPaciente(base, '{"formato":"otra cosa"}', "x")).rejects.toThrow(/no es un traspaso/);
    expect(hoy()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("traspaso manipulado", () => {
  it("descarta enlaces que no son a laficha y rechaza identificadores que el emisor coló", async () => {
    const base = await Base.abrir();
    const p = crearEpisodio(base, { alias: "Cama 1" }).id;
    const prob = crearProblema(base, p, { titulo: "Neumonía" });
    // Simula un emisor modificado que se salta las validaciones al escribir.
    base.ejecutar("UPDATE problemas SET laficha_url = 'javascript:alert(1)', laficha_titulo = 'Trampa' WHERE id = ?", [prob.id]);
    const limpio = await exportarPaciente(base, p, { resumen: "Estable" });
    const destino = await Base.abrir();
    const nuevo = await importarPaciente(destino, limpio.archivo, limpio.codigo);
    expect(listarProblemas(destino, nuevo.id)[0]).toMatchObject({ laficha_url: null, laficha_titulo: null });

    base.ejecutar("UPDATE problemas SET resumen = 'RUT 12.345.678-5' WHERE id = ?", [prob.id]);
    const sucio = await exportarPaciente(base, p, { resumen: "Estable" });
    await expect(importarPaciente(destino, sucio.archivo, sucio.codigo)).rejects.toBeInstanceOf(DatoIdentificable);
    expect(listarSala(destino)).toHaveLength(1);
  });
});
