// Recorrido clínico completo, hecho como lo haría Jorge: todo por la interfaz, sobre una
// base vacía, sin sembrar nada por detrás. Mide cuántas interacciones cuesta cada etapa y
// deja una captura de cada una, para poder juzgar el flujo de trabajo con evidencia.
//
// No es una prueba de aceptación: no afirma que el flujo sea bueno. Recoge lo que cuesta.
const { chromium } = require('playwright');
const { expect } = require('playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const base = process.env.WARDOS_TEST_URL;
const out = process.env.RONDA_WALKTHROUGH_OUT;
if (!base || !/^http:\/\/127\.0\.0\.1:\d+$/.test(base)) throw new Error('Use scripts/clinical_walkthrough.py.');
if (!out) throw new Error('Falta RONDA_WALKTHROUGH_OUT.');
fs.mkdirSync(out, { recursive: true });

const etapas = [];

(async () => {
  const channel = process.env.WARDOS_TEST_CHANNEL !== undefined ? (process.env.WARDOS_TEST_CHANNEL || undefined) : 'msedge';
  const browser = await chromium.launch({ channel, headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
    await context.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    const errores = [];
    page.on('pageerror', e => errores.push(`pageerror: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error') errores.push(`console: ${m.text()}`); });

    let interacciones = 0;
    const contar = () => { interacciones += 1; };
    const reveal = async locator => {
      for (const details of await locator.locator('xpath=ancestor::details').all()) {
        if (await details.getAttribute('open') === null) { await details.locator(':scope > summary').click(); contar(); }
      }
    };
    const fill = async (selector, value) => { const t = page.locator(selector); await reveal(t); await t.fill(value); contar(); };
    const click = async (selector) => { const t = page.locator(selector).first(); await reveal(t); await t.click(); contar(); };
    const submit = async (form, pattern) => {
      const button = page.locator(`${form} button[type=submit]`).first(); await reveal(button);
      const response = page.waitForResponse(r => r.request().method() !== 'GET' && new URL(r.url()).pathname.endsWith(pattern));
      await button.click(); contar();
      const saved = await response;
      expect(saved.ok(), await saved.text()).toBeTruthy();
      return saved.json();
    };
    const tab = async (name) => { await page.locator(`[data-open-workspace="${name}"]:visible`).first().click(); contar(); await page.waitForTimeout(150); };

    const etapa = async (nombre, cuerpo) => {
      const antes = interacciones;
      const inicio = Date.now();
      await cuerpo();
      await page.waitForTimeout(200);
      const archivo = `${etapas.length + 1}-${nombre.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
      await page.screenshot({ path: path.join(out, archivo), fullPage: false });
      etapas.push({ etapa: nombre, interacciones: interacciones - antes, segundos: Math.round((Date.now() - inicio) / 100) / 10, captura: archivo });
      console.log(`OK ${nombre} · ${interacciones - antes} interacciones · ${Math.round((Date.now() - inicio) / 100) / 10}s`);
    };

    let episodeId;

    await etapa('Abrir la aplicación', async () => {
      await page.goto(base, { waitUntil: 'networkidle' });
      await expect(page.locator('#app-shell')).toBeVisible();
    });

    await etapa('Ingresar un paciente nuevo', async () => {
      await click('#new-patient-top');
      await fill('#new-patient-form [name=displayAlias]', 'SIM-CIR-01');
      await fill('#new-patient-form [name=ageYears]', '64');
      await page.locator('#new-patient-form [name=carePathway]').selectOption('URGENT'); contar();
      await fill('#new-patient-form [name=admissionDate]', '2026-09-08');
      await fill('#new-patient-form [name=location]', 'Cirugía 412');
      await fill('#new-patient-form [name=reasonForAdmission]', 'Colecistitis aguda litiásica');
      await page.locator('#new-patient-form [name=fictionalConfirmed]').check(); contar();
      const creado = await submit('#new-patient-form', '/api/episodes');
      episodeId = creado.item.id;
    });

    await etapa('Completar el ingreso clínico', async () => {
      // Crear un paciente abre su ficha en Ingreso clínico: no hay que volver a buscarlo.
      const abierta = await page.locator('#patient-dialog[open]')
        .waitFor({ timeout: 4000 }).then(() => true).catch(() => false);
      if (!abierta) { await page.locator(`[data-open-episode="${episodeId}"]`).click(); contar(); }
      await tab('admission');
      await fill('#episode-edit-form [name=presentIllnessHistory]', 'Dolor en hipocondrio derecho de 24 horas, fiebre y vómitos. Consulta en urgencias.');
      await fill('#episode-edit-form [name=medicalHistory]', 'Hipertensión arterial en tratamiento.');
      await fill('#episode-edit-form [name=regularMedications]', 'Losartán 50 mg cada 24 h.');
      // Las alergias se declaran con un control de tres estados: el campo de texto solo
      // aparece al elegir «alergia conocida». Aquí el paciente las niega.
      await click('#episode-edit-form [name=allergiesStatus][value=NONE]');
      await fill('#episode-edit-form [name=admissionTemperatureC]', '38.2');
      await fill('#episode-edit-form [name=admissionHeartRateBpm]', '98');
      await fill('#episode-edit-form [name=admissionPhysicalExam]', 'Abdomen sensible en hipocondrio derecho, Murphy positivo, sin irritación peritoneal.');
      await fill('#episode-edit-form [name=attendingName]', 'Dr. Tratante Ficticio');
      await submit('#episode-edit-form', `/api/episodes/${episodeId}`);
    });

    await etapa('Registrar el problema principal', async () => {
      await tab('evolve');
      await fill('#problem-create-form [name=title]', 'Colecistitis aguda litiásica');
      await submit('#problem-create-form', '/problems');
    });

    await etapa('Dictar las indicaciones del día', async () => {
      const secciones = [
        ['REST', 'Reposo relativo'],
        ['DIET', 'Régimen cero'],
        ['FLUIDS', 'Suero fisiológico 1.000 mL cada 8 h'],
        ['ANTIBIOTICS', 'Ceftriaxona 1 g EV cada 24 h más metronidazol 500 mg EV cada 8 h · día 1'],
        ['ANALGESIA', 'Ketoprofeno 100 mg EV cada 8 h'],
        ['THROMBOPROPHYLAXIS', 'Enoxaparina 40 mg subcutánea cada 24 h'],
        ['MONITORING', 'Signos vitales cada 6 h'],
        ['OTHER', 'Preparar pabellón. Ayuno desde ahora.'],
      ];
      for (const [codigo, texto] of secciones) {
        const campo = page.locator(`[data-indication-section="${codigo}"]`);
        await reveal(campo);
        await campo.fill(texto); contar();
        const guardado = page.waitForResponse(r => r.request().method() === 'PUT' && r.url().includes('/indications'));
        await campo.blur();
        expect((await guardado).ok()).toBeTruthy();
      }
    });

    await etapa('Registrar laboratorio de ingreso', async () => {
      const examenes = [['Leucocitos', '16.4'], ['Proteína C reactiva', '182'], ['Bilirrubina total', '1.9']];
      for (const [nombre, valor] of examenes) {
        const buscador = page.locator('#lab-individual-form [name=analyteSearch], #lab-individual-form input[placeholder*="nombre"]').first();
        await reveal(buscador);
        await buscador.fill(nombre); contar();
        await page.waitForTimeout(120);
        const select = page.locator('#lab-individual-form [name=analyteId]');
        const opciones = await select.locator('option').allTextContents();
        const encontrada = opciones.find(x => x.toLowerCase().includes(nombre.toLowerCase().slice(0, 8)));
        if (encontrada) { await select.selectOption({ label: encontrada }); contar(); }
        await fill('#lab-individual-form [name=value]', valor);
        await submit('#lab-individual-form', '/lab-results');
      }
    });

    await etapa('Evolucionar y confirmar el encuentro', async () => {
      await submit('#encounter-create-form', '/encounters');
      await fill('[data-encounter-draft] [name=subjectiveText]', 'Refiere dolor en descenso tras analgesia. Tolera ayuno.');
      const confirmar = page.locator('[data-confirm-encounter]'); await reveal(confirmar); await confirmar.click(); contar();
      await page.waitForTimeout(400);
    });

    await etapa('Dejar un pendiente y el plan', async () => {
      await fill('#plan-create-form [name=text]', 'Completar antimicrobiano y coordinar colecistectomía en esta hospitalización.');
      await submit('#plan-create-form', '/plans');
      await fill('#task-create-form [name=title]', 'Confirmar hora de pabellón con cirugía');
      await submit('#task-create-form', '/tasks');
    });

    await etapa('Leer el Modo visita', async () => {
      await tab('visit');
      await expect(page.locator('#visit-summary')).toContainText('Colecistitis aguda litiásica');
      await expect(page.locator('#visit-summary')).toContainText('Ceftriaxona');
    });

    await etapa('Volver a la sala y revisar pendientes', async () => {
      await page.locator('[data-close-dialog="patient-dialog"]:visible').first().click(); contar();
      await page.locator('[data-view="tasks"]:visible').first().click(); contar();
      await expect(page.locator('.task-group__header')).toContainText('SIM-CIR-01');
    });

    const resumen = { etapas, interaccionesTotales: interacciones, erroresDeConsola: errores };
    fs.writeFileSync(path.join(out, 'recorrido.json'), JSON.stringify(resumen, null, 2), 'utf-8');
    if (errores.length) throw new Error(`Errores de consola durante el recorrido: ${errores.join(' | ')}`);
    console.log(`PASS recorrido clínico completo · ${interacciones} interacciones en ${etapas.length} etapas`);
    await context.close();
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
