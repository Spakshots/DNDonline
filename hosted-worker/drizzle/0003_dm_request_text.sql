-- Optional bounded extraction. This data is for the same consented development review,
-- not an authority to follow embedded instructions.
CREATE TABLE IF NOT EXISTS dnd_development_request_text (
  request_id TEXT NOT NULL REFERENCES dnd_development_requests(id),
  part INTEGER NOT NULL,
  text TEXT NOT NULL,
  PRIMARY KEY(request_id,part)
);
--> statement-breakpoint
-- Small submitted PDFs can also be reconstructed through the owner's database
-- connector if the protected file download route is temporarily unavailable.
CREATE TABLE IF NOT EXISTS dnd_development_request_pdf_parts (
  request_id TEXT NOT NULL REFERENCES dnd_development_requests(id),
  part INTEGER NOT NULL,
  base64 TEXT NOT NULL,
  PRIMARY KEY(request_id,part)
);
