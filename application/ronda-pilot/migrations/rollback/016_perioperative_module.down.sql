DROP TABLE IF EXISTS perioperative_record_revisions;
DROP TABLE IF EXISTS perioperative_records;

UPDATE team_memberships
SET capabilities_json = (
    SELECT COALESCE(json_group_array(value), json('[]'))
    FROM json_each(team_memberships.capabilities_json)
    WHERE value NOT IN ('perioperative:read', 'perioperative:write')
);

DELETE FROM schema_migrations WHERE version = '016_perioperative_module.sql';
