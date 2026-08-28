import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const [html, css, js] = await Promise.all([
  readFile(`${root}/index.html`, 'utf8'),
  readFile(`${root}/styles.css`, 'utf8'),
  readFile(`${root}/app.js`, 'utf8')
]);

const checks = [
  ['Paciente sintético', html.includes('Paciente sintético')],
  ['Sin nombres reales', !/Luis Rex|Jorge Villagraq/i.test(html)],
  ['Tres pestañas clínicas', ['admission', 'evolution', 'visit'].every(value => html.includes(`data-clinical-tab="${value}"`))],
  ['Alergia visible', html.includes('Alergia registrada')],
  ['Tratamiento actual visible', html.includes('Tratamiento actual')],
  ['Pendientes visibles', html.includes('Pendientes y próximos pasos')],
  ['Objetivo táctil de 44 px', /min-height:\s*44px/.test(css)],
  ['Punto de corte de escritorio', css.includes('@media (max-width: 1099px)')],
  ['Punto de corte de teléfono', css.includes('@media (max-width: 430px)')],
  ['Modo oscuro', css.includes('[data-theme="dark"]')],
  ['Búsqueda funcional', js.includes("search.addEventListener('input'")],
  ['Navegación teléfono', js.includes("app.dataset.mobileView = 'patient'")],
  ['Tendencias desplegables', js.includes("trendToggle.addEventListener('click'")],
  ['Visibilidad móvil respeta hidden', css.includes('.mobile-only:not([hidden])') && css.includes('.mobile-only[hidden]')],
  ['Ingreso nuevo con ficha vacía', html.includes('id="newPatientForm"') && html.includes('Crear ficha vacía')],
  ['No inventa motivo de ingreso', js.includes('Motivo de ingreso sin registrar')],
  ['Alergias condicionales', js.includes("allergyDetail.required = value === 'Sí'")],
  ['Laboratorio rápido', html.includes('id="labForm"') && js.includes("document.querySelector('#labDate').value = localDateValue()")],
  ['Unidad junto al valor', html.includes('class="value-with-unit"') && html.includes('id="labUnitPreview"')],
  ['Registro sin revisión adicional', js.includes("showToast('Resultado registrado.')")]
];

const failed = checks.filter(([, passed]) => !passed);
for (const [name, passed] of checks) console.log(`${passed ? 'OK' : 'ERROR'}  ${name}`);
if (failed.length) process.exitCode = 1;
else console.log(`\n${checks.length} verificaciones superadas.`);
