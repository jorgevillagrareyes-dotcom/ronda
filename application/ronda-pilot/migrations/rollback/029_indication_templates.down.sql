-- Reversa solo para desarrollo y pruebas.

DROP INDEX IF EXISTS indication_template_entries_template_idx;
DROP TABLE IF EXISTS indication_template_entries;
DROP TABLE IF EXISTS indication_templates;

DELETE FROM schema_migrations WHERE version = '029_indication_templates.sql';
