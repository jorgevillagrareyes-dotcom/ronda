// Comparación visual automática de cada pantalla contra su referencia.
//
// Hasta ahora las capturas las miraba una persona. Eso no escala y depende de que alguien
// mire: un cambio de CSS puede desplazar la cabecera del paciente y nadie se entera hasta
// que lo ve en producción. Aquí cada pantalla se compara píxel a píxel con su referencia
// guardada, en escritorio y en teléfono.
//
//   node tests/browser/visual-regression.cjs            compara
//   RONDA_VISUAL_UPDATE=1 node ...                      acepta el cambio como nueva referencia
//
// Aceptar una referencia es una decisión, no un trámite: se hace cuando el cambio visual
// es el que se quería. Por eso hay que pedirlo con una variable, y nunca ocurre solo.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const { PNG } = require('./png-compare.cjs');

const base = process.env.WARDOS_TEST_URL;
const episode = process.env.RONDA_VISUAL_EPISODE;
const referencias = path.resolve('tests/browser/referencias');
const salida = path.resolve('test-results/visual');
if (!base || !/^http:\/\/127\.0\.0\.1:\d+$/.test(base)) throw new Error('Use scripts/visual_regression.py.');
if (!episode) throw new Error('Falta RONDA_VISUAL_EPISODE.');

const actualizar = process.env.RONDA_VISUAL_UPDATE === '1';
// Umbral por pantalla: el antialiasing del texto cambia unos pocos píxeles entre
// ejecuciones incluso sin tocar nada. Medio por mil es holgado para eso y estrecho para
// cualquier desplazamiento real de un elemento.
const TOLERANCIA = 0.0005;

fs.mkdirSync(referencias, { recursive: true });
fs.mkdirSync(salida, { recursive: true });

(async () => {
  const channel = process.env.WARDOS_TEST_CHANNEL !== undefined ? (process.env.WARDOS_TEST_CHANNEL || undefined) : 'msedge';
  const browser = await chromium.launch({ channel, headless: true });
  const diferencias = [];
  const aceptadas = [];
  try {
    for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
      const suffix = String(viewport.width);
      const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
      await context.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
      const page = await context.newPage();
      page.setDefaultTimeout(15000);

      const comparar = async (nombre) => {
        const archivo = `${nombre}-${suffix}.png`;
        const actual = await page.screenshot({ fullPage: false });
        const rutaReferencia = path.join(referencias, archivo);
        if (actualizar || !fs.existsSync(rutaReferencia)) {
          fs.writeFileSync(rutaReferencia, actual);
          aceptadas.push(archivo);
          return;
        }
        const esperado = fs.readFileSync(rutaReferencia);
        const resultado = PNG.comparar(esperado, actual);
        if (resultado.proporcion > TOLERANCIA) {
          fs.writeFileSync(path.join(salida, `actual-${archivo}`), actual);
          diferencias.push(`${archivo}: ${(resultado.proporcion * 100).toFixed(3)} % de píxeles distintos`);
        }
      };

      await page.goto(base, { waitUntil: 'networkidle' });
      await page.locator('#app-shell').waitFor();
      await page.waitForTimeout(300);
      await comparar('censo');

      await page.locator(`[data-open-episode="${episode}"]`).click();
      await page.waitForTimeout(400);
      await comparar('ficha');

      await page.locator('[data-open-workspace="visit"]:visible').first().click();
      await page.waitForTimeout(400);
      await comparar('visita');

      await page.locator('[data-close-dialog="patient-dialog"]:visible').first().click();
      await page.locator('[data-view="algorithms"]:visible').first().click();
      await page.waitForTimeout(300);
      await comparar('algoritmos');

      await context.close();
    }
    if (aceptadas.length) console.log(`Referencias guardadas: ${aceptadas.join(', ')}`);
    if (diferencias.length) {
      console.error('Diferencias visuales:\n  ' + diferencias.join('\n  '));
      console.error(`\nLas capturas actuales están en ${salida}.`);
      console.error('Si el cambio es el que querías: RONDA_VISUAL_UPDATE=1 y vuelve a ejecutar.');
      process.exitCode = 1;
      return;
    }
    console.log('PASS comparación visual: ninguna pantalla cambió sin querer.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
