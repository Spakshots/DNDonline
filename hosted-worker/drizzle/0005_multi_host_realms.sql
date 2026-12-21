-- Multi-host realms: copy the campaign graph, verify counts, and swap names.
-- Original tables remain as private pre-migration backups. Account IDs, realm IDs, join codes, sessions, campaign payloads and requests are unchanged.
CREATE TABLE dnd_campaigns_multi (
  id TEXT PRIMARY KEY,
  join_code TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  host_account_id TEXT NOT NULL REFERENCES dnd_accounts(id),
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
INSERT INTO dnd_campaigns_multi SELECT * FROM dnd_campaigns;
--> statement-breakpoint
CREATE TABLE dnd_memberships_multi (
  account_id TEXT PRIMARY KEY REFERENCES dnd_accounts(id),
  campaign_id TEXT NOT NULL REFERENCES dnd_campaigns_multi(id),
  joined_at INTEGER NOT NULL
);
--> statement-breakpoint
INSERT INTO dnd_memberships_multi SELECT * FROM dnd_memberships;
--> statement-breakpoint
CREATE TABLE dnd_campaign_state_multi (
  campaign_id TEXT PRIMARY KEY REFERENCES dnd_campaigns_multi(id),
  version INTEGER NOT NULL,
  payload TEXT NOT NULL
);
--> statement-breakpoint
INSERT INTO dnd_campaign_state_multi SELECT * FROM dnd_campaign_state;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS dnd_development_requests_multi (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES dnd_campaigns_multi(id),
  submitted_by TEXT NOT NULL REFERENCES dnd_accounts(id),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  pdf_name TEXT,
  pdf_size INTEGER,
  pdf_hash TEXT,
  created_at INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  reviewed_at INTEGER
);
--> statement-breakpoint
INSERT INTO dnd_development_requests_multi SELECT * FROM dnd_development_requests;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS dnd_development_request_text_multi (
  request_id TEXT NOT NULL REFERENCES dnd_development_requests_multi(id),
  part INTEGER NOT NULL,
  text TEXT NOT NULL,
  PRIMARY KEY(request_id,part)
);
--> statement-breakpoint
INSERT INTO dnd_development_request_text_multi SELECT * FROM dnd_development_request_text;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS dnd_development_request_pdf_parts_multi (
  request_id TEXT NOT NULL REFERENCES dnd_development_requests_multi(id),
  part INTEGER NOT NULL,
  base64 TEXT NOT NULL,
  PRIMARY KEY(request_id,part)
);
--> statement-breakpoint
INSERT INTO dnd_development_request_pdf_parts_multi SELECT * FROM dnd_development_request_pdf_parts;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS dnd_realm_memberships_multi (
  account_id TEXT NOT NULL REFERENCES dnd_accounts(id),
  campaign_id TEXT NOT NULL REFERENCES dnd_campaigns_multi(id),
  joined_at INTEGER NOT NULL,
  PRIMARY KEY(account_id,campaign_id)
);
--> statement-breakpoint
INSERT INTO dnd_realm_memberships_multi SELECT * FROM dnd_realm_memberships;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS dnd_session_realms_multi (
  token_hash TEXT PRIMARY KEY REFERENCES dnd_account_sessions(token_hash) ON DELETE CASCADE,
  campaign_id TEXT REFERENCES dnd_campaigns_multi(id)
);
--> statement-breakpoint
INSERT INTO dnd_session_realms_multi SELECT * FROM dnd_session_realms;
--> statement-breakpoint
CREATE TABLE dnd_multihost_migration_check (ok INTEGER NOT NULL CHECK (ok=1));
--> statement-breakpoint
INSERT INTO dnd_multihost_migration_check VALUES ((SELECT COUNT(*) FROM dnd_campaigns)=(SELECT COUNT(*) FROM dnd_campaigns_multi));
--> statement-breakpoint
INSERT INTO dnd_multihost_migration_check VALUES ((SELECT COUNT(*) FROM dnd_memberships)=(SELECT COUNT(*) FROM dnd_memberships_multi));
--> statement-breakpoint
INSERT INTO dnd_multihost_migration_check VALUES ((SELECT COUNT(*) FROM dnd_campaign_state)=(SELECT COUNT(*) FROM dnd_campaign_state_multi));
--> statement-breakpoint
INSERT INTO dnd_multihost_migration_check VALUES ((SELECT COUNT(*) FROM dnd_development_requests)=(SELECT COUNT(*) FROM dnd_development_requests_multi));
--> statement-breakpoint
INSERT INTO dnd_multihost_migration_check VALUES ((SELECT COUNT(*) FROM dnd_development_request_text)=(SELECT COUNT(*) FROM dnd_development_request_text_multi));
--> statement-breakpoint
INSERT INTO dnd_multihost_migration_check VALUES ((SELECT COUNT(*) FROM dnd_development_request_pdf_parts)=(SELECT COUNT(*) FROM dnd_development_request_pdf_parts_multi));
--> statement-breakpoint
INSERT INTO dnd_multihost_migration_check VALUES ((SELECT COUNT(*) FROM dnd_realm_memberships)=(SELECT COUNT(*) FROM dnd_realm_memberships_multi));
--> statement-breakpoint
INSERT INTO dnd_multihost_migration_check VALUES ((SELECT COUNT(*) FROM dnd_session_realms)=(SELECT COUNT(*) FROM dnd_session_realms_multi));
--> statement-breakpoint
INSERT INTO dnd_multihost_migration_check VALUES (NOT EXISTS(SELECT * FROM dnd_campaigns EXCEPT SELECT * FROM dnd_campaigns_multi));
--> statement-breakpoint
INSERT INTO dnd_multihost_migration_check VALUES (NOT EXISTS(SELECT * FROM dnd_memberships EXCEPT SELECT * FROM dnd_memberships_multi));
--> statement-breakpoint
INSERT INTO dnd_multihost_migration_check VALUES (NOT EXISTS(SELECT * FROM dnd_campaign_state EXCEPT SELECT * FROM dnd_campaign_state_multi));
--> statement-breakpoint
INSERT INTO dnd_multihost_migration_check VALUES (NOT EXISTS(SELECT * FROM dnd_development_requests EXCEPT SELECT * FROM dnd_development_requests_multi));
--> statement-breakpoint
INSERT INTO dnd_multihost_migration_check VALUES (NOT EXISTS(SELECT * FROM dnd_development_request_text EXCEPT SELECT * FROM dnd_development_request_text_multi));
--> statement-breakpoint
INSERT INTO dnd_multihost_migration_check VALUES (NOT EXISTS(SELECT * FROM dnd_development_request_pdf_parts EXCEPT SELECT * FROM dnd_development_request_pdf_parts_multi));
--> statement-breakpoint
INSERT INTO dnd_multihost_migration_check VALUES (NOT EXISTS(SELECT * FROM dnd_realm_memberships EXCEPT SELECT * FROM dnd_realm_memberships_multi));
--> statement-breakpoint
INSERT INTO dnd_multihost_migration_check VALUES (NOT EXISTS(SELECT * FROM dnd_session_realms EXCEPT SELECT * FROM dnd_session_realms_multi));
--> statement-breakpoint
ALTER TABLE dnd_campaigns RENAME TO dnd_campaigns_pre_multihost;
--> statement-breakpoint
ALTER TABLE dnd_memberships RENAME TO dnd_memberships_pre_multihost;
--> statement-breakpoint
ALTER TABLE dnd_campaign_state RENAME TO dnd_campaign_state_pre_multihost;
--> statement-breakpoint
ALTER TABLE dnd_development_requests RENAME TO dnd_development_requests_pre_multihost;
--> statement-breakpoint
ALTER TABLE dnd_development_request_text RENAME TO dnd_development_request_text_pre_multihost;
--> statement-breakpoint
ALTER TABLE dnd_development_request_pdf_parts RENAME TO dnd_development_request_pdf_parts_pre_multihost;
--> statement-breakpoint
ALTER TABLE dnd_realm_memberships RENAME TO dnd_realm_memberships_pre_multihost;
--> statement-breakpoint
ALTER TABLE dnd_session_realms RENAME TO dnd_session_realms_pre_multihost;
--> statement-breakpoint
ALTER TABLE dnd_campaigns_multi RENAME TO dnd_campaigns;
--> statement-breakpoint
ALTER TABLE dnd_memberships_multi RENAME TO dnd_memberships;
--> statement-breakpoint
ALTER TABLE dnd_campaign_state_multi RENAME TO dnd_campaign_state;
--> statement-breakpoint
ALTER TABLE dnd_development_requests_multi RENAME TO dnd_development_requests;
--> statement-breakpoint
ALTER TABLE dnd_development_request_text_multi RENAME TO dnd_development_request_text;
--> statement-breakpoint
ALTER TABLE dnd_development_request_pdf_parts_multi RENAME TO dnd_development_request_pdf_parts;
--> statement-breakpoint
ALTER TABLE dnd_realm_memberships_multi RENAME TO dnd_realm_memberships;
--> statement-breakpoint
ALTER TABLE dnd_session_realms_multi RENAME TO dnd_session_realms;
--> statement-breakpoint
CREATE INDEX dnd_campaigns_multi_host ON dnd_campaigns(host_account_id);
--> statement-breakpoint
CREATE INDEX dnd_memberships_multi_campaign ON dnd_memberships(campaign_id);
--> statement-breakpoint
CREATE INDEX dnd_development_requests_multi_campaign ON dnd_development_requests(campaign_id,created_at);
--> statement-breakpoint
CREATE INDEX dnd_development_requests_multi_status ON dnd_development_requests(status,created_at);
--> statement-breakpoint
CREATE INDEX dnd_realms_multi_membership_campaign ON dnd_realm_memberships(campaign_id);
--> statement-breakpoint
CREATE INDEX dnd_session_realms_multi_campaign ON dnd_session_realms(campaign_id);
--> statement-breakpoint
DROP TABLE dnd_multihost_migration_check;
