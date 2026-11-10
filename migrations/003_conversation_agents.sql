-- Keep original conversations/turns intact; snapshot execution choices separately.
CREATE TABLE IF NOT EXISTS conversation_settings (
  conversation_id TEXT PRIMARY KEY REFERENCES conversations(id) ON DELETE CASCADE,
  model TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS conversation_turn_agents (
  turn_id TEXT PRIMARY KEY REFERENCES conversation_turns(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('codex','claude','antigravity')),
  profile TEXT NOT NULL,
  model TEXT NOT NULL DEFAULT ''
);
INSERT OR IGNORE INTO conversation_settings (conversation_id,model)
  SELECT id,'' FROM conversations;
INSERT OR IGNORE INTO conversation_turn_agents (turn_id,provider,profile,model)
  SELECT t.id,c.provider,c.profile,'' FROM conversation_turns t
  JOIN conversations c ON c.id=t.conversation_id;
