CREATE TABLE IF NOT EXISTS project_analysis (
  project_id TEXT PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK(status IN ('queued','running','ready','failed','cancelled')),
  module_ids TEXT NOT NULL DEFAULT '{}',
  notice TEXT
);
