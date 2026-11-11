import type { TaskPlanning, TaskPriority } from "./planner";

export const priorities: {
  id: TaskPriority;
  title: string;
  description: string;
}[] = [
  { id: "do", title: "Do first", description: "Important · Urgent" },
  { id: "schedule", title: "Schedule", description: "Important · Not urgent" },
  { id: "delegate", title: "Delegate", description: "Less important · Urgent" },
  {
    id: "eliminate",
    title: "Eliminate",
    description: "Less important · Not urgent",
  },
];

// Daily intent uses the learner's calendar day, independently of UTC history timestamps.
export function localDay(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function isPlannedForDay(
  planning: TaskPlanning | undefined,
  state: string,
  updated: string | undefined,
  day: string,
) {
  const date = planning?.planned_date;
  if (!date || date > day) return false;
  if (date === day) return true;
  // Carry unfinished work forward; keep work finished today visible until tomorrow.
  return (
    !["done", "skipped"].includes(state) ||
    (!!updated && localDay(new Date(updated)) === day)
  );
}
