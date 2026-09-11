-- Ronda 0.9 · Catálogo de laboratorio ampliado para el piloto.
--
-- Son NOMBRES DE EXÁMENES Y SUS UNIDADES HABITUALES, no recomendaciones clínicas:
-- Ronda no sugiere pedirlos, no interpreta resultados y no define rangos de referencia.
-- La unidad es la predeterminada del catálogo y cada usuario puede cambiarla, tanto en
-- Configuración como junto al valor al registrar.
--
-- Unidades en uso habitual en Chile (mg/dL para glucosa y creatinina, mmol/L para
-- electrolitos y gases). Revisar contra el laboratorio de referencia antes de usarlas
-- con datos que no sean ficticios.

INSERT INTO analyte_catalog(id, team_id, name, normalized_name, category, result_type, default_unit, created_by, created_at) VALUES
-- Hemograma
('analyte-hct',NULL,'Hematocrito','hematocrito','HEMOGRAMA','QUANTITATIVE','%',NULL,datetime('now')),
('analyte-rbc',NULL,'Recuento de eritrocitos','recuento de eritrocitos','HEMOGRAMA','QUANTITATIVE','10^6/µL',NULL,datetime('now')),
('analyte-mcv',NULL,'VCM','vcm','HEMOGRAMA','QUANTITATIVE','fL',NULL,datetime('now')),
('analyte-mch',NULL,'HCM','hcm','HEMOGRAMA','QUANTITATIVE','pg',NULL,datetime('now')),
('analyte-mchc',NULL,'CHCM','chcm','HEMOGRAMA','QUANTITATIVE','g/dL',NULL,datetime('now')),
('analyte-rdw',NULL,'RDW','rdw','HEMOGRAMA','QUANTITATIVE','%',NULL,datetime('now')),
('analyte-neutrophils-pct',NULL,'Neutrófilos','neutrofilos','HEMOGRAMA','QUANTITATIVE','%',NULL,datetime('now')),
('analyte-neutrophils-abs',NULL,'Neutrófilos absolutos','neutrofilos absolutos','HEMOGRAMA','QUANTITATIVE','10^3/µL',NULL,datetime('now')),
('analyte-lymphocytes-pct',NULL,'Linfocitos','linfocitos','HEMOGRAMA','QUANTITATIVE','%',NULL,datetime('now')),
('analyte-lymphocytes-abs',NULL,'Linfocitos absolutos','linfocitos absolutos','HEMOGRAMA','QUANTITATIVE','10^3/µL',NULL,datetime('now')),
('analyte-monocytes-pct',NULL,'Monocitos','monocitos','HEMOGRAMA','QUANTITATIVE','%',NULL,datetime('now')),
('analyte-eosinophils-pct',NULL,'Eosinófilos','eosinofilos','HEMOGRAMA','QUANTITATIVE','%',NULL,datetime('now')),
('analyte-reticulocytes',NULL,'Reticulocitos','reticulocitos','HEMOGRAMA','QUANTITATIVE','%',NULL,datetime('now')),

-- Parámetros inflamatorios
('analyte-esr',NULL,'VHS','vhs','INFLAMACION','QUANTITATIVE','mm/h',NULL,datetime('now')),
('analyte-procalcitonin',NULL,'Procalcitonina','procalcitonina','INFLAMACION','QUANTITATIVE','ng/mL',NULL,datetime('now')),

-- Perfil renal
('analyte-urea',NULL,'Urea','urea','RENAL','QUANTITATIVE','mg/dL',NULL,datetime('now')),
('analyte-uric-acid',NULL,'Ácido úrico','acido urico','RENAL','QUANTITATIVE','mg/dL',NULL,datetime('now')),
('analyte-creatinine-clearance',NULL,'Clearance de creatinina','clearance de creatinina','RENAL','QUANTITATIVE','mL/min',NULL,datetime('now')),

-- Electrolitos y minerales
('analyte-calcium',NULL,'Calcio','calcio','ELECTROLITOS','QUANTITATIVE','mg/dL',NULL,datetime('now')),
('analyte-ionized-calcium',NULL,'Calcio iónico','calcio ionico','ELECTROLITOS','QUANTITATIVE','mmol/L',NULL,datetime('now')),
('analyte-magnesium',NULL,'Magnesio','magnesio','ELECTROLITOS','QUANTITATIVE','mg/dL',NULL,datetime('now')),
('analyte-phosphorus',NULL,'Fósforo','fosforo','ELECTROLITOS','QUANTITATIVE','mg/dL',NULL,datetime('now')),

-- Perfil hepático
('analyte-bilirubin-direct',NULL,'Bilirrubina directa','bilirrubina directa','HEPATICO','QUANTITATIVE','mg/dL',NULL,datetime('now')),
('analyte-bilirubin-indirect',NULL,'Bilirrubina indirecta','bilirrubina indirecta','HEPATICO','QUANTITATIVE','mg/dL',NULL,datetime('now')),
('analyte-total-protein',NULL,'Proteínas totales','proteinas totales','HEPATICO','QUANTITATIVE','g/dL',NULL,datetime('now')),
('analyte-globulin',NULL,'Globulinas','globulinas','HEPATICO','QUANTITATIVE','g/dL',NULL,datetime('now')),
('analyte-ammonia',NULL,'Amonio','amonio','HEPATICO','QUANTITATIVE','µg/dL',NULL,datetime('now')),

-- Coagulación
('analyte-pt',NULL,'Tiempo de protrombina','tiempo de protrombina','COAGULACION','QUANTITATIVE','s',NULL,datetime('now')),
('analyte-pt-pct',NULL,'Protrombina','protrombina','COAGULACION','QUANTITATIVE','%',NULL,datetime('now')),
('analyte-aptt',NULL,'TTPA','ttpa','COAGULACION','QUANTITATIVE','s',NULL,datetime('now')),
('analyte-fibrinogen',NULL,'Fibrinógeno','fibrinogeno','COAGULACION','QUANTITATIVE','mg/dL',NULL,datetime('now')),
('analyte-d-dimer',NULL,'Dímero D','dimero d','COAGULACION','QUANTITATIVE','µg/mL',NULL,datetime('now')),

-- Bioquímica
('analyte-hba1c',NULL,'Hemoglobina glicosilada A1c','hemoglobina glicosilada a1c','BIOQUIMICA','QUANTITATIVE','%',NULL,datetime('now')),
('analyte-ldh',NULL,'LDH','ldh','BIOQUIMICA','QUANTITATIVE','U/L',NULL,datetime('now')),
('analyte-ck',NULL,'Creatina quinasa','creatina quinasa','BIOQUIMICA','QUANTITATIVE','U/L',NULL,datetime('now')),
('analyte-ck-mb',NULL,'CK-MB','ck mb','BIOQUIMICA','QUANTITATIVE','U/L',NULL,datetime('now')),
('analyte-troponin',NULL,'Troponina','troponina','BIOQUIMICA','QUANTITATIVE','ng/mL',NULL,datetime('now')),
('analyte-amylase',NULL,'Amilasa','amilasa','BIOQUIMICA','QUANTITATIVE','U/L',NULL,datetime('now')),
('analyte-lipase',NULL,'Lipasa','lipasa','BIOQUIMICA','QUANTITATIVE','U/L',NULL,datetime('now')),
('analyte-cholesterol-total',NULL,'Colesterol total','colesterol total','BIOQUIMICA','QUANTITATIVE','mg/dL',NULL,datetime('now')),
('analyte-hdl',NULL,'Colesterol HDL','colesterol hdl','BIOQUIMICA','QUANTITATIVE','mg/dL',NULL,datetime('now')),
('analyte-ldl',NULL,'Colesterol LDL','colesterol ldl','BIOQUIMICA','QUANTITATIVE','mg/dL',NULL,datetime('now')),
('analyte-triglycerides',NULL,'Triglicéridos','trigliceridos','BIOQUIMICA','QUANTITATIVE','mg/dL',NULL,datetime('now')),
('analyte-prealbumin',NULL,'Prealbúmina','prealbumina','BIOQUIMICA','QUANTITATIVE','mg/dL',NULL,datetime('now')),
('analyte-ferritin',NULL,'Ferritina','ferritina','BIOQUIMICA','QUANTITATIVE','ng/mL',NULL,datetime('now')),
('analyte-serum-iron',NULL,'Hierro sérico','hierro serico','BIOQUIMICA','QUANTITATIVE','µg/dL',NULL,datetime('now')),
('analyte-transferrin-sat',NULL,'Saturación de transferrina','saturacion de transferrina','BIOQUIMICA','QUANTITATIVE','%',NULL,datetime('now')),
('analyte-b12',NULL,'Vitamina B12','vitamina b12','BIOQUIMICA','QUANTITATIVE','pg/mL',NULL,datetime('now')),
('analyte-folate',NULL,'Ácido fólico','acido folico','BIOQUIMICA','QUANTITATIVE','ng/mL',NULL,datetime('now')),
('analyte-tsh',NULL,'TSH','tsh','BIOQUIMICA','QUANTITATIVE','µUI/mL',NULL,datetime('now')),
('analyte-free-t4',NULL,'T4 libre','t4 libre','BIOQUIMICA','QUANTITATIVE','ng/dL',NULL,datetime('now')),

-- Gases
('analyte-base-excess',NULL,'Exceso de base','exceso de base','GASES','QUANTITATIVE','mmol/L',NULL,datetime('now')),
('analyte-o2-sat',NULL,'Saturación de oxígeno','saturacion de oxigeno','GASES','QUANTITATIVE','%',NULL,datetime('now')),
('analyte-fio2',NULL,'FiO2','fio2','GASES','QUANTITATIVE','%',NULL,datetime('now')),

-- Orina
('analyte-urine-density',NULL,'Densidad urinaria','densidad urinaria','ORINA','QUANTITATIVE',NULL,NULL,datetime('now')),
('analyte-urine-ph',NULL,'pH urinario','ph urinario','ORINA','QUANTITATIVE',NULL,NULL,datetime('now')),
('analyte-proteinuria',NULL,'Proteinuria','proteinuria','ORINA','QUANTITATIVE','mg/dL',NULL,datetime('now')),
('analyte-glycosuria',NULL,'Glucosuria','glucosuria','ORINA','QUALITATIVE',NULL,NULL,datetime('now')),
('analyte-ketonuria',NULL,'Cetonuria','cetonuria','ORINA','QUALITATIVE',NULL,NULL,datetime('now')),
('analyte-urine-nitrites',NULL,'Nitritos en orina','nitritos en orina','ORINA','QUALITATIVE',NULL,NULL,datetime('now')),
('analyte-urine-leukocytes',NULL,'Leucocitos en orina','leucocitos en orina','ORINA','QUANTITATIVE','por campo',NULL,datetime('now')),
('analyte-urine-erythrocytes',NULL,'Eritrocitos en orina','eritrocitos en orina','ORINA','QUANTITATIVE','por campo',NULL,datetime('now')),
('analyte-urine-sediment',NULL,'Sedimento urinario','sedimento urinario','ORINA','TEXT',NULL,NULL,datetime('now')),

-- Microbiología
('analyte-urine-culture',NULL,'Urocultivo','urocultivo','MICROBIOLOGIA','TEXT',NULL,NULL,datetime('now')),
('analyte-blood-culture',NULL,'Hemocultivo','hemocultivo','MICROBIOLOGIA','TEXT',NULL,NULL,datetime('now')),
('analyte-wound-culture',NULL,'Cultivo de secreción','cultivo de secrecion','MICROBIOLOGIA','TEXT',NULL,NULL,datetime('now')),
('analyte-gram',NULL,'Tinción de Gram','tincion de gram','MICROBIOLOGIA','TEXT',NULL,NULL,datetime('now')),
('analyte-antibiogram',NULL,'Antibiograma','antibiograma','MICROBIOLOGIA','TEXT',NULL,NULL,datetime('now')),

-- Estudio de líquidos
('analyte-fluid-cytology',NULL,'Estudio citológico de líquido','estudio citologico de liquido','LIQUIDOS','TEXT',NULL,NULL,datetime('now')),
('analyte-fluid-cell-count',NULL,'Recuento celular en líquido','recuento celular en liquido','LIQUIDOS','QUANTITATIVE','/µL',NULL,datetime('now')),
('analyte-fluid-glucose',NULL,'Glucosa en líquido','glucosa en liquido','LIQUIDOS','QUANTITATIVE','mg/dL',NULL,datetime('now')),
('analyte-fluid-protein',NULL,'Proteínas en líquido','proteinas en liquido','LIQUIDOS','QUANTITATIVE','g/dL',NULL,datetime('now')),
('analyte-fluid-ldh',NULL,'LDH en líquido','ldh en liquido','LIQUIDOS','QUANTITATIVE','U/L',NULL,datetime('now')),
('analyte-fluid-ada',NULL,'ADA en líquido','ada en liquido','LIQUIDOS','QUANTITATIVE','U/L',NULL,datetime('now')),
('analyte-fluid-ph',NULL,'pH de líquido','ph de liquido','LIQUIDOS','QUANTITATIVE',NULL,NULL,datetime('now'));

INSERT INTO lab_panel_templates(id, team_id, name, created_by, created_at) VALUES
('panel-coagulation',NULL,'Tiempos de coagulación',NULL,datetime('now')),
('panel-biochemistry',NULL,'Perfil bioquímico',NULL,datetime('now')),
('panel-urine',NULL,'Orina completa',NULL,datetime('now')),
('panel-lipids',NULL,'Perfil lipídico',NULL,datetime('now')),
('panel-anemia',NULL,'Estudio de anemia',NULL,datetime('now')),
('panel-cardiac',NULL,'Marcadores cardíacos',NULL,datetime('now')),
('panel-fluid-study',NULL,'Estudio de líquido',NULL,datetime('now')),
('panel-thyroid',NULL,'Perfil tiroideo',NULL,datetime('now'));

INSERT INTO lab_panel_template_items(panel_id, analyte_id, display_order) VALUES
('panel-coagulation','analyte-pt',1),('panel-coagulation','analyte-pt-pct',2),('panel-coagulation','analyte-inr',3),('panel-coagulation','analyte-aptt',4),('panel-coagulation','analyte-fibrinogen',5),
('panel-biochemistry','analyte-glucose',1),('panel-biochemistry','analyte-bun',2),('panel-biochemistry','analyte-creatinine',3),('panel-biochemistry','analyte-uric-acid',4),('panel-biochemistry','analyte-calcium',5),('panel-biochemistry','analyte-phosphorus',6),('panel-biochemistry','analyte-total-protein',7),('panel-biochemistry','analyte-albumin',8),('panel-biochemistry','analyte-bilirubin-total',9),('panel-biochemistry','analyte-ast',10),('panel-biochemistry','analyte-alt',11),('panel-biochemistry','analyte-alp',12),('panel-biochemistry','analyte-ldh',13),
('panel-urine','analyte-urine-density',1),('panel-urine','analyte-urine-ph',2),('panel-urine','analyte-proteinuria',3),('panel-urine','analyte-glycosuria',4),('panel-urine','analyte-ketonuria',5),('panel-urine','analyte-urine-nitrites',6),('panel-urine','analyte-urine-leukocytes',7),('panel-urine','analyte-urine-erythrocytes',8),('panel-urine','analyte-urine-sediment',9),
('panel-lipids','analyte-cholesterol-total',1),('panel-lipids','analyte-hdl',2),('panel-lipids','analyte-ldl',3),('panel-lipids','analyte-triglycerides',4),
('panel-anemia','analyte-ferritin',1),('panel-anemia','analyte-serum-iron',2),('panel-anemia','analyte-transferrin-sat',3),('panel-anemia','analyte-b12',4),('panel-anemia','analyte-folate',5),('panel-anemia','analyte-reticulocytes',6),
('panel-cardiac','analyte-troponin',1),('panel-cardiac','analyte-ck',2),('panel-cardiac','analyte-ck-mb',3),('panel-cardiac','analyte-ldh',4),
('panel-fluid-study','analyte-fluid-cell-count',1),('panel-fluid-study','analyte-fluid-protein',2),('panel-fluid-study','analyte-fluid-glucose',3),('panel-fluid-study','analyte-fluid-ldh',4),('panel-fluid-study','analyte-fluid-ada',5),('panel-fluid-study','analyte-fluid-ph',6),('panel-fluid-study','analyte-fluid-cytology',7),
('panel-thyroid','analyte-tsh',1),('panel-thyroid','analyte-free-t4',2);

-- El hemograma completo reemplaza al abreviado de la migración 005.
INSERT INTO lab_panel_template_items(panel_id, analyte_id, display_order) VALUES
('panel-hemogram','analyte-hct',4),('panel-hemogram','analyte-rbc',5),('panel-hemogram','analyte-mcv',6),
('panel-hemogram','analyte-mch',7),('panel-hemogram','analyte-mchc',8),('panel-hemogram','analyte-rdw',9),
('panel-hemogram','analyte-neutrophils-pct',10),('panel-hemogram','analyte-neutrophils-abs',11),
('panel-hemogram','analyte-lymphocytes-pct',12),('panel-hemogram','analyte-monocytes-pct',13),
('panel-hemogram','analyte-eosinophils-pct',14);

INSERT INTO lab_panel_template_items(panel_id, analyte_id, display_order) VALUES
('panel-blood-gas','analyte-base-excess',5),('panel-blood-gas','analyte-o2-sat',6),('panel-blood-gas','analyte-fio2',7);

INSERT INTO lab_panel_template_items(panel_id, analyte_id, display_order) VALUES
('panel-inflammatory','analyte-esr',4),('panel-inflammatory','analyte-procalcitonin',5);
