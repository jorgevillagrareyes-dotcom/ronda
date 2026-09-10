DELETE FROM episode_intake_items
WHERE field_key IN (
    'present_illness_history', 'remote_history', 'allergies_with_reactions',
    'regular_medications', 'social_functional_context', 'admission_vitals',
    'admission_physical_exam', 'admission_stability'
);

ALTER TABLE hospital_episodes DROP COLUMN admission_neurologic_status;
ALTER TABLE hospital_episodes DROP COLUMN admission_respiratory_status;
ALTER TABLE hospital_episodes DROP COLUMN admission_hemodynamic_status;
ALTER TABLE hospital_episodes DROP COLUMN admission_physical_exam;
ALTER TABLE hospital_episodes DROP COLUMN admission_oxygen_support;
ALTER TABLE hospital_episodes DROP COLUMN admission_oxygen_saturation_pct;
ALTER TABLE hospital_episodes DROP COLUMN admission_respiratory_rate;
ALTER TABLE hospital_episodes DROP COLUMN admission_diastolic_bp;
ALTER TABLE hospital_episodes DROP COLUMN admission_systolic_bp;
ALTER TABLE hospital_episodes DROP COLUMN admission_heart_rate_bpm;
ALTER TABLE hospital_episodes DROP COLUMN admission_temperature_c;
ALTER TABLE hospital_episodes DROP COLUMN relevant_immunizations;
ALTER TABLE hospital_episodes DROP COLUMN support_network;
ALTER TABLE hospital_episodes DROP COLUMN baseline_function;
ALTER TABLE hospital_episodes DROP COLUMN living_situation;
ALTER TABLE hospital_episodes DROP COLUMN family_history;
ALTER TABLE hospital_episodes DROP COLUMN last_menstrual_period;
ALTER TABLE hospital_episodes DROP COLUMN gyne_ob_history;
ALTER TABLE hospital_episodes DROP COLUMN substance_use_history;
ALTER TABLE hospital_episodes DROP COLUMN alcohol_history;
ALTER TABLE hospital_episodes DROP COLUMN tobacco_history;
ALTER TABLE hospital_episodes DROP COLUMN antithrombotic_last_dose_at;
ALTER TABLE hospital_episodes DROP COLUMN antithrombotic_therapy;
ALTER TABLE hospital_episodes DROP COLUMN regular_medications;
ALTER TABLE hospital_episodes DROP COLUMN allergies_with_reactions;
ALTER TABLE hospital_episodes DROP COLUMN surgical_history;
ALTER TABLE hospital_episodes DROP COLUMN medical_history;
ALTER TABLE hospital_episodes DROP COLUMN prehospital_management;
ALTER TABLE hospital_episodes DROP COLUMN present_illness_history;
