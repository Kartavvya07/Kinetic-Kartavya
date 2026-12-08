import type { RoadmapTask } from "./expansion-contracts";

type GoalStarter = {
  title: string;
  depth: "basic" | "applied" | "advanced";
  paceMinutes: number;
  skill?: string;
  startingPoint?: string;
  learningGap?: string;
  outcome?: string;
  projectName?: string;
};

export function clip(value: string, max: number) {
  const trimmed = value.trim();
  return trimmed.length <= max
    ? trimmed
    : `${trimmed.slice(0, max - 1).trim()}…`;
}

export function goalStarterTasks(goal: GoalStarter): RoadmapTask[] {
  const title = clip(goal.title || "your goal", 90);
  const skill = clip(goal.skill || goal.title || "fundamentals", 80);
  const tasks: RoadmapTask[] = [];
  const add = (title: string, milestone: string, minutes: number) => {
    const previous = tasks.at(-1);
    tasks.push({
      id: crypto.randomUUID(),
      title: clip(title, 200),
      milestone,
      skill,
      minutes,
      required: true,
      prerequisites: previous ? [previous.id] : [],
      moduleId: null,
      resourceId: null,
    });
  };
  add(
    goal.startingPoint
      ? `Choose an exercise for ${clip(title, 55)} that builds on what you can already do: ${clip(goal.startingPoint, 85)}`
      : `Clarify core concepts and vocabulary for ${title}`,
    "Foundations",
    goal.paceMinutes,
  );
  add(
    goal.learningGap
      ? `Try a focused exercise${goal.projectName ? ` in ${clip(goal.projectName, 50)}` : ""}. Work through: ${clip(goal.learningGap, 110)}`
      : goal.projectName
        ? `Practise ${clip(title, 65)} in ${clip(goal.projectName, 65)}`
        : goal.depth === "advanced"
          ? `Investigate failure modes and tradeoffs in ${title}`
          : `Work through a concrete practical exercise for ${title}`,
    "Applied practice",
    goal.paceMinutes,
  );
  add(
    goal.outcome
      ? `Try your success check without assistance: ${clip(goal.outcome, 150)}`
      : `Explain ${title} end-to-end without notes`,
    "Verification",
    Math.max(20, Math.round(goal.paceMinutes * 0.65)),
  );
  return tasks;
}
