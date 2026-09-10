const { chromium } = require('playwright');
const { expect } = require('playwright/test');
const base = process.env.WARDOS_TEST_URL;
if (!base || !/^http:\/\/127\.0\.0\.1:\d+$/.test(base)) throw new Error('Use the isolated browser launcher.');
(async () => {
  // Default: msedge (Windows). Set WARDOS_TEST_CHANNEL="" to force Playwright's
  // bundled Chromium (used for the Linux/cloud checks that cannot install Edge).
  // WARDOS_TEST_EXECUTABLE_PATH pins an exact local Chromium binary when the
  // installed browser revision does not match the pinned Playwright version.
  const channel = process.env.WARDOS_TEST_CHANNEL !== undefined
    ? (process.env.WARDOS_TEST_CHANNEL || undefined)
    : 'msedge';
  const executablePath = process.env.WARDOS_TEST_EXECUTABLE_PATH || undefined;
  const browser = await chromium.launch({ channel: executablePath ? undefined : channel, executablePath, headless: true });
  try {
    for (const width of [1440, 390]) {
      const context = await browser.newContext({ viewport: { width, height: 900 } });
      try {
        await context.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
        const page = await context.newPage();
        const errors = []; page.on('pageerror', error => errors.push(error.message));
        await page.goto(base);
        await expect(page.locator('#app-shell')).toBeVisible();
        await expect(page.locator('#login-screen')).not.toBeVisible();
        const first = await (await page.request.get(`${base}/api/session`)).json();
        expect(first.authenticated).toBe(true); expect(first.localPilotAccess).toBe(true);
        await context.clearCookies(); await page.reload();
        await expect(page.locator('#app-shell')).toBeVisible();
        const second = await (await page.request.get(`${base}/api/session`)).json();
        expect(second.user.id).toBe(first.user.id);
        expect(errors).toEqual([]);
        console.log(`PASS ${width}: acceso directo, sin formulario, misma identidad tras recarga sin cookie`);
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
