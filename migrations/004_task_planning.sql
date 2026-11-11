-- Daily intent and priority are independent of immutable roadmap task versions.
CREATE TABLE IF NOT EXISTS task_planning (
  task_id TEXT PRIMARY KEY REFERENCES tasks(id) ON DELETE CASCADE,
  planned_date TEXT CHECK (planned_date IS NULL OR planned_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  priority TEXT CHECK (priority IS NULL OR priority IN ('do', 'schedule', 'delegate', 'eliminate')),
  updated TEXT NOT NULL
);
