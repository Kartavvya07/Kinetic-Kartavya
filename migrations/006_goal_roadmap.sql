-- Preserve historical alternate pathways; prevent creating any further siblings.
CREATE TRIGGER IF NOT EXISTS one_roadmap_per_goal
BEFORE INSERT ON roadmaps
WHEN EXISTS (SELECT 1 FROM roadmaps WHERE goal_id=NEW.goal_id)
BEGIN
  SELECT RAISE(ABORT, 'A goal already has a roadmap. Revise its existing pathway.');
END;
