-- Ronda 0.9 · Hoja de indicaciones.
--
-- Decisión de Jorge del 11-09-2026: el módulo de tratamiento era difícil de llenar porque
-- pedía clasificar cada cosa antes de escribirla. Una hoja de indicaciones se llena en el
-- orden en que se piensa y se dicta, siempre el mismo, y por eso ese orden es fijo.
--
-- El orden lo dio Jorge: reposo, régimen, oxígeno, volemización, antibióticos, analgesia,
-- tratamiento de patologías de base, profilaxis tromboembólica, control de signos, medias
-- antiembólicas y otros. Se agregaron aislamiento, curaciones y drenajes, y kinesioterapia,
-- que son indicaciones diarias del mismo tipo y faltaban.
--
-- Una fila por sección y por episodio. Vacía significa vacía: la sección sin texto no se
-- muestra ni se imprime, que es lo que pidió Jorge. Ronda no rellena ninguna por inferencia
-- ni copia la del día anterior.
--
-- Esto NO reemplaza `hospital_treatments`: ahí sigue viviendo el medicamento estructurado
-- con su dosis, vía y frecuencia, que es lo que permite contar días de antimicrobiano y
-- detectar duplicados. La hoja de indicaciones es lo que se dicta en la visita.

CREATE TABLE indication_entries (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    section_code TEXT NOT NULL,
    text TEXT NOT NULL CHECK (length(trim(text)) BETWEEN 1 AND 2000),
    created_by TEXT NOT NULL REFERENCES users(id),
    updated_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    UNIQUE(episode_id, section_code)
) STRICT;

CREATE INDEX indication_entries_episode_idx
ON indication_entries(team_id, episode_id);

-- Cada corrección conserva el valor anterior, igual que el resto de la ficha.
--
-- `entry_id` no lleva clave foránea a propósito: vaciar una sección borra su fila, y el
-- texto que tenía antes tiene que sobrevivir a ese borrado. Si la revisión dependiera de
-- la fila viva, borrar una indicación borraría también la prueba de que existió.
CREATE TABLE indication_entry_revisions (
    id TEXT PRIMARY KEY,
    entry_id TEXT NOT NULL,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    version INTEGER NOT NULL CHECK (version >= 1),
    text TEXT NOT NULL,
    changed_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    UNIQUE(entry_id, version)
) STRICT;
