-- WardOS 0.9 · Bloque D: un único campo visible de tratante.
-- Es el nombre escrito por el profesional, no una cuenta de WardOS: el tratante
-- habitualmente no usa la aplicación. No sustituye ni modifica la responsabilidad
-- de seguimiento ni el historial de traspasos, que siguen siendo del modelo de equipo.

ALTER TABLE hospital_episodes ADD COLUMN attending_name TEXT
    CHECK (attending_name IS NULL OR length(attending_name) <= 200);
