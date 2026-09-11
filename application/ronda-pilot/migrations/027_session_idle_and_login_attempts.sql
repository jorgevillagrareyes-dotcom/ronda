-- Ronda 0.9 · Bloqueo por inactividad y límite de intentos de contraseña.
--
-- Dos riesgos que la revisión de seguridad del 11-09-2026 dejó declarados y sin corregir.
--
-- INACTIVIDAD. La sesión duraba lo configurado —horas— sin volver a pedir nada. Un equipo
-- de sala queda desatendido entre paciente y paciente; quien pase después abre la ficha de
-- alguien. Ahora cada petición marca la última actividad y una sesión inactiva más allá
-- del límite deja de resolver, sin borrar nada: el usuario vuelve a entrar y sus datos
-- están intactos.
--
-- INTENTOS. Sin límite, probar contraseñas contra la base local era gratis. Se registran
-- los intentos fallidos por correo y se bloquea temporalmente tras varios seguidos. El
-- bloqueo es por tiempo y no deja al usuario fuera de su propia aplicación para siempre.

ALTER TABLE sessions ADD COLUMN last_seen_at TEXT;

-- Las sesiones que ya existían se consideran activas desde su creación: no se las expulsa
-- por un campo que no existía cuando se abrieron.
UPDATE sessions SET last_seen_at = created_at WHERE last_seen_at IS NULL;

CREATE TABLE login_attempts (
    email TEXT PRIMARY KEY,
    failed_count INTEGER NOT NULL DEFAULT 0 CHECK (failed_count >= 0),
    first_failure_at TEXT,
    locked_until TEXT
) STRICT;
