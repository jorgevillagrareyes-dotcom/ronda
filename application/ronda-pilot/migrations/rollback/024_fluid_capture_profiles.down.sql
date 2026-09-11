-- Reversa solo para desarrollo y pruebas. No ejecutar sobre la base del piloto:
-- borraría exámenes del catálogo y, con ellos, cualquier resultado que los use.

DELETE FROM lab_panel_template_items WHERE panel_id IN (
    'panel-fluid-pleural','panel-fluid-ascitic','panel-fluid-csf'
);

DELETE FROM lab_panel_template_items WHERE analyte_id IN (
    'analyte-fluid-appearance','analyte-fluid-pmn-pct','analyte-fluid-pmn-abs',
    'analyte-fluid-mononuclear-pct','analyte-fluid-rbc','analyte-fluid-albumin',
    'analyte-fluid-cholesterol','analyte-fluid-triglycerides','analyte-fluid-amylase',
    'analyte-fluid-lactate','analyte-fluid-gram','analyte-fluid-culture',
    'analyte-fluid-pcr','analyte-fluid-mycobacteria'
);

DELETE FROM lab_panel_templates WHERE id IN (
    'panel-fluid-pleural','panel-fluid-ascitic','panel-fluid-csf'
);

DELETE FROM analyte_catalog WHERE id IN (
    'analyte-fluid-appearance','analyte-fluid-pmn-pct','analyte-fluid-pmn-abs',
    'analyte-fluid-mononuclear-pct','analyte-fluid-rbc','analyte-fluid-albumin',
    'analyte-fluid-cholesterol','analyte-fluid-triglycerides','analyte-fluid-amylase',
    'analyte-fluid-lactate','analyte-fluid-gram','analyte-fluid-culture',
    'analyte-fluid-pcr','analyte-fluid-mycobacteria'
);

DELETE FROM schema_migrations WHERE version = '024_fluid_capture_profiles.sql';
