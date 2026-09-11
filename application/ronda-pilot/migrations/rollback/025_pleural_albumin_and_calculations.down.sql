-- Reversa solo para desarrollo y pruebas.

DELETE FROM lab_panel_template_items
 WHERE panel_id = 'panel-fluid-pleural'
   AND analyte_id IN ('analyte-fluid-albumin','analyte-albumin');

UPDATE lab_panel_template_items
   SET display_order = display_order - 2
 WHERE panel_id = 'panel-fluid-pleural' AND display_order >= 8;

DELETE FROM schema_migrations WHERE version = '025_pleural_albumin_and_calculations.sql';
