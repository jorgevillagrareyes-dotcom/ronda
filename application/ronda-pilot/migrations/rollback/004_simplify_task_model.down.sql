-- Reversa probada de 004_simplify_task_model.sql.
-- Los campos retirados vuelven vacios, salvo close_criterion cuyo valor tecnico
-- por defecto permite restaurar el contrato historico sin inventar datos clinicos.

ALTER TABLE clinical_task_state_transitions
RENAME COLUMN closure_note TO close_evidence;

ALTER TABLE clinical_tasks RENAME COLUMN closure_note TO close_evidence;
ALTER TABLE clinical_tasks ADD COLUMN executor_label TEXT;
ALTER TABLE clinical_tasks ADD COLUMN reevaluate_when TEXT;
ALTER TABLE clinical_tasks ADD COLUMN close_criterion TEXT NOT NULL
    DEFAULT 'ACTION_EXECUTED'
    CHECK (close_criterion IN (
        'ACTION_EXECUTED', 'RESULT_AVAILABLE', 'RESULT_REVIEWED',
        'DECISION_RECORDED', 'COMMUNICATION_DONE', 'COMBINATION'
    ));

ALTER TABLE human_plan_entries ADD COLUMN horizon TEXT;
ALTER TABLE daily_objectives ADD COLUMN horizon TEXT;

DELETE FROM schema_migrations WHERE version = '004_simplify_task_model.sql';
