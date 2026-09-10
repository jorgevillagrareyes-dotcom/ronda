-- Intervalos de suspensión temporal de un tratamiento hospitalario activo.

CREATE TABLE hospital_treatment_suspensions (
    id TEXT PRIMARY KEY,
    treatment_id TEXT NOT NULL REFERENCES hospital_treatments(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    suspended_at TEXT NOT NULL,
    reason TEXT NOT NULL CHECK (length(trim(reason)) BETWEEN 3 AND 1000),
    planned_resume_at TEXT,
    resumed_at TEXT,
    resume_note TEXT CHECK (resume_note IS NULL OR length(resume_note) <= 1000),
    created_by TEXT NOT NULL REFERENCES users(id),
    resumed_by TEXT REFERENCES users(id),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    CHECK (planned_resume_at IS NULL OR planned_resume_at >= suspended_at),
    CHECK (resumed_at IS NULL OR resumed_at >= suspended_at)
) STRICT;

CREATE UNIQUE INDEX idx_one_open_treatment_suspension
ON hospital_treatment_suspensions(treatment_id) WHERE resumed_at IS NULL;

CREATE INDEX idx_treatment_suspensions_episode
ON hospital_treatment_suspensions(team_id, episode_id, suspended_at DESC);

CREATE TABLE hospital_treatment_suspension_revisions (
    id TEXT PRIMARY KEY,
    suspension_id TEXT NOT NULL REFERENCES hospital_treatment_suspensions(id),
    treatment_id TEXT NOT NULL REFERENCES hospital_treatments(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    version INTEGER NOT NULL CHECK (version >= 1),
    change_reason TEXT NOT NULL CHECK (length(trim(change_reason)) BETWEEN 3 AND 500),
    snapshot_json TEXT NOT NULL CHECK (json_valid(snapshot_json)),
    changed_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    UNIQUE(suspension_id, version)
) STRICT;
