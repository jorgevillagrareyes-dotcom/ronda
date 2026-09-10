-- Tratamiento hospitalario actual, consignado explícitamente por el profesional.
-- No representa una prescripción ni modifica el sistema hospitalario.

CREATE TABLE hospital_treatments (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 200),
    dose TEXT CHECK (dose IS NULL OR length(dose) <= 120),
    route TEXT CHECK (route IS NULL OR length(route) <= 80),
    frequency TEXT CHECK (frequency IS NULL OR length(frequency) <= 120),
    indication TEXT CHECK (indication IS NULL OR length(indication) <= 500),
    started_at TEXT,
    ended_at TEXT,
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','COMPLETED','CANCELLED')),
    created_by TEXT NOT NULL REFERENCES users(id),
    updated_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    CHECK (ended_at IS NULL OR started_at IS NULL OR ended_at >= started_at)
) STRICT;

CREATE INDEX idx_hospital_treatments_episode
ON hospital_treatments(team_id, episode_id, status, created_at DESC);

CREATE TABLE hospital_treatment_revisions (
    id TEXT PRIMARY KEY,
    treatment_id TEXT NOT NULL REFERENCES hospital_treatments(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    version INTEGER NOT NULL CHECK (version >= 1),
    change_reason TEXT NOT NULL CHECK (length(trim(change_reason)) BETWEEN 3 AND 500),
    snapshot_json TEXT NOT NULL CHECK (json_valid(snapshot_json)),
    changed_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    UNIQUE(treatment_id, version)
) STRICT;
