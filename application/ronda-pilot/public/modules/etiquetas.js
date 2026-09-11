import { escapeHtml } from "./nucleo.js";
import { perioperativeStatusTransitions } from "./perioperatorio.js";

export const priorityLabels = {
  HIGH: "Alta",
  MEDIUM: "Media",
  LOW: "Baja",
  UNSET: "Sin priorizar",
};

export const pathwayLabels = { URGENT: "Urgencia", ELECTIVE: "Electivo" };
export const episodeStatusLabels = {
  DRAFT: "Borrador",
  ACTIVE: "Activo",
  TRANSFER: "En traslado",
  DISCHARGED: "Alta",
  CANCELLED: "Cancelado",
};
export const intakeStateLabels = {
  MISSING: "Sin registrar",
  RECORDED: "Registrado",
  NOT_EVALUATED: "No evaluado",
  NOT_APPLICABLE: "No aplica",
  UNKNOWN: "Desconocido",
};
export const problemTypeLabels = { PRIMARY: "Diagnóstico principal", COMORBIDITY: "Comorbilidad", COMPLICATION: "Complicación", OTHER: "Otro problema" };
export const problemStatusLabels = { ACTIVE: "Activo", EVALUATING: "En evaluación", RESOLVED: "Resuelto", INACTIVE_ERROR: "Inactivo / error" };
export const objectiveStateLabels = { PROPOSED: "Propuesto", ACTIVE: "Activo", MET: "Cumplido", NOT_MET: "No cumplido", REFRAMED: "Replanteado", CANCELLED: "Cancelado" };
export const taskStatusLabels = { DRAFT: "Borrador", PENDING: "Pendiente", IN_PROGRESS: "En curso", WAITING: "En espera", COMPLETED: "Completada", CANCELLED: "Cancelada", NOT_DONE: "No realizada" };
export const taskPriorityLabels = { CRITICAL: "Crítica", HIGH: "Alta", ROUTINE: "Habitual", LOW: "Baja" };
export const consultationStatusLabels = { DRAFTING: "Por redactar", PAPER_READY: "Papel preparado", DELIVERED: "Entregada", RECEIVED: "Recibida", AWAITING_EVALUATION: "Pendiente de evaluación", RESPONSE_AVAILABLE: "Respuesta disponible", RESPONSE_REVIEWED: "Respuesta revisada", CLOSED: "Cerrada", REJECTED: "Rechazada", NOT_DONE: "No realizada", CANCELLED: "Cancelada" };
export const clinicalDataStateLabels = { MISSING: "Sin registrar", RECORDED: "Registrado", NOT_EVALUATED: "No evaluado", NOT_APPLICABLE: "No aplica", UNKNOWN: "Desconocido" };
export const encounterStatusLabels = { DRAFT: "Borrador", CONFIRMED: "Confirmado", CORRECTED: "Corregido" };
export const revisionKindLabels = {
  CREATED: "Creado",
  BASELINE_MIGRATION: "Versión inicial",
  UPDATED: "Actualizado",
  TRANSITIONED: "Cambio de estado",
  RECONCILED: "Reconciliado",
  DRAFT_SAVED: "Revisión guardada",
  COMPOSED: "Borrador generado",
  CONFIRMED: "Confirmado",
  CORRECTED: "Corregido",
  REGISTERED_INTERNAL: "Registrado internamente",
  COPIED: "Copiado",
};
export const encounterTypeLabels = { ADMISSION: "Ingreso", DAILY: "Evaluación diaria", EVENT: "Evento", PREOPERATIVE: "Preoperatorio", POSTOPERATIVE: "Postoperatorio", OTHER: "Otro" };
export const deviceStatusLabels = { ACTIVE: "Activo", REMOVED: "Retirado", MALFUNCTIONING: "Disfuncionante" };
export const clinicalComponentLabels = {
  SUBJECTIVE: "Subjetivo", VITAL_SIGNS: "Signos vitales y soporte", PHYSICAL_EXAM: "Examen físico",
  FLUID_BALANCE: "Balance hídrico", NUTRITION: "Alimentación", BOWEL_TRANSIT: "Tránsito intestinal",
  MOBILITY: "Movilidad", DEVICES: "Heridas y dispositivos",
};
export const clinicalContentKeyLabels = {
  narrative: "Relato", systolic: "PAS", diastolic: "PAD", heartRate: "FC", respiratoryRate: "FR",
  temperature: "Temperatura", oxygenSaturation: "Saturación O₂", oxygenSupport: "Soporte O₂",
  pain: "Dolor", urineOutput: "Diuresis", general: "Estado general",
  perfusionHydration: "Perfusión e hidratación", respiratory: "Respiratorio", cardiovascular: "Cardiovascular",
  abdominal: "Abdomen", skin: "Piel", extremities: "Extremidades/vascular", neurological: "Neurológico",
  surgicalSite: "Herida o sitio quirúrgico", route: "Vía", notes: "Observaciones", stool: "Deposiciones",
  level: "Nivel", characteristics: "Características", output: "Débito",
};
export const clinicalContentValueLabels = {
  PRESENT: "Presentes", ABSENT: "Ausentes", ORAL: "Oral", ENTERAL: "Enteral",
  PARENTERAL: "Parenteral", NPO: "Régimen cero", BED_REST: "Reposo absoluto", SITTING: "Sedente",
  WALKING_ASSISTED: "Deambula con asistencia", WALKING_INDEPENDENT: "Deambula sin asistencia",
};
export const visitLaboratoryGroups = [
  ["HEMOGRAMA", "Hemograma"],
  ["ELECTROLITOS", "Electrolitos"],
  ["INFLAMACION", "Parámetros inflamatorios"],
  ["HEPATICO", "Perfil hepático"],
  ["RENAL", "Perfil renal"],
  ["OTHER", "Otros"],
];
export const visitLaboratoryGroupOrder = new Map(visitLaboratoryGroups.map(([category], index) => [category, index]));

// Cada agregado de la ficha se pide por separado, así que un guardado solo necesita
// recargar los agregados que ese guardado pudo cambiar. `EPISODE_SCOPES` declara esa
// dependencia por dominio; abrir el paciente sigue pidiendo todo una sola vez.
export const EPISODE_BUNDLES = ["management", "clinical", "composition", "indications", "perioperative", "continuity", "contingency", "evidence"];

export const EPISODE_BUNDLE_STATE = {
  management: "activeManagement", clinical: "activeClinical", composition: "activeComposition",
  indications: "activeIndications",
  perioperative: "activePerioperative", continuity: "activeContinuity",
  contingency: "activeContingency", evidence: "activeEvidence",
};

// La visita y la hoja de ronda se derivan de lo registrado, así que un cambio clínico
// o de gestión sí las invalida: por eso `composition` y `contingency` acompañan a esos dominios.
export const EPISODE_SCOPES = {
  episodeOnly: [],
  clinical: ["clinical", "composition", "contingency"],
  composition: ["composition", "clinical", "contingency"],
  // Las indicaciones se leen en Modo visita y se imprimen, así que un cambio en la hoja
  // invalida la visita y la hoja de ronda, igual que un cambio clínico.
  indications: ["indications", "composition", "contingency"],
  perioperative: ["perioperative", "composition", "contingency"],
  management: ["management", "composition", "contingency"],
  continuity: ["continuity"],
  contingency: ["contingency"],
  evidence: ["evidence"],
  admission: ["composition", "contingency"],
  everything: EPISODE_BUNDLES,
};

export function renderSelectOptions(items, selected, labelKey = "title") {
  return items.map((item) => `<option value="${escapeHtml(item.id)}" ${selected === item.id ? "selected" : ""}>${escapeHtml(item[labelKey])}</option>`).join("");
}

export const evolutionStatusLabels = {
  DRAFT: "Borrador editable",
  REGISTERED_INTERNAL: "Registrado internamente en Ronda",
  COPIED: "Copiado · no registrado oficialmente",
  CORRECTED: "Corregido",
};
export const imagingStatusLabels = { AVAILABLE: "Disponible", REVIEWED: "Revisada", INCORPORATED: "Incorporada a decisión" };
export const imagingWorkflowStatusLabels = { PENDING: "Pendiente", PERFORMED: "Realizado", RESULT_AVAILABLE: "Resultado disponible" };
export const evolutionFormatLabels = { BRIEF: "Breve", VISIT: "Visita", COMPLETE: "Completo" };
export const antimicrobialStatusLabels = { ACTIVE: "Activo", COMPLETED: "Completado", CANCELLED: "Cancelado" };
export const treatmentKindLabels = {
  NOT_RECORDED: "Sin clasificar", MEDICATION: "Farmacológico", NON_PHARMACOLOGICAL: "No farmacológico",
};
export const treatmentCategoryDefinitions = {
  NOT_RECORDED: ["NOT_RECORDED", "Sin categoría específica"],
  ANALGESIA: ["MEDICATION", "Analgesia"],
  ANTITHROMBOTIC: ["MEDICATION", "Antitrombótico"],
  CARDIOVASCULAR: ["MEDICATION", "Cardiovascular"],
  ENDOCRINE_METABOLIC: ["MEDICATION", "Endocrino o metabólico"],
  GASTROINTESTINAL: ["MEDICATION", "Gastrointestinal"],
  RESPIRATORY_MEDICATION: ["MEDICATION", "Medicamento respiratorio"],
  FLUID_ELECTROLYTE: ["MEDICATION", "Fluidos o electrolitos"],
  OTHER_MEDICATION: ["MEDICATION", "Otro farmacológico"],
  NUTRITION: ["NON_PHARMACOLOGICAL", "Nutrición"],
  MOBILIZATION_REHABILITATION: ["NON_PHARMACOLOGICAL", "Movilización o rehabilitación"],
  RESPIRATORY_SUPPORT: ["NON_PHARMACOLOGICAL", "Soporte respiratorio"],
  DEVICE_DRAIN_CARE: ["NON_PHARMACOLOGICAL", "Cuidado de dispositivos o drenajes"],
  WOUND_CARE: ["NON_PHARMACOLOGICAL", "Cuidado de heridas"],
  RENAL_REPLACEMENT: ["NON_PHARMACOLOGICAL", "Reemplazo renal"],
  MONITORING: ["NON_PHARMACOLOGICAL", "Monitorización"],
  OTHER_NON_PHARMACOLOGICAL: ["NON_PHARMACOLOGICAL", "Otro no farmacológico"],
};
export const treatmentEffectiveStatusLabels = {
  ACTIVE: "Activo", TEMPORARILY_PAUSED: "Suspendido temporalmente",
  COMPLETED: "Completado", CANCELLED: "Cancelado",
};
export const reconciliationDecisionLabels = {
  PENDING_REVIEW: "Pendiente de conciliar", CONTINUED: "Continuado durante hospitalización",
  TEMPORARILY_HELD: "Suspendido temporalmente", STOPPED: "Suspendido",
  SUBSTITUTED: "Sustituido",
};
export const perioperativeStatusLabels = {
  PLANNED: "Planificada", READY: "Preparada según registro", POSTPONED: "Postergada",
  COMPLETED: "Realizada", CANCELLED: "Cancelada", CLOSED: "Seguimiento cerrado",
};
export const perioperativeUrgencyLabels = {
  NOT_RECORDED: "Urgencia sin registrar", ELECTIVE: "Electiva", EXPEDITED: "Acelerada",
  URGENT: "Urgente", IMMEDIATE: "Inmediata",
};
export const perioperativeReportedStatusLabels = {
  "": "Sin registrar", PENDING: "Pendiente", REPORTED_COMPLETE: "Informado como completado",
  NOT_APPLICABLE: "No aplica",
};
export function perioperativeReportedStatusOptions(current) {
  return Object.entries(perioperativeReportedStatusLabels).map(([value, label]) => `<option value="${value}" ${String(current || "") === value ? "selected" : ""}>${escapeHtml(label)}</option>`).join("");
}

export function perioperativeStatusOptions(current) {
  const available = new Set([current, ...(perioperativeStatusTransitions[current] || [])]);
  return Object.entries(perioperativeStatusLabels).filter(([value]) => available.has(value)).map(([value, label]) => `<option value="${value}" ${current === value ? "selected" : ""}>${escapeHtml(label)}</option>`).join("");
}

export function perioperativeUrgencyOptions(current) {
  return Object.entries(perioperativeUrgencyLabels).map(([value, label]) => `<option value="${value}" ${current === value ? "selected" : ""}>${escapeHtml(label)}</option>`).join("");
}

export function treatmentKindOptions(current, requireChoice = false) {
  const options = Object.entries(treatmentKindLabels)
    .filter(([value]) => !requireChoice || value !== "NOT_RECORDED")
    .map(([value, label]) => `<option value="${value}" ${current === value ? "selected" : ""}>${escapeHtml(label)}</option>`)
    .join("");
  return `${requireChoice ? '<option value="" selected disabled>Seleccionar tipo</option>' : ""}${options}`;
}

export function treatmentCategoryOptions(kind, current = "NOT_RECORDED") {
  const entries = Object.entries(treatmentCategoryDefinitions).filter(([code, [allowedKind]]) => (
    code === "NOT_RECORDED" || allowedKind === kind
  ));
  return entries.map(([code, [, label]]) => `<option value="${code}" ${current === code ? "selected" : ""}>${escapeHtml(label)}</option>`).join("");
}

export function reconciliationDecisionOptions(current) {
  return Object.entries(reconciliationDecisionLabels).map(([value, label]) => `<option value="${value}" ${current === value ? "selected" : ""}>${escapeHtml(label)}</option>`).join("");
}

export function linkedTreatmentOptions(treatments, current) {
  return `<option value="">Sin vincular</option>${(treatments || []).filter((item) => item.treatment_kind !== "NON_PHARMACOLOGICAL").map((item) => `<option value="${escapeHtml(item.id)}" ${current === item.id ? "selected" : ""}>${escapeHtml(item.name)} · ${escapeHtml(treatmentEffectiveStatusLabels[item.effective_status] || item.status)}</option>`).join("")}`;
}

// Bloque B: Configuración global. Lo que se guarda aquí es del usuario dentro de su
// equipo —favoritos y unidad predeterminada—; el catálogo de exámenes sigue siendo del
// equipo y no se altera desde esta pantalla.
// Configuración por subpáginas: perfil, laboratorio, actividad y datos. Antes era una sola
// pantalla con todo apilado y había que desplazarse para llegar a lo de siempre.
export const SETTINGS_TABS = ["profile", "laboratory", "activity", "data"];

// Algoritmos diagnósticos y terapéuticos.
//
// Primera versión deliberadamente pequeña: dos referencias escritas a mano para acordar la
// forma. Se construirá por patología quirúrgica, donde el manejo se parece entre casos.
//
// Lo que NUNCA hará este módulo: aplicarse a un paciente, compararse con su caso, aparecer
// dentro de la ficha como sugerencia, o mezclarse con el plan escrito por el profesional.
// Es material de consulta, como tener la guía abierta al lado. La decisión es del tratante.
export const ALGORITHMS = [
  {
    id: "apendicitis-diagnostico",
    kind: "DIAGNOSTIC",
    area: "Cirugía general",
    title: "Apendicitis aguda · aproximación diagnóstica",
    source: "Estructura de referencia para el piloto. Pendiente de anclar a guía con fecha de revisión.",
    steps: [
      "Cuadro clínico: dolor migratorio, anorexia, náuseas, sensibilidad en fosa ilíaca derecha.",
      "Laboratorio habitual: hemograma, PCR. Orina completa para descartar causa urinaria.",
      "Puntajes clínicos (Alvarado, AIR) como apoyo a la decisión, nunca como decisión.",
      "Imagen según disponibilidad y paciente: ecografía o tomografía.",
      "Diagnósticos que se descartan en paralelo: ginecológico, urológico, adenitis mesentérica.",
    ],
  },
  {
    id: "colecistitis-manejo",
    kind: "THERAPEUTIC",
    area: "Cirugía digestiva",
    title: "Colecistitis aguda · esquema de manejo",
    source: "Estructura de referencia para el piloto. Pendiente de anclar a guía con fecha de revisión.",
    steps: [
      "Régimen cero, hidratación endovenosa y analgesia.",
      "Antimicrobiano según severidad y epidemiología local.",
      "Evaluar oportunidad quirúrgica: colecistectomía precoz frente a diferida.",
      "Criterios de colangitis asociada, que cambian el manejo y la urgencia.",
      "Qué controlar y con qué frecuencia mientras se decide.",
    ],
  },
];

