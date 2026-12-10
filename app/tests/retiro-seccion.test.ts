import { describe, expect, it } from "vitest";
import { Base } from "../src/db/sqlite";
import { VERSION_ESQUEMA } from "../src/db/esquema";
import { crearEpisodio } from "../src/dominio/episodios";
import { guardarIndicacion, guardarPlantilla, hojaComoTexto, listarIndicaciones, listarPlantillas, SECCIONES } from "../src/dominio/indicaciones";
import { exportarPaciente, importarPaciente } from "../src/dominio/traspaso";

describe("se retira «Protección gástrica»", () => {
  it("ya no aparece en la hoja", () => {
    expect(SECCIONES.map((s) => s.codigo)).not.toContain("PROTECCION_GASTRICA");
    expect(SECCIONES).toHaveLength(16);
  });

  it("lo ya escrito pasa a «Otros fármacos» al actualizar, sin perderse", async () => {
    const vieja = await Base.abrir();
    const conAmbas = crearEpisodio(vieja, { alias: "Cama 1" }).id;
    const soloGastrica = crearEpisodio(vieja, { alias: "Cama 2" }).id;
    guardarIndicacion(vieja, conAmbas, "OTROS_FARMACOS", "Ondansetrón 4 mg EV SOS");
    const insertar = (episodio: string, texto: string) =>
      vieja.ejecutar("INSERT INTO indicaciones (id, episodio_id, seccion, texto, actualizado) VALUES (?, ?, 'PROTECCION_GASTRICA', ?, '2026-12-09')", [crypto.randomUUID(), episodio, texto]);
    insertar(conAmbas, "Omeprazol 40 mg EV/día");
    insertar(soloGastrica, "Omeprazol 20 mg VO/día");
    const plantilla = guardarPlantilla(vieja, { nombre: "Postoperatorio", secciones: { REPOSO: "Relativo" } });
    vieja.ejecutar("INSERT INTO plantilla_secciones (plantilla_id, seccion, texto) VALUES (?, 'PROTECCION_GASTRICA', 'Omeprazol')", [plantilla.id]);
    // Vuelve a la versión 5, antes de retirar la sección (deshace la 7: egresado y signos).
    vieja.ejecutar("ALTER TABLE episodios DROP COLUMN egresado; DROP TABLE signos; PRAGMA user_version = 5;");

    const nueva = await Base.abrir(vieja.exportar());
    expect(nueva.valor<number>("PRAGMA user_version")).toBe(VERSION_ESQUEMA);
    expect(nueva.valor<number>("SELECT count(*) FROM indicaciones WHERE seccion = 'PROTECCION_GASTRICA'")).toBe(0);
    expect(listarIndicaciones(nueva, conAmbas).get("OTROS_FARMACOS")?.texto).toBe("Ondansetrón 4 mg EV SOS\nOmeprazol 40 mg EV/día");
    expect(listarIndicaciones(nueva, soloGastrica).get("OTROS_FARMACOS")?.texto).toBe("Omeprazol 20 mg VO/día");
    expect(hojaComoTexto(nueva, soloGastrica)).toBe("1. Otros fármacos: Omeprazol 20 mg VO/día");
    expect(listarPlantillas(nueva)[0]?.secciones).toEqual({ REPOSO: "Relativo", OTROS_FARMACOS: "Omeprazol" });
  });

  it("un traspaso de una versión anterior también la reubica", async () => {
    const origen = await Base.abrir();
    const p = crearEpisodio(origen, { alias: "Cama 3" }).id;
    origen.ejecutar("INSERT INTO indicaciones (id, episodio_id, seccion, texto, actualizado) VALUES (?, ?, 'PROTECCION_GASTRICA', 'Omeprazol 40 mg EV/día', '2026-12-09')", [crypto.randomUUID(), p]);
    const { archivo, codigo } = await exportarPaciente(origen, p, { resumen: "Estable" });
    const destino = await Base.abrir();
    const nuevo = await importarPaciente(destino, archivo, codigo);
    expect([...listarIndicaciones(destino, nuevo.id).keys()]).toEqual(["OTROS_FARMACOS"]);
  });
});
