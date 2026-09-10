-- Solo para bases sintéticas descartables de desarrollo/prueba.
DROP TABLE IF EXISTS evolution_copy_events;
DROP TABLE IF EXISTS evolution_draft_revisions;
DROP TABLE IF EXISTS evolution_drafts;
DROP TABLE IF EXISTS imaging_state_transitions;
DROP TABLE IF EXISTS imaging_record_revisions;
DROP TABLE IF EXISTS imaging_records;
DROP TABLE IF EXISTS antimicrobial_course_revisions;
DROP TABLE IF EXISTS antimicrobial_courses;

UPDATE team_memberships
SET capabilities_json = (
    SELECT json_group_array(value)
    FROM json_each(team_memberships.capabilities_json)
    WHERE value NOT IN ('composition:read','evolution:write','imaging:write','treatment:write')
);

DELETE FROM schema_migrations WHERE version = '006_i4_visit_evolution.sql';
