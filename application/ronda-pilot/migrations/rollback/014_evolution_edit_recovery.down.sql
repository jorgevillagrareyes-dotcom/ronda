DROP TABLE IF EXISTS evolution_edit_buffers;

DELETE FROM schema_migrations
WHERE version = '014_evolution_edit_recovery.sql';
