-- Reversa solo para desarrollo y pruebas.

DROP INDEX IF EXISTS indication_entries_episode_idx;
DROP TABLE IF EXISTS indication_entry_revisions;
DROP TABLE IF EXISTS indication_entries;

DELETE FROM schema_migrations WHERE version = '026_indication_sheet.sql';
