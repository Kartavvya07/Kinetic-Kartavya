CREATE TABLE IF NOT EXISTS documents (
  source_id TEXT PRIMARY KEY REFERENCES profile_sources(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  mime TEXT NOT NULL,
  bytes INTEGER NOT NULL,
  original BLOB,
  category TEXT NOT NULL CHECK(category IN ('resume','job_description','learning','other')),
  status TEXT NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','indexing','ready','failed')),
  error TEXT,
  version_id TEXT REFERENCES source_versions(id) ON DELETE CASCADE,
  model TEXT,
  updated TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS document_chunks (
  source_id TEXT NOT NULL REFERENCES documents(source_id) ON DELETE CASCADE,
  version_id TEXT NOT NULL REFERENCES source_versions(id) ON DELETE CASCADE,
  ordinal INTEGER NOT NULL,
  start INTEGER NOT NULL,
  end INTEGER NOT NULL,
  text TEXT NOT NULL,
  embedding TEXT NOT NULL,
  PRIMARY KEY(source_id,ordinal)
);
CREATE TABLE IF NOT EXISTS document_uses (
  owner_kind TEXT NOT NULL CHECK(owner_kind IN ('conversation','run')),
  owner_id TEXT NOT NULL,
  source_id TEXT NOT NULL REFERENCES profile_sources(id) ON DELETE CASCADE,
  version_id TEXT NOT NULL REFERENCES source_versions(id) ON DELETE CASCADE,
  PRIMARY KEY(owner_kind,owner_id,source_id)
);
