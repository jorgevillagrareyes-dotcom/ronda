-- Ronda 0.9 · Indicaciones tipo por patología.
--
-- Jorge, primer día de uso: «un apartado para crear algoritmos terapeuticos, me refiero a
-- indicaciones de base que sean el prototipo donde el clinico debera modificar para
-- ajustarlo a cada paciente». Vive junto a los algoritmos diagnósticos y terapéuticos.
--
-- Una plantilla es material de consulta escrito por el equipo, igual que un algoritmo: no
-- es evidencia, no es una recomendación de Ronda y no se aplica sola. Alguien la escribe,
-- alguien decide usarla, y lo que queda en la ficha es lo que ese alguien dejó escrito.
--
-- Regla al aplicarla, que es la que la hace segura: **solo escribe en secciones vacías**.
-- Nunca sobrescribe una indicación ya escrita, porque esa indicación la dictó una persona
-- para este paciente y una plantilla no sabe nada de este paciente.
--
-- Pertenece al equipo y no al usuario: el internado es rotativo, y las indicaciones típicas
-- de una colecistectomía no deberían irse con quien cambia de servicio.

CREATE TABLE indication_templates (
    id TEXT PRIMARY KEY,
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 2 AND 160),
    normalized_name TEXT NOT NULL CHECK (length(trim(normalized_name)) BETWEEN 2 AND 160),
    notes TEXT,
    created_by TEXT NOT NULL REFERENCES users(id),
    updated_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    UNIQUE(team_id, normalized_name)
) STRICT;

-- Una fila por sección escrita. Lo que la plantilla deja vacío no propone nada: igual que
-- en la hoja del paciente, vacío significa que no se indica.
CREATE TABLE indication_template_entries (
    id TEXT PRIMARY KEY,
    template_id TEXT NOT NULL REFERENCES indication_templates(id) ON DELETE CASCADE,
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    section_code TEXT NOT NULL,
    text TEXT NOT NULL CHECK (length(trim(text)) BETWEEN 1 AND 2000),
    UNIQUE(template_id, section_code)
) STRICT;

CREATE INDEX indication_template_entries_template_idx
ON indication_template_entries(team_id, template_id);
