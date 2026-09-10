CREATE TABLE evidence_library_settings (
    team_id TEXT PRIMARY KEY REFERENCES care_teams(id),
    enabled INTEGER NOT NULL DEFAULT 0 CHECK (enabled IN (0, 1)),
    updated_by TEXT NOT NULL REFERENCES users(id),
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1)
) STRICT;

CREATE TABLE evidence_library_entries (
    id TEXT PRIMARY KEY,
    team_id TEXT REFERENCES care_teams(id),
    slug TEXT NOT NULL,
    title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 3 AND 200),
    specialty TEXT NOT NULL,
    condition_match_text TEXT NOT NULL,
    card_version TEXT NOT NULL,
    card_revision_date TEXT NOT NULL,
    committee_status TEXT NOT NULL DEFAULT 'DRAFT'
        CHECK (committee_status IN ('DRAFT','VALIDATED','REJECTED','EXPIRED')),
    committee_reviewed_by TEXT,
    committee_reviewed_at TEXT,
    question TEXT NOT NULL,
    recommendation_text TEXT NOT NULL,
    recommendation_strength TEXT NOT NULL,
    source_title TEXT NOT NULL,
    source_year INTEGER NOT NULL CHECK (source_year BETWEEN 1900 AND 2200),
    source_url TEXT,
    minsal_concordance TEXT NOT NULL,
    benefits_risks_text TEXT NOT NULL,
    urgency_text TEXT NOT NULL,
    essential_data_keys_json TEXT NOT NULL,
    optional_data_keys_json TEXT NOT NULL DEFAULT '[]',
    vault_reference TEXT NOT NULL,
    content_sha256 TEXT NOT NULL CHECK (length(content_sha256) = 64),
    active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    UNIQUE(team_id, slug, card_version),
    CHECK (
        (committee_status = 'DRAFT' AND committee_reviewed_at IS NULL) OR
        (committee_status <> 'DRAFT' AND committee_reviewed_at IS NOT NULL)
    )
) STRICT;

CREATE INDEX evidence_library_entries_lookup_idx
ON evidence_library_entries(active, specialty, condition_match_text, updated_at DESC);

CREATE TABLE clinical_suggestion_evaluations (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    library_entry_id TEXT NOT NULL REFERENCES evidence_library_entries(id),
    library_entry_version INTEGER NOT NULL CHECK (library_entry_version >= 1),
    status TEXT NOT NULL CHECK (status IN (
        'PROPOSED','WITHHELD_MISSING_DATA','DISMISSED','EXPIRED'
    )),
    question_snapshot TEXT NOT NULL,
    used_data_json TEXT NOT NULL,
    missing_data_json TEXT NOT NULL,
    recommendation_snapshot TEXT,
    strength_snapshot TEXT,
    source_snapshot_json TEXT NOT NULL,
    minsal_concordance_snapshot TEXT NOT NULL,
    benefits_risks_snapshot TEXT NOT NULL,
    urgency_snapshot TEXT NOT NULL,
    created_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    CHECK (
        (status = 'WITHHELD_MISSING_DATA' AND recommendation_snapshot IS NULL) OR
        (status <> 'WITHHELD_MISSING_DATA' AND recommendation_snapshot IS NOT NULL)
    )
) STRICT;

CREATE INDEX clinical_suggestion_evaluations_episode_idx
ON clinical_suggestion_evaluations(team_id, episode_id, created_at DESC);

INSERT INTO evidence_library_entries(
    id, team_id, slug, title, specialty, condition_match_text,
    card_version, card_revision_date, committee_status,
    question, recommendation_text, recommendation_strength,
    source_title, source_year, source_url, minsal_concordance,
    benefits_risks_text, urgency_text,
    essential_data_keys_json, optional_data_keys_json,
    vault_reference, content_sha256, active, created_at, updated_at, version
) VALUES (
    'lib_appendicitis_v03', NULL, 'apendicitis-aguda',
    'Apendicitis aguda — apoyo de revisión hospitalaria',
    'Cirugía General', 'apendicitis', '0.3', '2026-08-09', 'DRAFT',
    '¿El plan humano documenta la gravedad, el control de foco, la evolución y los pendientes relevantes?',
    'Revisar de forma explícita la gravedad anatómica, el control de foco, la evolución y los pendientes antes de mantener o modificar el manejo. La ficha v0.3 es un borrador y no autoriza una conducta automática.',
    'Apoyo de gestión — borrador no validado clínicamente',
    'Apendicitis aguda - Ficha clínica', 2026, NULL,
    'No se registró una recomendación MINSAL específica aplicable en esta versión; requiere contraste profesional.',
    'Puede reducir omisiones en la revisión; el riesgo principal es aplicar una ficha no validada o desactualizada fuera del contexto individual.',
    'Revisar durante la evaluación clínica actual; la inestabilidad o deterioro exige escalamiento según juicio profesional.',
    '["active_appendicitis_problem","confirmed_current_encounter","human_plan"]',
    '["reviewed_laboratory"]',
    '📁 04. Modules/01. Cirugía General/Apendicitis aguda - Ficha clínica.md.md',
    'e38c5c4c426aa52758ad9b7927dbef08cfb455602966c0a29055ea8618308d1a',
    1, '2026-08-10T00:00:00+00:00', '2026-08-10T00:00:00+00:00', 1
);

UPDATE team_memberships
SET capabilities_json = json_insert(capabilities_json, '$[#]', 'evidence:read')
WHERE NOT EXISTS (
    SELECT 1 FROM json_each(team_memberships.capabilities_json)
    WHERE value = 'evidence:read'
);

UPDATE team_memberships
SET capabilities_json = json_insert(capabilities_json, '$[#]', 'evidence:evaluate')
WHERE NOT EXISTS (
    SELECT 1 FROM json_each(team_memberships.capabilities_json)
    WHERE value = 'evidence:evaluate'
);

UPDATE team_memberships
SET capabilities_json = json_insert(capabilities_json, '$[#]', 'evidence:configure')
WHERE NOT EXISTS (
    SELECT 1 FROM json_each(team_memberships.capabilities_json)
    WHERE value = 'evidence:configure'
);
