CREATE TABLE clinical_problems (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 2 AND 160),
    problem_type TEXT NOT NULL DEFAULT 'OTHER'
        CHECK (problem_type IN ('PRIMARY', 'COMORBIDITY', 'COMPLICATION', 'OTHER')),
    onset_date TEXT,
    status TEXT NOT NULL DEFAULT 'EVALUATING'
        CHECK (status IN ('ACTIVE', 'EVALUATING', 'RESOLVED', 'INACTIVE_ERROR')),
    current_summary TEXT,
    created_by TEXT NOT NULL REFERENCES users(id),
    last_evaluated_by TEXT NOT NULL REFERENCES users(id),
    last_evaluated_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
) STRICT;

CREATE INDEX clinical_problems_episode_idx
ON clinical_problems(team_id, episode_id, status, updated_at DESC);

CREATE TABLE clinical_problem_revisions (
    id TEXT PRIMARY KEY,
    problem_id TEXT NOT NULL REFERENCES clinical_problems(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    version INTEGER NOT NULL CHECK (version >= 1),
    change_kind TEXT NOT NULL
        CHECK (change_kind IN ('CREATED', 'UPDATED', 'TRANSITIONED')),
    change_reason TEXT NOT NULL,
    snapshot_json TEXT NOT NULL,
    changed_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    UNIQUE(problem_id, version)
) STRICT;

CREATE INDEX clinical_problem_revisions_idx
ON clinical_problem_revisions(team_id, episode_id, problem_id, version DESC);

CREATE TABLE daily_objectives (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    problem_id TEXT NOT NULL REFERENCES clinical_problems(id),
    formulation TEXT NOT NULL CHECK (length(trim(formulation)) BETWEEN 3 AND 500),
    horizon TEXT,
    observable_criteria TEXT,
    state TEXT NOT NULL DEFAULT 'PROPOSED'
        CHECK (state IN ('PROPOSED', 'ACTIVE', 'MET', 'NOT_MET', 'REFRAMED', 'CANCELLED')),
    change_reason TEXT,
    created_by TEXT NOT NULL REFERENCES users(id),
    last_evaluated_by TEXT NOT NULL REFERENCES users(id),
    last_evaluated_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
) STRICT;

CREATE INDEX daily_objectives_episode_idx
ON daily_objectives(team_id, episode_id, problem_id, state, updated_at DESC);

CREATE TABLE daily_objective_revisions (
    id TEXT PRIMARY KEY,
    objective_id TEXT NOT NULL REFERENCES daily_objectives(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    version INTEGER NOT NULL CHECK (version >= 1),
    change_kind TEXT NOT NULL
        CHECK (change_kind IN ('CREATED', 'UPDATED', 'TRANSITIONED')),
    change_reason TEXT NOT NULL,
    snapshot_json TEXT NOT NULL,
    changed_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    UNIQUE(objective_id, version)
) STRICT;

CREATE TABLE human_plan_entries (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    problem_id TEXT REFERENCES clinical_problems(id),
    text TEXT NOT NULL CHECK (length(trim(text)) BETWEEN 3 AND 4000),
    action_type TEXT NOT NULL DEFAULT 'OTHER'
        CHECK (action_type IN (
            'DIAGNOSTIC', 'TREATMENT', 'MONITORING', 'CONSULTATION',
            'DISCHARGE', 'PERIOPERATIVE', 'OTHER'
        )),
    condition_text TEXT,
    horizon TEXT,
    created_by TEXT NOT NULL REFERENCES users(id),
    updated_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
) STRICT;

CREATE INDEX human_plan_entries_episode_idx
ON human_plan_entries(team_id, episode_id, problem_id, updated_at DESC);

CREATE TABLE human_plan_revisions (
    id TEXT PRIMARY KEY,
    plan_entry_id TEXT NOT NULL REFERENCES human_plan_entries(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    version INTEGER NOT NULL CHECK (version >= 1),
    change_kind TEXT NOT NULL CHECK (change_kind IN ('CREATED', 'UPDATED')),
    change_reason TEXT NOT NULL,
    snapshot_json TEXT NOT NULL,
    changed_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    UNIQUE(plan_entry_id, version)
) STRICT;

CREATE TABLE clinical_tasks (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    problem_id TEXT REFERENCES clinical_problems(id),
    plan_entry_id TEXT REFERENCES human_plan_entries(id),
    title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 3 AND 180),
    description TEXT,
    task_type TEXT NOT NULL DEFAULT 'GENERAL'
        CHECK (task_type IN ('GENERAL', 'CONSULTATION')),
    owner_user_id TEXT REFERENCES users(id),
    executor_label TEXT,
    priority TEXT NOT NULL DEFAULT 'ROUTINE'
        CHECK (priority IN ('CRITICAL', 'HIGH', 'ROUTINE', 'LOW')),
    priority_reason TEXT,
    status TEXT NOT NULL DEFAULT 'DRAFT'
        CHECK (status IN (
            'DRAFT', 'PENDING', 'IN_PROGRESS', 'WAITING',
            'COMPLETED', 'CANCELLED', 'NOT_DONE'
        )),
    due_at TEXT,
    reevaluate_when TEXT,
    close_criterion TEXT NOT NULL
        CHECK (close_criterion IN (
            'ACTION_EXECUTED', 'RESULT_AVAILABLE', 'RESULT_REVIEWED',
            'DECISION_RECORDED', 'COMMUNICATION_DONE', 'COMBINATION'
        )),
    source TEXT NOT NULL DEFAULT 'USER'
        CHECK (source IN (
            'HUMAN_PLAN', 'RESULT', 'CONSULTATION', 'USER',
            'SUGGESTION_EXPLICIT', 'OTHER'
        )),
    close_evidence TEXT,
    status_reason TEXT,
    created_by TEXT NOT NULL REFERENCES users(id),
    updated_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    closed_at TEXT,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
) STRICT;

CREATE INDEX clinical_tasks_episode_idx
ON clinical_tasks(team_id, episode_id, status, priority, due_at);

CREATE INDEX clinical_tasks_owner_idx
ON clinical_tasks(team_id, owner_user_id, status, due_at);

CREATE TABLE clinical_task_revisions (
    id TEXT PRIMARY KEY,
    task_id TEXT NOT NULL REFERENCES clinical_tasks(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    version INTEGER NOT NULL CHECK (version >= 1),
    change_kind TEXT NOT NULL
        CHECK (change_kind IN ('CREATED', 'UPDATED', 'TRANSITIONED', 'RECONCILED')),
    change_reason TEXT NOT NULL,
    snapshot_json TEXT NOT NULL,
    changed_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    UNIQUE(task_id, version)
) STRICT;

CREATE INDEX clinical_task_revisions_idx
ON clinical_task_revisions(team_id, episode_id, task_id, version DESC);

CREATE TABLE clinical_task_state_transitions (
    id TEXT PRIMARY KEY,
    task_id TEXT NOT NULL REFERENCES clinical_tasks(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    from_status TEXT,
    to_status TEXT NOT NULL,
    reason TEXT NOT NULL,
    close_evidence TEXT,
    actor_user_id TEXT NOT NULL REFERENCES users(id),
    occurred_at TEXT NOT NULL,
    version_before INTEGER NOT NULL CHECK (version_before >= 0),
    version_after INTEGER NOT NULL CHECK (version_after = version_before + 1)
) STRICT;

CREATE INDEX clinical_task_transitions_idx
ON clinical_task_state_transitions(team_id, episode_id, task_id, occurred_at DESC);

CREATE TABLE clinical_task_dependencies (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    task_id TEXT NOT NULL REFERENCES clinical_tasks(id),
    depends_on_task_id TEXT NOT NULL REFERENCES clinical_tasks(id),
    relationship TEXT NOT NULL
        CHECK (relationship IN (
            'BLOCKED_BY', 'WAITS_FOR_RESULT', 'REQUIRES_DECISION',
            'REQUIRES_RESOURCE', 'DEPENDS_ON_THIRD_PARTY',
            'SUPERSEDES', 'DERIVED_FROM'
        )),
    active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
    cancelled_reason TEXT,
    created_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    CHECK (task_id <> depends_on_task_id),
    UNIQUE(task_id, depends_on_task_id, relationship)
) STRICT;

CREATE TABLE consultation_task_details (
    task_id TEXT PRIMARY KEY REFERENCES clinical_tasks(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    specialty TEXT NOT NULL CHECK (length(trim(specialty)) BETWEEN 2 AND 120),
    question_text TEXT NOT NULL CHECK (length(trim(question_text)) BETWEEN 3 AND 1000),
    urgency TEXT NOT NULL DEFAULT 'ROUTINE'
        CHECK (urgency IN ('URGENT', 'ROUTINE')),
    paper_status TEXT NOT NULL DEFAULT 'DRAFTING'
        CHECK (paper_status IN (
            'DRAFTING', 'PAPER_READY', 'DELIVERED', 'RECEIVED',
            'AWAITING_EVALUATION', 'RESPONSE_AVAILABLE',
            'RESPONSE_REVIEWED', 'CLOSED', 'REJECTED',
            'NOT_DONE', 'CANCELLED'
        )),
    original_author_text TEXT,
    response_summary TEXT,
    transcribed_by TEXT REFERENCES users(id),
    updated_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
) STRICT;

CREATE INDEX consultation_details_episode_idx
ON consultation_task_details(team_id, episode_id, paper_status, updated_at DESC);

CREATE TABLE consultation_task_revisions (
    id TEXT PRIMARY KEY,
    task_id TEXT NOT NULL REFERENCES clinical_tasks(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    version INTEGER NOT NULL CHECK (version >= 1),
    change_reason TEXT NOT NULL,
    snapshot_json TEXT NOT NULL,
    changed_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    UNIQUE(task_id, version)
) STRICT;

CREATE TABLE episode_task_reconciliations (
    id TEXT PRIMARY KEY,
    episode_transition_id TEXT NOT NULL,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    task_id TEXT NOT NULL REFERENCES clinical_tasks(id),
    action TEXT NOT NULL
        CHECK (action IN ('RETAINED_WITH_OWNER', 'TRANSFERRED', 'CANCELLED_WITH_REASON')),
    previous_owner_user_id TEXT REFERENCES users(id),
    new_owner_user_id TEXT REFERENCES users(id),
    note TEXT NOT NULL,
    actor_user_id TEXT NOT NULL REFERENCES users(id),
    occurred_at TEXT NOT NULL
) STRICT;

DROP INDEX episode_state_transitions_episode_idx;
ALTER TABLE episode_state_transitions RENAME TO episode_state_transitions_i1;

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
            'CANCELLED_WITH_REASON', 'RETAINED_WITH_OWNER', 'ITEMIZED'
        )),
    reconciliation_note TEXT,
    actor_user_id TEXT NOT NULL REFERENCES users(id),
    occurred_at TEXT NOT NULL,
    version_before INTEGER NOT NULL CHECK (version_before >= 0),
    version_after INTEGER NOT NULL CHECK (version_after = version_before + 1)
) STRICT;

INSERT INTO episode_state_transitions
SELECT * FROM episode_state_transitions_i1;

DROP TABLE episode_state_transitions_i1;

CREATE INDEX episode_state_transitions_episode_idx
ON episode_state_transitions(team_id, episode_id, occurred_at DESC);

UPDATE team_memberships
SET capabilities_json = json_insert(capabilities_json, '$[#]', 'management:read')
WHERE NOT EXISTS (
    SELECT 1 FROM json_each(team_memberships.capabilities_json)
    WHERE value = 'management:read'
);

UPDATE team_memberships
SET capabilities_json = json_insert(capabilities_json, '$[#]', 'problem:write')
WHERE NOT EXISTS (
    SELECT 1 FROM json_each(team_memberships.capabilities_json)
    WHERE value = 'problem:write'
);

UPDATE team_memberships
SET capabilities_json = json_insert(capabilities_json, '$[#]', 'objective:write')
WHERE NOT EXISTS (
    SELECT 1 FROM json_each(team_memberships.capabilities_json)
    WHERE value = 'objective:write'
);

UPDATE team_memberships
SET capabilities_json = json_insert(capabilities_json, '$[#]', 'plan:write')
WHERE NOT EXISTS (
    SELECT 1 FROM json_each(team_memberships.capabilities_json)
    WHERE value = 'plan:write'
);

UPDATE team_memberships
SET capabilities_json = json_insert(capabilities_json, '$[#]', 'task:write')
WHERE NOT EXISTS (
    SELECT 1 FROM json_each(team_memberships.capabilities_json)
    WHERE value = 'task:write'
);

UPDATE team_memberships
SET capabilities_json = json_insert(capabilities_json, '$[#]', 'consultation:write')
WHERE NOT EXISTS (
    SELECT 1 FROM json_each(team_memberships.capabilities_json)
    WHERE value = 'consultation:write'
);
