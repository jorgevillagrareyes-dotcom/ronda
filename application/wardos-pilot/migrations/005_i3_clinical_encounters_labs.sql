-- WardOS I3: encuentro clínico diario, dispositivos y laboratorio manual.
-- Solo estructura y catálogos técnicos; no crea datos de pacientes.

CREATE TABLE device_type_catalog (
    id TEXT PRIMARY KEY,
    team_id TEXT REFERENCES care_teams(id),
    name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 2 AND 100),
    normalized_name TEXT NOT NULL CHECK (length(trim(normalized_name)) BETWEEN 2 AND 100),
    active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
    created_by TEXT REFERENCES users(id),
    created_at TEXT NOT NULL
) STRICT;

CREATE UNIQUE INDEX device_type_catalog_system_name_idx
ON device_type_catalog(normalized_name) WHERE team_id IS NULL;
CREATE UNIQUE INDEX device_type_catalog_team_name_idx
ON device_type_catalog(team_id, normalized_name) WHERE team_id IS NOT NULL;

INSERT INTO device_type_catalog(id, team_id, name, normalized_name, created_by, created_at) VALUES
('device-drain', NULL, 'Drenaje', 'drenaje', NULL, datetime('now')),
('device-urinary-catheter', NULL, 'Catéter urinario', 'cateter urinario', NULL, datetime('now')),
('device-enteral-tube', NULL, 'Sonda enteral', 'sonda enteral', NULL, datetime('now')),
('device-ostomy', NULL, 'Ostomía', 'ostomia', NULL, datetime('now')),
('device-vascular-access', NULL, 'Acceso vascular', 'acceso vascular', NULL, datetime('now')),
('device-airway', NULL, 'Dispositivo de vía aérea', 'dispositivo via aerea', NULL, datetime('now')),
('device-wound', NULL, 'Herida o sitio quirúrgico', 'herida sitio quirurgico', NULL, datetime('now'));

CREATE TABLE clinical_encounters (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    encounter_type TEXT NOT NULL DEFAULT 'DAILY'
        CHECK (encounter_type IN ('ADMISSION','DAILY','EVENT','PREOPERATIVE','POSTOPERATIVE','OTHER')),
    period_start TEXT NOT NULL,
    period_end TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'DRAFT'
        CHECK (status IN ('DRAFT','CONFIRMED','CORRECTED')),
    author_user_id TEXT NOT NULL REFERENCES users(id),
    last_changed_by TEXT NOT NULL REFERENCES users(id),
    correction_reason TEXT,
    corrects_version INTEGER CHECK (corrects_version IS NULL OR corrects_version >= 1),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    confirmed_at TEXT,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    CHECK (period_end >= period_start)
) STRICT;

CREATE INDEX clinical_encounters_episode_idx
ON clinical_encounters(team_id, episode_id, period_start DESC, updated_at DESC);

CREATE TABLE clinical_encounter_components (
    id TEXT PRIMARY KEY,
    encounter_id TEXT NOT NULL REFERENCES clinical_encounters(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    component_type TEXT NOT NULL CHECK (component_type IN (
        'SUBJECTIVE','VITAL_SIGNS','PHYSICAL_EXAM','FLUID_BALANCE',
        'NUTRITION','BOWEL_TRANSIT','MOBILITY','DEVICES'
    )),
    data_state TEXT NOT NULL DEFAULT 'MISSING'
        CHECK (data_state IN ('MISSING','RECORDED','NOT_EVALUATED','NOT_APPLICABLE','UNKNOWN')),
    content_json TEXT NOT NULL DEFAULT '{}',
    author_user_id TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    UNIQUE(encounter_id, component_type)
) STRICT;

CREATE INDEX clinical_encounter_components_idx
ON clinical_encounter_components(team_id, episode_id, encounter_id, component_type);

CREATE TABLE clinical_encounter_component_revisions (
    id TEXT PRIMARY KEY,
    component_id TEXT NOT NULL REFERENCES clinical_encounter_components(id),
    encounter_id TEXT NOT NULL REFERENCES clinical_encounters(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    version INTEGER NOT NULL CHECK (version >= 1),
    data_state TEXT NOT NULL,
    content_json TEXT NOT NULL,
    change_reason TEXT NOT NULL,
    changed_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    UNIQUE(component_id, version)
) STRICT;

CREATE TABLE clinical_encounter_revisions (
    id TEXT PRIMARY KEY,
    encounter_id TEXT NOT NULL REFERENCES clinical_encounters(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    version INTEGER NOT NULL CHECK (version >= 1),
    previous_version INTEGER CHECK (previous_version IS NULL OR previous_version >= 1),
    change_kind TEXT NOT NULL CHECK (change_kind IN ('CREATED','DRAFT_SAVED','CONFIRMED','CORRECTED')),
    change_reason TEXT NOT NULL,
    snapshot_json TEXT NOT NULL,
    changed_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    UNIQUE(encounter_id, version)
) STRICT;

CREATE TABLE clinical_devices (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    device_type_id TEXT NOT NULL REFERENCES device_type_catalog(id),
    custom_label TEXT,
    location TEXT,
    installed_at TEXT,
    status TEXT NOT NULL DEFAULT 'ACTIVE'
        CHECK (status IN ('ACTIVE','REMOVED','MALFUNCTIONING')),
    notes TEXT,
    created_by TEXT NOT NULL REFERENCES users(id),
    updated_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
) STRICT;

CREATE INDEX clinical_devices_episode_idx
ON clinical_devices(team_id, episode_id, status, updated_at DESC);

CREATE TABLE clinical_device_revisions (
    id TEXT PRIMARY KEY,
    device_id TEXT NOT NULL REFERENCES clinical_devices(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    version INTEGER NOT NULL CHECK (version >= 1),
    change_reason TEXT NOT NULL,
    snapshot_json TEXT NOT NULL,
    changed_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    UNIQUE(device_id, version)
) STRICT;

CREATE TABLE analyte_catalog (
    id TEXT PRIMARY KEY,
    team_id TEXT REFERENCES care_teams(id),
    name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
    normalized_name TEXT NOT NULL CHECK (length(trim(normalized_name)) BETWEEN 1 AND 120),
    category TEXT NOT NULL DEFAULT 'OTRO',
    result_type TEXT NOT NULL CHECK (result_type IN ('QUANTITATIVE','QUALITATIVE','ORDINAL','TEXT')),
    default_unit TEXT,
    active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
    created_by TEXT REFERENCES users(id),
    created_at TEXT NOT NULL
) STRICT;

CREATE UNIQUE INDEX analyte_catalog_system_name_idx
ON analyte_catalog(normalized_name) WHERE team_id IS NULL;
CREATE UNIQUE INDEX analyte_catalog_team_name_idx
ON analyte_catalog(team_id, normalized_name) WHERE team_id IS NOT NULL;

INSERT INTO analyte_catalog(id, team_id, name, normalized_name, category, result_type, default_unit, created_by, created_at) VALUES
('analyte-hb',NULL,'Hemoglobina','hemoglobina','HEMOGRAMA','QUANTITATIVE','g/dL',NULL,datetime('now')),
('analyte-wbc',NULL,'Leucocitos','leucocitos','HEMOGRAMA','QUANTITATIVE','10^3/µL',NULL,datetime('now')),
('analyte-platelets',NULL,'Plaquetas','plaquetas','HEMOGRAMA','QUANTITATIVE','10^3/µL',NULL,datetime('now')),
('analyte-crp',NULL,'Proteína C reactiva','proteina c reactiva','INFLAMACION','QUANTITATIVE','mg/L',NULL,datetime('now')),
('analyte-creatinine',NULL,'Creatinina','creatinina','RENAL','QUANTITATIVE','mg/dL',NULL,datetime('now')),
('analyte-bun',NULL,'Nitrógeno ureico','nitrogeno ureico','RENAL','QUANTITATIVE','mg/dL',NULL,datetime('now')),
('analyte-sodium',NULL,'Sodio','sodio','ELECTROLITOS','QUANTITATIVE','mmol/L',NULL,datetime('now')),
('analyte-potassium',NULL,'Potasio','potasio','ELECTROLITOS','QUANTITATIVE','mmol/L',NULL,datetime('now')),
('analyte-chloride',NULL,'Cloro','cloro','ELECTROLITOS','QUANTITATIVE','mmol/L',NULL,datetime('now')),
('analyte-bicarbonate',NULL,'Bicarbonato','bicarbonato','ELECTROLITOS','QUANTITATIVE','mmol/L',NULL,datetime('now')),
('analyte-glucose',NULL,'Glucosa','glucosa','BIOQUIMICA','QUANTITATIVE','mg/dL',NULL,datetime('now')),
('analyte-bilirubin-total',NULL,'Bilirrubina total','bilirrubina total','HEPATICO','QUANTITATIVE','mg/dL',NULL,datetime('now')),
('analyte-ast',NULL,'AST','ast','HEPATICO','QUANTITATIVE','U/L',NULL,datetime('now')),
('analyte-alt',NULL,'ALT','alt','HEPATICO','QUANTITATIVE','U/L',NULL,datetime('now')),
('analyte-alp',NULL,'Fosfatasa alcalina','fosfatasa alcalina','HEPATICO','QUANTITATIVE','U/L',NULL,datetime('now')),
('analyte-ggt',NULL,'GGT','ggt','HEPATICO','QUANTITATIVE','U/L',NULL,datetime('now')),
('analyte-inr',NULL,'INR','inr','COAGULACION','QUANTITATIVE',NULL,NULL,datetime('now')),
('analyte-albumin',NULL,'Albúmina','albumina','HEPATICO','QUANTITATIVE','g/dL',NULL,datetime('now')),
('analyte-lactate',NULL,'Lactato','lactato','GASES','QUANTITATIVE','mmol/L',NULL,datetime('now')),
('analyte-ph',NULL,'pH','ph','GASES','QUANTITATIVE',NULL,NULL,datetime('now')),
('analyte-pco2',NULL,'pCO2','pco2','GASES','QUANTITATIVE','mmHg',NULL,datetime('now')),
('analyte-po2',NULL,'pO2','po2','GASES','QUANTITATIVE','mmHg',NULL,datetime('now'));

CREATE TABLE lab_panel_templates (
    id TEXT PRIMARY KEY,
    team_id TEXT REFERENCES care_teams(id),
    name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 2 AND 120),
    active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
    created_by TEXT REFERENCES users(id),
    created_at TEXT NOT NULL
) STRICT;

CREATE TABLE lab_panel_template_items (
    panel_id TEXT NOT NULL REFERENCES lab_panel_templates(id),
    analyte_id TEXT NOT NULL REFERENCES analyte_catalog(id),
    display_order INTEGER NOT NULL CHECK (display_order >= 0),
    PRIMARY KEY(panel_id, analyte_id)
) STRICT;

INSERT INTO lab_panel_templates(id, team_id, name, created_by, created_at) VALUES
('panel-hemogram',NULL,'Hemograma',NULL,datetime('now')),
('panel-renal-electrolytes',NULL,'Función renal y electrolitos',NULL,datetime('now')),
('panel-hepatic',NULL,'Perfil hepático',NULL,datetime('now')),
('panel-inflammatory',NULL,'Inflamación',NULL,datetime('now')),
('panel-blood-gas',NULL,'Gases y lactato',NULL,datetime('now'));

INSERT INTO lab_panel_template_items(panel_id, analyte_id, display_order) VALUES
('panel-hemogram','analyte-hb',1),('panel-hemogram','analyte-wbc',2),('panel-hemogram','analyte-platelets',3),
('panel-renal-electrolytes','analyte-creatinine',1),('panel-renal-electrolytes','analyte-bun',2),('panel-renal-electrolytes','analyte-sodium',3),('panel-renal-electrolytes','analyte-potassium',4),('panel-renal-electrolytes','analyte-chloride',5),('panel-renal-electrolytes','analyte-bicarbonate',6),
('panel-hepatic','analyte-bilirubin-total',1),('panel-hepatic','analyte-ast',2),('panel-hepatic','analyte-alt',3),('panel-hepatic','analyte-alp',4),('panel-hepatic','analyte-ggt',5),('panel-hepatic','analyte-inr',6),('panel-hepatic','analyte-albumin',7),
('panel-inflammatory','analyte-wbc',1),('panel-inflammatory','analyte-crp',2),('panel-inflammatory','analyte-lactate',3),
('panel-blood-gas','analyte-ph',1),('panel-blood-gas','analyte-pco2',2),('panel-blood-gas','analyte-po2',3),('panel-blood-gas','analyte-bicarbonate',4),('panel-blood-gas','analyte-lactate',5);

CREATE TABLE lab_results (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    encounter_id TEXT REFERENCES clinical_encounters(id),
    analyte_id TEXT NOT NULL REFERENCES analyte_catalog(id),
    original_name TEXT NOT NULL,
    result_type TEXT NOT NULL CHECK (result_type IN ('QUANTITATIVE','QUALITATIVE','ORDINAL','TEXT')),
    value_numeric REAL,
    value_text TEXT,
    unit TEXT,
    reference_range_from_source TEXT,
    source_flag TEXT,
    specimen TEXT,
    sample_datetime TEXT,
    result_datetime TEXT,
    source_method TEXT NOT NULL CHECK (source_method IN ('INDIVIDUAL','PANEL','PASTED_TEXT')),
    source_text TEXT,
    status TEXT NOT NULL DEFAULT 'AVAILABLE'
        CHECK (status IN ('AVAILABLE','REVIEWED','INCORPORATED')),
    human_trend_assessment TEXT CHECK (
        human_trend_assessment IS NULL OR
        human_trend_assessment IN ('IMPROVED','WORSENED','STABLE','UNCERTAIN')
    ),
    author_user_id TEXT NOT NULL REFERENCES users(id),
    updated_by TEXT NOT NULL REFERENCES users(id),
    correction_reason TEXT,
    corrects_version INTEGER CHECK (corrects_version IS NULL OR corrects_version >= 1),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    CHECK (
        (result_type = 'QUANTITATIVE' AND value_numeric IS NOT NULL AND value_text IS NULL) OR
        (result_type <> 'QUANTITATIVE' AND value_numeric IS NULL AND value_text IS NOT NULL)
    )
) STRICT;

CREATE INDEX lab_results_episode_idx
ON lab_results(team_id, episode_id, analyte_id, sample_datetime DESC, result_datetime DESC);

CREATE TABLE lab_result_revisions (
    id TEXT PRIMARY KEY,
    lab_result_id TEXT NOT NULL REFERENCES lab_results(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    version INTEGER NOT NULL CHECK (version >= 1),
    previous_version INTEGER CHECK (previous_version IS NULL OR previous_version >= 1),
    change_kind TEXT NOT NULL CHECK (change_kind IN ('CREATED','CORRECTED','TRANSITIONED')),
    change_reason TEXT NOT NULL,
    snapshot_json TEXT NOT NULL,
    changed_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    UNIQUE(lab_result_id, version)
) STRICT;

CREATE TABLE lab_result_state_transitions (
    id TEXT PRIMARY KEY,
    lab_result_id TEXT NOT NULL REFERENCES lab_results(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    from_status TEXT,
    to_status TEXT NOT NULL CHECK (to_status IN ('AVAILABLE','REVIEWED','INCORPORATED')),
    reason TEXT NOT NULL,
    actor_user_id TEXT NOT NULL REFERENCES users(id),
    occurred_at TEXT NOT NULL,
    version_before INTEGER NOT NULL CHECK (version_before >= 0),
    version_after INTEGER NOT NULL CHECK (version_after = version_before + 1)
) STRICT;

CREATE TABLE lab_panel_drafts (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    panel_id TEXT REFERENCES lab_panel_templates(id),
    sample_datetime TEXT,
    entries_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','CONFIRMED','ABANDONED')),
    created_by TEXT NOT NULL REFERENCES users(id),
    updated_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    confirmed_at TEXT,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
) STRICT;

CREATE INDEX lab_panel_drafts_episode_idx
ON lab_panel_drafts(team_id, episode_id, status, updated_at DESC);

CREATE TABLE lab_panel_draft_revisions (
    id TEXT PRIMARY KEY,
    draft_id TEXT NOT NULL REFERENCES lab_panel_drafts(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    version INTEGER NOT NULL CHECK (version >= 1),
    change_reason TEXT NOT NULL,
    snapshot_json TEXT NOT NULL,
    changed_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    UNIQUE(draft_id, version)
) STRICT;

CREATE TABLE lab_text_extraction_drafts (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    raw_text TEXT NOT NULL CHECK (length(raw_text) BETWEEN 1 AND 20000),
    proposed_json TEXT NOT NULL DEFAULT '[]',
    unrecognized_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','CONFIRMED','ABANDONED')),
    created_by TEXT NOT NULL REFERENCES users(id),
    updated_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    confirmed_at TEXT,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
) STRICT;

CREATE INDEX lab_text_extraction_drafts_episode_idx
ON lab_text_extraction_drafts(team_id, episode_id, status, updated_at DESC);

CREATE TABLE lab_text_extraction_draft_revisions (
    id TEXT PRIMARY KEY,
    draft_id TEXT NOT NULL REFERENCES lab_text_extraction_drafts(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    version INTEGER NOT NULL CHECK (version >= 1),
    change_reason TEXT NOT NULL,
    snapshot_json TEXT NOT NULL,
    changed_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    UNIQUE(draft_id, version)
) STRICT;

UPDATE team_memberships
SET capabilities_json = json_insert(capabilities_json, '$[#]', 'clinical:read')
WHERE NOT EXISTS (SELECT 1 FROM json_each(team_memberships.capabilities_json) WHERE value = 'clinical:read');

UPDATE team_memberships
SET capabilities_json = json_insert(capabilities_json, '$[#]', 'encounter:write')
WHERE NOT EXISTS (SELECT 1 FROM json_each(team_memberships.capabilities_json) WHERE value = 'encounter:write');

UPDATE team_memberships
SET capabilities_json = json_insert(capabilities_json, '$[#]', 'lab:write')
WHERE NOT EXISTS (SELECT 1 FROM json_each(team_memberships.capabilities_json) WHERE value = 'lab:write');
