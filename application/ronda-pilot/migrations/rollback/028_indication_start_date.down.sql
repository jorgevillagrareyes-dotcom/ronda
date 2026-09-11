-- Reversa solo para desarrollo y pruebas.

ALTER TABLE indication_entries DROP COLUMN started_on;

DELETE FROM schema_migrations WHERE version = '028_indication_start_date.sql';
