-- WardOS 0.9 · Bloque 2: estudios y procedimientos con flujo clínico simple.

ALTER TABLE imaging_records ADD COLUMN workflow_status TEXT NOT NULL DEFAULT 'RESULT_AVAILABLE'
    CHECK (workflow_status IN ('PENDING','PERFORMED','RESULT_AVAILABLE'));
ALTER TABLE imaging_records ADD COLUMN relevant_finding INTEGER NOT NULL DEFAULT 0
    CHECK (relevant_finding IN (0, 1));

UPDATE imaging_records
SET workflow_status = CASE
    WHEN report_text IS NOT NULL OR human_summary IS NOT NULL THEN 'RESULT_AVAILABLE'
    ELSE 'PERFORMED'
END;

CREATE TABLE imaging_capture_drafts (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    content_json TEXT NOT NULL CHECK (json_valid(content_json)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    UNIQUE(episode_id, user_id)
) STRICT;

CREATE INDEX idx_imaging_capture_drafts_scope
ON imaging_capture_drafts(team_id, episode_id, user_id);
