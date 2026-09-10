ALTER TABLE hospital_episodes
ADD COLUMN responsible_user_id TEXT REFERENCES users(id);

ALTER TABLE hospital_episodes
ADD COLUMN responsibility_version INTEGER NOT NULL DEFAULT 1 CHECK (responsibility_version >= 1);

UPDATE hospital_episodes
SET responsible_user_id = created_by
WHERE responsible_user_id IS NULL;

CREATE INDEX episodes_responsible_idx
ON hospital_episodes(team_id, responsible_user_id, status, updated_at DESC);

CREATE TABLE episode_user_reviews (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    last_reviewed_at TEXT NOT NULL,
    last_audit_event_id TEXT REFERENCES audit_events(id),
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE(episode_id, user_id)
) STRICT;

CREATE INDEX episode_user_reviews_lookup_idx
ON episode_user_reviews(team_id, user_id, episode_id, last_reviewed_at DESC);

CREATE TABLE episode_handoffs (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    from_user_id TEXT NOT NULL REFERENCES users(id),
    to_user_id TEXT NOT NULL REFERENCES users(id),
    summary TEXT NOT NULL CHECK (length(summary) BETWEEN 3 AND 4000),
    open_tasks_snapshot_json TEXT NOT NULL,
    handed_off_by TEXT NOT NULL REFERENCES users(id),
    handed_off_at TEXT NOT NULL,
    responsibility_version_before INTEGER NOT NULL CHECK (responsibility_version_before >= 1),
    responsibility_version_after INTEGER NOT NULL
        CHECK (responsibility_version_after = responsibility_version_before + 1),
    CHECK (from_user_id <> to_user_id)
) STRICT;

CREATE INDEX episode_handoffs_episode_idx
ON episode_handoffs(team_id, episode_id, handed_off_at DESC);

UPDATE team_memberships
SET capabilities_json = json_insert(
    json_insert(capabilities_json, '$[#]', 'continuity:read'),
    '$[#]', 'continuity:write'
)
WHERE NOT EXISTS (
    SELECT 1 FROM json_each(team_memberships.capabilities_json)
    WHERE value = 'continuity:read'
);
