CREATE TABLE IF NOT EXISTS job_listing_sources (
  job_id TEXT PRIMARY KEY REFERENCES jobs(id) ON DELETE CASCADE,
  listing_id TEXT NOT NULL UNIQUE,
  url TEXT NOT NULL UNIQUE,
  description_truncated INTEGER NOT NULL CHECK (description_truncated IN (0, 1))
);
