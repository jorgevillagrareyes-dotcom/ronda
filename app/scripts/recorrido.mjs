// Recorrido real en navegador (Chromium) sobre la versión compilada, en computador y
// teléfono. Falla ante cualquier error de consola. Guarda capturas en test-results/.
//
//   npm run build && node scripts/recorrido.mjs
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";

const PUERTO = 4319;
// RONDA_URL permite recorrer la versión publicada en vez de la local.
const URL_APP = process.env.RONDA_URL ?? `http://localhost:${PUERTO}/`;
const PIN = "482915";
const capturas = new URL("../test-results/", import.meta.url).pathname;
mkdirSync(capturas, { recursive: true });

// Grupo de procesos propio: npx lanza vite como hijo y matar solo a npx lo dejaba vivo,
// con lo que el recorrido terminaba pero el proceso nunca salía (CI colgado).
const servidor = process.env.RONDA_URL ? null : spawn("npx", ["vite", "preview", "--port", String(PUERTO), "--strictPort"], { cwd: new URL("..", import.meta.url).pathname, stdio: "pipe", detached: true });
if (servidor) await new Promise((resolver, rechazar) => {
  servidor.stdout.on("data", (d) => String(d).includes(String(PUERTO)) && resolver());
  servidor.on("exit", () => rechazar(new Error("vite preview no arrancó")));
  setTimeout(() => rechazar(new Error("vite preview tardó demasiado")), 20_000);
});

let pasos = 0;
const fallas = [];
function comprobar(condicion, mensaje) {
  pasos++;
  if (!condicion) fallas.push(mensaje);
}

// Accesibilidad: axe-core con las reglas WCAG 2.2 A y AA en cada pantalla capturada.
const barreras = new Map();
async function accesible(pagina, nombre, etapa) {
  // RONDA_AXE_PRUEBA planta dos defectos para demostrar que axe sí los detecta.
  if (process.env.RONDA_AXE_PRUEBA) await pagina.evaluate(() => { const i = document.createElement("img"); i.src = "x.png"; document.body.append(i); });
  const { violations, passes } = await new AxeBuilder({ page: pagina }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  comprobar(passes.length > 10, `${nombre}/${etapa}: axe no analizó la página (${passes.length} reglas aprobadas)`);
  for (const v of violations) {
    const clave = `${v.id}: ${v.help}`;
    const lista = barreras.get(clave) ?? [];
    lista.push(`${nombre}/${etapa} → ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}`);
    barreras.set(clave, lista);
  }
  comprobar(violations.length === 0, `${nombre}/${etapa}: ${violations.length} barreras de accesibilidad (${violations.map((v) => v.id).join(", ")})`);
}

async function recorrido(navegador, nombre, viewport) {
  const contexto = await navegador.newContext({ viewport, locale: "es-CL" });
  const pagina = await contexto.newPage();
  const errores = [];
  pagina.on("console", (m) => m.type() === "error" && errores.push(m.text()));
  pagina.on("pageerror", (e) => errores.push(String(e)));
  pagina.on("dialog", (d) => d.accept(d.type() === "prompt" ? "BORRAR" : undefined));

  await pagina.goto(URL_APP);
  await pagina.getByLabel("PIN nuevo").fill(PIN);
  await pagina.getByLabel("Repite el PIN").fill(PIN);
  await pagina.screenshot({ path: `${capturas}${nombre}-1-pin.png` });
  await accesible(pagina, nombre, "1-pin");
  await pagina.getByRole("button", { name: "Crear mi sala" }).click();
  await pagina.getByRole("heading", { name: "Mi sala" }).waitFor();
  comprobar(await pagina.getByText("Sin pacientes activos.").isVisible(), `${nombre}: la sala nueva debe estar vacía`);

  // Teclado: abrir un diálogo con Enter, cerrarlo con Escape y recuperar el foco.
  await pagina.getByRole("button", { name: /Nuevo/ }).first().focus();
  await pagina.keyboard.press("Enter");
  await pagina.locator("dialog[open]").waitFor();
  comprobar(await pagina.evaluate(() => document.activeElement?.closest("dialog") !== null), `${nombre}: al abrir un diálogo el foco entra en él`);
  await pagina.keyboard.press("Escape");
  await pagina.locator("dialog").waitFor({ state: "detached" });
  await pagina.waitForTimeout(50);
  comprobar(await pagina.evaluate(() => /Nuevo/.test(document.activeElement?.textContent ?? "")), `${nombre}: al cerrar con Escape el foco vuelve a «Nuevo paciente»`);

  // Un RUT se rechaza y no se guarda nada.
  await pagina.getByRole("button", { name: /Nuevo/ }).first().click();
  await pagina.getByLabel("Alias").fill("Cama 12");
  await pagina.getByLabel("Motivo de hospitalización").fill("Colangitis, RUT 12.345.678-5");
  await pagina.getByRole("button", { name: "Ingresar paciente" }).click();
  await pagina.locator("#aviso[data-tipo='error']").waitFor();
  comprobar((await pagina.locator("#aviso").textContent()).includes("RUT"), `${nombre}: debe rechazar el RUT`);

  // Paciente válido.
  await pagina.getByLabel("Motivo de hospitalización").fill("Pancreatitis aguda biliar");
  await pagina.getByLabel("Edad").fill("54");
  await pagina.getByLabel("Servicio").fill("Medicina Interna");
  await pagina.getByLabel("Cama o ubicación").fill("12B");
  await pagina.getByRole("button", { name: "Ingresar paciente" }).click();
  await pagina.getByRole("heading", { name: "Cama 12", level: 1 }).waitFor();
  comprobar(await pagina.locator(".ficha").getByRole("link", { name: /Pancreatitis aguda/ }).first().isVisible(), `${nombre}: debe sugerir laficha`);
  const href = await pagina.locator(".ficha").getByRole("link", { name: /Pancreatitis aguda/ }).first().getAttribute("href");
  comprobar(href?.startsWith("https://jorgevillagrareyes-dotcom.github.io/laficha/"), `${nombre}: el enlace debe ir a laficha`);
  await pagina.locator(".ficha").getByRole("button", { name: "Alta", exact: true }).click();
  await pagina.locator(".ficha .prioridad--alta[aria-pressed=\"true\"]").waitFor();
  await pagina.screenshot({ path: `${capturas}${nombre}-2-ficha.png`, fullPage: true });
  await accesible(pagina, nombre, "2-ficha");

  // Semana 2 · pendiente rápido, interconsulta, problema enlazado a laficha, indicaciones.
  const ficha = pagina.locator(".ficha");
  await ficha.getByLabel("Nuevo pendiente").fill("Ecografía abdominal");
  await ficha.getByLabel("Nuevo pendiente").press("Enter");
  await ficha.getByText("Ecografía abdominal").waitFor();
  comprobar(await ficha.getByLabel("Nuevo pendiente").evaluate((el) => el === document.activeElement), `${nombre}: tras anotar, el foco sigue en el pendiente rápido`);

  await ficha.getByRole("button", { name: "+ Interconsulta" }).click();
  await pagina.getByLabel("Especialidad").fill("Cirugía Digestiva");
  await pagina.getByLabel("Pregunta al especialista").fill("¿Colecistectomía en esta hospitalización?");
  await pagina.locator("dialog").getByRole("button", { name: "Guardar" }).click();
  await ficha.getByText("Interconsulta a Cirugía Digestiva").waitFor();
  comprobar(await ficha.locator(".pendiente", { hasText: "Cirugía Digestiva" }).getByText("Por enviar").isVisible(), `${nombre}: la interconsulta parte por enviar`);

  await ficha.getByRole("button", { name: "+ Problema" }).click();
  await pagina.locator("dialog input[name=titulo]").fill("Pancreatitis aguda biliar");
  await pagina.locator("dialog .chip").first().click();
  await pagina.locator("dialog select[name=tipo]").selectOption("PRINCIPAL");
  await pagina.locator("dialog textarea[name=plan]").fill("Régimen cero, analgesia y volemización. Ecografía para confirmar litiasis.");
  await pagina.locator("dialog").getByRole("button", { name: "Guardar" }).click();
  const problema = ficha.locator(".problema", { hasText: "Pancreatitis aguda biliar" });
  await problema.waitFor();
  const enlaceProblema = await problema.locator("a.enlace-externo").getAttribute("href");
  comprobar(enlaceProblema?.startsWith("https://jorgevillagrareyes-dotcom.github.io/laficha/"), `${nombre}: el problema enlaza a laficha`);
  comprobar(await problema.getByText("Principal").isVisible(), `${nombre}: el problema queda como principal`);
  // Un formulario de edición con botón Eliminar: no debe violar la política de seguridad.
  await problema.getByRole("button", { name: "Editar Pancreatitis aguda biliar" }).click();
  await pagina.locator("dialog").getByRole("button", { name: "Eliminar" }).waitFor();
  await pagina.keyboard.press("Escape");
  await pagina.locator("dialog").waitFor({ state: "detached" });

  await ficha.locator("summary", { hasText: "Indicaciones" }).click();
  await ficha.getByLabel("Régimen", { exact: true }).fill("Régimen cero");
  await ficha.getByLabel("Régimen", { exact: true }).press("Tab");
  await ficha.locator("summary", { hasText: "1 sección" }).waitFor();
  comprobar(await ficha.getByLabel("Régimen", { exact: true }).inputValue() === "Régimen cero", `${nombre}: la indicación se guarda al salir del campo`);
  comprobar(await ficha.locator("details.bloque--plegable[open]", { hasText: "Indicaciones" }).count() === 1, `${nombre}: la hoja sigue abierta tras guardar`);

  // Signos vitales: dos tomas, la segunda entra a la evolución.
  await ficha.getByRole("button", { name: "Registrar signos vitales" }).click();
  await pagina.locator("dialog input[name=hora]").fill("08:00");
  await pagina.locator("dialog input[name=pa]").fill("100/60");
  await pagina.locator("dialog input[name=fc]").fill("104");
  await accesible(pagina, nombre, "dialogo-signos");
  await pagina.locator("dialog").getByRole("button", { name: "Guardar" }).click();
  await ficha.locator(".signos__ultima").getByText("FC 104 lpm", { exact: false }).waitFor();
  await ficha.getByRole("button", { name: "Registrar signos vitales" }).click();
  await pagina.locator("dialog input[name=hora]").fill("12:00");
  await pagina.locator("dialog input[name=pa]").fill("118/72");
  await pagina.locator("dialog input[name=fc]").fill("92");
  await pagina.locator("dialog input[name=temp]").fill("37,8");
  await pagina.locator("dialog").getByRole("button", { name: "Guardar" }).click();
  await ficha.locator(".signos__anterior").waitFor();
  comprobar((await ficha.locator(".signos__ultima").textContent())?.includes("PA 118/72 mmHg · FC 92 lpm · T° 37,8 °C"), `${nombre}: la última toma se ve arriba`);
  await ficha.getByRole("button", { name: "Curvas de signos vitales" }).click();
  comprobar(await pagina.locator("dialog svg.grafico").count() === 3, `${nombre}: hay curva de PAS, PAD y FC`);
  await pagina.locator("dialog").getByRole("button", { name: "Cerrar" }).click();

  // Semana 3 · laboratorio: texto pegado, registro por búsqueda y curva.
  await ficha.getByRole("button", { name: "Pegar texto" }).click();
  await pagina.getByLabel("Texto con resultados").fill("Hb 11,2  PCR 180  foo 3");
  await pagina.getByRole("button", { name: "Revisar" }).click();
  comprobar(await pagina.getByLabel("Valor de Proteína C reactiva").inputValue() === "180", `${nombre}: el texto pegado arma la lista`);
  comprobar(await pagina.locator("dialog").getByText(/No se reconoció: foo 3/).isVisible(), `${nombre}: avisa lo que no reconoció`);
  await pagina.locator("dialog").getByRole("button", { name: "Guardar" }).click();
  await ficha.locator(".tabla-lab").getByText("Hemoglobina").waitFor();
  await ficha.getByRole("button", { name: "Registrar exámenes" }).click();
  await pagina.getByLabel("Buscar examen").fill("pcr");
  await pagina.getByLabel("Buscar examen").press("Enter");
  await pagina.getByLabel("Valor de Proteína C reactiva").fill("120");
  await accesible(pagina, nombre, "dialogo-laboratorio");
  await pagina.locator("dialog").getByRole("button", { name: "Guardar" }).click();
  const filaPcr = ficha.locator(".tabla-lab tr", { hasText: "Proteína C reactiva" });
  await filaPcr.getByText("↓ 180").waitFor();
  comprobar(await filaPcr.locator(".tabla-lab__valor").textContent() === "120 mg/L", `${nombre}: la tabla muestra el último valor con su unidad`);
  await ficha.getByRole("button", { name: "Ver evolución de Proteína C reactiva" }).click();
  await pagina.locator("dialog svg.grafico").waitFor();
  const caja = await pagina.locator("dialog svg.grafico").boundingBox();
  await pagina.mouse.move(caja.x + caja.width * 0.9, caja.y + caja.height / 2);
  comprobar((await pagina.locator(".grafico__globo").textContent())?.startsWith("120 mg/L"), `${nombre}: la curva muestra el valor al pasar`);
  await pagina.screenshot({ path: `${capturas}${nombre}-2d-curva.png` });
  await accesible(pagina, nombre, "2d-curva");
  await pagina.locator("dialog").getByRole("button", { name: "Cerrar" }).click();

  // Semana 3 · evolución: borrador solo con lo registrado, subjetivo vacío.
  await ficha.getByRole("button", { name: "Escribir la de hoy" }).click();
  const dialogo = pagina.locator("dialog");
  comprobar(await dialogo.locator("textarea[name=subjetivo]").inputValue() === "", `${nombre}: el subjetivo parte vacío`);
  comprobar((await dialogo.locator("textarea[name=objetivo]").inputValue()).includes("Proteína C reactiva 120 mg/L"), `${nombre}: el objetivo trae el laboratorio de hoy`);
  comprobar((await dialogo.locator("textarea[name=objetivo]").inputValue()).startsWith("Signos vitales (12:00): PA 118/72 mmHg"), `${nombre}: el objetivo trae los signos de hoy`);
  comprobar((await dialogo.locator("textarea[name=plan]").inputValue()).includes("Pancreatitis aguda biliar: Régimen cero"), `${nombre}: el plan trae el plan del problema`);
  await dialogo.locator("textarea[name=subjetivo]").fill("Refiere menos dolor abdominal.");
  await dialogo.getByRole("button", { name: "Guardar", exact: true }).click();
  await ficha.locator(".soap").getByText("Refiere menos dolor abdominal.").waitFor();
  comprobar(await ficha.getByRole("button", { name: "Copiar", exact: true }).isVisible(), `${nombre}: la evolución guardada se puede copiar`);

  // Semana 3 · estudios y cirugía condicional.
  comprobar(await ficha.getByRole("heading", { name: "Cirugía" }).count() === 0, `${nombre}: sin cirugía no aparece el perioperatorio`);
  await ficha.getByRole("button", { name: "+ Estudio" }).click();
  await pagina.locator("dialog input[name=nombre]").fill("Ecografía abdominal");
  await pagina.locator("dialog select[name=estado]").selectOption("INFORMADO");
  await pagina.locator("dialog textarea[name=informe]").fill("Colelitiasis múltiple, vía biliar no dilatada.");
  await pagina.locator("dialog input[name=relevante]").check();
  await pagina.locator("dialog").getByRole("button", { name: "Guardar" }).click();
  await ficha.locator(".estudio", { hasText: "Ecografía abdominal" }).getByText("Relevante").waitFor();
  await ficha.getByRole("button", { name: "Programar cirugía" }).click();
  await pagina.locator("dialog input[name=procedimiento]").fill("Colecistectomía laparoscópica");
  await accesible(pagina, nombre, "dialogo-cirugia");
  await pagina.locator("dialog").getByRole("button", { name: "Guardar" }).click();
  await ficha.getByRole("heading", { name: "Cirugía" }).waitFor();
  comprobar(await ficha.getByText("Falta registrar 8 de 8").isVisible(), `${nombre}: la lista preoperatoria parte sin registrar`);
  await ficha.getByRole("group", { name: "Consentimiento firmado" }).getByRole("button", { name: "Listo" }).click();
  await ficha.getByText("Falta registrar 7 de 8").waitFor();
  await ficha.getByRole("button", { name: "Registrar cirugía realizada" }).click();
  await pagina.locator("dialog textarea[name=hallazgos]").fill("Vesícula con paredes engrosadas.");
  await pagina.locator("dialog").getByRole("button", { name: "Guardar" }).click();
  await ficha.getByText("Postoperatorio día 0").waitFor();
  comprobar(await ficha.getByText("Vesícula con paredes engrosadas.").isVisible(), `${nombre}: el protocolo queda en la ficha`);

  await ficha.getByRole("button", { name: "Marcar hecho: Ecografía abdominal" }).click();
  await ficha.locator(".lista-pendientes").first().getByText("Ecografía abdominal").waitFor({ state: "detached" });
  comprobar(await ficha.getByText("Cerrados (1)").isVisible(), `${nombre}: el pendiente hecho pasa a cerrados`);
  await pagina.screenshot({ path: `${capturas}${nombre}-2b-ficha-completa.png`, fullPage: true });
  await accesible(pagina, nombre, "2b-ficha-completa");

  await pagina.goto(`${URL_APP}#/pendientes`);
  await pagina.getByRole("heading", { name: "Pendientes de la sala" }).waitFor();
  comprobar(await pagina.locator(".detalle").getByText("Interconsulta a Cirugía Digestiva").isVisible(), `${nombre}: el centro de pendientes muestra la interconsulta`);
  await pagina.screenshot({ path: `${capturas}${nombre}-2c-pendientes.png`, fullPage: true });
  await accesible(pagina, nombre, "2c-pendientes");

  // Segundo paciente y orden por prioridad.
  await pagina.getByRole("button", { name: /Nuevo/ }).first().click();
  await pagina.getByLabel("Alias").fill("Sala 3 cama 2");
  await pagina.getByLabel("Motivo de hospitalización").fill("Neumonía adquirida en la comunidad");
  await pagina.getByRole("button", { name: "Ingresar paciente" }).click();
  await pagina.getByRole("heading", { name: "Sala 3 cama 2", level: 1 }).waitFor();
  await pagina.goto(`${URL_APP}#/`);
  await pagina.getByRole("heading", { name: "Mi sala" }).waitFor();
  const alias = await pagina.locator(".tarjeta-paciente__alias").allTextContents();
  comprobar(alias[0]?.startsWith("Cama 12"), `${nombre}: el de prioridad alta va primero (${alias})`);
  await pagina.screenshot({ path: `${capturas}${nombre}-3-sala.png`, fullPage: true });
  await accesible(pagina, nombre, "3-sala");

  // Semana 3 · modo visita.
  await pagina.goto(`${URL_APP}#/`);
  await pagina.getByRole("link", { name: "Iniciar visita" }).click();
  await pagina.getByText("1 de 2").waitFor();
  comprobar(await pagina.locator(".visita").getByRole("heading", { name: "Cama 12", level: 1 }).isVisible(), `${nombre}: la visita parte por el de mayor prioridad`);
  comprobar(await pagina.locator(".visita .pendiente__titulo", { hasText: "Interconsulta a Cirugía Digestiva" }).isVisible(), `${nombre}: la visita muestra los pendientes`);
  await pagina.getByRole("button", { name: "Siguiente →" }).click();
  await pagina.getByText("2 de 2").waitFor();
  comprobar(await pagina.locator(".visita").getByRole("heading", { name: "Sala 3 cama 2", level: 1 }).isVisible(), `${nombre}: Siguiente pasa al otro paciente`);
  await pagina.screenshot({ path: `${capturas}${nombre}-2e-visita.png`, fullPage: true });
  await accesible(pagina, nombre, "2e-visita");
  await pagina.getByRole("link", { name: "Terminar la visita" }).click();
  await pagina.getByRole("heading", { name: "Mi sala" }).waitFor();
  await pagina.getByRole("link", { name: "Hoja para imprimir" }).click();
  await pagina.getByRole("heading", { name: "Hoja de sala" }).waitFor();
  comprobar(await pagina.locator(".impresion__paciente").count() === 2, `${nombre}: la hoja tiene a los dos pacientes`);
  await pagina.emulateMedia({ media: "print" });
  comprobar(!(await pagina.locator(".cabecera").isVisible()) && !(await pagina.getByRole("button", { name: "Imprimir" }).isVisible()), `${nombre}: al imprimir no salen la cabecera ni los botones`);
  await pagina.screenshot({ path: `${capturas}${nombre}-2f-impresion.png`, fullPage: true });
  await accesible(pagina, nombre, "2f-impresion");
  if (nombre === "computador") await pagina.pdf({ path: `${capturas}hoja-de-sala.pdf`, format: "A4" });
  await pagina.emulateMedia({ media: "screen" });
  await pagina.goto(`${URL_APP}#/`);
  await pagina.getByRole("heading", { name: "Mi sala" }).waitFor();


  // Bloquear y volver: los datos persisten cifrados.
  await pagina.getByRole("button", { name: "Bloquear" }).click();
  await pagina.getByLabel("PIN").fill("739164");
  await pagina.getByRole("button", { name: "Abrir" }).click();
  await pagina.locator("#aviso[data-tipo='error']").waitFor();
  await pagina.getByLabel("PIN").fill(PIN);
  await pagina.getByRole("button", { name: "Abrir" }).click();
  await pagina.getByRole("heading", { name: "Mi sala" }).waitFor();
  comprobar((await pagina.locator(".tarjeta-paciente").count()) === 2, `${nombre}: tras desbloquear siguen los 2 pacientes`);

  // Recargar la página también exige PIN.
  await pagina.reload();
  comprobar(await pagina.getByLabel("PIN").isVisible(), `${nombre}: al recargar pide el PIN`);

  // Nada legible en IndexedDB.
  const legible = await pagina.evaluate(
    () =>
      new Promise((resolver) => {
        const pedido = indexedDB.open("ronda", 1);
        pedido.onsuccess = () => {
          const g = pedido.result.transaction("boveda").objectStore("boveda").get("actual");
          g.onsuccess = () => resolver(new TextDecoder().decode(g.result.datos).includes("Pancreatitis"));
        };
      }),
  );
  comprobar(legible === false, `${nombre}: la bóveda no debe contener texto legible`);

  // Sin desborde horizontal.
  await pagina.getByLabel("PIN").fill(PIN);
  await pagina.getByRole("button", { name: "Abrir" }).click();
  await pagina.getByRole("heading", { name: "Mi sala" }).waitFor();
  const desborde = await pagina.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  comprobar(!desborde, `${nombre}: no debe haber desplazamiento horizontal`);

  // Alta: sale de la sala y aparece en egresados.
  await pagina.getByRole("link", { name: /Sala 3 cama 2/ }).click();
  await pagina.getByRole("button", { name: "Dar de alta" }).click();
  await pagina.waitForFunction(() => location.hash === "#/" && document.querySelectorAll(".tarjeta-paciente").length === 1).catch(() => undefined);
  comprobar((await pagina.locator(".tarjeta-paciente").count()) === 1, `${nombre}: el alta deja 1 paciente en la sala`);
  await pagina.goto(`${URL_APP}#/ajustes`);
  comprobar(await pagina.locator("#egresados").getByRole("link", { name: "Sala 3 cama 2" }).isVisible(), `${nombre}: el alta aparece en egresados`);
  comprobar(await pagina.locator("#egresados").getByText(/se borra el/).isVisible(), `${nombre}: egresados muestra cuándo se borra`);
  comprobar(await pagina.getByLabel("Días que se conservan los egresados").inputValue() === "5", `${nombre}: el plazo de borrado parte en 5 días`);
  await pagina.screenshot({ path: `${capturas}${nombre}-4-ajustes.png`, fullPage: true });
  await accesible(pagina, nombre, "4-ajustes");

  // Traspaso: entregar a Cama 12 y recibirlo como si fuera otro integrante.
  await pagina.goto(`${URL_APP}#/`);
  await pagina.getByRole("link", { name: /Cama 12/ }).click();
  await pagina.locator(".ficha").getByRole("button", { name: "Entregar a otro integrante" }).click();
  const nota = await pagina.locator("dialog textarea[name=resumen]").inputValue();
  comprobar(nota.includes("Pancreatitis aguda biliar") && nota.includes("Interconsulta a Cirugía Digestiva"), `${nombre}: el borrador de la nota sale de lo registrado`);
  await pagina.locator("dialog textarea[name=resumen]").fill(`${nota}dolor y diuresis.`);
  const [descarga] = await Promise.all([pagina.waitForEvent("download"), pagina.getByRole("button", { name: "Preparar traspaso" }).click()]);
  const codigo = (await pagina.locator(".codigo-traspaso").textContent())?.trim();
  const ruta = `${capturas}${nombre}-traspaso.ronda-traspaso`;
  await descarga.saveAs(ruta);
  comprobar(!readFileSync(ruta, "utf8").includes("Pancreatitis"), `${nombre}: el archivo de traspaso va cifrado`);
  await pagina.getByRole("button", { name: "Listo" }).click();
  await pagina.getByText("Sin pacientes activos.").waitFor();
  await pagina.goto(`${URL_APP}#/ajustes`);
  await pagina.getByRole("button", { name: "Recibir traspaso" }).click();
  await pagina.getByLabel("Archivo de traspaso").setInputFiles(ruta);
  await pagina.getByLabel("Código").fill(codigo ?? "");
  await pagina.locator("dialog").getByRole("button", { name: "Recibir" }).click();
  await pagina.getByRole("heading", { name: "Cama 12", level: 1 }).waitFor();
  comprobar(await pagina.locator(".nota-traspaso[open]").getByText("dolor y diuresis.").isVisible(), `${nombre}: la nota recibida se ve arriba`);
  comprobar(await pagina.locator(".ficha .problema", { hasText: "Pancreatitis aguda biliar" }).isVisible(), `${nombre}: el paciente llega con sus problemas`);
  await pagina.screenshot({ path: `${capturas}${nombre}-5-recibido.png`, fullPage: true });
  await accesible(pagina, nombre, "5-recibido");
  const desborde2 = await pagina.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  comprobar(!desborde2, `${nombre}: la ficha completa no desborda`);

  comprobar(errores.length === 0, `${nombre}: errores de consola: ${errores.join(" | ")}`);
  await contexto.close();
}

const navegador = await chromium.launch();
try {
  await recorrido(navegador, "computador", { width: 1440, height: 1000 });
  await recorrido(navegador, "telefono", { width: 390, height: 844 });
} finally {
  await navegador.close();
  if (servidor) process.kill(-servidor.pid, "SIGTERM");
}

if (barreras.size) {
  console.error("Barreras de accesibilidad:");
  for (const [regla, donde] of barreras) console.error(`- ${regla}\n    ${donde.join("\n    ")}`);
}

if (fallas.length) {
  console.error(`Recorrido: ${fallas.length} de ${pasos} comprobaciones fallaron:\n- ${fallas.join("\n- ")}`);
  process.exit(1);
}
console.log(`Recorrido: ${pasos} comprobaciones aprobadas en computador y teléfono.`);
process.exit(0);
