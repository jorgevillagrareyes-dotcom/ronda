-- WardOS 0.9 · Bloque 3: prioridad clínica simple para ordenar la visita.
-- UNSET representa ausencia de elección, no un cuarto nivel de la escala.

ALTER TABLE round_priorities RENAME TO round_priorities_legacy;

CREATE TABLE round_priorities (
    id TEXT PRIMARY KEY,
    episode_id TEXT NOT NULL REFERENCES hospital_episodes(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    priority TEXT NOT NULL DEFAULT 'UNSET'
        CHECK (priority IN ('HIGH', 'MEDIUM', 'LOW', 'UNSET')),
    reason TEXT,
    updated_at TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    UNIQUE(episode_id, user_id)
) STRICT;

INSERT INTO round_priorities(id, episode_id, user_id, priority, reason, updated_at, version)
SELECT id, episode_id, user_id,
       CASE priority
           WHEN 'CRITICAL' THEN 'HIGH'
           WHEN 'HIGH' THEN 'HIGH'
           WHEN 'ROUTINE' THEN 'MEDIUM'
           WHEN 'LOW' THEN 'LOW'
           ELSE 'UNSET'
       END,
       NULL, updated_at, version
FROM round_priorities_legacy;

DROP TABLE round_priorities_legacy;
