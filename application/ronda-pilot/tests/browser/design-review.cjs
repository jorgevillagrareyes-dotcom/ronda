const { chromium } = require('playwright');
const path = require('path');
const base = process.env.WARDOS_TEST_URL;
const episode = process.env.RONDA_REVIEW_EPISODE;
const out = process.env.RONDA_REVIEW_OUT;
if (!base || !/^http:\/\/127\.0\.0\.1:\d+$/.test(base)) throw new Error('Use scripts/design_review.py.');
if (!episode || !out) throw new Error('Faltan RONDA_REVIEW_EPISODE o RONDA_REVIEW_OUT.');

(async () => {
  const channel = process.env.WARDOS_TEST_CHANNEL !== undefined
    ? (process.env.WARDOS_TEST_CHANNEL || undefined)
    : 'msedge';
  const executablePath = process.env.WARDOS_TEST_EXECUTABLE_PATH || undefined;
  const browser = await chromium.launch({ channel: executablePath ? undefined : channel, executablePath, headless: true });
  const guardadas = [];
  try {
    for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
      const suffix = String(viewport.width);
      const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
      await context.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
      const page = await context.newPage();
      page.setDefaultTimeout(15000);
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const shot = async (name, options = {}) => {
        const file = path.join(out, `${name}-${suffix}.png`);
        await page.screenshot({ path: file, ...options });
        guardadas.push(`${name}-${suffix}.png`);
      };
      const tab = async (name) => {
        const control = page.locator(`[data-open-workspace="${name}"]:visible`).first();
        await control.click();
        await page.waitForTimeout(150);
      };

      await page.goto(base, { waitUntil: 'networkidle' });
      await page.locator('#app-shell').waitFor();
      await shot('censo');

      await page.locator(`[data-open-episode="${episode}"]`).click();
      await page.waitForTimeout(250);
      await shot('ficha');

      await tab('evolve');
      await shot('laboratorio-arriba');
      // La sección de laboratorio vive plegada: se abre para poder mirarla.
      const labSummary = page.locator('details[data-patient-section] summary', { hasText: 'Laboratorio y curvas' }).first();
      await labSummary.scrollIntoViewIfNeeded();
      await labSummary.click();
      await page.waitForTimeout(250);
      await page.locator('.lab-workspace').scrollIntoViewIfNeeded().catch(() => {});
      await page.waitForTimeout(150);
      await shot('laboratorio');
      await page.evaluate(() => document.querySelector('.lab-entry-methods')?.scrollIntoView({ block: 'start' }));
      await page.waitForTimeout(150);
      await shot('laboratorio-ingreso');

      await tab('visit');
      await shot('visita');
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(150);
      await shot('visita-abajo');

      await tab('admission');
      await shot('ingreso');

      if (errors.length) throw new Error(`Errores en la página (${suffix}): ${errors.join(' | ')}`);
      await context.close();
    }
    console.log(`PASS revisión de diseño: ${guardadas.length} capturas · ${guardadas.join(', ')}`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
