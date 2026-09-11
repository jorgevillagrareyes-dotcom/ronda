// Real UI actions; API reads only to assert that visible entries persisted correctly.
const { chromium } = require('playwright');
const { expect } = require('playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const base = process.env.WARDOS_TEST_URL;
if (!base || !/^http:\/\/127\.0\.0\.1:\d+$/.test(base)) throw new Error('Use scripts/browser_checks.py with a temporary server.');
const results = [];
const output = path.resolve('test-results/browser');
fs.mkdirSync(output, { recursive: true });

async function run() {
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
    for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
      const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
      const page = await context.newPage();
      page.setDefaultTimeout(10000);
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      // No external traffic, real patients, existing browser profiles or existing databases.
      await context.route('**/*', route => new URL(route.request().url()).origin === base
        ? route.continue() : route.abort());
      const suffix = String(viewport.width);
      const alias = `SIM-A-${suffix}`;
      let episodeId;
      const step = async (name, body) => {
        const began = Date.now();
        try { await body(); results.push({ viewport: suffix, name, status: 'PASS', ms: Date.now() - began }); console.log(`PASS ${suffix} ${name}`); }
        catch (e) { results.push({ viewport: suffix, name, status: 'FAIL', error: e.message }); throw e; }
      };
      const reveal = async locator => {
        for (const details of await locator.locator('xpath=ancestor::details').all()) {
          if (await details.getAttribute('open') === null) await details.locator(':scope > summary').click();
        }
      };
      const fill = async (selector, value) => { const target = page.locator(selector); await reveal(target); await target.fill(value); };
      const submit = async (form, responsePattern) => {
        const button = page.locator(`${form} button[type=submit]`).first(); await reveal(button);
        const original = await page.locator(form).elementHandle();
        const response = page.waitForResponse(r => r.request().method() !== 'GET' && new URL(r.url()).pathname.endsWith(responsePattern));
        await button.click(); const saved = await response; expect(saved.ok(), await saved.text()).toBeTruthy();
        if (form !== '#new-patient-form') await page.waitForFunction(el => !el.isConnected, original);
        else await expect(page.locator('#new-patient-dialog')).not.toBeVisible();
        await original.dispose();
        return saved.json();
      };
      const tab = name => page.locator(`[data-open-workspace="${name}"]`).click();
      const composition = async () => (await page.request.get(`${base}/api/episodes/${episodeId}/composition`)).json();
      try {
        await step('Acceso y paciente vacío', async () => {
          await page.goto(base);
          await page.locator('#login-email').fill('browser@example.test');
          await page.locator('#login-password').fill('clave-solo-simulacion');
          await page.locator('#login-form button[type=submit]').click();
          await expect(page.locator('#app-shell')).toBeVisible();
          await page.getByRole('button', { name: /Nuevo paciente/, exact: false }).first().click();
          await page.locator('#new-patient-form [name=displayAlias]').fill(alias);
          await page.locator('#new-patient-form [name=fictionalConfirmed]').check();
          const created = await submit('#new-patient-form', '/api/episodes'); episodeId = created.item.id;
          await expect(page.locator('#episode-edit-form [name=reasonForAdmission]')).toHaveValue('');
        });
        await step('Ingreso y prioridad', async () => {
          const pathway = page.locator('#episode-edit-form [name=carePathway]'); await reveal(pathway);
          await pathway.selectOption(viewport.width === 1440 ? 'URGENT' : 'ELECTIVE');
          await fill('#episode-edit-form [name=reasonForAdmission]', 'Dolor abdominal totalmente ficticio');
          await fill('#episode-edit-form [name=presentIllnessHistory]', 'Anamnesis sintética A sin otros hallazgos inferidos.');
          await submit('#episode-edit-form', `/api/episodes/${episodeId}`);
          await expect(page.locator('[data-open-workspace=evolve]')).toHaveAttribute('aria-selected', 'true');
          await page.locator('#patient-dialog-content [data-set-episode-priority=HIGH]').click();
          await expect(page.locator('#patient-dialog-content [data-set-episode-priority=HIGH]')).toHaveAttribute('aria-pressed', 'true');
        });
        await step('Evolución y SOAP', async () => {
          await submit('#encounter-create-form', '/encounters');
          await fill('[data-encounter-draft] [name=subjectiveText]', 'Subjetivo ficticio de la jornada.');
          const confirm = page.locator('[data-confirm-encounter]'); await reveal(confirm); await confirm.click();
          // Las secciones del paciente funcionan como acordeón: abrir una cierra las demás,
          // así que el borrador SOAP se revela abriendo su propia sección.
          const draft = page.locator('[data-evolution-draft]'); await reveal(draft);
          await expect(draft).toBeVisible();
          await expect.poll(async () => JSON.stringify((await composition()).evolutionDrafts)).toContain('Subjetivo ficticio');
        });
        await step('Laboratorio identificado, unidad y fecha automáticas', async () => {
          await tab('evolve');
          const exam = page.locator('#lab-individual-form [name=analyteId]'); await reveal(exam);
          let label = (await exam.locator('option').allTextContents()).find(x => /Bilirrubina directa/i.test(x));
          if (!label) {
            await fill('#analyte-create-form [name=name]', 'Bilirrubina directa');
            await fill('#analyte-create-form [name=defaultUnit]', 'mg/dL');
            await submit('#analyte-create-form', '/api/analytes');
            await expect(exam.locator('option', { hasText: 'Bilirrubina directa' })).toHaveCount(1);
            label = 'Bilirrubina directa';
          }
          await fill('#lab-individual-form [name=examSearch]', 'bilirrubina directa');
          await expect(exam).toHaveValue('');
          await expect(exam.locator('option')).toHaveCount(2);
          await exam.selectOption({ label });
          await fill('#lab-individual-form [name=value]', '1.4');
          const saved = await submit('#lab-individual-form', '/lab-results');
          expect(saved.item.analyte_name).toMatch(/Bilirrubina directa/i);
          expect(saved.item.unit).toBe('mg/dL');
          expect(saved.item.sample_datetime).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        });
        await step('Imagen con hallazgo en visita', async () => {
          await fill('#imaging-create-form [name=studyType]', 'Ecografía sintética');
          await fill('#imaging-create-form [name=resultText]', 'Hallazgo ficticio explícito para verificar conservación.');
          await page.locator('#imaging-create-form [name=workflowStatus]').selectOption('RESULT_AVAILABLE');
          await submit('#imaging-create-form', '/imaging');
          await expect.poll(async () => JSON.stringify((await composition()).imaging)).toContain('Hallazgo ficticio');
        });
        await step('Edición humana del SOAP protegida', async () => {
          for (const key of ['S', 'O', 'A', 'P']) await fill(`[data-evolution-draft] [name=soap__${key}]`, `${key}: revisión humana ficticia ${suffix}.`);
          const id = await page.locator('[data-evolution-draft]').getAttribute('data-evolution-draft');
          await submit('[data-evolution-draft]', `/api/evolutions/${id}`);
          expect((await composition()).evolutionDrafts[0].content.sections.O.editedText).toBe(`O: revisión humana ficticia ${suffix}.`);
        });
        await step('Dispositivo y curso antimicrobiano explícitos', async () => {
          await fill('#device-create-form [name=customLabel]', 'Dispositivo sintético de seguimiento');
          await submit('#device-create-form', '/devices');
          await fill('#course-create-form [name=agentName]', 'Antimicrobiano ficticio');
          await fill('#course-create-form [name=startedAt]', '2026-09-08T09:00');
          await submit('#course-create-form', '/antimicrobials');
          expect((await composition()).antimicrobialCourses.length).toBe(1);
        });
        await step('Tratamiento condicional', async () => {
          await tab('evolve');
          await fill('#hospital-treatment-create-form [name=name]', 'Terapia sintética de prueba');
          await page.locator('#hospital-treatment-create-form [name=treatmentKind]').selectOption('MEDICATION');
          await page.locator('#hospital-treatment-create-form [name=categoryCode]').selectOption('ANALGESIA');
          await fill('#hospital-treatment-create-form [name=dose]', 'dosis sintética 1');
          await page.locator('#hospital-treatment-create-form [name=isConditional]').check();
          await fill('#hospital-treatment-create-form [name=conditionText]', 'Solo según condición ficticia consignada');
          await submit('#hospital-treatment-create-form', '/hospital-treatments');
          await expect.poll(async () => (await composition()).hospitalTreatments.length).toBe(1);
        });
        await step('Duplicado: edición posterior y doble clic', async () => {
          await fill('#hospital-treatment-create-form [name=name]', 'Terapia sintética de prueba');
          await page.locator('#hospital-treatment-create-form [name=treatmentKind]').selectOption('MEDICATION');
          await fill('#hospital-treatment-create-form [name=dose]', 'dosis anterior ficticia');
          await page.locator('#hospital-treatment-create-form button[type=submit]').click();
          const acknowledge = page.locator('#hospital-treatment-create-form [data-duplicate-warning] button');
          await expect(acknowledge).toBeVisible();
          await fill('#hospital-treatment-create-form [name=dose]', 'dosis corregida ficticia');
          await acknowledge.dblclick();
          await expect.poll(async () => (await composition()).hospitalTreatments.length).toBe(2);
          expect((await composition()).hospitalTreatments.some(x => x.dose === 'dosis corregida ficticia')).toBeTruthy();
          await expect(page.locator('#hospital-treatment-create-form [name=name]')).toHaveValue('');
        });
        await step('Borradores de tratamiento y conciliación conservados al priorizar', async () => {
          await fill('#hospital-treatment-create-form [name=name]', 'NO GUARDADO sintético');
          await fill('#medication-reconciliation-create-form [name=medicationName]', 'Habitual ficticio');
          await page.locator('#patient-dialog-content [data-set-episode-priority=LOW]').click();
          await expect(page.locator('#patient-dialog-content [data-set-episode-priority=LOW]')).toHaveAttribute('aria-pressed', 'true');
          await expect(page.locator('#hospital-treatment-create-form [name=name]')).toHaveValue('NO GUARDADO sintético');
          await expect(page.locator('#medication-reconciliation-create-form [name=medicationName]')).toHaveValue('Habitual ficticio');
          await submit('#medication-reconciliation-create-form', '/medication-reconciliations');
          await expect.poll(async () => (await composition()).medicationReconciliations.length).toBe(1);
        });
        await step('Error de red conserva campos y permite reintentar', async () => {
          const endpoint = `${base}/api/episodes/${episodeId}/hospital-treatments`;
          await fill('#hospital-treatment-create-form [name=name]', 'Tratamiento ficticio con reintento');
          await page.locator('#hospital-treatment-create-form [name=treatmentKind]').selectOption('MEDICATION');
          await context.route(endpoint, route => route.abort('connectionfailed'));
          await page.locator('#hospital-treatment-create-form button[type=submit]').click();
          await expect(page.locator('#hospital-treatment-create-form .form-error')).toBeVisible();
          await expect(page.locator('#hospital-treatment-create-form [name=name]')).toHaveValue('Tratamiento ficticio con reintento');
          await context.unroute(endpoint);
          await submit('#hospital-treatment-create-form', '/hospital-treatments');
          expect((await composition()).hospitalTreatments.length).toBe(3);
        });
        await step('Borrador de gestión sobrevive a un guardado de otra sección', async () => {
          // Antes solo se protegían tres formularios de tratamiento: plan y pendientes
          // se perdían al refrescar la ficha desde cualquier otra sección.
          await fill('#plan-create-form [name=text]', 'Plan sintético aún no guardado');
          await fill('#task-create-form [name=title]', 'Pendiente sintético aún no guardado');
          await page.locator('#patient-dialog-content [data-set-episode-priority=MEDIUM]').click();
          await expect(page.locator('#patient-dialog-content [data-set-episode-priority=MEDIUM]')).toHaveAttribute('aria-pressed', 'true');
          await expect(page.locator('#plan-create-form [name=text]')).toHaveValue('Plan sintético aún no guardado');
          await expect(page.locator('#task-create-form [name=title]')).toHaveValue('Pendiente sintético aún no guardado');
          // El acordeón dejó cerrada la sección del plan al escribir en la de pendientes;
          // el borrador sigue ahí, y al abrirla se anuncia como recuperado.
          const status = page.locator('#plan-create-form .draft-recovery-status'); await reveal(status);
          await expect(status).toBeVisible();
        });
        await step('Plan y pendiente visibles en visita', async () => {
          await fill('#plan-create-form [name=text]', 'Plan profesional ficticio: reevaluar según hallazgos registrados.');
          await submit('#plan-create-form', '/plans');
          await fill('#task-create-form [name=title]', 'Revisar resultado sintético pendiente');
          await submit('#task-create-form', '/tasks');
          await tab('visit');
          await expect(page.locator('#visit-summary')).toContainText('Revisar resultado sintético pendiente');
          await expect(page.locator('#visit-summary')).toContainText('dosis corregida ficticia');
          await expect(page.locator('#visit-summary')).toContainText('Hallazgo ficticio explícito');
        });
        await step('Suspensión y reanudación sin pérdida de historia', async () => {
          await tab('evolve');
          const target = (await composition()).hospitalTreatments.find(x => x.is_conditional);
          const suspensionForm = `[data-treatment-suspend="${target.id}"]`;
          await fill(`${suspensionForm} [name=reason]`, 'Motivo de suspensión completamente ficticio');
          await submit(suspensionForm, '/suspend');
          await expect.poll(async () => (await composition()).hospitalTreatments.find(x => x.id === target.id).effective_status).toBe('TEMPORARILY_PAUSED');
          await submit(`[data-treatment-resume="${target.id}"]`, '/resume');
          await expect.poll(async () => (await composition()).hospitalTreatments.find(x => x.id === target.id).effective_status).toBe('ACTIVE');
          const history = await (await page.request.get(`${base}/api/hospital-treatments/${target.id}/history`)).json();
          expect(history.suspensionRevisions.length).toBe(2);
        });
        await step('Perioperatorio mínimo sin preparación inventada', async () => {
          await tab('perioperative');
          await fill('#perioperative-create-form [name=plannedProcedure]', 'Procedimiento sintético de prueba');
          await submit('#perioperative-create-form', '/perioperative');
          await expect(page.locator('.perioperative-card')).toContainText('Procedimiento sintético de prueba');
          await tab('visit');
          await expect(page.locator('#visit-summary')).toContainText('Procedimiento sintético de prueba');
        });
        await step('Procedimientos encabeza con lo realizado y deja la preparación en segundo plano', async () => {
          await tab('perioperative');
          await expect(page.locator('[data-open-workspace=perioperative]')).toHaveText('Procedimientos');
          await fill('.perioperative-form [name=actualProcedure]', 'Colecistectomía sintética');
          await fill('.perioperative-form [name=operativeFindings]', 'Hallazgo operatorio ficticio registrado por el profesional.');
          await fill('.perioperative-form [name=intraoperativeEvents]', 'Sin eventos intraoperatorios informados.');
          const recordId = await page.locator('.perioperative-form').getAttribute('data-perioperative-update');
          await submit('.perioperative-form', `/perioperative/${recordId}`);
          const card = page.locator('.perioperative-card').first();
          // El procedimiento realizado encabeza la tarjeta en una línea, no en una rejilla.
          await expect(card.locator('header')).toContainText('Colecistectomía sintética');
          await expect(card.locator('.procedure-narrative')).toContainText('Hallazgo operatorio ficticio registrado por el profesional.');
          // La preparación preoperatoria se conserva, pero cerrada por omisión.
          await expect(card.locator('.procedure-secondary')).not.toHaveAttribute('open', '');
          const preparation = page.locator('.perioperative-form .clinical-form-group').filter({ hasText: 'Preparación preoperatoria' }).first();
          await expect(preparation).not.toHaveAttribute('open', '');
          await expect(preparation.locator('[name=consentStatus]')).toHaveCount(1);
        });
        await step('Cerrar pendiente y conservar historial', async () => {
          await tab('evolve');
          const closeForm = page.locator('[data-task-close]');
          const id = await closeForm.getAttribute('data-task-close');
          await submit(`[data-task-close="${id}"]`, '/transitions');
          const history = await (await page.request.get(`${base}/api/tasks/${id}/history`)).json();
          expect(JSON.stringify(history)).toContain('COMPLETED');
          await expect(page.locator('[data-task-close]')).toHaveCount(0);
        });
        await step('Recarga, persistencia y ausencia de errores', async () => {
          await page.reload();
          await page.locator(`[data-open-episode="${episodeId}"]`).click();
          await tab('visit');
          await expect(page.locator('#visit-summary')).toContainText('Plan profesional ficticio');
          expect((await composition()).evolutionDrafts[0].content.sections.O.editedText).toBe(`O: revisión humana ficticia ${suffix}.`);
          expect(errors).toEqual([]);
          expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBeTruthy();
          if (viewport.width < 720) {
            // En teléfono la ficha ocupa la pantalla menos la barra inferior, que queda
            // visible y encima: con `showModal()` la barra quedaba inerte y tocar
            // «Pendientes» no hacía nada, como si la aplicación se hubiera colgado.
            const ficha = await page.locator('#patient-dialog').boundingBox();
            const barra = await page.locator('.mobile-nav').boundingBox();
            expect(Math.abs(ficha.y)).toBeLessThanOrEqual(1);
            expect(Math.abs(ficha.y + ficha.height - barra.y)).toBeLessThanOrEqual(1);
            expect(Math.abs(barra.y + barra.height - viewport.height)).toBeLessThanOrEqual(1);
            // Y responde: pedir otra vista con la ficha abierta cierra la ficha y navega.
            await page.locator('[data-view="tasks"]:visible').first().click();
            await expect(page.locator('#tasks-view')).toBeVisible();
            await expect(page.locator('#patient-dialog')).not.toBeVisible();
            await page.locator('[data-view="census"]:visible').first().click();
            await page.locator(`[data-open-episode="${episodeId}"]`).click();
            await tab('visit');
          }
          await page.screenshot({ path: path.join(output, `visit-${suffix}.png`), fullPage: false });
        });
        await step('Sesión ausente vuelve al acceso y permite recuperar el caso', async () => {
          await context.clearCookies();
          await page.locator('#patient-dialog-content [data-set-episode-priority=MEDIUM]').click();
          await expect(page.locator('#login-screen')).toBeVisible();
          await page.locator('#login-email').fill('browser@example.test');
          await page.locator('#login-password').fill('clave-solo-simulacion');
          await page.locator('#login-form button[type=submit]').click();
          await page.locator(`[data-open-episode="${episodeId}"]`).click();
          await tab('visit');
          await expect(page.locator('#visit-summary')).toContainText('Plan profesional ficticio');
        });
        await step('Segundo paciente sin herencia cruzada', async () => {
          const close = page.locator('#patient-dialog .icon-button[data-close-dialog="patient-dialog"]');
          if (await close.isVisible()) await close.click();
          await page.getByRole('button', { name: /Nuevo paciente/, exact: false }).first().click();
          await page.locator('#new-patient-form [name=displayAlias]').fill(`SIM-B-${suffix}`);
          await page.locator('#new-patient-form [name=fictionalConfirmed]').check();
          const second = await submit('#new-patient-form', '/api/episodes');
          episodeId = second.item.id;
          await expect(page.locator('#episode-edit-form [name=reasonForAdmission]')).toHaveValue('');
          await tab('evolve');
          await expect(page.locator('#hospital-treatment-create-form [name=name]')).toHaveValue('');
          await expect(page.locator('.treatment-card--refined')).toHaveCount(0);
          await expect(page.locator('[data-evolution-draft]')).toHaveCount(0);
        });
        await require('./lab-management.cjs')({ page, base, episodeId, viewport, step, fill, reveal, submit, tab });
      } catch (error) {
        await page.screenshot({ path: path.join(output, `failure-${suffix}.png`), fullPage: true });
        fs.writeFileSync(path.join(output, `failure-${suffix}.html`), await page.content());
        console.error(error); process.exitCode = 1;
      } finally { await context.close(); }
    }
  } finally {
    await browser.close();
    fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify({ generatedAt: new Date().toISOString(), results }, null, 2));
  }
}
run().catch(e => { console.error(e); process.exitCode = 1; });
