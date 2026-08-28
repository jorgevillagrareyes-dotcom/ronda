DROP TABLE IF EXISTS imaging_capture_drafts;
ALTER TABLE imaging_records DROP COLUMN relevant_finding;
ALTER TABLE imaging_records DROP COLUMN workflow_status;
