-- WardOS I2.1: simplificacion reversible del modelo de gestion.
-- Decisiones del fundador (2026-08-10):
-- 1) un unico responsable por tarea;
-- 2) sin tipologia de criterio de cierre;
-- 3) sin horizonte ni condicion estructurada de reevaluacion;
-- 4) nota de cierre libre y opcional.

ALTER TABLE daily_objectives DROP COLUMN horizon;
ALTER TABLE human_plan_entries DROP COLUMN horizon;

ALTER TABLE clinical_tasks DROP COLUMN executor_label;
ALTER TABLE clinical_tasks DROP COLUMN reevaluate_when;
ALTER TABLE clinical_tasks DROP COLUMN close_criterion;
ALTER TABLE clinical_tasks RENAME COLUMN close_evidence TO closure_note;

ALTER TABLE clinical_task_state_transitions
RENAME COLUMN close_evidence TO closure_note;
