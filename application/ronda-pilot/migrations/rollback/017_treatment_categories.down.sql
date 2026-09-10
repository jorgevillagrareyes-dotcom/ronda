DROP INDEX IF EXISTS idx_hospital_treatments_category;
ALTER TABLE hospital_treatments DROP COLUMN category_code;
ALTER TABLE hospital_treatments DROP COLUMN treatment_kind;
