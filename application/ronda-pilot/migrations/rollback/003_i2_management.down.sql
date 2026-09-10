-- SOLO desarrollo/pruebas con datos ficticios descartables.
-- Esta reversión elimina estructuras I2 y no debe usarse sobre contenido clínico.
DROP TABLE episode_task_reconciliations;
DROP TABLE consultation_task_revisions;
DROP TABLE consultation_task_details;
DROP TABLE clinical_task_dependencies;
DROP TABLE clinical_task_state_transitions;
DROP TABLE clinical_task_revisions;
DROP TABLE clinical_tasks;
DROP TABLE human_plan_revisions;
DROP TABLE human_plan_entries;
DROP TABLE daily_objective_revisions;
DROP TABLE daily_objectives;
DROP TABLE clinical_problem_revisions;
DROP TABLE clinical_problems;

DROP INDEX episode_state_transitions_episode_idx;
ALTER TABLE episode_state_transitions RENAME TO episode_state_transitions_i2;

CREATE TABLE episode_state_transitions (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    from_status TEXT CHECK (
        from_status IS NULL OR
        from_status IN ('DRAFT', 'ACTIVE', 'TRANSFER', 'DISCHARGED', 'CANCELLED')
    ),
    to_status TEXT NOT NULL
        CHECK (to_status IN ('DRAFT', 'ACTIVE', 'TRANSFER', 'DISCHARGED', 'CANCELLED')),
    reason TEXT NOT NULL,
    open_work_count INTEGER NOT NULL DEFAULT 0 CHECK (open_work_count >= 0),
    reconciliation_action TEXT NOT NULL
        CHECK (reconciliation_action IN (
            'NOT_REQUIRED', 'NO_OPEN_WORK', 'TRANSFERRED',
            'CANCELLED_WITH_REASON', 'RETAINED_WITH_OWNER'
        )),
    reconciliation_note TEXT,
    actor_user_id TEXT NOT NULL REFERENCES users(id),
    occurred_at TEXT NOT NULL,
    version_before INTEGER NOT NULL CHECK (version_before >= 0),
    version_after INTEGER NOT NULL CHECK (version_after = version_before + 1)
) STRICT;

INSERT INTO episode_state_transitions
SELECT id, episode_id, team_id, from_status, to_status, reason,
       open_work_count,
       CASE WHEN reconciliation_action = 'ITEMIZED'
            THEN 'RETAINED_WITH_OWNER' ELSE reconciliation_action END,
       reconciliation_note, actor_user_id, occurred_at,
       version_before, version_after
FROM episode_state_transitions_i2;

DROP TABLE episode_state_transitions_i2;

CREATE INDEX episode_state_transitions_episode_idx
ON episode_state_transitions(team_id, episode_id, occurred_at DESC);

UPDATE team_memberships
SET capabilities_json = (
    SELECT json_group_array(value)
    FROM json_each(team_memberships.capabilities_json)
    WHERE value NOT IN (
        'management:read', 'problem:write', 'objective:write',
        'plan:write', 'task:write', 'consultation:write'
    )
);

DELETE FROM schema_migrations WHERE version = '003_i2_management.sql';
