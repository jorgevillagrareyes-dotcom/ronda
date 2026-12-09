// Genera los íconos PNG desde iconos/icono.svg (iPhone no acepta SVG como ícono de app).
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const svg = readFileSync(new URL("../public/iconos/icono.svg", import.meta.url), "utf8");
const navegador = await chromium.launch();
const pagina = await navegador.newPage();
for (const lado of [180, 192, 512]) {
  await pagina.setViewportSize({ width: lado, height: lado });
  // El ícono de iPhone no debe tener transparencia: se dibuja sobre el color de fondo, sin esquinas.
  const lleno = svg.replace('rx="40"', 'rx="0"');
  await pagina.setContent(`<style>html,body{margin:0}svg{display:block;width:${lado}px;height:${lado}px}</style>${lleno}`);
  await pagina.screenshot({ path: new URL(`../public/iconos/icono-${lado}.png`, import.meta.url).pathname, omitBackground: false });
}
await navegador.close();
console.log("íconos listos");
