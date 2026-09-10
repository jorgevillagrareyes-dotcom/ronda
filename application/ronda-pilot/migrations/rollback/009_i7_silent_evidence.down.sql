DROP INDEX IF EXISTS clinical_suggestion_evaluations_episode_idx;
DROP TABLE IF EXISTS clinical_suggestion_evaluations;
DROP INDEX IF EXISTS evidence_library_entries_lookup_idx;
DROP TABLE IF EXISTS evidence_library_entries;
DROP TABLE IF EXISTS evidence_library_settings;

UPDATE team_memberships
SET capabilities_json = (
    SELECT json_group_array(value)
    FROM json_each(team_memberships.capabilities_json)
    WHERE value NOT IN ('evidence:read', 'evidence:evaluate', 'evidence:configure')
);

DELETE FROM schema_migrations WHERE version = '009_i7_silent_evidence.sql';
