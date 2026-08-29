-- Clasificación explícita del tratamiento hospitalario.
-- Los registros heredados permanecen sin clasificar para no inventar información clínica.

ALTER TABLE hospital_treatments ADD COLUMN treatment_kind TEXT NOT NULL DEFAULT 'NOT_RECORDED'
    CHECK (treatment_kind IN ('NOT_RECORDED','MEDICATION','NON_PHARMACOLOGICAL'));

ALTER TABLE hospital_treatments ADD COLUMN category_code TEXT NOT NULL DEFAULT 'NOT_RECORDED'
    CHECK (category_code IN (
        'NOT_RECORDED',
        'ANALGESIA','ANTITHROMBOTIC','CARDIOVASCULAR','ENDOCRINE_METABOLIC',
        'GASTROINTESTINAL','RESPIRATORY_MEDICATION','FLUID_ELECTROLYTE','OTHER_MEDICATION',
        'NUTRITION','MOBILIZATION_REHABILITATION','RESPIRATORY_SUPPORT',
        'DEVICE_DRAIN_CARE','WOUND_CARE','RENAL_REPLACEMENT','MONITORING',
        'OTHER_NON_PHARMACOLOGICAL'
    ));

CREATE INDEX idx_hospital_treatments_category
ON hospital_treatments(team_id, episode_id, treatment_kind, category_code, status);
