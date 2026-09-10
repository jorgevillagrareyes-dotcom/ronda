-- WardOS I4: resumen de visita, antimicrobianos, imagen manual y evolución asistida.
-- Toda tabla contiene solo datos ficticios durante el piloto.

CREATE TABLE antimicrobial_courses (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    agent_name TEXT NOT NULL CHECK (length(trim(agent_name)) BETWEEN 1 AND 160),
    route TEXT CHECK (route IS NULL OR length(route) <= 80),
    indication TEXT CHECK (indication IS NULL OR length(indication) <= 500),
    started_at TEXT NOT NULL,
    ended_at TEXT,
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','COMPLETED','CANCELLED')),
    created_by TEXT NOT NULL REFERENCES users(id),
    updated_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    CHECK (ended_at IS NULL OR ended_at >= started_at)
) STRICT;

CREATE INDEX idx_antimicrobial_episode ON antimicrobial_courses(team_id, episode_id, status, started_at);

CREATE TABLE antimicrobial_course_revisions (
    id TEXT PRIMARY KEY,
    course_id TEXT NOT NULL REFERENCES antimicrobial_courses(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    version INTEGER NOT NULL CHECK (version >= 1),
    change_reason TEXT NOT NULL CHECK (length(trim(change_reason)) BETWEEN 3 AND 500),
    snapshot_json TEXT NOT NULL CHECK (json_valid(snapshot_json)),
    changed_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    UNIQUE(course_id, version)
) STRICT;

CREATE TABLE imaging_records (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    study_type TEXT NOT NULL CHECK (length(trim(study_type)) BETWEEN 1 AND 160),
    body_region TEXT CHECK (body_region IS NULL OR length(body_region) <= 160),
    study_datetime TEXT,
    source_reference TEXT CHECK (source_reference IS NULL OR length(source_reference) <= 500),
    report_text TEXT CHECK (report_text IS NULL OR length(report_text) <= 12000),
    human_summary TEXT CHECK (human_summary IS NULL OR length(human_summary) <= 4000),
    status TEXT NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE','REVIEWED','INCORPORATED')),
    author_user_id TEXT NOT NULL REFERENCES users(id),
    updated_by TEXT NOT NULL REFERENCES users(id),
    correction_reason TEXT CHECK (correction_reason IS NULL OR length(correction_reason) <= 500),
    corrects_version INTEGER,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
) STRICT;

CREATE INDEX idx_imaging_episode ON imaging_records(team_id, episode_id, study_datetime, created_at);

CREATE TABLE imaging_record_revisions (
    id TEXT PRIMARY KEY,
    imaging_record_id TEXT NOT NULL REFERENCES imaging_records(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    version INTEGER NOT NULL CHECK (version >= 1),
    previous_version INTEGER,
    change_kind TEXT NOT NULL CHECK (change_kind IN ('CREATED','CORRECTED','TRANSITIONED')),
    change_reason TEXT NOT NULL CHECK (length(trim(change_reason)) BETWEEN 3 AND 500),
    snapshot_json TEXT NOT NULL CHECK (json_valid(snapshot_json)),
    changed_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    UNIQUE(imaging_record_id, version)
) STRICT;

CREATE TABLE imaging_state_transitions (
    id TEXT PRIMARY KEY,
    imaging_record_id TEXT NOT NULL REFERENCES imaging_records(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    from_status TEXT,
    to_status TEXT NOT NULL CHECK (to_status IN ('AVAILABLE','REVIEWED','INCORPORATED')),
    reason TEXT NOT NULL CHECK (length(trim(reason)) BETWEEN 3 AND 500),
    actor_user_id TEXT NOT NULL REFERENCES users(id),
    occurred_at TEXT NOT NULL,
    version_before INTEGER NOT NULL CHECK (version_before >= 0),
    version_after INTEGER NOT NULL CHECK (version_after >= 1)
) STRICT;

CREATE TABLE evolution_drafts (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    encounter_id TEXT NOT NULL REFERENCES clinical_encounters(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    format TEXT NOT NULL CHECK (format IN ('BRIEF','VISIT','COMPLETE')),
    status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','REGISTERED_INTERNAL','COPIED','CORRECTED')),
    content_json TEXT NOT NULL CHECK (json_valid(content_json)),
    source_snapshot_json TEXT NOT NULL CHECK (json_valid(source_snapshot_json)),
    warnings_json TEXT NOT NULL CHECK (json_valid(warnings_json)),
    author_user_id TEXT NOT NULL REFERENCES users(id),
    updated_by TEXT NOT NULL REFERENCES users(id),
    registered_at TEXT,
    copied_at TEXT,
    correction_reason TEXT CHECK (correction_reason IS NULL OR length(correction_reason) <= 500),
    corrects_version INTEGER,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
) STRICT;

CREATE INDEX idx_evolution_episode ON evolution_drafts(team_id, episode_id, updated_at DESC);

CREATE TABLE evolution_draft_revisions (
    id TEXT PRIMARY KEY,
    evolution_draft_id TEXT NOT NULL REFERENCES evolution_drafts(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    version INTEGER NOT NULL CHECK (version >= 1),
    previous_version INTEGER,
    change_kind TEXT NOT NULL CHECK (change_kind IN ('COMPOSED','DRAFT_SAVED','REGISTERED_INTERNAL','COPIED','CORRECTED')),
    change_reason TEXT NOT NULL CHECK (length(trim(change_reason)) BETWEEN 3 AND 500),
    snapshot_json TEXT NOT NULL CHECK (json_valid(snapshot_json)),
    changed_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    UNIQUE(evolution_draft_id, version)
) STRICT;

CREATE TABLE evolution_copy_events (
    id TEXT PRIMARY KEY,
    evolution_draft_id TEXT NOT NULL REFERENCES evolution_drafts(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    copied_version INTEGER NOT NULL CHECK (copied_version >= 1),
    content_sha256 TEXT NOT NULL CHECK (length(content_sha256) = 64),
    actor_user_id TEXT NOT NULL REFERENCES users(id),
    copied_at TEXT NOT NULL,
    official_registration INTEGER NOT NULL DEFAULT 0 CHECK (official_registration = 0)
) STRICT;

UPDATE team_memberships
SET capabilities_json = json_insert(
    json_insert(
        json_insert(
            json_insert(capabilities_json, '$[#]', 'composition:read'),
            '$[#]', 'evolution:write'
        ), '$[#]', 'imaging:write'
    ), '$[#]', 'treatment:write'
)
WHERE active = 1
  AND NOT EXISTS (SELECT 1 FROM json_each(capabilities_json) WHERE value = 'composition:read');
