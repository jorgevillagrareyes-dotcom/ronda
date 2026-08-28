-- Reversión de esquema solo para desarrollo/pruebas con datos sintéticos.
-- Debe existir un respaldo antes de ejecutarla: elimina las tablas introducidas por I1.
DROP TABLE episode_state_transitions;
DROP TABLE episode_intake_items;
DROP TABLE episode_revisions;
ALTER TABLE round_priorities DROP COLUMN version;
DELETE FROM schema_migrations WHERE version = '002_i1_episode_lifecycle.sql';
