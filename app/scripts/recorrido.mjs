// Recorrido real en navegador (Chromium) sobre la versión compilada, en computador y
// teléfono. Falla ante cualquier error de consola. Guarda capturas en test-results/.
//
//   npm run build && node scripts/recorrido.mjs
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const PUERTO = 4319;
// RONDA_URL permite recorrer la versión publicada en vez de la local.
const URL_APP = process.env.RONDA_URL ?? `http://localhost:${PUERTO}/`;
const PIN = "482915";
const capturas = new URL("../test-results/", import.meta.url).pathname;
mkdirSync(capturas, { recursive: true });

const servidor = process.env.RONDA_URL ? null : spawn("npx", ["vite", "preview", "--port", String(PUERTO), "--strictPort"], { cwd: new URL("..", import.meta.url).pathname, stdio: "pipe" });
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
  await pagina.getByRole("button", { name: "Crear mi sala" }).click();
  await pagina.getByRole("heading", { name: "Mi sala" }).waitFor();
  comprobar(await pagina.getByText("Sin pacientes activos.").isVisible(), `${nombre}: la sala nueva debe estar vacía`);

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
  await pagina.screenshot({ path: `${capturas}${nombre}-4-ajustes.png`, fullPage: true });

  comprobar(errores.length === 0, `${nombre}: errores de consola: ${errores.join(" | ")}`);
  await contexto.close();
}

const navegador = await chromium.launch();
try {
  await recorrido(navegador, "computador", { width: 1440, height: 1000 });
  await recorrido(navegador, "telefono", { width: 390, height: 844 });
} finally {
  await navegador.close();
  servidor?.kill();
}

if (fallas.length) {
  console.error(`Recorrido: ${fallas.length} de ${pasos} comprobaciones fallaron:\n- ${fallas.join("\n- ")}`);
  process.exit(1);
}
console.log(`Recorrido: ${pasos} comprobaciones aprobadas en computador y teléfono.`);
