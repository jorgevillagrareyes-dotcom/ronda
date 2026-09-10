-- Ronda 0.9 · Bloque B: exámenes favoritos del usuario.
-- Vive junto a la unidad predeterminada porque comparte alcance —usuario y equipo—,
-- versión optimista y auditoría. No es un catálogo nuevo ni cambia el del equipo.

ALTER TABLE user_analyte_preferences ADD COLUMN favorite INTEGER NOT NULL DEFAULT 0
    CHECK (favorite IN (0, 1));
