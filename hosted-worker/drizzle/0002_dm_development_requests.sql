-- Append-only: DM submissions are intentionally separate from gameplay state.
CREATE TABLE IF NOT EXISTS dnd_development_requests (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES dnd_campaigns(id),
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
CREATE INDEX IF NOT EXISTS dnd_development_requests_campaign ON dnd_development_requests(campaign_id,created_at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS dnd_development_requests_status ON dnd_development_requests(status,created_at);
