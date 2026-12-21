CREATE TABLE dnd_state (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  version INTEGER NOT NULL,
  payload TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE dnd_sessions (
  token_hash TEXT PRIMARY KEY,
  client_id TEXT NOT NULL UNIQUE,
  expires_at INTEGER NOT NULL,
  last_seen INTEGER NOT NULL,
  dm INTEGER NOT NULL DEFAULT 0 CHECK(dm IN (0,1))
);
--> statement-breakpoint
CREATE INDEX dnd_sessions_presence ON dnd_sessions(last_seen,expires_at);
--> statement-breakpoint
CREATE TABLE dnd_limits (
  key TEXT NOT NULL,
  bucket INTEGER NOT NULL,
  count INTEGER NOT NULL,
  PRIMARY KEY(key,bucket)
);
--> statement-breakpoint
CREATE INDEX dnd_limits_bucket ON dnd_limits(bucket);
