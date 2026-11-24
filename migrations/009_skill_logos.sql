CREATE TABLE IF NOT EXISTS skill_logos (
  id TEXT PRIMARY KEY,
  source_version_id TEXT NOT NULL REFERENCES source_versions(id) ON DELETE CASCADE,
  skill TEXT NOT NULL,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  mime TEXT NOT NULL CHECK (mime IN ('image/png', 'image/svg+xml')),
  image BLOB NOT NULL CHECK (length(image) BETWEEN 1 AND 128000),
  UNIQUE(source_version_id, skill)
);
