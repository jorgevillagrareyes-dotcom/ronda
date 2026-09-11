-- Ronda 0.9 · Perfiles de captura de líquido pleural, ascítico y cefalorraquídeo.
--
-- QUÉ SON Y QUÉ NO SON. Son listas de campos para transcribir un informe que ya llegó,
-- no indicaciones. Ronda no sugiere puncionar, no dice qué pedir, no calcula criterios de
-- Light ni el gradiente albúmina, y no interpreta ningún resultado. La decisión clínica es
-- del médico tratante.
--
-- POR QUÉ CADA PERFIL INCLUYE EXÁMENES DE SANGRE. Tres comparaciones de uso diario solo
-- existen si la muestra pareada se tomó cerca de la punción: proteínas y LDH en suero para
-- los criterios de Light, albúmina sérica para el gradiente suero-ascitis y la glucemia
-- para la razón LCR/sangre. Olvidar la muestra pareada obliga a repetir el procedimiento,
-- así que el perfil las pide en la misma pantalla. Ronda captura ambos valores y los deja
-- uno al lado del otro; la comparación la hace quien lee.
--
-- FUENTES CONSULTADAS, revisadas el 11 de septiembre de 2026:
--   · Pleural — British Thoracic Society, «Guideline for pleural disease», Thorax 2023:
--     recuento y diferencial celular, proteínas totales, glucosa, LDH, pH y colesterol como
--     estudio general; 25–50 mL para citología ante sospecha de derrame maligno; pH inmediato
--     en derrame paraneumónico. Triglicéridos y colesterol distinguen quilotórax de
--     seudoquilotórax; amilasa y ADA se agregan según el contexto.
--   · Ascítico — AASLD, «Diagnosis, Evaluation and Management of Ascites, SBP and HRS»,
--     Hepatology 2021: el estudio inicial incluye recuento de neutrófilos, proteínas totales
--     y albúmina del líquido con albúmina sérica simultánea para el gradiente. El cultivo
--     tiene 92 % de sensibilidad si se siembra en frascos de hemocultivo junto a la cama.
--     Amilasa, citología y micobacterias no son de rutina: se guían por el contexto.
--   · LCR — OMS, «Guidelines on meningitis diagnosis, treatment and care», 2025 (recuento
--     total y diferencial, glucosa con razón LCR/sangre, proteínas, Gram, cultivo, PCR;
--     lactato de forma condicional cuando aún no se han administrado antibióticos), y NICE
--     NG240, 2024 (recuento de eritrocitos además del de leucocitos, porque orienta a
--     contaminación con sangre; resultados de celularidad, proteínas y glucosa disponibles
--     dentro de 4 horas).
--
-- Las unidades son las de uso habitual en Chile y cada usuario puede cambiarlas. Ninguna
-- fuente define aquí rangos de referencia: el catálogo guarda nombres y unidades.

INSERT INTO analyte_catalog(id, team_id, name, normalized_name, category, result_type, default_unit, created_by, created_at) VALUES
('analyte-fluid-appearance',NULL,'Aspecto del líquido','aspecto del liquido','LIQUIDOS','TEXT',NULL,NULL,datetime('now')),
('analyte-fluid-pmn-pct',NULL,'Polimorfonucleares en líquido','polimorfonucleares en liquido','LIQUIDOS','QUANTITATIVE','%',NULL,datetime('now')),
('analyte-fluid-pmn-abs',NULL,'Polimorfonucleares absolutos en líquido','polimorfonucleares absolutos en liquido','LIQUIDOS','QUANTITATIVE','/µL',NULL,datetime('now')),
('analyte-fluid-mononuclear-pct',NULL,'Mononucleares en líquido','mononucleares en liquido','LIQUIDOS','QUANTITATIVE','%',NULL,datetime('now')),
('analyte-fluid-rbc',NULL,'Eritrocitos en líquido','eritrocitos en liquido','LIQUIDOS','QUANTITATIVE','/µL',NULL,datetime('now')),
('analyte-fluid-albumin',NULL,'Albúmina en líquido','albumina en liquido','LIQUIDOS','QUANTITATIVE','g/dL',NULL,datetime('now')),
('analyte-fluid-cholesterol',NULL,'Colesterol en líquido','colesterol en liquido','LIQUIDOS','QUANTITATIVE','mg/dL',NULL,datetime('now')),
('analyte-fluid-triglycerides',NULL,'Triglicéridos en líquido','trigliceridos en liquido','LIQUIDOS','QUANTITATIVE','mg/dL',NULL,datetime('now')),
('analyte-fluid-amylase',NULL,'Amilasa en líquido','amilasa en liquido','LIQUIDOS','QUANTITATIVE','U/L',NULL,datetime('now')),
('analyte-fluid-lactate',NULL,'Lactato en líquido','lactato en liquido','LIQUIDOS','QUANTITATIVE','mmol/L',NULL,datetime('now')),
('analyte-fluid-gram',NULL,'Tinción de Gram en líquido','tincion de gram en liquido','LIQUIDOS','TEXT',NULL,NULL,datetime('now')),
('analyte-fluid-culture',NULL,'Cultivo de líquido','cultivo de liquido','LIQUIDOS','TEXT',NULL,NULL,datetime('now')),
('analyte-fluid-pcr',NULL,'Panel molecular (PCR) en líquido','panel molecular pcr en liquido','LIQUIDOS','TEXT',NULL,NULL,datetime('now')),
('analyte-fluid-mycobacteria',NULL,'Baciloscopia y cultivo de micobacterias en líquido','baciloscopia y cultivo de micobacterias en liquido','LIQUIDOS','TEXT',NULL,NULL,datetime('now'));

INSERT INTO lab_panel_templates(id, team_id, name, created_by, created_at) VALUES
('panel-fluid-pleural',NULL,'Líquido pleural',NULL,datetime('now')),
('panel-fluid-ascitic',NULL,'Líquido ascítico',NULL,datetime('now')),
('panel-fluid-csf',NULL,'Líquido cefalorraquídeo',NULL,datetime('now'));

-- Líquido pleural. El orden sigue el informe: primero lo que se ve, después celularidad,
-- después la bioquímica que se compara con el suero, y al final microbiología y citología.
INSERT INTO lab_panel_template_items(panel_id, analyte_id, display_order) VALUES
('panel-fluid-pleural','analyte-fluid-appearance',1),
('panel-fluid-pleural','analyte-fluid-cell-count',2),
('panel-fluid-pleural','analyte-fluid-pmn-pct',3),
('panel-fluid-pleural','analyte-fluid-mononuclear-pct',4),
('panel-fluid-pleural','analyte-fluid-protein',5),
('panel-fluid-pleural','analyte-fluid-ldh',6),
('panel-fluid-pleural','analyte-fluid-glucose',7),
('panel-fluid-pleural','analyte-fluid-ph',8),
-- Muestra de sangre tomada junto a la punción: sin ella los criterios de Light no se
-- pueden aplicar más tarde y hay que repetir el examen.
('panel-fluid-pleural','analyte-total-protein',9),
('panel-fluid-pleural','analyte-ldh',10),
('panel-fluid-pleural','analyte-fluid-cholesterol',11),
('panel-fluid-pleural','analyte-fluid-triglycerides',12),
('panel-fluid-pleural','analyte-fluid-ada',13),
('panel-fluid-pleural','analyte-fluid-amylase',14),
('panel-fluid-pleural','analyte-fluid-gram',15),
('panel-fluid-pleural','analyte-fluid-culture',16),
('panel-fluid-pleural','analyte-fluid-mycobacteria',17),
('panel-fluid-pleural','analyte-fluid-cytology',18);

-- Líquido ascítico. El recuento de polimorfonucleares va en valor absoluto porque así se
-- informa y así se compara; el porcentaje solo no sirve para lo que se usa este examen.
INSERT INTO lab_panel_template_items(panel_id, analyte_id, display_order) VALUES
('panel-fluid-ascitic','analyte-fluid-appearance',1),
('panel-fluid-ascitic','analyte-fluid-cell-count',2),
('panel-fluid-ascitic','analyte-fluid-pmn-abs',3),
('panel-fluid-ascitic','analyte-fluid-albumin',4),
-- Albúmina sérica simultánea: es la otra mitad del gradiente suero-ascitis.
('panel-fluid-ascitic','analyte-albumin',5),
('panel-fluid-ascitic','analyte-fluid-protein',6),
('panel-fluid-ascitic','analyte-fluid-gram',7),
('panel-fluid-ascitic','analyte-fluid-culture',8),
('panel-fluid-ascitic','analyte-fluid-glucose',9),
('panel-fluid-ascitic','analyte-fluid-ldh',10),
('panel-fluid-ascitic','analyte-fluid-amylase',11),
('panel-fluid-ascitic','analyte-fluid-cytology',12);

-- Líquido cefalorraquídeo. Los eritrocitos van junto a los leucocitos porque su presencia
-- cambia cómo se lee el resto del informe.
INSERT INTO lab_panel_template_items(panel_id, analyte_id, display_order) VALUES
('panel-fluid-csf','analyte-fluid-appearance',1),
('panel-fluid-csf','analyte-fluid-cell-count',2),
('panel-fluid-csf','analyte-fluid-pmn-pct',3),
('panel-fluid-csf','analyte-fluid-mononuclear-pct',4),
('panel-fluid-csf','analyte-fluid-rbc',5),
('panel-fluid-csf','analyte-fluid-protein',6),
('panel-fluid-csf','analyte-fluid-glucose',7),
-- Glucemia tomada junto a la punción: sin ella la razón LCR/sangre no existe.
('panel-fluid-csf','analyte-glucose',8),
('panel-fluid-csf','analyte-fluid-gram',9),
('panel-fluid-csf','analyte-fluid-culture',10),
('panel-fluid-csf','analyte-fluid-pcr',11),
('panel-fluid-csf','analyte-fluid-lactate',12),
('panel-fluid-csf','analyte-fluid-ada',13),
('panel-fluid-csf','analyte-fluid-mycobacteria',14),
('panel-fluid-csf','analyte-fluid-cytology',15);
