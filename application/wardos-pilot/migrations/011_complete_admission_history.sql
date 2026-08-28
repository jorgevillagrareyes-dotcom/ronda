-- WardOS 0.9 · Bloque 1: anamnesis y condición de ingreso estables por episodio.
-- No pertenece al encuentro diario y no se hereda entre episodios.

ALTER TABLE hospital_episodes ADD COLUMN present_illness_history TEXT
    CHECK (present_illness_history IS NULL OR length(present_illness_history) <= 12000);
ALTER TABLE hospital_episodes ADD COLUMN prehospital_management TEXT
    CHECK (prehospital_management IS NULL OR length(prehospital_management) <= 8000);
ALTER TABLE hospital_episodes ADD COLUMN medical_history TEXT
    CHECK (medical_history IS NULL OR length(medical_history) <= 8000);
ALTER TABLE hospital_episodes ADD COLUMN surgical_history TEXT
    CHECK (surgical_history IS NULL OR length(surgical_history) <= 8000);
ALTER TABLE hospital_episodes ADD COLUMN allergies_with_reactions TEXT
    CHECK (allergies_with_reactions IS NULL OR length(allergies_with_reactions) <= 8000);
ALTER TABLE hospital_episodes ADD COLUMN regular_medications TEXT
    CHECK (regular_medications IS NULL OR length(regular_medications) <= 8000);
ALTER TABLE hospital_episodes ADD COLUMN antithrombotic_therapy TEXT
    CHECK (antithrombotic_therapy IS NULL OR length(antithrombotic_therapy) <= 4000);
ALTER TABLE hospital_episodes ADD COLUMN antithrombotic_last_dose_at TEXT;
ALTER TABLE hospital_episodes ADD COLUMN tobacco_history TEXT
    CHECK (tobacco_history IS NULL OR length(tobacco_history) <= 2000);
ALTER TABLE hospital_episodes ADD COLUMN alcohol_history TEXT
    CHECK (alcohol_history IS NULL OR length(alcohol_history) <= 2000);
ALTER TABLE hospital_episodes ADD COLUMN substance_use_history TEXT
    CHECK (substance_use_history IS NULL OR length(substance_use_history) <= 2000);
ALTER TABLE hospital_episodes ADD COLUMN gyne_ob_history TEXT
    CHECK (gyne_ob_history IS NULL OR length(gyne_ob_history) <= 4000);
ALTER TABLE hospital_episodes ADD COLUMN last_menstrual_period TEXT;
ALTER TABLE hospital_episodes ADD COLUMN family_history TEXT
    CHECK (family_history IS NULL OR length(family_history) <= 4000);
ALTER TABLE hospital_episodes ADD COLUMN living_situation TEXT
    CHECK (living_situation IS NULL OR length(living_situation) <= 2000);
ALTER TABLE hospital_episodes ADD COLUMN baseline_function TEXT
    CHECK (baseline_function IS NULL OR length(baseline_function) <= 4000);
ALTER TABLE hospital_episodes ADD COLUMN support_network TEXT
    CHECK (support_network IS NULL OR length(support_network) <= 2000);
ALTER TABLE hospital_episodes ADD COLUMN relevant_immunizations TEXT
    CHECK (relevant_immunizations IS NULL OR length(relevant_immunizations) <= 4000);

ALTER TABLE hospital_episodes ADD COLUMN admission_temperature_c REAL
    CHECK (admission_temperature_c IS NULL OR admission_temperature_c BETWEEN 0 AND 60);
ALTER TABLE hospital_episodes ADD COLUMN admission_heart_rate_bpm INTEGER
    CHECK (admission_heart_rate_bpm IS NULL OR admission_heart_rate_bpm BETWEEN 0 AND 350);
ALTER TABLE hospital_episodes ADD COLUMN admission_systolic_bp INTEGER
    CHECK (admission_systolic_bp IS NULL OR admission_systolic_bp BETWEEN 0 AND 350);
ALTER TABLE hospital_episodes ADD COLUMN admission_diastolic_bp INTEGER
    CHECK (admission_diastolic_bp IS NULL OR admission_diastolic_bp BETWEEN 0 AND 250);
ALTER TABLE hospital_episodes ADD COLUMN admission_respiratory_rate INTEGER
    CHECK (admission_respiratory_rate IS NULL OR admission_respiratory_rate BETWEEN 0 AND 150);
ALTER TABLE hospital_episodes ADD COLUMN admission_oxygen_saturation_pct REAL
    CHECK (admission_oxygen_saturation_pct IS NULL OR admission_oxygen_saturation_pct BETWEEN 0 AND 100);
ALTER TABLE hospital_episodes ADD COLUMN admission_oxygen_support TEXT
    CHECK (admission_oxygen_support IS NULL OR length(admission_oxygen_support) <= 500);
ALTER TABLE hospital_episodes ADD COLUMN admission_physical_exam TEXT
    CHECK (admission_physical_exam IS NULL OR length(admission_physical_exam) <= 12000);
ALTER TABLE hospital_episodes ADD COLUMN admission_hemodynamic_status TEXT
    CHECK (admission_hemodynamic_status IS NULL OR length(admission_hemodynamic_status) <= 4000);
ALTER TABLE hospital_episodes ADD COLUMN admission_respiratory_status TEXT
    CHECK (admission_respiratory_status IS NULL OR length(admission_respiratory_status) <= 4000);
ALTER TABLE hospital_episodes ADD COLUMN admission_neurologic_status TEXT
    CHECK (admission_neurologic_status IS NULL OR length(admission_neurologic_status) <= 4000);

INSERT OR IGNORE INTO episode_intake_items(
    id, episode_id, team_id, field_key, label, state,
    updated_by, updated_at, version
)
SELECT lower(hex(randomblob(16))), e.id, e.team_id, fields.field_key, fields.label,
       'MISSING', e.created_by, e.updated_at, 1
FROM hospital_episodes e
CROSS JOIN (
    SELECT 'present_illness_history' AS field_key, 'Historia de la enfermedad actual' AS label
    UNION ALL SELECT 'remote_history', 'Antecedentes remotos'
    UNION ALL SELECT 'allergies_with_reactions', 'Alergias y reacciones'
    UNION ALL SELECT 'regular_medications', 'Medicamentos habituales'
    UNION ALL SELECT 'social_functional_context', 'Contexto social y funcional'
    UNION ALL SELECT 'admission_vitals', 'Signos vitales de ingreso'
    UNION ALL SELECT 'admission_physical_exam', 'Examen físico de ingreso'
    UNION ALL SELECT 'admission_stability', 'Estado hemodinámico, respiratorio y neurológico'
) AS fields;
