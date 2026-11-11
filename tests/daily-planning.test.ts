import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { fixture } from "./helpers";
import { Store } from "../src/server/db";
import { LearningService } from "../src/modules/service";
import { operations } from "../src/modules/contracts";
import { isPlannedForDay, localDay } from "../src/modules/daily-planning";
import type { TaskPlanning } from "../src/modules/planner";
import type { RoadmapTask } from "../src/modules/expansion-contracts";

async function adoptedTasks(f: ReturnType<typeof fixture>) {
  const goal = (await f.service.perform({
    op: "goal.save",
    title: "Daily learning",
    outcome: "Explain retries",
    depth: "basic",
  })) as { id: string };
  const roadmap = (await f.service.perform({
    op: "roadmap.create",
    goalId: goal.id,
    title: "Retry foundations",
  })) as { id: string };
  const tasks: RoadmapTask[] = ["Read retry semantics", "Explain retries"].map(
    (title, index, all) => ({
      id: randomUUID(),
      title,
      skill: "retries",
      milestone: all[index],
      prerequisites: [],
      required: true,
      minutes: 20,
      moduleId: null,
      resourceId: null,
    }),
  );
  tasks[1].prerequisites = [tasks[0].id];
  const proposal = (await f.service.perform({
    op: "roadmap.propose",
    roadmapId: roadmap.id,
    revision: 0,
    tasks,
    rationale: "Synthetic daily plan",
  })) as { id: string };
  await f.service.perform({
    op: "roadmap.adopt",
    roadmapId: roadmap.id,
    versionId: proposal.id,
    revision: 0,
  });
  return { roadmap, tasks };
}

test("daily plans persist, patch independently, preserve completion rules and survive retained/retired revisions", async () => {
  const f = fixture();
  try {
    const { roadmap, tasks } = await adoptedTasks(f);
    const ids = tasks.map((t) => t.id);
    await f.service.perform({
      op: "task.plan",
      taskIds: ids,
      date: "2026-11-11",
    });
    await f.service.perform({
      op: "task.plan",
      taskIds: [ids[0]],
      priority: "schedule",
    });
    let planning = f.service.planner
      .view()
      .taskPlanning.find((p) => p.task_id === ids[0])!;
    assert.equal(planning.planned_date, "2026-11-11");
    assert.equal(planning.priority, "schedule");
    assert.equal(f.service.planner.view().taskEvents.length, 0);
    assert.deepEqual(f.service.planner.view().roadmaps[0].progress, {
      done: 0,
      total: 2,
    });
    await assert.rejects(
      f.service.perform({
        op: "task.update",
        taskId: ids[1],
        state: "done",
        note: "",
        planning: { date: "2026-11-12", priority: "do" },
      }),
      /prerequisite/,
    );
    assert.equal(
      f.service.planner.view().taskPlanning.find((p) => p.task_id === ids[1])!
        .planned_date,
      "2026-11-11",
    );
    await f.service.perform({
      op: "task.update",
      taskId: ids[0],
      state: "done",
      note: "Explained it",
      planning: { date: "2026-11-11", priority: "do" },
    });
    const reopened = new Store(f.store.directory);
    const restarted = new LearningService(reopened).planner.view();
    assert.equal(
      restarted.taskPlanning.find((p) => p.task_id === ids[0])!.priority,
      "do",
    );
    assert.equal(restarted.tasks.find((t) => t.id === ids[0])!.state, "done");
    reopened.close();
    const proposal = (await f.service.perform({
      op: "roadmap.propose",
      roadmapId: roadmap.id,
      revision: 1,
      tasks: [{ ...tasks[1], prerequisites: [] }],
      rationale: "Retire first task",
    })) as { id: string };
    await f.service.perform({
      op: "roadmap.adopt",
      roadmapId: roadmap.id,
      versionId: proposal.id,
      revision: 1,
    });
    await assert.rejects(
      f.service.perform({ op: "task.plan", taskIds: ids, date: "2026-11-12" }),
      /retired/,
    );
    assert.equal(
      f.service.planner.view().taskPlanning.find((p) => p.task_id === ids[1])!
        .planned_date,
      "2026-11-11",
    );
    assert.equal(f.service.planner.view().taskEvents.length, 1);
    await f.service.perform({
      op: "task.plan",
      taskIds: [ids[1]],
      date: null,
      priority: null,
    });
    planning = f.service.planner
      .view()
      .taskPlanning.find((p) => p.task_id === ids[1])!;
    assert.equal(planning.planned_date, null);
    assert.equal(planning.priority, null);
    // Removing a task's parent record cannot leave orphaned daily metadata.
    f.store.run("DELETE FROM tasks WHERE id=?", ids[0]);
    assert.equal(
      f.store.one("SELECT * FROM task_planning WHERE task_id=?", ids[0]),
      undefined,
    );
  } finally {
    f.close();
  }
});

test("planning rejects foreign, invalid and duplicate selections atomically, with bounded HTTP contracts", async () => {
  const f = fixture(),
    other = fixture();
  try {
    const { tasks } = await adoptedTasks(f);
    const ids = tasks.map((t) => t.id);
    await assert.rejects(
      other.service.perform({
        op: "task.plan",
        taskIds: ids,
        date: "2026-11-11",
      }),
      /not found/i,
    );
    await assert.rejects(
      f.service.perform({
        op: "task.plan",
        taskIds: [ids[0], randomUUID()],
        date: "2026-11-11",
      }),
      /not found/i,
    );
    await assert.rejects(
      f.service.perform({
        op: "task.plan",
        taskIds: [ids[0], ids[0]],
        date: "2026-11-11",
      }),
      /Duplicate/,
    );
    await assert.rejects(
      f.service.perform({ op: "task.plan", taskIds: ids, date: "2026-02-30" }),
      /valid planned date/,
    );
    await assert.rejects(
      f.service.perform({ op: "task.plan", taskIds: ids }),
      /planned date or a priority/,
    );
    await assert.rejects(
      f.service.perform({
        op: "task.update",
        taskId: ids[0],
        state: "done",
        note: "",
        planning: { date: "2026-02-30", priority: "do" },
      }),
      /valid planned date/,
    );
    assert.equal(f.service.planner.view().taskPlanning.length, 0);
    assert.equal(
      f.service.planner.view().tasks.find((t) => t.id === ids[0])!.state,
      "ready",
    );
    assert.equal(f.service.planner.view().taskEvents.length, 0);
    assert.equal(
      operations.safeParse({
        op: "task.plan",
        taskIds: Array.from({ length: 101 }, () => randomUUID()),
        priority: "do",
      }).success,
      false,
    );
    assert.equal(
      operations.safeParse({
        op: "task.plan",
        taskIds: ids,
        priority: "arbitrary",
      }).success,
      false,
    );
    assert.equal(
      operations.safeParse({
        op: "task.plan",
        taskIds: ids,
        date: "not-a-date",
      }).success,
      false,
    );
  } finally {
    f.close();
    other.close();
  }
});

test("Today includes unscheduled goal tasks, respects future dates and carries unfinished work forward", () => {
  const day = "2026-11-11";
  const plan = (planned_date: string | null): TaskPlanning => ({
    task_id: "synthetic",
    planned_date,
    priority: null,
    updated: "2026-11-10T12:00:00Z",
  });
  assert.equal(localDay(new Date(2026, 10, 11, 0, 15)), day);
  assert.equal(isPlannedForDay(undefined, "ready", undefined, day), true);
  assert.equal(
    isPlannedForDay(plan(null), "in_progress", undefined, day),
    true,
  );
  assert.equal(
    isPlannedForDay(plan("2026-11-12"), "ready", undefined, day),
    false,
  );
  assert.equal(isPlannedForDay(undefined, "done", undefined, day), false);
  assert.equal(isPlannedForDay(plan(null), "skipped", undefined, day), false);
  assert.equal(isPlannedForDay(plan(day), "done", undefined, day), true);
  assert.equal(
    isPlannedForDay(plan("2026-11-10"), "blocked", undefined, day),
    true,
  );
  assert.equal(
    isPlannedForDay(
      plan("2026-11-10"),
      "done",
      new Date(2026, 10, 11, 1).toISOString(),
      day,
    ),
    true,
  );
  assert.equal(
    isPlannedForDay(
      plan("2026-11-10"),
      "done",
      new Date(2026, 10, 10, 23).toISOString(),
      day,
    ),
    false,
  );
  assert.equal(
    isPlannedForDay(
      plan("2026-11-10"),
      "skipped",
      new Date(2026, 10, 10, 23).toISOString(),
      day,
    ),
    false,
  );
});
