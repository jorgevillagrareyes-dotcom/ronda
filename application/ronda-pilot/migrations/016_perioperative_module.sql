-- Bloque perioperatorio longitudinal del episodio hospitalario.
-- Es una herramienta de gestión: no sustituye consentimiento, evaluación anestésica,
-- lista institucional, registro operatorio ni ficha clínica.

CREATE TABLE perioperative_records (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    planned_procedure TEXT NOT NULL CHECK (length(trim(planned_procedure)) BETWEEN 1 AND 500),
    indication TEXT CHECK (indication IS NULL OR length(indication) <= 4000),
    urgency TEXT NOT NULL DEFAULT 'NOT_RECORDED'
        CHECK (urgency IN ('NOT_RECORDED','ELECTIVE','EXPEDITED','URGENT','IMMEDIATE')),
    surgical_site TEXT CHECK (surgical_site IS NULL OR length(surgical_site) <= 500),
    scheduled_at TEXT,
    status TEXT NOT NULL DEFAULT 'PLANNED'
        CHECK (status IN ('PLANNED','READY','POSTPONED','COMPLETED','CANCELLED','CLOSED')),

    anesthesia_assessment_status TEXT
        CHECK (anesthesia_assessment_status IS NULL OR anesthesia_assessment_status IN ('PENDING','REPORTED_COMPLETE','NOT_APPLICABLE')),
    anesthesia_notes TEXT CHECK (anesthesia_notes IS NULL OR length(anesthesia_notes) <= 4000),
    consent_status TEXT
        CHECK (consent_status IS NULL OR consent_status IN ('PENDING','REPORTED_COMPLETE','NOT_APPLICABLE')),
    safety_checklist_status TEXT
        CHECK (safety_checklist_status IS NULL OR safety_checklist_status IN ('PENDING','REPORTED_COMPLETE','NOT_APPLICABLE')),
    fasting_plan TEXT CHECK (fasting_plan IS NULL OR length(fasting_plan) <= 4000),
    antithrombotic_plan TEXT CHECK (antithrombotic_plan IS NULL OR length(antithrombotic_plan) <= 4000),
    antimicrobial_prophylaxis_plan TEXT CHECK (antimicrobial_prophylaxis_plan IS NULL OR length(antimicrobial_prophylaxis_plan) <= 4000),
    vte_prophylaxis_plan TEXT CHECK (vte_prophylaxis_plan IS NULL OR length(vte_prophylaxis_plan) <= 4000),
    blood_preparation_plan TEXT CHECK (blood_preparation_plan IS NULL OR length(blood_preparation_plan) <= 4000),
    risk_assessment TEXT CHECK (risk_assessment IS NULL OR length(risk_assessment) <= 4000),
    critical_risks TEXT CHECK (critical_risks IS NULL OR length(critical_risks) <= 4000),
    readiness_blockers TEXT CHECK (readiness_blockers IS NULL OR length(readiness_blockers) <= 4000),

    actual_procedure TEXT CHECK (actual_procedure IS NULL OR length(actual_procedure) <= 1000),
    performed_at TEXT,
    ended_at TEXT,
    operative_findings TEXT CHECK (operative_findings IS NULL OR length(operative_findings) <= 12000),
    intraoperative_events TEXT CHECK (intraoperative_events IS NULL OR length(intraoperative_events) <= 8000),
    estimated_blood_loss_ml INTEGER CHECK (estimated_blood_loss_ml IS NULL OR estimated_blood_loss_ml BETWEEN 0 AND 100000),
    specimens TEXT CHECK (specimens IS NULL OR length(specimens) <= 4000),
    drains TEXT CHECK (drains IS NULL OR length(drains) <= 4000),

    postoperative_destination TEXT CHECK (postoperative_destination IS NULL OR length(postoperative_destination) <= 1000),
    postoperative_instructions TEXT CHECK (postoperative_instructions IS NULL OR length(postoperative_instructions) <= 12000),
    next_milestone TEXT CHECK (next_milestone IS NULL OR length(next_milestone) <= 4000),
    cancellation_reason TEXT CHECK (cancellation_reason IS NULL OR length(cancellation_reason) <= 4000),

    created_by TEXT NOT NULL REFERENCES users(id),
    updated_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    CHECK (ended_at IS NULL OR performed_at IS NULL OR ended_at >= performed_at)
) STRICT;

CREATE INDEX idx_perioperative_records_episode
ON perioperative_records(team_id, episode_id,
    CASE status WHEN 'READY' THEN 0 WHEN 'PLANNED' THEN 1 WHEN 'POSTPONED' THEN 2 ELSE 3 END,
    COALESCE(scheduled_at, performed_at, created_at) DESC);

CREATE TABLE perioperative_record_revisions (
    id TEXT PRIMARY KEY,
    perioperative_record_id TEXT NOT NULL REFERENCES perioperative_records(id),
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    version INTEGER NOT NULL CHECK (version >= 1),
    previous_version INTEGER,
    change_kind TEXT NOT NULL CHECK (change_kind IN ('CREATED','UPDATED','TRANSITIONED')),
    change_reason TEXT NOT NULL CHECK (length(trim(change_reason)) BETWEEN 3 AND 500),
    snapshot_json TEXT NOT NULL CHECK (json_valid(snapshot_json)),
    changed_by TEXT NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    UNIQUE(perioperative_record_id, version)
) STRICT;

UPDATE team_memberships
SET capabilities_json = json_insert(capabilities_json, '$[#]', 'perioperative:read')
WHERE active = 1
  AND NOT EXISTS (
      SELECT 1 FROM json_each(team_memberships.capabilities_json)
      WHERE value = 'perioperative:read'
  );

UPDATE team_memberships
SET capabilities_json = json_insert(capabilities_json, '$[#]', 'perioperative:write')
WHERE active = 1
  AND NOT EXISTS (
      SELECT 1 FROM json_each(team_memberships.capabilities_json)
      WHERE value = 'perioperative:write'
  );
