ALTER TABLE round_priorities RENAME TO round_priorities_three_levels;

CREATE TABLE round_priorities (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    priority TEXT NOT NULL DEFAULT 'UNSET'
        CHECK (priority IN ('CRITICAL', 'HIGH', 'ROUTINE', 'LOW', 'UNSET')),
    reason TEXT,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    UNIQUE(episode_id, user_id)
) STRICT;

INSERT INTO round_priorities(id, episode_id, user_id, priority, reason, updated_at, version)
SELECT id, episode_id, user_id,
       CASE priority WHEN 'MEDIUM' THEN 'ROUTINE' ELSE priority END,
       NULL, updated_at, version
FROM round_priorities_three_levels;

DROP TABLE round_priorities_three_levels;
