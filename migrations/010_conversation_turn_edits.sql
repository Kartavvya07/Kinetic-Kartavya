CREATE TABLE IF NOT EXISTS conversation_turn_edits (
  turn_id TEXT PRIMARY KEY REFERENCES conversation_turns(id) ON DELETE CASCADE,
  original_turn_id TEXT NOT NULL REFERENCES conversation_turns(id) ON DELETE CASCADE
);
