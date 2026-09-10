-- Reversa solo para desarrollo y pruebas. No ejecutar sobre la base del piloto.
-- Requiere haber revertido antes 020, 019, 018 y 017, que dependen de esta tabla.

DROP INDEX IF EXISTS idx_hospital_treatments_episode;
DROP TABLE IF EXISTS hospital_treatment_revisions;
DROP TABLE IF EXISTS hospital_treatments;

DELETE FROM schema_migrations WHERE version = '015_current_hospital_treatments.sql';
