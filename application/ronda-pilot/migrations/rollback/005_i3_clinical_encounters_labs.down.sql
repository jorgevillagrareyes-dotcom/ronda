-- SOLO desarrollo/pruebas con datos ficticios descartables.
DROP TABLE lab_text_extraction_draft_revisions;
DROP TABLE lab_text_extraction_drafts;
DROP TABLE lab_panel_draft_revisions;
DROP TABLE lab_panel_drafts;
DROP TABLE lab_result_state_transitions;
DROP TABLE lab_result_revisions;
DROP TABLE lab_results;
DROP TABLE lab_panel_template_items;
DROP TABLE lab_panel_templates;
DROP TABLE analyte_catalog;
DROP TABLE clinical_device_revisions;
DROP TABLE clinical_devices;
DROP TABLE clinical_encounter_revisions;
DROP TABLE clinical_encounter_component_revisions;
DROP TABLE clinical_encounter_components;
DROP TABLE clinical_encounters;
DROP TABLE device_type_catalog;

UPDATE team_memberships
SET capabilities_json = (
    SELECT json_group_array(value)
    FROM json_each(team_memberships.capabilities_json)
    WHERE value NOT IN ('clinical:read','encounter:write','lab:write')
);

DELETE FROM schema_migrations WHERE version = '005_i3_clinical_encounters_labs.sql';
