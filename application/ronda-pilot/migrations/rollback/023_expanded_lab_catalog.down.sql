-- Reversa solo para desarrollo y pruebas. No ejecutar sobre la base del piloto:
-- borraría exámenes del catálogo y, con ellos, cualquier resultado que los use.

DELETE FROM lab_panel_template_items WHERE panel_id IN (
    'panel-coagulation','panel-biochemistry','panel-urine','panel-lipids',
    'panel-anemia','panel-cardiac','panel-fluid-study','panel-thyroid'
);

DELETE FROM lab_panel_template_items WHERE analyte_id IN (
    SELECT id FROM analyte_catalog WHERE category IN ('ORINA','MICROBIOLOGIA','LIQUIDOS')
       OR id IN ('analyte-hct','analyte-rbc','analyte-mcv','analyte-mch','analyte-mchc','analyte-rdw',
                 'analyte-neutrophils-pct','analyte-neutrophils-abs','analyte-lymphocytes-pct',
                 'analyte-lymphocytes-abs','analyte-monocytes-pct','analyte-eosinophils-pct',
                 'analyte-reticulocytes','analyte-esr','analyte-procalcitonin','analyte-urea',
                 'analyte-uric-acid','analyte-creatinine-clearance','analyte-calcium',
                 'analyte-ionized-calcium','analyte-magnesium','analyte-phosphorus',
                 'analyte-bilirubin-direct','analyte-bilirubin-indirect','analyte-total-protein',
                 'analyte-globulin','analyte-ammonia','analyte-pt','analyte-pt-pct','analyte-aptt',
                 'analyte-fibrinogen','analyte-d-dimer','analyte-hba1c','analyte-ldh','analyte-ck',
                 'analyte-ck-mb','analyte-troponin','analyte-amylase','analyte-lipase',
                 'analyte-cholesterol-total','analyte-hdl','analyte-ldl','analyte-triglycerides',
                 'analyte-prealbumin','analyte-ferritin','analyte-serum-iron',
                 'analyte-transferrin-sat','analyte-b12','analyte-folate','analyte-tsh',
                 'analyte-free-t4','analyte-base-excess','analyte-o2-sat','analyte-fio2')
);

DELETE FROM lab_panel_templates WHERE id IN (
    'panel-coagulation','panel-biochemistry','panel-urine','panel-lipids',
    'panel-anemia','panel-cardiac','panel-fluid-study','panel-thyroid'
);

DELETE FROM analyte_catalog WHERE category IN ('ORINA','MICROBIOLOGIA','LIQUIDOS')
   OR id IN ('analyte-hct','analyte-rbc','analyte-mcv','analyte-mch','analyte-mchc','analyte-rdw',
             'analyte-neutrophils-pct','analyte-neutrophils-abs','analyte-lymphocytes-pct',
             'analyte-lymphocytes-abs','analyte-monocytes-pct','analyte-eosinophils-pct',
             'analyte-reticulocytes','analyte-esr','analyte-procalcitonin','analyte-urea',
             'analyte-uric-acid','analyte-creatinine-clearance','analyte-calcium',
             'analyte-ionized-calcium','analyte-magnesium','analyte-phosphorus',
             'analyte-bilirubin-direct','analyte-bilirubin-indirect','analyte-total-protein',
             'analyte-globulin','analyte-ammonia','analyte-pt','analyte-pt-pct','analyte-aptt',
             'analyte-fibrinogen','analyte-d-dimer','analyte-hba1c','analyte-ldh','analyte-ck',
             'analyte-ck-mb','analyte-troponin','analyte-amylase','analyte-lipase',
             'analyte-cholesterol-total','analyte-hdl','analyte-ldl','analyte-triglycerides',
             'analyte-prealbumin','analyte-ferritin','analyte-serum-iron',
             'analyte-transferrin-sat','analyte-b12','analyte-folate','analyte-tsh',
             'analyte-free-t4','analyte-base-excess','analyte-o2-sat','analyte-fio2');

DELETE FROM schema_migrations WHERE version = '023_expanded_lab_catalog.sql';
