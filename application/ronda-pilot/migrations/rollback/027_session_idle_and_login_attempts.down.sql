-- Reversa solo para desarrollo y pruebas.

DROP TABLE IF EXISTS login_attempts;
ALTER TABLE sessions DROP COLUMN last_seen_at;

DELETE FROM schema_migrations WHERE version = '027_session_idle_and_login_attempts.sql';
