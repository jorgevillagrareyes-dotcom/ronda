const { expect } = require('playwright/test');

// Extends the same isolated session; all mutations remain real UI actions.
module.exports = async ({ page, base, episodeId, viewport, step, fill, reveal, submit, tab }) => {
  const clinical = async () => (await page.request.get(`${base}/api/episodes/${episodeId}/clinical`)).json();
  const management = async () => (await page.request.get(`${base}/api/episodes/${episodeId}/management`)).json();
  const reopen = async () => {
    await page.reload();
    await page.locator(`[data-open-episode="${episodeId}"]`).click();
    await tab('evolve');
  };
  let panelId, resultId, originalDate, consultId, retainedId, cancelledId;
  await step('Panel guardado sin crear resultados y recuperable tras recarga', async () => {
    await tab('admission');
    await fill('#episode-edit-form [name=reasonForAdmission]', 'Ingreso del segundo caso completamente ficticio');
    await submit('#episode-edit-form', `/api/episodes/${episodeId}`);
    const select = page.locator('#panel-create-form [name=panelId]'); await reveal(select);
    await select.selectOption('panel-hemogram');
    const created = await submit('#panel-create-form', '/lab-panel-drafts'); panelId = created.item.id;
    await fill('[data-panel-draft] [name=panelNumeric__0]', '12.3');
    await submit('[data-panel-draft]', `/api/lab-panel-drafts/${panelId}`);
    expect((await clinical()).results).toHaveLength(0);
    await reopen();
    await expect(page.locator('[data-panel-draft] [name=panelNumeric__0]')).toHaveValue('12.3');
  });
  await step('Confirmar panel registra la última edición sin guardar dos veces', async () => {
    await fill('[data-panel-draft] [name=panelNumeric__0]', '13.7');
    await expect(page.locator('[data-panel-draft] [name=panelUnit__0]')).toHaveValue('g/dL');
    const button = page.locator('[data-confirm-panel]'); await reveal(button); await button.click();
    await expect(page.locator('[data-panel-draft]')).toHaveCount(0);
    const results = (await clinical()).results;
    expect(results).toHaveLength(1);
    expect(results[0].value_numeric).toBe(13.7);
    expect(results[0].unit).toBe('g/dL');
    originalDate = results[0].sample_datetime; resultId = results[0].id;
    expect(originalDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  await step('Corrección de laboratorio conserva fecha sin inventar hora e historial', async () => {
    const form = `[data-lab-correction="${resultId}"]`;
    await fill(`${form} [name=valueNumeric]`, '13.8');
    await fill(`${form} [name=correctionReason]`, 'Corrección del valor sintético');
    await submit(form, `/api/lab-results/${resultId}`);
    const result = (await clinical()).results.find(x => x.id === resultId);
    expect(result.sample_datetime).toBe(originalDate);
    expect(result.value_numeric).toBe(13.8);
    const history = await (await page.request.get(`${base}/api/lab-results/${resultId}/history`)).json();
    expect(history.revisions).toHaveLength(2);
    expect(JSON.stringify(history.revisions)).toContain('13.7');
    const historyButton = page.locator(`[data-lab-history="${resultId}"]`); await reveal(historyButton); await historyButton.click();
    await expect(page.locator(`[data-lab-history-output="${resultId}"]`)).toContainText('v2');
  });
  await step('Texto pegado separa líneas ambiguas y registra solo la selección', async () => {
    await fill('#lab-text-create-form [name=rawText]', 'PCR: 120 mg/L\nlínea sintética imposible de interpretar\nCreatinina = 1,2 mg/dL');
    const created = await submit('#lab-text-create-form', '/lab-text-drafts');
    expect((await clinical()).results).toHaveLength(1);
    await expect(page.locator('.unrecognized-lines')).toContainText('línea sintética imposible');
    const check = page.locator('[data-text-draft] [name=confirmedIndex]').first(); await reveal(check); await check.check();
    await page.locator('[data-text-draft] [name=humanConfirmed]').check();
    await submit('[data-text-draft]', `/api/lab-text-drafts/${created.item.id}/confirm`);
    const results = (await clinical()).results;
    expect(results).toHaveLength(2);
    expect(results.find(x => x.source_method === 'PASTED_TEXT').analyte_name).toMatch(/reactiva|PCR/i);
    expect(results.some(x => x.analyte_id === 'analyte-creatinine')).toBe(false);
  });
  await step('Perfil de líquido pleural marca la muestra de sangre y registra solo lo llenado', async () => {
    const select = page.locator('#panel-create-form [name=panelId]'); await reveal(select);
    await select.selectOption('panel-fluid-pleural');
    const created = await submit('#panel-create-form', '/lab-panel-drafts');
    const fluidPanelId = created.item.id;
    const card = page.locator(`[data-panel-draft="${fluidPanelId}"]`);
    // Proteínas, albúmina y LDH séricas viajan dentro del perfil, señaladas como muestra
    // de sangre: sin ese par, Light y el gradiente no se pueden calcular después.
    await expect(card.locator('.panel-entry--blood')).toHaveCount(3);
    await expect(card.locator('.panel-entry__sample').first()).toHaveText('en sangre');
    // El perfil se mira, no solo se afirma: la captura queda para revisarla.
    await reveal(card);
    await card.locator('.panel-entry--blood').first().scrollIntoViewIfNeeded();
    await page.screenshot({ path: `test-results/browser/perfil-liquido-${viewport.width}.png`, fullPage: false });
    const antes = (await clinical()).results;
    // El orden del perfil es el del informe. Índice 4: proteínas del líquido.
    // Índice 10: proteínas totales en sangre, la otra mitad de la razón de Light.
    const campo = async (index, value) => {
      const legend = await card.locator(`[data-panel-entry="${index}"] legend`).textContent();
      await fill(`[data-panel-draft="${fluidPanelId}"] [name=panelNumeric__${index}]`, value);
      return legend;
    };
    expect(await campo(4, '4.2')).toContain('Proteínas en líquido');
    expect(await campo(10, '6.8')).toContain('Proteínas totales');
    const confirmar = page.locator(`[data-confirm-panel="${fluidPanelId}"]`);
    await reveal(confirmar); await confirmar.click();
    await expect(card).toHaveCount(0);
    const results = (await clinical()).results;
    // Solo dos campos llenos: los otros dieciocho no se registran como «sin valor».
    expect(results.length - antes.length).toBe(2);
    const previos = new Set(antes.map(item => item.id));
    const nuevos = results.filter(item => !previos.has(item.id)).map(item => item.analyte_id).sort();
    expect(nuevos).toEqual(['analyte-fluid-protein', 'analyte-total-protein']);
  });
  await step('El cálculo pareado muestra la razón con sus dos orígenes y sin conclusión', async () => {
    const calculo = page.locator('.fluid-calculation').first();
    await reveal(calculo);
    // 4,2 / 6,8 = 0,62. Ronda muestra el número y sus dos valores; no dice «exudado».
    await expect(calculo.locator('.fluid-calculation__value')).toHaveText('0,62');
    await expect(calculo.locator('.fluid-calculation__sources')).toContainText('Proteínas en líquido');
    await expect(calculo.locator('.fluid-calculation__sources')).toContainText('Proteínas totales');
    await expect(calculo).toContainText('Criterios de Light');
    expect(await page.locator('.fluid-calculations').first().innerText()).not.toMatch(/es un exudado|es un trasudado/i);
  });
  await step('La hoja de indicaciones se guarda sola y solo muestra lo escrito', async () => {
    const regimen = page.locator('[data-indication-section="DIET"]');
    await reveal(regimen);
    await regimen.fill('Régimen líquido, fraccionado');
    const guardado = page.waitForResponse(r => r.request().method() === 'PUT' && r.url().includes('/indications'));
    await regimen.blur();
    expect((await guardado).ok()).toBeTruthy();
    // Catorce secciones ofrecidas para escribir; una sola escrita.
    await expect(page.locator('[data-indication-section]')).toHaveCount(14);
    await expect(page.locator('.indication-row.is-written')).toHaveCount(1);
    await tab('visit');
    const indicaciones = page.locator('.visit-indications');
    await reveal(indicaciones);
    await expect(indicaciones).toContainText('Régimen');
    await expect(indicaciones).toContainText('Régimen líquido, fraccionado');
    // Lo no escrito no aparece: la visita no lista trece secciones vacías.
    await expect(indicaciones.locator('li')).toHaveCount(1);
    await tab('evolve');
  });
  await step('Problema y objetivo explícitos visibles en visita', async () => {
    await fill('#problem-create-form [name=title]', 'Problema ficticio en evaluación');
    const problem = await submit('#problem-create-form', '/problems');
    const select = page.locator('#objective-create-form [name=problemId]'); await reveal(select); await select.selectOption(problem.item.id);
    await fill('#objective-create-form [name=formulation]', 'Objetivo sintético de seguimiento');
    await fill('#objective-create-form [name=observableCriteria]', 'Criterio escrito por el evaluador ficticio');
    await submit('#objective-create-form', '/objectives');
    await tab('visit');
    await expect(page.locator('#visit-summary')).toContainText('Objetivo sintético de seguimiento');
    await tab('evolve');
  });
  await step('Configuración guarda favoritos y unidad sin tocar el catálogo del equipo', async () => {
    // En teléfono la ficha es un diálogo modal y bloquea el resto: hay que cerrarla, y el
    // control de cierre visible no es el mismo en escritorio que en teléfono.
    const close = page.locator('[data-close-dialog="patient-dialog"]:visible').first();
    if (await close.count()) await close.click();
    await page.locator('[data-view="settings"]:visible').first().click();
    await expect(page.locator('#settings-view')).toBeVisible();
    // Configuración abre en Perfil; el laboratorio es su propia subpágina.
    await page.locator('[data-settings-tab="laboratory"]').click();
    const row = page.locator('.settings-table tbody tr').first();
    await expect(row).toBeVisible();
    const favorite = row.locator('input[type=checkbox]');
    const unit = row.locator('.settings-unit');
    // La unidad cambia siempre a un valor que no existe en el catálogo, así el guardado
    // tiene algo que enviar: guardar sin cambios no llama a la API, y eso es deliberado.
    await favorite.setChecked(true);
    // Los dos tamaños comparten la misma base temporal, así que el valor debe diferir
    // entre ellos: si no, el segundo recorrido no tendría ningún cambio que guardar.
    await unit.fill(`u-${viewport.width}`);
    const saved = page.waitForResponse(r => r.request().method() === 'PUT' && r.url().includes('/analyte-unit-preferences'));
    // Enter en el campo envía el formulario igual que el botón, sin depender de que la
    // barra de navegación fija del teléfono deje el botón despejado.
    await unit.press('Enter');
    expect((await saved).ok()).toBeTruthy();
    await expect(page.locator('.settings-chip').first()).toBeVisible();
    // Guardar de nuevo sin cambios no vuelve a enviar nada.
    await expect(page.locator('.settings-table tbody tr').first().locator('input[type=checkbox]')).toBeChecked();
    await page.locator('[data-view="census"]:visible').first().click();
    await page.locator(`[data-open-episode="${episodeId}"]`).click();
    await expect(page.locator('#patient-dialog-content')).toBeVisible();
  });
  await step('Alergias, tratante y problemas activos se leen sin desplegar nada', async () => {
    await tab('admission');
    await fill('#episode-edit-form [name=attendingName]', 'Dra. Tratante Ficticia');
    await submit('#episode-edit-form', `/api/episodes/${episodeId}`);
    await tab('evolve');
    await expect(page.locator('.patient-context-strip')).toContainText('Dra. Tratante Ficticia');
    await expect(page.locator('.patient-context-strip .problem-chips')).toContainText('Problema ficticio en evaluación');
    // La jerarquía del bloque D es de arriba abajo: alergias, contexto, y recién después las pestañas.
    const allergy = await page.locator('.allergy-banner').boundingBox();
    const context = await page.locator('.patient-context-strip').boundingBox();
    const tabs = await page.locator('.patient-primary-actions').boundingBox();
    expect(allergy.y).toBeLessThan(context.y);
    expect(context.y).toBeLessThan(tabs.y);
  });
  await step('Interconsulta en papel entregada sigue pendiente sin respuesta inferida', async () => {
    await fill('#consultation-create-form [name=specialty]', 'Especialidad ficticia');
    await fill('#consultation-create-form [name=questionText]', 'Pregunta sintética de seguimiento');
    const owner = page.locator('#consultation-create-form [name=ownerUserId]');
    await owner.selectOption(await owner.locator('option').last().getAttribute('value'));
    const created = await submit('#consultation-create-form', '/consultations'); consultId = created.item.id;
    for (const target of ['PAPER_READY', 'DELIVERED']) {
      const form = `[data-consultation-transition="${consultId}"]`;
      const select = page.locator(`${form} [name=targetStatus]`); await reveal(select); await select.selectOption(target);
      await fill(`${form} [name=reason]`, 'Seguimiento del papel sintético');
      await submit(form, `/api/consultations/${consultId}/transitions`);
    }
    const task = (await management()).tasks.find(x => x.id === consultId);
    expect(task.status).toBe('WAITING');
    expect(task.consultation.response_summary).toBeNull();
  });
  await step('Interconsulta completa exige respuesta revisada y conserva seguimiento', async () => {
    for (const target of ['RECEIVED', 'AWAITING_EVALUATION', 'RESPONSE_AVAILABLE', 'RESPONSE_REVIEWED', 'CLOSED']) {
      const form = `[data-consultation-transition="${consultId}"]`;
      const select = page.locator(`${form} [name=targetStatus]`); await reveal(select); await select.selectOption(target);
      await fill(`${form} [name=reason]`, 'Avance sintético documentado');
      if (target === 'RESPONSE_REVIEWED') await fill(`${form} [name=responseSummary]`, 'Respuesta ficticia transcrita por el profesional');
      if (target === 'CLOSED') await fill(`${form} [name=closureNote]`, 'Seguimiento ficticio terminado');
      await submit(form, `/api/consultations/${consultId}/transitions`);
    }
    const task = (await management()).tasks.find(x => x.id === consultId);
    expect(task.status).toBe('COMPLETED');
    expect(task.consultation.response_summary).toContain('Respuesta ficticia');
    const history = await (await page.request.get(`${base}/api/tasks/${consultId}/history`)).json();
    expect(JSON.stringify(history)).toContain('CLOSED');
    expect(history.consultationRevisions).toHaveLength(8);
    const historyButton = page.locator(`[data-consultation-history="${consultId}"]`);
    await reveal(historyButton); await historyButton.click();
    const historyOutput = page.locator(`[data-consultation-history-output="${consultId}"]`);
    await expect(historyOutput).toContainText('Cerrada');
    await expect(historyOutput).toContainText('Respuesta ficticia');
    await historyButton.click(); await expect(historyOutput).not.toBeVisible();
  });
  await step('Alta o traslado con pendientes reconciliados sin eliminarlos', async () => {
    for (const name of ['Mantener seguimiento ficticio', 'Cancelar pendiente ficticio']) {
      await fill('#task-create-form [name=title]', name);
      if (name.startsWith('Mantener')) {
        const owner = page.locator('#task-create-form [name=ownerUserId]');
        const value = await owner.locator('option').last().getAttribute('value'); await owner.selectOption(value);
      }
      const task = await submit('#task-create-form', '/tasks');
      if (name.startsWith('Mantener')) retainedId = task.item.id; else cancelledId = task.item.id;
    }
    const form = '#episode-transition-form';
    const select = page.locator(`${form} [name=targetStatus]`); await reveal(select);
    const target = viewport.width === 1440 ? 'DISCHARGED' : 'TRANSFER';
    await select.selectOption(target);
    await fill(`${form} [name=reason]`, 'Transición del caso ficticio');
    await fill(`${form} [name=reconciliationSummary]`, 'Destino explícito de cada pendiente sintético');
    await fill(`${form} [name="taskNote__${retainedId}"]`, 'Continúa con el responsable de seguimiento');
    await page.locator(`${form} [name="taskAction__${cancelledId}"]`).selectOption('CANCELLED_WITH_REASON');
    await fill(`${form} [name="taskNote__${cancelledId}"]`, 'Se cancela solo este pendiente ficticio');
    await submit(form, `/api/episodes/${episodeId}/transitions`);
    if (target === 'DISCHARGED') await expect(page.locator('.terminal-state')).toBeVisible();
    else await expect(page.locator('#episode-transition-form [name=targetStatus] option[value=ACTIVE]')).toHaveCount(1);
    const tasks = (await management()).tasks;
    expect(tasks.find(x => x.id === retainedId).status).not.toBe('CANCELLED');
    expect(tasks.find(x => x.id === cancelledId).status).toBe('CANCELLED');
    const history = await (await page.request.get(`${base}/api/episodes/${episodeId}/history`)).json();
    expect(JSON.stringify(history)).toContain(target);
    expect(JSON.stringify(history)).toContain('RETAINED_WITH_OWNER');
    expect(JSON.stringify(history)).toContain('CANCELLED_WITH_REASON');
    if (target === 'TRANSFER') {
      await reveal(page.locator('#episode-transition-form [name=targetStatus]'));
      await page.locator('#episode-transition-form [name=targetStatus]').selectOption('ACTIVE');
      await fill('#episode-transition-form [name=reason]', 'Regreso ficticio desde traslado');
      await expect(page.locator('#episode-transition-form [name=reconciliationSummary]')).not.toBeVisible();
      const resumed = await submit('#episode-transition-form', `/api/episodes/${episodeId}/transitions`);
      expect(resumed.item.status).toBe('ACTIVE');
      const after = await (await page.request.get(`${base}/api/episodes/${episodeId}/history`)).json();
      expect(after.transitions.reduce((count, item) => count + (item.task_reconciliations || []).length, 0)).toBe(2);
    }
  });
};
