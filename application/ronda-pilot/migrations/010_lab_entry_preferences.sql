CREATE TABLE user_analyte_preferences (
    user_id TEXT NOT NULL REFERENCES users(id),
    team_id TEXT NOT NULL REFERENCES care_teams(id),
    analyte_id TEXT NOT NULL REFERENCES analyte_catalog(id),
    default_unit TEXT,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    PRIMARY KEY(user_id, team_id, analyte_id)
) STRICT;

CREATE INDEX user_analyte_preferences_team_user_idx
ON user_analyte_preferences(team_id, user_id, analyte_id);
