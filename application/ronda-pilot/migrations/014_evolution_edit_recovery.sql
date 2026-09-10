-- WardOS 0.9 · Protección P0 del texto SOAP mientras el profesional edita.

CREATE TABLE evolution_edit_buffers (
    id TEXT PRIMARY KEY,
    evolution_draft_id TEXT NOT NULL REFERENCES evolution_drafts(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    edited_texts_json TEXT NOT NULL CHECK (json_valid(edited_texts_json)),
    draft_version INTEGER NOT NULL CHECK (draft_version >= 1),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    UNIQUE(evolution_draft_id, user_id)
) STRICT;

CREATE INDEX idx_evolution_edit_buffers_scope
ON evolution_edit_buffers(team_id, episode_id, user_id);
