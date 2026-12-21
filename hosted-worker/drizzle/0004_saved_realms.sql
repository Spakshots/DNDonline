-- Preserve original membership rows, campaigns, characters and account sessions.
-- Accounts may now belong to multiple realms; selection is per account session.
CREATE TABLE IF NOT EXISTS dnd_realm_memberships (
  account_id TEXT NOT NULL REFERENCES dnd_accounts(id),
  campaign_id TEXT NOT NULL REFERENCES dnd_campaigns(id),
  joined_at INTEGER NOT NULL,
  PRIMARY KEY(account_id,campaign_id)
);
--> statement-breakpoint
INSERT OR IGNORE INTO dnd_realm_memberships(account_id,campaign_id,joined_at)
  SELECT account_id,campaign_id,joined_at FROM dnd_memberships;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS dnd_realms_membership_campaign ON dnd_realm_memberships(campaign_id);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS dnd_session_realms (
  token_hash TEXT PRIMARY KEY REFERENCES dnd_account_sessions(token_hash) ON DELETE CASCADE,
  campaign_id TEXT REFERENCES dnd_campaigns(id)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS dnd_session_realms_campaign ON dnd_session_realms(campaign_id);
