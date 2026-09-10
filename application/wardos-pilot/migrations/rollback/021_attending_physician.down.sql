-- Reversa solo para desarrollo y pruebas. No ejecutar sobre la base del piloto.

ALTER TABLE hospital_episodes DROP COLUMN attending_name;

DELETE FROM schema_migrations WHERE version = '021_attending_physician.sql';
