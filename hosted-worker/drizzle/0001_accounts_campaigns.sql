-- Append-only migration: the original private trial's dnd_state/dnd_sessions remain untouched.
CREATE TABLE dnd_accounts (
  id TEXT PRIMARY KEY,
  username_key TEXT NOT NULL UNIQUE COLLATE NOCASE,
  username TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  password_rounds INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE dnd_campaigns (
  id TEXT PRIMARY KEY,
  join_code TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  host_account_id TEXT NOT NULL UNIQUE REFERENCES dnd_accounts(id),
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE dnd_memberships (
  account_id TEXT PRIMARY KEY REFERENCES dnd_accounts(id),
  campaign_id TEXT NOT NULL REFERENCES dnd_campaigns(id),
  joined_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX dnd_memberships_campaign ON dnd_memberships(campaign_id);
--> statement-breakpoint
CREATE TABLE dnd_account_sessions (
  token_hash TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES dnd_accounts(id),
  expires_at INTEGER NOT NULL,
  last_seen INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX dnd_account_sessions_presence ON dnd_account_sessions(account_id,last_seen,expires_at);
--> statement-breakpoint
CREATE INDEX dnd_account_sessions_expiry ON dnd_account_sessions(expires_at);
--> statement-breakpoint
CREATE TABLE dnd_campaign_state (
  campaign_id TEXT PRIMARY KEY REFERENCES dnd_campaigns(id),
  version INTEGER NOT NULL,
  payload TEXT NOT NULL
);
