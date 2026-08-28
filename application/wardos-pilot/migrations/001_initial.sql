CREATE TABLE organizations (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    synthetic_only INTEGER NOT NULL DEFAULT 1 CHECK (synthetic_only = 1),
    created_at TEXT NOT NULL
) STRICT;

CREATE TABLE care_teams (
    id TEXT PRIMARY KEY,
    organization_id TEXT NOT NULL REFERENCES organizations(id),
    name TEXT NOT NULL,
    service TEXT NOT NULL DEFAULT 'Cirugía',
    active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
    created_at TEXT NOT NULL
) STRICT;

CREATE TABLE users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    display_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    professional_type TEXT NOT NULL DEFAULT 'médico',
    active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
) STRICT;

CREATE TABLE team_memberships (
    id TEXT PRIMARY KEY,
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    capabilities_json TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
    created_at TEXT NOT NULL,
    UNIQUE(team_id, user_id)
) STRICT;

CREATE TABLE sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    token_hash TEXT NOT NULL UNIQUE,
    csrf_token TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    revoked_at TEXT,
    user_agent TEXT NOT NULL DEFAULT ''
) STRICT;

CREATE INDEX sessions_active_idx ON sessions(token_hash, expires_at)
WHERE revoked_at IS NULL;

CREATE TABLE patients (
    id TEXT PRIMARY KEY,
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    display_alias TEXT NOT NULL,
    age_years INTEGER CHECK (age_years IS NULL OR age_years BETWEEN 0 AND 120),
    fictional_confirmed INTEGER NOT NULL CHECK (fictional_confirmed = 1),
    created_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
) STRICT;

CREATE INDEX patients_team_idx ON patients(team_id, updated_at DESC);

CREATE TABLE hospital_episodes (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL REFERENCES patients(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    status TEXT NOT NULL DEFAULT 'ACTIVE'
        CHECK (status IN ('DRAFT', 'ACTIVE', 'TRANSFER', 'DISCHARGED', 'CANCELLED')),
    care_pathway TEXT CHECK (care_pathway IN ('URGENT', 'ELECTIVE')),
    admission_date TEXT,
    reason_for_admission TEXT,
    location TEXT,
    created_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
) STRICT;

CREATE INDEX episodes_team_status_idx
ON hospital_episodes(team_id, status, updated_at DESC);

CREATE TABLE round_priorities (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    priority TEXT NOT NULL DEFAULT 'UNSET'
        CHECK (priority IN ('CRITICAL', 'HIGH', 'ROUTINE', 'LOW', 'UNSET')),
    reason TEXT,
    updated_at TEXT NOT NULL,
    UNIQUE(episode_id, user_id)
) STRICT;

CREATE TABLE audit_events (
    id TEXT PRIMARY KEY,
    occurred_at TEXT NOT NULL,
    actor_user_id TEXT REFERENCES users(id),
    team_id TEXT REFERENCES care_teams(id),
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT,
    request_id TEXT NOT NULL,
    before_json TEXT,
    after_json TEXT,
    metadata_json TEXT NOT NULL DEFAULT '{}'
) STRICT;

CREATE INDEX audit_team_time_idx ON audit_events(team_id, occurred_at DESC);
CREATE INDEX audit_entity_idx ON audit_events(entity_type, entity_id, occurred_at DESC);

