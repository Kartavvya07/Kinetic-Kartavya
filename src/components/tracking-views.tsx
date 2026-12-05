"use client";
import { Select } from "./select";
import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  useWorkspace,
  parse,
  value,
  moduleUrl,
  stamp,
  Icon,
  PageHeader,
  Empty,
  Modal,
  Tabs,
} from "./ui";
import type { RoadmapTask } from "../modules/expansion-contracts";
import type { Roadmap } from "../modules/planner";
import {
  isPlannedForDay,
  localDay,
  priorities,
} from "../modules/daily-planning";
import type { TaskPriority } from "../modules/planner";

export const taskStates = [
  "ready",
  "in_progress",
  "blocked",
  "done",
  "skipped",
] as const;
export const taskLabels: Record<string, string> = {
  ready: "To do",
  in_progress: "In progress",
  blocked: "Blocked",
  done: "Done",
  skipped: "Skipped",
};
export function Progress({
  done,
  total,
  label,
}: {
  done: number;
  total: number;
  label: string;
}) {
  return (
    <div className="work-progress">
      <div className="progress-caption">
        <span>
          {total
            ? `${done} / ${total} required tasks complete`
            : "No required tasks planned"}
        </span>
        <span>{total ? `${Math.round((done / total) * 100)}%` : "—"}</span>
      </div>
      {total > 0 && (
        <div
          className="progress-track"
          role="progressbar"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
        >
          <span style={{ "--progress": done / total } as CSSProperties} />
        </div>
      )}
    </div>
  );
}
export function StatusMark({ state }: { state: string }) {
  return (
    <span className={`status-mark status-${state}`} aria-hidden="true">
      {state === "done" ? (
        <Icon name="check" size={10} />
      ) : state === "blocked" ? (
        <Icon name="close" size={10} />
      ) : null}
    </span>
  );
}
export function RoadmapCard({
  roadmap,
  onEdit,
  index,
}: {
  roadmap: Roadmap & { progress: { done: number; total: number } };
  onEdit: () => void;
  index?: number;
}) {
  const { s } = useWorkspace();
  const activeVersion = s.roadmapVersions.find(
    (v) => v.id === roadmap.active_version,
  );
  const proposedVersion = s.roadmapVersions.find(
    (v) => v.roadmap_id === roadmap.id && v.status === "proposed",
  );
  const displayVersion = activeVersion || proposedVersion;
  const tasks = parse<RoadmapTask[]>(displayVersion?.tasks || "[]");
  const milestones = [...new Set(tasks.map((t) => t.milestone))];
  const goal = s.goals.find((g) => g.id === roadmap.goal_id);
  const pending = Boolean(proposedVersion);
  const statusLabel =
    roadmap.status === "draft"
      ? "Draft plan"
      : roadmap.status.charAt(0).toUpperCase() + roadmap.status.slice(1);
  return (
    <article className="learning-card goal-journey-card">
      <div className="goal-journey-body">
        <div className="goal-journey-meta">
          {index !== undefined && (
            <span className="goal-waypoint-index">
              {String(index + 1).padStart(2, "0")}
            </span>
          )}
          <span
            className={`state-label ${roadmap.status === "active" ? "is-active" : ""}`}
          >
            {statusLabel}
          </span>
        </div>
        <h3>
          <Link href={`/roadmaps/${roadmap.id}`}>
            {goal?.title || roadmap.title}
          </Link>
        </h3>
        <p>{goal?.outcome || "Your personal learning plan"}</p>
      </div>
      <div className="goal-journey-aside">
        <Progress
          {...roadmap.progress}
          label={`${roadmap.title} work completion`}
        />
        <div className="goal-journey-readiness muted">
          {milestones.length
            ? `${milestones.length} milestone${milestones.length === 1 ? "" : "s"}${activeVersion ? "" : " (proposed)"}`
            : "No milestones drafted yet"}
        </div>
        <div className="learning-card-footer">
          <button className="ghost" onClick={onEdit}>
            <Icon name="edit" size={14} />
            Edit goal
          </button>
          <Link
            className={pending ? "button" : "button secondary"}
            href={`/roadmaps/${roadmap.id}${pending ? "?review=1" : ""}`}
          >
            {pending ? "Review plan" : "Open roadmap"}
            <Icon name="arrow" size={14} />
          </Link>
        </div>
      </div>
    </article>
  );
}
export function TaskRow({
  task,
  roadmap,
  card = false,
  daily = false,
  view = "list",
}: {
  task: RoadmapTask;
  roadmap: Roadmap;
  card?: boolean;
  daily?: boolean;
  view?: "list" | "kanban" | "eisenhower";
}) {
  const { s, act, busy } = useWorkspace();
  const [open, setOpen] = useState(false);
  const saved = s.tasks.find((t) => t.id === task.id);
  const planning = s.taskPlanning.find((t) => t.task_id === task.id);
  const state = saved?.state || "ready";
  const waiting = task.prerequisites.filter(
    (id) => s.tasks.find((t) => t.id === id)?.state !== "done",
  );
  const deadline = s.schedule.deadlines?.find(
    (d) => d.roadmapId === roadmap.id,
  )?.date;
  return (
    <>
      <article
        className={`tracked-task ${card ? "task-card" : "task-line"} ${state === "done" ? "task-done" : ""}`}
      >
        {view !== "kanban" && (
          <button
            className={`task-check ${state === "done" ? "checked" : ""}`}
            aria-label={
              state === "done"
                ? `Reopen ${task.title}`
                : `Complete ${task.title}`
            }
            title={
              waiting.length && state !== "done"
                ? "Complete prerequisite tasks first"
                : undefined
            }
            disabled={busy || (waiting.length > 0 && state !== "done")}
            onClick={() =>
              void act({
                op: "task.update",
                taskId: task.id,
                state: state === "done" ? "ready" : "done",
                note: saved?.note || "",
              })
            }
          >
            <Icon name="check" size={13} />
          </button>
        )}
        <div className="task-body">
          <h3>
            <button className="task-title" onClick={() => setOpen(true)}>
              {task.title}
            </button>
          </h3>
          <div className="task-context">
            <Link href={`/roadmaps/${roadmap.id}`}>
              {s.goals.find((g) => g.id === roadmap.goal_id)?.title ||
                roadmap.title}
            </Link>
            <span>{task.skill}</span>
            {task.minutes && (
              <span>
                <Icon name="clock" size={12} />
                {task.minutes} min
              </span>
            )}
            {daily &&
              planning?.planned_date &&
              planning.planned_date < localDay() && (
                <span className="carried-task">Carried over</span>
              )}
          </div>
          {card && (
            <div className="task-card-detail">
              <span>{task.milestone}</span>
              {waiting.length > 0 && (
                <span className="warning-text">
                  {waiting.length} prerequisite{waiting.length > 1 ? "s" : ""}
                </span>
              )}
            </div>
          )}
          {saved?.note && <p className="task-note">{saved.note}</p>}
        </div>
        {view !== "list" && (
          <div className="task-trailing">
            {view === "kanban" && (
              <label className="task-status-control">
                <span className="sr-only">Task status</span>
                <Select
                  aria-label="Task status"
                  value={state}
                  disabled={busy}
                  onChange={(e) =>
                    void act({
                      op: "task.update",
                      taskId: task.id,
                      state: e.target.value as "ready",
                      note: saved?.note || "",
                    })
                  }
                >
                  {taskStates.map((x) => (
                    <option value={x} key={x}>
                      {taskLabels[x]}
                    </option>
                  ))}
                </Select>
              </label>
            )}
            {view === "eisenhower" && (
              <Select
                aria-label={`Priority for ${task.title}`}
                className="task-priority-select"
                value={planning?.priority || ""}
                disabled={busy}
                onChange={(e) =>
                  void act({
                    op: "task.plan",
                    taskIds: [task.id],
                    priority: (e.target.value || null) as TaskPriority | null,
                  })
                }
              >
                <option value="">Set priority</option>
                {priorities.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </Select>
            )}
          </div>
        )}
      </article>
      {open && (
        <Modal title={task.title} onClose={() => setOpen(false)}>
          <p className="muted">
            {roadmap.title} · {task.milestone}
          </p>
          <div className="detail-facts">
            <span>
              Skill<strong>{task.skill}</strong>
            </span>
            <span>
              Scope
              <strong>
                {task.required ? "Required task" : "Optional task"}
              </strong>
            </span>
            <span>
              Estimate
              <strong>
                {task.minutes ? `${task.minutes} minutes` : "Not set"}
              </strong>
            </span>
          </div>
          {deadline && <p>Roadmap due {stamp(`${deadline}T12:00:00`)}</p>}
          {task.moduleId && s.modules.find((m) => m.id === task.moduleId) && (
            <p>
              <Link
                className="inline-link"
                href={moduleUrl(s.modules.find((m) => m.id === task.moduleId)!)}
              >
                Open module context <Icon name="arrow" size={14} />
              </Link>
            </p>
          )}
          {task.resourceId && (
            <p>
              <Link
                className="inline-link"
                href={`/resources/${task.resourceId}`}
              >
                Open resource section <Icon name="arrow" size={14} />
              </Link>
            </p>
          )}
          {waiting.length > 0 && (
            <div className="notice">
              Complete these prerequisites before marking this task done:
              <ul>
                {waiting.map((id) => (
                  <li key={id}>
                    {parse<RoadmapTask[]>(
                      s.roadmapVersions.find(
                        (v) => v.id === roadmap.active_version,
                      )?.tasks || "[]",
                    ).find((t) => t.id === id)?.title || "Prior task"}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <form
            key={saved?.updated}
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              if (
                await act({
                  op: "task.update",
                  taskId: task.id,
                  state: value(f, "state") as "ready",
                  note: value(f, "note"),
                  planning: {
                    date: value(f, "plannedDate") || null,
                    priority:
                      view === "eisenhower"
                        ? ((value(f, "priority") ||
                            null) as TaskPriority | null)
                        : planning?.priority || null,
                  },
                })
              )
                setOpen(false);
            }}
          >
            <label>
              Status
              <Select aria-label="Status" name="state" defaultValue={state}>
                {taskStates.map((x) => (
                  <option value={x} key={x}>
                    {taskLabels[x]}
                  </option>
                ))}
              </Select>
            </label>
            <div className="task-planning-fields">
              <label>
                Planned date
                <input
                  type="date"
                  name="plannedDate"
                  defaultValue={planning?.planned_date || ""}
                />
              </label>
              {view === "eisenhower" && (
                <label>
                  Eisenhower priority
                  <Select
                    aria-label="Eisenhower priority"
                    name="priority"
                    defaultValue={planning?.priority || ""}
                  >
                    <option value="">Not prioritized</option>
                    {priorities.map((p) => (
                      <option value={p.id} key={p.id}>
                        {p.title} · {p.description}
                      </option>
                    ))}
                  </Select>
                </label>
              )}
            </div>
            <p className="field-help">
              Tasks without a date appear in Today automatically. Set a future
              date to work on this later. Priority never changes task status.
            </p>
            <label>
              Blocker / completion note
              <textarea
                name="note"
                maxLength={2000}
                defaultValue={saved?.note || ""}
                placeholder="What did you learn, or what is in the way?…"
              />
            </label>
            <div className="form-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setOpen(false)}
              >
                Cancel
              </button>
              <button disabled={busy}>{busy ? "Saving…" : "Save task"}</button>
            </div>
          </form>
          <details>
            <summary>Task history</summary>
            {s.taskEvents
              .filter((e) => e.task_id === task.id)
              .map((e) => (
                <div className="history-entry" key={e.id}>
                  <StatusMark state={e.state} />
                  <span>
                    {taskLabels[e.state]}
                    {e.note && <small>{e.note}</small>}
                  </span>
                  <time dateTime={e.created}>{stamp(e.created)}</time>
                </div>
              ))}
            {!s.taskEvents.some((e) => e.task_id === task.id) && (
              <p className="muted">
                No updates yet. Changes and notes will appear here.
              </p>
            )}
          </details>
        </Modal>
      )}
    </>
  );
}
function ActiveGoalCompletion() {
  const { s } = useWorkspace();
  const goals = s.goals.filter((goal) =>
    s.roadmaps.some((r) => r.goal_id === goal.id && r.status === "active"),
  );
  return (
    <section
      className="today-goals-panel"
      aria-labelledby="today-goals-heading"
    >
      <h2 id="today-goals-heading" className="today-section-heading">
        Goals
      </h2>
      {goals.map((goal) => {
        const roadmaps = s.roadmaps
          .filter(
            (r) =>
              r.goal_id === goal.id &&
              ["active", "paused", "completed"].includes(r.status),
          )
          .sort(
            (a, b) =>
              a.created.localeCompare(b.created) || a.id.localeCompare(b.id),
          );
        const total = roadmaps.reduce((n, r) => n + r.progress.total, 0);
        const done = roadmaps.reduce((n, r) => n + r.progress.done, 0);
        return (
          <article className="today-goal" key={goal.id}>
            <Link
              className="today-goal-link"
              href={`/roadmaps/${roadmaps[0].id}`}
              aria-label={`Open goal ${goal.title}`}
            >
              <h3>{goal.title}</h3>
              <Progress
                done={done}
                total={total}
                label={`${goal.title} work completion`}
              />
            </Link>
          </article>
        );
      })}
      {goals.length > 0 ? (
        <div className="today-goals-footer">
          <Link className="button secondary" href="/roadmaps">
            View all goals <Icon name="arrow" size={14} />
          </Link>
        </div>
      ) : (
        <p className="today-goals-empty">
          Your goal progress will appear here once you adopt a roadmap.
        </p>
      )}
    </section>
  );
}

export function AgendaPage() {
  const { s } = useWorkspace();
  const query = useSearchParams();
  const views = ["List", "Kanban", "Eisenhower"];
  const requested = query.get("view");
  const view =
    requested === "board"
      ? "Kanban"
      : requested === "matrix"
        ? "Eisenhower"
        : ["progress", "activity"].includes(requested || "")
          ? requested === "progress"
            ? "Progress"
            : "Activity"
          : views.find((v) => v.toLowerCase() === requested) || "List";
  const [day, setDay] = useState(() => localDay());
  useEffect(() => {
    const timer = window.setInterval(() => setDay(localDay()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const update = (key: string, val: string) => {
    const q = new URLSearchParams(window.location.search);
    q.delete("roadmap");
    q.delete("status");
    if (val === "all" || (key === "view" && val === "list")) q.delete(key);
    else q.set(key, val);
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${q.size ? `?${q}` : ""}`,
    );
  };
  const active = s.roadmaps
    .filter((r) => r.status === "active")
    .sort((a, b) => {
      if (s.schedule.policy === "focus")
        return (
          Number(b.id === s.schedule.focusId) -
          Number(a.id === s.schedule.focusId)
        );
      if (s.schedule.policy === "split")
        return (
          (s.schedule.allocations.find((x) => x.roadmapId === b.id)?.value ||
            0) -
          (s.schedule.allocations.find((x) => x.roadmapId === a.id)?.value || 0)
        );
      if (s.schedule.policy === "deadline")
        return (
          s.schedule.deadlines?.find((d) => d.roadmapId === a.id)?.date ||
          "9999"
        ).localeCompare(
          s.schedule.deadlines?.find((d) => d.roadmapId === b.id)?.date ||
            "9999",
        );
      const rank = (id: string) =>
        s.schedule.order?.includes(id) ? s.schedule.order.indexOf(id) : 999;
      return rank(a.id) - rank(b.id);
    });
  const all = active.flatMap((roadmap) =>
    parse<RoadmapTask[]>(
      s.roadmapVersions.find((v) => v.id === roadmap.active_version)?.tasks ||
        "[]",
    ).map((task) => ({
      task,
      roadmap,
      state: s.tasks.find((t) => t.id === task.id)?.state || "ready",
    })),
  );
  const today = all.filter((entry) =>
    isPlannedForDay(
      s.taskPlanning.find((p) => p.task_id === entry.task.id),
      entry.state,
      s.tasks.find((t) => t.id === entry.task.id)?.updated,
      day,
    ),
  );
  const filtered = today;
  const history = new Map<
    string,
    { task: RoadmapTask; roadmap: (typeof s.roadmaps)[number] }
  >();
  for (const v of s.roadmapVersions) {
    const roadmap = s.roadmaps.find((r) => r.id === v.roadmap_id);
    if (roadmap && v.status !== "proposed")
      for (const task of parse<RoadmapTask[]>(v.tasks))
        if (!history.has(task.id)) history.set(task.id, { task, roadmap });
  }
  const events = s.taskEvents.filter((e) => {
    const entry = history.get(e.task_id);
    return !!entry;
  });
  const aside = (
    <aside className="today-rail">
      <ActiveGoalCompletion />
    </aside>
  );
  const empty = (
    <div className="today-tasks-empty">
      <span className="today-empty-icon">
        <Icon name="checklist" size={28} />
      </span>
      <h3>
        {active.length
          ? "No tasks due today"
          : s.goals.length
            ? "Your next steps start with a goal"
            : "Start with a goal"}
      </h3>
      <p>
        {active.length
          ? "Your goal tasks will appear here when they’re due. You can review your pathway from the Goals panel."
          : s.goals.length
            ? "Tasks from your active goal roadmaps appear here automatically. Open Goals to plan or resume your pathway."
            : "Create a goal and plan your personalized roadmap. Its tasks will appear here as you work toward it."}
      </p>
      {!active.length && (
        <Link
          className="button secondary"
          href={s.goals.length ? "/roadmaps" : "/roadmaps?new=goal"}
        >
          <Icon name={s.goals.length ? "goal" : "plus"} size={15} />
          {s.goals.length ? "Open goals" : "Create a goal"}
        </Link>
      )}
    </div>
  );
  return (
    <div className="today-page">
      <PageHeader
        title="Today"
        description={new Intl.DateTimeFormat(undefined, {
          weekday: "long",
          month: "long",
          day: "numeric",
        }).format(new Date(`${day}T12:00:00`))}
      >
        <button
          className="ghost"
          onClick={() =>
            update("view", view === "Activity" ? "list" : "activity")
          }
        >
          <Icon
            name={view === "Activity" ? "checklist" : "history"}
            size={16}
          />
          {view === "Activity" ? "Tasks" : "Activity"}
        </button>
      </PageHeader>
      {views.includes(view) && (
        <div className="today-layout">
          <div className="today-main">
            <h2 className="today-section-heading">Tasks</h2>
            <section className="today-task-panel" aria-label="Today's tasks">
              <div className="today-task-tabs">
                <Tabs
                  items={views}
                  active={view}
                  onChange={(item) => update("view", item.toLowerCase())}
                />
              </div>
              <div
                className={`today-task-content today-view-${view.toLowerCase()}`}
                role="tabpanel"
                aria-label={`${view} tasks`}
              >
                {!filtered.length ? (
                  empty
                ) : view === "List" ? (
                  <div className="task-list full-task-list">
                    {filtered.map((entry) => (
                      <TaskRow key={entry.task.id} {...entry} daily />
                    ))}
                  </div>
                ) : view === "Kanban" ? (
                  <div className="task-board" aria-label="Task kanban board">
                    {taskStates
                      .filter(
                        (state) =>
                          true &&
                          (state !== "skipped" ||
                            filtered.some((x) => x.state === "skipped")),
                      )
                      .map((state) => {
                        const entries = filtered.filter(
                          (entry) => entry.state === state,
                        );
                        return (
                          <section className="board-lane" key={state}>
                            <div className="lane-heading">
                              <StatusMark state={state} />
                              <h3>{taskLabels[state]}</h3>
                              <span>{entries.length}</span>
                            </div>
                            <div className="lane-content">
                              {entries.map((entry) => (
                                <TaskRow
                                  key={entry.task.id}
                                  {...entry}
                                  card
                                  daily
                                  view="kanban"
                                />
                              ))}
                              {!entries.length && (
                                <div className="lane-empty">
                                  {state === "done"
                                    ? "Completed work lands here."
                                    : "No tasks here."}
                                </div>
                              )}
                            </div>
                          </section>
                        );
                      })}
                  </div>
                ) : (
                  <div
                    className="eisenhower-view"
                    aria-label="Eisenhower matrix"
                  >
                    <div className="eisenhower-grid">
                      {priorities.map((priority, index) => {
                        const entries = filtered.filter(
                          (entry) =>
                            s.taskPlanning.find(
                              (p) => p.task_id === entry.task.id,
                            )?.priority === priority.id,
                        );
                        return (
                          <section
                            className={`matrix-quadrant matrix-${priority.id}`}
                            key={priority.id}
                            aria-label={`${priority.title} quadrant`}
                          >
                            <header>
                              <span className="matrix-number">
                                0{index + 1}
                              </span>
                              <div>
                                <h3>
                                  {priority.title}
                                  <span className="count">
                                    {entries.length}
                                  </span>
                                </h3>
                                <p>{priority.description}</p>
                              </div>
                            </header>
                            <div className="matrix-tasks">
                              {entries.map((entry) => (
                                <TaskRow
                                  key={entry.task.id}
                                  {...entry}
                                  card
                                  daily
                                  view="eisenhower"
                                />
                              ))}
                              {!entries.length && (
                                <p className="matrix-empty">
                                  No tasks in this quadrant.
                                </p>
                              )}
                            </div>
                          </section>
                        );
                      })}
                    </div>
                    <section
                      className="matrix-unassigned"
                      aria-label="Unprioritized tasks"
                    >
                      <div className="block-heading">
                        <h3>
                          Not prioritized{" "}
                          <span className="count">
                            {
                              filtered.filter(
                                (entry) =>
                                  !s.taskPlanning.find(
                                    (p) => p.task_id === entry.task.id,
                                  )?.priority,
                              ).length
                            }
                          </span>
                        </h3>
                        <span>
                          Set a priority to place a task in the matrix.
                        </span>
                      </div>
                      {filtered
                        .filter(
                          (entry) =>
                            !s.taskPlanning.find(
                              (p) => p.task_id === entry.task.id,
                            )?.priority,
                        )
                        .map((entry) => (
                          <TaskRow
                            key={entry.task.id}
                            {...entry}
                            daily
                            view="eisenhower"
                          />
                        ))}
                    </section>
                    <p className="today-matrix-help">
                      Use each task’s priority menu to move it between
                      quadrants. Delegate and Eliminate are planning choices;
                      they don’t send or skip tasks.
                    </p>
                  </div>
                )}
              </div>
            </section>
          </div>
          {aside}
        </div>
      )}
      {["Progress", "Activity"].includes(view) && (
        <div className="block-heading">
          <h2>{view === "Progress" ? "Goal completion" : "Task history"}</h2>
          <button className="secondary" onClick={() => update("view", "list")}>
            Back to tasks
          </button>
        </div>
      )}
      {view === "Progress" && (
        <div className="today-layout today-detail-layout">
          <div>
            {s.goals.length ? (
              s.goals.map((g) => {
                const followed = s.roadmaps.filter(
                  (r) =>
                    r.goal_id === g.id &&
                    ["active", "paused", "completed"].includes(r.status),
                );
                const total = followed.reduce(
                    (n, r) => n + r.progress.total,
                    0,
                  ),
                  complete = followed.reduce((n, r) => n + r.progress.done, 0);
                return (
                  <section className="goal-progress-panel" key={g.id}>
                    <div className="block-heading">
                      <h2>{g.title}</h2>
                      <span className="state-label">{g.depth}</span>
                    </div>
                    <p className="muted">{g.outcome}</p>
                    <Progress
                      done={complete}
                      total={total}
                      label={`${g.title} work completion`}
                    />
                    {followed.map((r) => {
                      const tasks = parse<RoadmapTask[]>(
                        s.roadmapVersions.find((v) => v.id === r.active_version)
                          ?.tasks || "[]",
                      );
                      return (
                        <div className="milestone-roadmap" key={r.id}>
                          <div className="block-heading">
                            <h3>
                              <Link href={`/roadmaps/${r.id}`}>{r.title}</Link>
                            </h3>
                            <span className="state-label">{r.status}</span>
                          </div>
                          {[...new Set(tasks.map((t) => t.milestone))].map(
                            (m) => {
                              const entries = tasks.filter(
                                (t) => t.milestone === m && t.required,
                              );
                              return (
                                <div className="milestone-progress" key={m}>
                                  <span>{m}</span>
                                  <span>
                                    {
                                      entries.filter(
                                        (t) =>
                                          s.tasks.find((x) => x.id === t.id)
                                            ?.state === "done",
                                      ).length
                                    }{" "}
                                    / {entries.length} required
                                  </span>
                                </div>
                              );
                            },
                          )}
                        </div>
                      );
                    })}
                    {!followed.length && (
                      <Link className="inline-link" href="/roadmaps">
                        Plan your first roadmap
                        <Icon name="arrow" size={14} />
                      </Link>
                    )}
                  </section>
                );
              })
            ) : (
              <Empty title="A clear picture of your progress" icon="chart">
                <p>
                  Adopt a roadmap to see completed work across goals and
                  milestones.
                </p>
                <Link href="/roadmaps" className="button secondary">
                  Create a goal
                </Link>
              </Empty>
            )}
            <p className="progress-basis">
              <Icon name="info" size={15} />
              Completion is based on required tasks in adopted roadmaps. Paused
              roadmaps count; drafts and archived roadmaps do not. Skipped tasks
              remain in the total. Assessed understanding is recorded separately
              in <Link href="/skills">Skills</Link>.
            </p>
          </div>
        </div>
      )}
      {view === "Activity" && (
        <section>
          <div className="block-heading">
            <h2>Learning activity</h2>
            <span className="muted">Saved task updates</span>
          </div>
          {events.length ? (
            <div className="activity-timeline">
              {events.map((e) => {
                const entry = history.get(e.task_id)!;
                return (
                  <article className="timeline-entry" key={e.id}>
                    <StatusMark state={e.state} />
                    <div>
                      <h3>{entry.task.title}</h3>
                      <p>
                        {taskLabels[e.state]} ·{" "}
                        <Link href={`/roadmaps/${entry.roadmap.id}`}>
                          {entry.roadmap.title}
                        </Link>
                      </p>
                      {e.note && <blockquote>{e.note}</blockquote>}
                    </div>
                    <time dateTime={e.created}>
                      {new Intl.DateTimeFormat(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      }).format(new Date(e.created))}
                    </time>
                  </article>
                );
              })}
            </div>
          ) : (
            <Empty title="Your learning story starts here" icon="activity">
              <p>
                Task updates and completion notes will build a history you can
                return to.
              </p>
              <button
                className="secondary"
                onClick={() => update("view", "list")}
              >
                Back to tasks
              </button>
            </Empty>
          )}
        </section>
      )}
    </div>
  );
}
