-- Ronda 0.9 · Albúmina en el perfil pleural.
--
-- Decisión de Jorge del 11-09-2026: el perfil pleural también ofrece el gradiente de
-- albúmina suero−líquido, que es la alternativa a los criterios de Light cuando el
-- paciente recibió diuréticos y el líquido se comporta como exudado sin serlo.
--
-- Requiere las dos mitades, igual que el resto del perfil: albúmina del líquido y
-- albúmina sérica de la muestra tomada junto a la punción.
--
-- Las dos entran junto a las proteínas, no al final: el formulario se llena en el orden
-- del informe y un campo suelto al final se salta. Para eso se corren dos lugares los
-- exámenes que venían después.

UPDATE lab_panel_template_items
   SET display_order = display_order + 2
 WHERE panel_id = 'panel-fluid-pleural' AND display_order >= 6;

INSERT INTO lab_panel_template_items(panel_id, analyte_id, display_order) VALUES
('panel-fluid-pleural','analyte-fluid-albumin',6),
('panel-fluid-pleural','analyte-albumin',7);
