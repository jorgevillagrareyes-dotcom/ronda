DROP INDEX IF EXISTS episode_handoffs_episode_idx;
DROP TABLE IF EXISTS episode_handoffs;
DROP INDEX IF EXISTS episode_user_reviews_lookup_idx;
DROP TABLE IF EXISTS episode_user_reviews;
DROP INDEX IF EXISTS episodes_responsible_idx;

ALTER TABLE hospital_episodes DROP COLUMN responsibility_version;
ALTER TABLE hospital_episodes DROP COLUMN responsible_user_id;

UPDATE team_memberships
SET capabilities_json = (
    SELECT json_group_array(value)
    FROM json_each(team_memberships.capabilities_json)
    WHERE value NOT IN ('continuity:read', 'continuity:write')
);

DELETE FROM schema_migrations WHERE version = '007_i5_continuity.sql';
