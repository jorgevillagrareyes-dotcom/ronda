DROP INDEX IF EXISTS workflow_metric_events_episode_idx;
DROP INDEX IF EXISTS workflow_metric_events_team_idx;
DROP TABLE IF EXISTS workflow_metric_events;

UPDATE team_memberships
SET capabilities_json = (
    SELECT json_group_array(value)
    FROM json_each(team_memberships.capabilities_json)
    WHERE value NOT IN ('contingency:read', 'metrics:write')
);

DELETE FROM schema_migrations WHERE version = '008_i6_contingency_metrics.sql';
