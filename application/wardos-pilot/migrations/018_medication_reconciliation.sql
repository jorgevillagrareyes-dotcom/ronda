-- Conciliación itemizada de medicamentos habituales.
-- No crea ni modifica tratamientos hospitalarios automáticamente.

CREATE TABLE medication_reconciliations (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    medication_name TEXT NOT NULL CHECK (length(trim(medication_name)) BETWEEN 1 AND 200),
    home_dose TEXT CHECK (home_dose IS NULL OR length(home_dose) <= 120),
    home_route TEXT CHECK (home_route IS NULL OR length(home_route) <= 80),
    home_frequency TEXT CHECK (home_frequency IS NULL OR length(home_frequency) <= 120),
    decision TEXT NOT NULL DEFAULT 'PENDING_REVIEW' CHECK (decision IN (
        'PENDING_REVIEW','CONTINUED','TEMPORARILY_HELD','STOPPED','SUBSTITUTED'
    )),
    decision_reason TEXT CHECK (decision_reason IS NULL OR length(decision_reason) <= 1000),
    linked_treatment_id TEXT REFERENCES hospital_treatments(id),
    created_by TEXT NOT NULL REFERENCES users(id),
    updated_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
) STRICT;

CREATE INDEX idx_medication_reconciliation_episode
ON medication_reconciliations(team_id, episode_id, decision, created_at);

CREATE TABLE medication_reconciliation_revisions (
    id TEXT PRIMARY KEY,
    reconciliation_id TEXT NOT NULL REFERENCES medication_reconciliations(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    version INTEGER NOT NULL CHECK (version >= 1),
    change_reason TEXT NOT NULL CHECK (length(trim(change_reason)) BETWEEN 3 AND 500),
    snapshot_json TEXT NOT NULL CHECK (json_valid(snapshot_json)),
    changed_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    UNIQUE(reconciliation_id, version)
) STRICT;
