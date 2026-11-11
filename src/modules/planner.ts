import { Store, id, now, json } from "../server/db";
import { DomainError } from "../server/files";
import type { LearningService } from "./service";
import type { Operation } from "./contracts";
import type { RoadmapTask } from "./expansion-contracts";
export type Goal = {
  id: string;
  title: string;
  outcome: string;
  depth: string;
  revision: number;
  created: string;
};
export type Roadmap = {
  id: string;
  goal_id: string;
  title: string;
  status: string;
  revision: number;
  active_version: string | null;
  created: string;
};
export type RoadmapVersion = {
  id: string;
  roadmap_id: string;
  version: number;
  status: string;
  tasks: string;
  rationale: string;
  base_revision: number;
  basis: string;
  created: string;
};
export type Task = {
  id: string;
  roadmap_id: string;
  state: string;
  note: string;
  updated: string;
};
export type TaskPriority = "do" | "schedule" | "delegate" | "eliminate";
export type TaskPlanning = {
  task_id: string;
  planned_date: string | null;
  priority: TaskPriority | null;
  updated: string;
};
export type Schedule = {
  order?: string[];
  deadlines?: { roadmapId: string; date: string }[];
  policy: "manual" | "focus" | "split" | "deadline";
  allocations: { roadmapId: string; value: number }[];
  focusId: string | null;
};
export class Planner {
  constructor(
    readonly store: Store,
    readonly learning: LearningService,
  ) {}
  roadmap(key: string) {
    return this.learning.must(
      this.store.one<Roadmap>("SELECT * FROM roadmaps WHERE id=?", key),
    );
  }
  async perform(input: Operation): Promise<unknown> {
    const s = this.store;
    switch (input.op) {
      case "goal.save": {
        const key = input.id || id();
        return s.transaction(() => {
          if (input.id) {
            const g = this.learning.must(
              s.one<Goal>("SELECT * FROM goals WHERE id=?", key),
            );
            this.learning.revision(g.revision, input.revision ?? -1);
            s.run(
              "UPDATE goals SET title=?,outcome=?,depth=?,revision=revision+1 WHERE id=?",
              input.title,
              input.outcome,
              input.depth,
              key,
            );
            s.run(
              "UPDATE roadmaps SET revision=revision+1 WHERE goal_id=?",
              key,
            );
            s.run(
              "UPDATE roadmaps SET title=? WHERE id=(SELECT id FROM roadmaps WHERE goal_id=? ORDER BY created,id LIMIT 1)",
              input.title,
              key,
            );
          } else {
            s.run(
              "INSERT INTO goals (id,title,outcome,depth,created) VALUES (?,?,?,?,?)",
              key,
              input.title,
              input.outcome,
              input.depth,
              now(),
            );
          }
          return { id: key, roadmapId: this.ensureRoadmap(key) };
        });
      }
      case "roadmap.create": {
        // Compatibility for existing callers: creating again opens the goal's pathway.
        return s.transaction(() => ({ id: this.ensureRoadmap(input.goalId) }));
      }
      case "roadmap.propose": {
        const r = this.roadmap(input.roadmapId);
        this.learning.revision(r.revision, input.revision);
        const keys = new Set(input.tasks.map((t) => t.id));
        if (keys.size !== input.tasks.length)
          throw new DomainError("Each task needs a unique identity.");
        const visiting = new Set<string>(),
          visited = new Set<string>();
        const visit = (key: string) => {
          if (visiting.has(key))
            throw new DomainError("Task prerequisites contain a cycle.");
          if (visited.has(key)) return;
          visiting.add(key);
          const t = input.tasks.find((t) => t.id === key);
          if (!t)
            throw new DomainError(
              "Prerequisites must be in this roadmap revision.",
            );
          t.prerequisites.forEach(visit);
          visiting.delete(key);
          visited.add(key);
        };
        for (const t of input.tasks) {
          visit(t.id);
          const old = s.one<Task>("SELECT * FROM tasks WHERE id=?", t.id);
          if (old && old.roadmap_id !== r.id)
            throw new DomainError("Task belongs to another roadmap.");
          if (t.moduleId) this.learning.module(t.moduleId);
          if (t.resourceId)
            this.learning.must(
              s.one(
                "SELECT id FROM resource_selections WHERE id=?",
                t.resourceId,
              ),
            );
        }
        // A retained task keeps its completion meaning; changed work gets a new ID.
        const historical = s
          .all<RoadmapVersion>(
            "SELECT * FROM roadmap_versions WHERE roadmap_id=? ORDER BY version",
            r.id,
          )
          .filter((v) => v.status !== "proposed");
        for (const t of input.tasks) {
          const old = historical
            .flatMap((v) => json<RoadmapTask[]>(v.tasks))
            .find((x) => x.id === t.id);
          if (
            old &&
            ["title", "skill", "moduleId", "resourceId"].some(
              (k) => old[k as "title"] !== t[k as "title"],
            )
          )
            throw new DomainError(
              "Changed work needs a new task ID; retained tasks keep their completion meaning.",
            );
        }
        const version = s.one<{ n: number }>(
          "SELECT COALESCE(MAX(version),0)+1 n FROM roadmap_versions WHERE roadmap_id=?",
          r.id,
        )!.n;
        const key = id();
        s.run(
          "INSERT INTO roadmap_versions VALUES (?,?,?,?,?,?,?,?,?)",
          key,
          r.id,
          version,
          "proposed",
          JSON.stringify(input.tasks),
          input.rationale,
          r.revision,
          "Completed required tasks / required tasks in the adopted revision. Skipped tasks remain in the denominator.",
          now(),
        );
        return { id: key };
      }
      case "roadmap.adopt": {
        const r = this.roadmap(input.roadmapId);
        this.learning.revision(r.revision, input.revision);
        const v = this.learning.must(
          s.one<RoadmapVersion>(
            "SELECT * FROM roadmap_versions WHERE id=? AND roadmap_id=?",
            input.versionId,
            r.id,
          ),
        );
        this.learning.revision(r.revision, v.base_revision);
        if (v.status !== "proposed")
          throw new DomainError("Only a proposed revision can be adopted.");
        const tasks = json<RoadmapTask[]>(v.tasks);
        for (const t of tasks) {
          if (t.moduleId) this.learning.module(t.moduleId);
          if (t.resourceId)
            this.learning.must(
              s.one(
                "SELECT id FROM resource_selections WHERE id=?",
                t.resourceId,
              ),
              "Resource was removed. Revise the proposal.",
            );
        }
        s.transaction(() => {
          s.run(
            "UPDATE roadmap_versions SET status='superseded' WHERE roadmap_id=? AND status='adopted'",
            r.id,
          );
          s.run(
            "UPDATE roadmap_versions SET status='adopted' WHERE id=?",
            v.id,
          );
          for (const t of tasks)
            s.run(
              "INSERT OR IGNORE INTO tasks (id,roadmap_id,updated) VALUES (?,?,?)",
              t.id,
              r.id,
              now(),
            );
          s.run(
            "UPDATE roadmaps SET active_version=?,status='active',revision=revision+1 WHERE id=?",
            v.id,
            r.id,
          );
        });
        return { ok: true };
      }
      case "roadmap.status": {
        const r = this.roadmap(input.roadmapId);
        this.learning.revision(r.revision, input.revision);
        if (!r.active_version)
          throw new DomainError("Adopt a roadmap revision first.");
        if (input.status === "completed") {
          const p = this.progress(r);
          if (!p.total || p.done !== p.total)
            throw new DomainError(
              "Complete all required tasks before completing the roadmap.",
            );
        }
        s.run(
          "UPDATE roadmaps SET status=?,revision=revision+1 WHERE id=?",
          input.status,
          r.id,
        );
        return { ok: true };
      }
      case "task.update": {
        const t = this.learning.must(
          s.one<Task>("SELECT * FROM tasks WHERE id=?", input.taskId),
        );
        const r = this.roadmap(t.roadmap_id);
        const current = this.currentTasks(r).find((x) => x.id === t.id);
        if (!current)
          throw new DomainError(
            "This task is retired from the current revision.",
          );
        if (input.state === "done")
          for (const dep of current.prerequisites)
            if (
              s.one<Task>("SELECT * FROM tasks WHERE id=?", dep)?.state !==
              "done"
            )
              throw new DomainError("Complete prerequisite tasks first.");
        s.transaction(() => {
          if (input.planning)
            this.saveTaskPlanning(
              t.id,
              input.planning.date,
              input.planning.priority,
            );
          s.run(
            "UPDATE tasks SET state=?,note=?,updated=? WHERE id=?",
            input.state,
            input.note,
            now(),
            t.id,
          );
          s.run(
            "INSERT INTO task_events VALUES (?,?,?,?,?)",
            id(),
            t.id,
            input.state,
            input.note,
            now(),
          );
          if (r.status === "completed" && input.state !== "done")
            s.run(
              "UPDATE roadmaps SET status='active',revision=revision+1 WHERE id=?",
              r.id,
            );
        });
        return { ok: true };
      }
      case "task.plan": {
        if (input.date === undefined && input.priority === undefined)
          throw new DomainError("Choose a planned date or a priority.");
        if (new Set(input.taskIds).size !== input.taskIds.length)
          throw new DomainError("Duplicate task selection.");
        // Validate the whole selection before writing; retired/draft IDs cannot be scheduled.
        for (const key of input.taskIds) {
          const t = this.learning.must(
            s.one<Task>("SELECT * FROM tasks WHERE id=?", key),
          );
          const r = this.roadmap(t.roadmap_id);
          if (!this.currentTasks(r).some((task) => task.id === key))
            throw new DomainError(
              "This task is retired from the current revision.",
            );
        }
        s.transaction(() => {
          for (const key of input.taskIds)
            this.saveTaskPlanning(key, input.date, input.priority);
        });
        return { ok: true };
      }
      case "schedule.save": {
        const keys = new Set(input.allocations.map((a) => a.roadmapId));
        if (input.order) {
          if (new Set(input.order).size !== input.order.length)
            throw new DomainError("Duplicate roadmap priority.");
          input.order.forEach((key) => this.roadmap(key));
        }
        for (const d of input.deadlines || []) {
          this.roadmap(d.roadmapId);
          if (
            !Number.isFinite(Date.parse(d.date)) ||
            new Date(d.date).toISOString().slice(0, 10) !== d.date
          )
            throw new DomainError("Use valid roadmap deadline dates.");
        }
        if (keys.size !== input.allocations.length)
          throw new DomainError("Duplicate allocation.");
        for (const a of input.allocations) this.roadmap(a.roadmapId);
        if (input.focusId) this.roadmap(input.focusId);
        if (input.policy === "focus" && !input.focusId)
          throw new DomainError("Select a focus roadmap.");
        if (
          input.policy === "split" &&
          (!input.allocations.length ||
            input.allocations.reduce((n, a) => n + a.value, 0) > 168)
        )
          throw new DomainError(
            "Choose allocations totaling at most 168 hours per week.",
          );
        s.run(
          "INSERT OR REPLACE INTO meta VALUES (?,?)",
          "schedule",
          JSON.stringify(input),
        );
        return { ok: true };
      }
      default:
        throw new DomainError("Unknown planner action.");
    }
  }
  private ensureRoadmap(goalId: string) {
    const goal = this.learning.must(
      this.store.one<Goal>("SELECT * FROM goals WHERE id=?", goalId),
    );
    const existing = this.store.one<{ id: string }>(
      "SELECT id FROM roadmaps WHERE goal_id=? ORDER BY created,id LIMIT 1",
      goalId,
    );
    if (existing) return existing.id;
    const key = id();
    this.store.run(
      "INSERT INTO roadmaps (id,goal_id,title,created) VALUES (?,?,?,?)",
      key,
      goalId,
      goal.title,
      now(),
    );
    return key;
  }
  private saveTaskPlanning(
    key: string,
    date: string | null | undefined,
    priority: TaskPriority | null | undefined,
  ) {
    if (
      date &&
      (!Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date)
    )
      throw new DomainError("Use a valid planned date.");
    const previous = this.store.one<TaskPlanning>(
      "SELECT * FROM task_planning WHERE task_id=?",
      key,
    );
    this.store.run(
      "INSERT INTO task_planning (task_id,planned_date,priority,updated) VALUES (?,?,?,?) ON CONFLICT(task_id) DO UPDATE SET planned_date=excluded.planned_date,priority=excluded.priority,updated=excluded.updated",
      key,
      date === undefined ? (previous?.planned_date ?? null) : date,
      priority === undefined ? (previous?.priority ?? null) : priority,
      now(),
    );
  }
  currentTasks(r: Roadmap) {
    return r.active_version
      ? json<RoadmapTask[]>(
          this.learning.must(
            this.store.one<RoadmapVersion>(
              "SELECT * FROM roadmap_versions WHERE id=?",
              r.active_version,
            ),
          ).tasks,
        )
      : [];
  }
  progress(r: Roadmap) {
    const tasks = this.currentTasks(r).filter((t) => t.required);
    return {
      done: tasks.filter(
        (t) =>
          this.store.one<Task>("SELECT * FROM tasks WHERE id=?", t.id)
            ?.state === "done",
      ).length,
      total: tasks.length,
    };
  }
  view() {
    const s = this.store;
    const roadmaps = s.all<Roadmap>(
      "SELECT * FROM roadmaps ORDER BY created DESC",
    );
    return {
      goals: s.all<Goal>("SELECT * FROM goals ORDER BY created DESC"),
      roadmaps: roadmaps.map((r) => ({ ...r, progress: this.progress(r) })),
      roadmapVersions: s.all<RoadmapVersion>(
        "SELECT * FROM roadmap_versions ORDER BY version DESC",
      ),
      tasks: s.all<Task>("SELECT * FROM tasks"),
      taskPlanning: s.all<TaskPlanning>("SELECT * FROM task_planning"),
      taskEvents: s.all<{
        id: string;
        task_id: string;
        state: string;
        note: string;
        created: string;
      }>("SELECT * FROM task_events ORDER BY created DESC LIMIT 500"),
      schedule: json<Schedule>(
        s.one<{ value: string }>("SELECT value FROM meta WHERE key='schedule'")
          ?.value || '{"policy":"manual","allocations":[],"focusId":null}',
      ),
    };
  }
}
