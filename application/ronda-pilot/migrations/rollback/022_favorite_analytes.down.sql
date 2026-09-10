-- Reversa solo para desarrollo y pruebas. No ejecutar sobre la base del piloto.

ALTER TABLE user_analyte_preferences DROP COLUMN favorite;

DELETE FROM schema_migrations WHERE version = '022_favorite_analytes.sql';
