const app = document.querySelector('#app');
const search = document.querySelector('#patientSearch');
let patientRows = [...document.querySelectorAll('.patient-row')];
const emptySearch = document.querySelector('#emptySearch');
const mobileBack = document.querySelector('#mobileBack');
const themeToggle = document.querySelector('#themeToggle');
const clinicalTabs = [...document.querySelectorAll('[data-clinical-tab]')];
const clinicalPanels = [...document.querySelectorAll('[data-clinical-panel]')];
const trendToggle = document.querySelector('#trendToggle');
const trendPanel = document.querySelector('#trendPanel');
const newPatientDialog = document.querySelector('#newPatientDialog');
const newPatientForm = document.querySelector('#newPatientForm');
const allergyDetailField = document.querySelector('#allergyDetailField');
const allergyDetail = document.querySelector('#newAllergyDetail');
const labDialog = document.querySelector('#labDialog');
const labForm = document.querySelector('#labForm');
const labExam = document.querySelector('#labExam');
const labUnit = document.querySelector('#labUnit');
const labUnitPreview = document.querySelector('#labUnitPreview');
const toast = document.querySelector('#toast');
let toastTimer;
const samplePatientId = 'PIL-CX-01';
const sampleDetail = {
  summary: document.querySelector('#visitSummary').innerHTML,
  vitals: document.querySelector('#vitalsContent').innerHTML,
  treatment: document.querySelector('#treatmentContent').innerHTML,
  labs: document.querySelector('#labResults').innerHTML,
  pending: document.querySelector('#pendingContent').innerHTML
};

const defaultUnits = new Map([
  ['hemoglobina', 'g/dL'],
  ['leucocitos', '×10³/µL'],
  ['pcr', 'mg/L'],
  ['creatinina', 'mg/dL'],
  ['bilirrubina directa', 'mg/dL'],
  ['sodio', 'mmol/L'],
  ['potasio', 'mmol/L']
]);

function normalize(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function openPatient(row) {
  patientRows.forEach(item => item.classList.toggle('is-selected', item === row));
  renderPatient(row);
  app.dataset.mobileView = 'patient';
  mobileBack.hidden = false;
}

function setPlaceholder(target, message) {
  target.replaceChildren();
  const paragraph = document.createElement('p');
  paragraph.className = 'empty-state';
  paragraph.textContent = message;
  target.append(paragraph);
}

function showSampleClinicalDetail() {
  document.querySelector('#visitSummary').innerHTML = sampleDetail.summary;
  document.querySelector('#vitalsContent').innerHTML = sampleDetail.vitals;
  document.querySelector('#treatmentContent').innerHTML = sampleDetail.treatment;
  document.querySelector('#labResults').innerHTML = sampleDetail.labs;
  document.querySelector('#pendingContent').innerHTML = sampleDetail.pending;
  const status = document.querySelector('#todayStatus');
  status.textContent = 'Estable';
  status.className = 'status status--success';
  document.querySelector('#treatmentCount').textContent = '3';
  document.querySelector('#pendingCount').textContent = '3 activos';
  trendToggle.hidden = false;
  const alert = document.querySelector('#patientAlert');
  alert.hidden = false;
  alert.querySelector('strong').textContent = 'Alergia registrada';
  alert.querySelector('small').textContent = 'Penicilina — exantema (dato ficticio)';
}

function showBlankClinicalDetail() {
  setPlaceholder(document.querySelector('#visitSummary'), 'Resumen aún no disponible. Completa el ingreso y la evolución.');
  setPlaceholder(document.querySelector('#vitalsContent'), 'Sin control clínico registrado hoy.');
  setPlaceholder(document.querySelector('#treatmentContent'), 'Sin tratamiento registrado.');
  setPlaceholder(document.querySelector('#labResults'), 'Sin resultados registrados.');
  setPlaceholder(document.querySelector('#pendingContent'), 'Sin pendientes registrados.');
  const status = document.querySelector('#todayStatus');
  status.textContent = 'Sin registrar';
  status.className = 'status';
  document.querySelector('#treatmentCount').textContent = '0';
  document.querySelector('#pendingCount').textContent = '0';
  document.querySelector('#trendPanel').hidden = true;
  trendToggle.setAttribute('aria-expanded', 'false');
  trendToggle.textContent = 'Ver tendencias';
  trendToggle.hidden = true;
}

function renderPatient(row) {
  const badge = row.querySelector('.priority');
  const priority = document.querySelector('#patientPriority');
  priority.className = badge.className;
  priority.textContent = badge.textContent;
  const age = row.dataset.age;
  const bed = row.dataset.bed;
  const alias = row.dataset.alias || 'Paciente sintético';
  document.querySelector('#patientCodeHeader').textContent = [row.dataset.patient, bed ? `Cama ${bed}` : 'Cama sin registrar'].join(' · ');
  document.querySelector('#patientTitle').textContent = [alias, age ? `${age} años` : ''].filter(Boolean).join(' · ');
  document.querySelector('#patientMeta').textContent = [`Día ${row.dataset.day || '1'}`, row.dataset.service || 'Servicio sin registrar'].join(' · ');

  if (row.dataset.patient === samplePatientId) showSampleClinicalDetail();
  else {
    showBlankClinicalDetail();
    const alert = document.querySelector('#patientAlert');
    if (row.dataset.allergy === 'Sí') {
      alert.hidden = false;
      alert.querySelector('strong').textContent = 'Alergia registrada';
      alert.querySelector('small').textContent = row.dataset.allergyDetail;
    } else alert.hidden = true;
  }
}

function bindPatientRow(row) {
  row.addEventListener('click', () => openPatient(row));
}

function showToast(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.hidden = false;
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3200);
}

function activateClinicalTab(name) {
  const tab = clinicalTabs.find(item => item.dataset.clinicalTab === name);
  if (tab) tab.click();
}

function localDateValue() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

patientRows.forEach(bindPatientRow);

mobileBack.addEventListener('click', () => {
  app.dataset.mobileView = 'census';
  mobileBack.hidden = true;
});

search.addEventListener('input', () => {
  const query = normalize(search.value);
  let visible = 0;
  patientRows.forEach(row => {
    const matches = !query || normalize(row.dataset.search).includes(query);
    row.hidden = !matches;
    if (matches) visible += 1;
  });
  emptySearch.hidden = visible !== 0;
});

themeToggle.addEventListener('click', () => {
  const next = app.dataset.theme === 'light' ? 'dark' : 'light';
  app.dataset.theme = next;
  themeToggle.setAttribute('aria-label', next === 'light' ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro');
});

clinicalTabs.forEach(tab => tab.addEventListener('click', () => {
  clinicalTabs.forEach(item => item.setAttribute('aria-selected', String(item === tab)));
  clinicalPanels.forEach(panel => { panel.hidden = panel.dataset.clinicalPanel !== tab.dataset.clinicalTab; });
}));

trendToggle.addEventListener('click', event => {
  event.preventDefault();
  const expanded = trendToggle.getAttribute('aria-expanded') === 'true';
  trendToggle.setAttribute('aria-expanded', String(!expanded));
  trendToggle.textContent = expanded ? 'Ver tendencias' : 'Ocultar tendencias';
  trendPanel.hidden = expanded;
});

document.querySelector('#newPatient').addEventListener('click', () => {
  newPatientForm.reset();
  document.querySelector('#newPriority').value = 'Media';
  document.querySelector('#newAllergy').value = '';
  document.querySelectorAll('[data-priority-value]').forEach(button => button.classList.toggle('is-selected', button.dataset.priorityValue === 'Media'));
  document.querySelectorAll('[data-allergy-value]').forEach(button => button.classList.toggle('is-selected', button.dataset.allergyValue === ''));
  allergyDetailField.hidden = true;
  allergyDetail.required = false;
  newPatientDialog.showModal();
  document.querySelector('#newCode').focus();
});

document.querySelectorAll('[data-close-dialog]').forEach(button => {
  button.addEventListener('click', () => document.querySelector(`#${button.dataset.closeDialog}`).close());
});

document.querySelectorAll('[data-priority-value]').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('[data-priority-value]').forEach(item => item.classList.toggle('is-selected', item === button));
    document.querySelector('#newPriority').value = button.dataset.priorityValue;
  });
});

document.querySelectorAll('[data-allergy-value]').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('[data-allergy-value]').forEach(item => item.classList.toggle('is-selected', item === button));
    const value = button.dataset.allergyValue;
    document.querySelector('#newAllergy').value = value;
    allergyDetailField.hidden = value !== 'Sí';
    allergyDetail.required = value === 'Sí';
    if (value !== 'Sí') allergyDetail.value = '';
  });
});

newPatientForm.addEventListener('submit', event => {
  event.preventDefault();
  if (!newPatientForm.reportValidity()) return;

  const form = new FormData(newPatientForm);
  const code = form.get('code').trim();
  const alias = form.get('alias').trim();
  const age = form.get('age').trim();
  const bed = form.get('bed').trim();
  const service = form.get('service').trim();
  const priority = form.get('priority');
  const allergy = form.get('allergy');
  const allergyText = form.get('allergyDetail').trim();
  const priorityClass = priority === 'Alta' ? 'priority--high' : priority === 'Baja' ? 'priority--low' : 'priority--medium';

  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'patient-row';
  row.dataset.patient = code;
  row.dataset.alias = alias || 'Paciente sin nombre registrado';
  row.dataset.age = age;
  row.dataset.day = '1';
  row.dataset.bed = bed;
  row.dataset.service = service;
  row.dataset.allergy = allergy;
  row.dataset.allergyDetail = allergyText;
  row.dataset.search = normalize([code, alias, bed, service].join(' '));

  const priorityBadge = document.createElement('span');
  priorityBadge.className = `priority ${priorityClass}`;
  priorityBadge.textContent = priority;
  const body = document.createElement('span');
  body.className = 'patient-row__body';
  const codeLabel = document.createElement('strong');
  codeLabel.textContent = code;
  const meta = document.createElement('small');
  meta.textContent = [age ? `${age} años` : 'Edad sin registrar', 'Día 1', bed ? `Cama ${bed}` : 'Cama sin registrar'].join(' · ');
  const diagnosis = document.createElement('em');
  diagnosis.textContent = 'Motivo de ingreso sin registrar';
  body.append(codeLabel, meta, diagnosis);
  const pending = document.createElement('span');
  pending.className = 'pending-count';
  const pendingNumber = document.createElement('strong');
  pendingNumber.textContent = '0';
  const pendingLabel = document.createElement('small');
  pendingLabel.textContent = 'pendientes';
  pending.append(pendingNumber, pendingLabel);
  row.append(priorityBadge, body, pending);
  document.querySelector('#patientList').prepend(row);
  bindPatientRow(row);
  patientRows = [row, ...patientRows];

  openPatient(row);
  activateClinicalTab('admission');
  newPatientDialog.close();
  showToast('Ficha vacía creada. Completa el ingreso con datos registrados por ti.');
});

document.querySelector('#labOpen').addEventListener('click', event => {
  event.preventDefault();
  labForm.reset();
  document.querySelector('#labDate').value = localDateValue();
  labUnitPreview.textContent = '—';
  labDialog.showModal();
  labExam.focus();
});

function updateLabUnit() {
  const suggested = defaultUnits.get(normalize(labExam.value));
  if (suggested) labUnit.value = suggested;
  labUnitPreview.textContent = labUnit.value.trim() || '—';
}

labExam.addEventListener('input', updateLabUnit);
labUnit.addEventListener('input', () => { labUnitPreview.textContent = labUnit.value.trim() || '—'; });

labForm.addEventListener('submit', event => {
  event.preventDefault();
  if (!labForm.reportValidity()) return;
  const form = new FormData(labForm);
  const card = document.createElement('span');
  const name = document.createElement('small');
  name.textContent = form.get('exam').trim();
  const result = document.createElement('strong');
  result.textContent = form.get('value').trim();
  const unit = document.createElement('i');
  unit.textContent = form.get('unit').trim();
  if (unit.textContent) result.append(' ', unit);
  const timing = document.createElement('em');
  timing.textContent = form.get('time') ? `Hoy · ${form.get('time')}` : 'Registrado hoy';
  card.append(name, result, timing);
  const labResults = document.querySelector('#labResults');
  labResults.querySelector('.empty-state')?.remove();
  labResults.prepend(card);
  labDialog.close();
  showToast('Resultado registrado.');
});
