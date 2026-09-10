CREATE TABLE workflow_metric_events (
    id TEXT PRIMARY KEY,
    episode_id TEXT REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    metric_type TEXT NOT NULL CHECK (metric_type IN (
        'VISIT_PREPARATION_STARTED', 'VISIT_PREPARATION_COMPLETED',
        'ROUND_SHEET_EXPORTED'
    )),
    correlation_id TEXT,
    value_seconds INTEGER CHECK (value_seconds IS NULL OR value_seconds >= 0),
    metadata_json TEXT NOT NULL DEFAULT '{}',
    occurred_at TEXT NOT NULL
) STRICT;

CREATE INDEX workflow_metric_events_team_idx
ON workflow_metric_events(team_id, metric_type, occurred_at DESC);

CREATE INDEX workflow_metric_events_episode_idx
ON workflow_metric_events(team_id, episode_id, user_id, occurred_at DESC);

UPDATE team_memberships
SET capabilities_json = json_insert(
    json_insert(capabilities_json, '$[#]', 'contingency:read'),
    '$[#]', 'metrics:write'
)
WHERE NOT EXISTS (
    SELECT 1 FROM json_each(team_memberships.capabilities_json)
    WHERE value = 'contingency:read'
);
