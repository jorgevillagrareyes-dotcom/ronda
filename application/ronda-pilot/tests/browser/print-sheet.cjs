const { chromium } = require('playwright');
const path = require('path');
const base = process.env.WARDOS_TEST_URL;
const episode = process.env.RONDA_PRINT_EPISODE;
const out = process.env.RONDA_PRINT_OUT;
if (!base || !/^http:\/\/127\.0\.0\.1:\d+$/.test(base)) throw new Error('Use scripts/print_preview.py.');
if (!episode || !out) throw new Error('Faltan RONDA_PRINT_EPISODE o RONDA_PRINT_OUT.');

(async () => {
  const channel = process.env.WARDOS_TEST_CHANNEL !== undefined
    ? (process.env.WARDOS_TEST_CHANNEL || undefined)
    : 'msedge';
  const executablePath = process.env.WARDOS_TEST_EXECUTABLE_PATH || undefined;
  const browser = await chromium.launch({ channel: executablePath ? undefined : channel, executablePath, headless: true });
  try {
    // 794 px es A4 a 96 ppp: la captura se mira al mismo ancho que sale impreso.
    const context = await browser.newContext({ viewport: { width: 900, height: 1200 } });
    await context.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    // La aplicación abre la sesión local al cargar la portada; la hoja se pide después.
    await page.goto(base, { waitUntil: 'networkidle' });
    const response = await page.goto(`${base}/api/episodes/${episode}/round-sheet`, { waitUntil: 'networkidle' });
    if (!await page.$('.patient-page')) {
      throw new Error(`La hoja no se abrió (HTTP ${response.status()}): ${(await page.content()).slice(0, 400)}`);
    }

    // La política declara style-src 'self'. Si la hoja vuelve a llevar estilo en línea, el
    // navegador lo bloquea en silencio y esto lo detecta antes que el papel.
    const applied = await page.evaluate(() => ({
      sheets: document.styleSheets.length,
      rules: document.styleSheets[0] ? document.styleSheets[0].cssRules.length : 0,
      pageWidth: document.querySelector('.patient-page').getBoundingClientRect().width,
      h1: parseFloat(getComputedStyle(document.querySelector('h1')).fontSize),
      labIsTable: !!document.querySelector('table.lab'),
      allergyBackground: getComputedStyle(document.querySelector('.allergy')).backgroundColor,
    }));
    if (applied.sheets < 1 || applied.rules < 10) throw new Error(`La hoja salió sin estilo: ${JSON.stringify(applied)}`);
    if (Math.round(applied.pageWidth) < 780) throw new Error(`El ancho de página no es A4: ${applied.pageWidth}`);

    await page.screenshot({ path: path.join(out, 'hoja-visita.png'), fullPage: true });
    // preferCSSPageSize deja mandar a @page: los márgenes de la hoja son parte del diseño,
    // no una opción del exportador.
    await page.pdf({ path: path.join(out, 'hoja-visita.pdf'), printBackground: true, preferCSSPageSize: true });
    if (errors.length) throw new Error(`Errores en la página: ${errors.join(' | ')}`);
    console.log(`PASS hoja impresa: ${applied.rules} reglas aplicadas, ${Math.round(applied.pageWidth)} px de ancho, titular ${applied.h1} px`);
    await context.close();
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
