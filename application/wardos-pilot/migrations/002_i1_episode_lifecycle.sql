CREATE TABLE episode_revisions (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    version INTEGER NOT NULL CHECK (version >= 1),
    change_kind TEXT NOT NULL
        CHECK (change_kind IN ('CREATED', 'BASELINE_MIGRATION', 'UPDATED', 'TRANSITIONED')),
    change_reason TEXT NOT NULL,
    snapshot_json TEXT NOT NULL,
    changed_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    UNIQUE(episode_id, version)
) STRICT;

CREATE INDEX episode_revisions_episode_idx
ON episode_revisions(team_id, episode_id, version DESC);

CREATE TABLE episode_intake_items (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    field_key TEXT NOT NULL,
    label TEXT NOT NULL,
    state TEXT NOT NULL DEFAULT 'MISSING'
        CHECK (state IN ('MISSING', 'RECORDED', 'NOT_EVALUATED', 'NOT_APPLICABLE', 'UNKNOWN')),
    updated_by TEXT NOT NULL REFERENCES users(id),
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    UNIQUE(episode_id, field_key)
) STRICT;

CREATE INDEX episode_intake_items_episode_idx
ON episode_intake_items(team_id, episode_id, state, field_key);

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

CREATE INDEX episode_state_transitions_episode_idx
ON episode_state_transitions(team_id, episode_id, occurred_at DESC);

ALTER TABLE round_priorities
ADD COLUMN version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1);

INSERT INTO episode_revisions(
    id, episode_id, team_id, version, change_kind, change_reason,
    snapshot_json, changed_by, created_at
)
SELECT
    lower(hex(randomblob(16))),
    e.id,
    e.team_id,
    e.version,
    'BASELINE_MIGRATION',
    'Línea base conservada al aplicar I1',
    json_object(
        'episodeId', e.id,
        'patientId', e.patient_id,
        'displayAlias', p.display_alias,
        'ageYears', p.age_years,
        'status', e.status,
        'carePathway', e.care_pathway,
        'admissionDate', e.admission_date,
        'reasonForAdmission', e.reason_for_admission,
        'location', e.location,
        'version', e.version
    ),
    e.created_by,
    e.updated_at
FROM hospital_episodes e
JOIN patients p ON p.id = e.patient_id AND p.team_id = e.team_id;

INSERT INTO episode_intake_items(
    id, episode_id, team_id, field_key, label, state,
    updated_by, updated_at, version
)
SELECT lower(hex(randomblob(16))), e.id, e.team_id, fields.field_key, fields.label,
    CASE fields.field_key
        WHEN 'display_alias' THEN 'RECORDED'
        WHEN 'age_years' THEN CASE WHEN p.age_years IS NULL THEN 'MISSING' ELSE 'RECORDED' END
        WHEN 'care_pathway' THEN CASE WHEN e.care_pathway IS NULL THEN 'MISSING' ELSE 'RECORDED' END
        WHEN 'admission_date' THEN CASE WHEN e.admission_date IS NULL THEN 'MISSING' ELSE 'RECORDED' END
        WHEN 'reason_for_admission' THEN CASE WHEN e.reason_for_admission IS NULL THEN 'MISSING' ELSE 'RECORDED' END
        WHEN 'location' THEN CASE WHEN e.location IS NULL THEN 'MISSING' ELSE 'RECORDED' END
    END,
    e.created_by, e.updated_at, 1
FROM hospital_episodes e
JOIN patients p ON p.id = e.patient_id AND p.team_id = e.team_id
CROSS JOIN (
    SELECT 'display_alias' AS field_key, 'Identificación ficticia' AS label
    UNION ALL SELECT 'age_years', 'Edad ficticia'
    UNION ALL SELECT 'care_pathway', 'Tipo de ingreso'
    UNION ALL SELECT 'admission_date', 'Fecha de ingreso'
    UNION ALL SELECT 'reason_for_admission', 'Causa de hospitalización'
    UNION ALL SELECT 'location', 'Ubicación ficticia'
) AS fields;
