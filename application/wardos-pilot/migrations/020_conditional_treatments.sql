-- Un tratamiento condicional requiere una condición escrita por el profesional.

ALTER TABLE hospital_treatments ADD COLUMN condition_text TEXT
    CHECK (condition_text IS NULL OR length(condition_text) <= 500);

ALTER TABLE hospital_treatments ADD COLUMN is_conditional INTEGER NOT NULL DEFAULT 0
    CHECK (is_conditional IN (0,1));
