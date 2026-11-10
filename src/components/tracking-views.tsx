"use client";
import { Select } from "./select";
import { useState, type CSSProperties } from "react";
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
const policies = {
  manual: "Manual order",
  focus: "One focus first",
  split: "Weekly time split",
  deadline: "Deadline priority",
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
}: {
  roadmap: Roadmap & { progress: { done: number; total: number } };
}) {
  const { s } = useWorkspace();
  const tasks = parse<RoadmapTask[]>(
    s.roadmapVersions.find((v) => v.id === roadmap.active_version)?.tasks ||
      "[]",
  );
  const skills = [...new Set(tasks.map((t) => t.skill))];
  const milestones = [...new Set(tasks.map((t) => t.milestone))];
  const goal = s.goals.find((g) => g.id === roadmap.goal_id);
  const pending = s.roadmapVersions.some(
    (v) => v.roadmap_id === roadmap.id && v.status === "proposed",
  );
  return (
    <article className="learning-card">
      <div className="learning-card-top">
        <span className="course-symbol">
          <Icon name="roadmap" size={22} />
        </span>
        <span
          className={`state-label ${roadmap.status === "active" ? "is-active" : ""}`}
        >
          {roadmap.status === "draft" ? "Draft plan" : roadmap.status}
        </span>
      </div>
      <h3>
        <Link href={`/roadmaps/${roadmap.id}`}>{roadmap.title}</Link>
      </h3>
      <p>{goal?.outcome || "Your personal learning plan"}</p>
      <div className="skill-tags">
        {skills.slice(0, 3).map((skill) => (
          <span key={skill}>{skill}</span>
        ))}
        {skills.length > 3 && <span>+{skills.length - 3}</span>}
      </div>
      <Progress
        {...roadmap.progress}
        label={`${roadmap.title} work completion`}
      />
      <div className="learning-card-footer">
        <span>
          {milestones.length
            ? `${milestones.length} milestone${milestones.length === 1 ? "" : "s"}`
            : "Ready to plan"}
        </span>
        <Link href={`/roadmaps/${roadmap.id}`}>
          {pending ? "Review plan" : "Open roadmap"}
          <Icon name="arrow" size={14} />
        </Link>
      </div>
    </article>
  );
}
export function TaskRow({
  task,
  roadmap,
  card = false,
}: {
  task: RoadmapTask;
  roadmap: Roadmap;
  card?: boolean;
}) {
  const { s, act, busy } = useWorkspace();
  const [open, setOpen] = useState(false);
  const saved = s.tasks.find((t) => t.id === task.id);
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
        <button
          className={`task-check ${state === "done" ? "checked" : ""}`}
          aria-label={
            state === "done" ? `Reopen ${task.title}` : `Complete ${task.title}`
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
        <div className="task-body">
          <h3>
            <button className="task-title" onClick={() => setOpen(true)}>
              {task.title}
            </button>
          </h3>
          <div className="task-context">
            <Link href={`/roadmaps/${roadmap.id}`}>{roadmap.title}</Link>
            <span>{task.skill}</span>
            {task.minutes && (
              <span>
                <Icon name="clock" size={12} />
                {task.minutes} min
              </span>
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
        <div className="task-trailing">
          <label className="task-status-control">
            <span className="sr-only">Task status</span>
            <StatusMark state={state} />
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
          <button
            className="icon-button ghost task-details-button"
            aria-label={`Details for ${task.title}`}
            onClick={() => setOpen(true)}
          >
            <Icon name="dots" size={16} />
          </button>
        </div>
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
function Scheduling({ onClose }: { onClose: () => void }) {
  const { s, act, busy } = useWorkspace();
  const [policy, setPolicy] = useState(s.schedule.policy);
  return (
    <Modal title="Plan your learning time" onClose={onClose}>
      <p className="muted">Choose how your roadmaps are ordered on Today.</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          if (
            await act({
              op: "schedule.save",
              policy,
              focusId: value(f, "focus") || null,
              order: [...s.roadmaps]
                .sort(
                  (a, b) =>
                    Number(f.get(`rank-${a.id}`) || 999) -
                    Number(f.get(`rank-${b.id}`) || 999),
                )
                .map((r) => r.id),
              deadlines: s.roadmaps
                .map((r) => ({
                  roadmapId: r.id,
                  date: value(f, `deadline-${r.id}`),
                }))
                .filter((d) => d.date),
              allocations: s.roadmaps.map((r) => ({
                roadmapId: r.id,
                value: Number(f.get(r.id) || 0),
              })),
            })
          )
            onClose();
        }}
      >
        <label>
          Scheduling approach
          <Select
            aria-label="Scheduling approach"
            name="policy"
            value={policy}
            onChange={(e) => setPolicy(e.target.value as typeof policy)}
          >
            {Object.entries(policies).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </Select>
        </label>
        <label hidden={policy !== "focus"}>
          Focus roadmap
          <Select
            aria-label="Focus roadmap"
            name="focus"
            defaultValue={s.schedule.focusId || ""}
          >
            <option value="">Choose a roadmap</option>
            {s.roadmaps.map((r) => (
              <option value={r.id} key={r.id}>
                {r.title}
              </option>
            ))}
          </Select>
        </label>
        {s.roadmaps.map((r, i) => (
          <fieldset key={r.id} className="schedule-fields">
            <legend>{r.title}</legend>
            <label hidden={policy !== "split"}>
              Hours per week
              <input
                name={r.id}
                type="number"
                min="0"
                max="168"
                step="0.5"
                defaultValue={
                  s.schedule.allocations.find((a) => a.roadmapId === r.id)
                    ?.value || 0
                }
              />
            </label>
            <label hidden={policy !== "deadline"}>
              Roadmap deadline
              <input
                name={`deadline-${r.id}`}
                type="date"
                defaultValue={
                  s.schedule.deadlines?.find((d) => d.roadmapId === r.id)
                    ?.date || ""
                }
              />
            </label>
            <label hidden={policy !== "manual"}>
              Priority (lower first)
              <input
                name={`rank-${r.id}`}
                type="number"
                min="1"
                max="100"
                defaultValue={
                  s.schedule.order?.includes(r.id)
                    ? s.schedule.order.indexOf(r.id) + 1
                    : i + 1
                }
              />
            </label>
          </fieldset>
        ))}
        {!s.roadmaps.length && (
          <p className="muted">
            Create a roadmap to add focus, deadlines, or weekly time.
          </p>
        )}
        <div className="form-actions">
          <button className="secondary" type="button" onClick={onClose}>
            Cancel
          </button>
          <button disabled={busy}>
            {busy ? "Saving…" : "Save scheduling"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
export function AgendaPage() {
  const { s } = useWorkspace();
  const query = useSearchParams();
  const views = ["Overview", "Board", "List", "Progress", "Activity"];
  const view =
    views.find((v) => v.toLowerCase() === query.get("view")) || "Overview";
  const [schedule, setSchedule] = useState(false);
  const [search, setSearch] = useState("");
  const filter = query.get("roadmap") || "all",
    status = query.get("status") || "all";
  const update = (key: string, val: string) => {
    const q = new URLSearchParams(window.location.search);
    if (key === "view") {
      q.delete("roadmap");
      q.delete("status");
      setSearch("");
    }
    if (val === "all" || (key === "view" && val === "overview")) q.delete(key);
    else q.set(key, val);
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${q.size ? `?${q}` : ""}`,
    );
  };
  const active = s.roadmaps
    .filter((r) => ["active", "completed"].includes(r.status))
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
  const all = active.flatMap((r) =>
    parse<RoadmapTask[]>(
      s.roadmapVersions.find((v) => v.id === r.active_version)?.tasks || "[]",
    ).map((task) => ({
      task,
      roadmap: r,
      state: s.tasks.find((t) => t.id === task.id)?.state || "ready",
    })),
  );
  const filtered = all.filter(
    (x) =>
      (filter === "all" || filter === x.roadmap.id) &&
      (status === "all" || status === x.state) &&
      `${x.task.title} ${x.task.skill} ${x.roadmap.title}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const done = all.filter((x) => x.state === "done").length,
    underway = all.filter((x) => x.state === "in_progress").length,
    blocked = all.filter((x) => x.state === "blocked").length;
  const next = filtered.filter((x) => !["done", "skipped"].includes(x.state));
  const resume = [
    ...s.adaptiveSessions
      .filter((x) => x.status === "active")
      .map((x) => ({
        id: x.id,
        title: x.skills.join(", "),
        label: x.surface === "quiz" ? "Quiz" : "Interview",
        url: `/${x.surface}/${x.id}`,
      })),
    ...s.sessions
      .filter((x) => x.status === "issued")
      .map((x) => ({
        id: x.id,
        title: "Module assessment",
        label: "Quiz",
        url: `/assessments/${x.id}`,
      })),
    ...s.interviews
      .filter((x) => !x.answers)
      .map((x) => ({
        id: x.id,
        title: "Job interview practice",
        label: "Interview",
        url: `/interviews/${x.id}`,
      })),
  ];
  const reviews = s.roadmapVersions.filter((v) => v.status === "proposed");
  const blockers = [
    ...s.modules
      .filter((m) => !m.fresh && !m.archived)
      .map((m) => ({
        id: m.id,
        title: m.name,
        description:
          "Project files changed or became inaccessible. Refresh selected context.",
        url: moduleUrl(m),
      })),
    ...s.adaptiveSessions
      .filter((x) =>
        ["generation_failed", "cancelled", "stale"].includes(x.status),
      )
      .map((x) => ({
        id: x.id,
        title: `${x.skills.join(", ")} · ${x.status}`,
        description: x.state.error || "Review context or retry this session.",
        url: `/${x.surface}/${x.id}`,
      })),
    ...s.conversationTurns
      .filter((t) => ["failed", "cancelled", "stale"].includes(t.status))
      .slice(-10)
      .map((t) => ({
        id: t.id,
        title: `Agent turn · ${t.status}`,
        description: t.error || "Open the conversation to retry.",
        url: `/agent/${t.conversation_id}`,
      })),
    ...s.resourceDiscoveries
      .filter((d) => d.status === "failed")
      .slice(0, 5)
      .map((d) => ({
        id: d.id,
        title: d.outcome,
        description:
          "Resource discovery failed. Retry or add a manual section.",
        url: "/resources",
      })),
  ];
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
    return entry && (filter === "all" || entry.roadmap.id === filter);
  });
  const aside = (
    <aside className="learning-aside">
      <section className="practice-invite">
        <Icon name="spark" size={23} />
        <h2>Make it stick.</h2>
        <p>
          A short quiz turns what you’ve read into something you can explain.
        </p>
        <Link className="button secondary" href="/quiz">
          Practise a skill
          <Icon name="arrow" size={15} />
        </Link>
      </section>
      <section>
        <div className="block-heading">
          <h2>Pick up where you left off</h2>
        </div>
        {resume.length ? (
          resume.slice(0, 4).map((x) => (
            <Link className="resume-card" key={x.id} href={x.url}>
              <Icon
                name={x.label === "Quiz" ? "quiz" : "interview"}
                size={18}
              />
              <span>
                <strong>{x.title}</strong>
                <small>{x.label} · In progress</small>
              </span>
              <Icon name="arrow" size={15} />
            </Link>
          ))
        ) : (
          <div className="small-empty">
            <Icon name="clock" size={20} />
            <p>
              No unfinished practice.
              <br />
              Your next session will wait here.
            </p>
          </div>
        )}
      </section>
      <section>
        <div className="block-heading">
          <h2>Recent activity</h2>
          <button className="ghost" onClick={() => update("view", "activity")}>
            View all
          </button>
        </div>
        {events.length ? (
          events.slice(0, 4).map((e) => (
            <div className="activity-entry" key={e.id}>
              <StatusMark state={e.state} />
              <div>
                <strong>{history.get(e.task_id)?.task.title}</strong>
                <small>
                  {taskLabels[e.state]} · {stamp(e.created)}
                </small>
              </div>
            </div>
          ))
        ) : (
          <div className="small-empty">
            <Icon name="activity" size={20} />
            <p>
              A fresh start.
              <br />
              Task updates will appear here.
            </p>
          </div>
        )}
      </section>
      <section className="schedule-summary">
        <div>
          <Icon name="calendar" size={16} />
          <strong>{policies[s.schedule.policy]}</strong>
        </div>
        <p>
          {s.schedule.policy === "focus"
            ? active.find((r) => r.id === s.schedule.focusId)?.title ||
              "Choose your focus roadmap."
            : "Your roadmaps, at your pace."}
        </p>
        <button className="ghost" onClick={() => setSchedule(true)}>
          Adjust schedule
          <Icon name="arrow" size={14} />
        </button>
      </section>
    </aside>
  );
  return (
    <div className="today-page">
      <PageHeader
        title="Today"
        description="A little progress, connected to a bigger goal."
      >
        <span className="today-date">
          {new Intl.DateTimeFormat(undefined, {
            weekday: "short",
            month: "short",
            day: "numeric",
          }).format(new Date())}
        </span>
        <button className="secondary" onClick={() => setSchedule(true)}>
          <Icon name="calendar" size={16} />
          Schedule
        </button>
        <Link className="button" href="/roadmaps?new=goal">
          <Icon name="plus" size={15} />
          New goal
        </Link>
      </PageHeader>
      <Tabs
        items={views}
        active={view}
        onChange={(v) => update("view", v.toLowerCase())}
      />
      {(view === "Overview" || view === "Progress") && (
        <div className="learning-summary">
          <div>
            <span>Active roadmaps</span>
            <strong>
              {active.filter((r) => r.status === "active").length}
            </strong>
            <small>personal learning paths</small>
          </div>
          <div>
            <span>In progress</span>
            <strong>{underway}</strong>
            <small>tasks you’re working on</small>
          </div>
          <div>
            <span>Completed</span>
            <strong>{done}</strong>
            <small>of {all.length} adopted tasks</small>
          </div>
          <div>
            <span>Needs attention</span>
            <strong
              className={
                blocked || reviews.length || blockers.length
                  ? "warning-text"
                  : ""
              }
            >
              {blocked + reviews.length + blockers.length}
            </strong>
            <small>blockers & pending reviews</small>
          </div>
        </div>
      )}
      {["Board", "List"].includes(view) && (
        <div className="tracking-toolbar">
          <div className="tracking-search">
            <Icon name="search" size={15} />
            <input
              aria-label="Search tasks"
              placeholder="Search tasks…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            aria-label="Filter by roadmap"
            value={filter}
            onChange={(e) => update("roadmap", e.target.value)}
          >
            <option value="all">All roadmaps</option>
            {active.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by task status"
            value={status}
            onChange={(e) => update("status", e.target.value)}
          >
            <option value="all">All statuses</option>
            {taskStates.map((x) => (
              <option key={x} value={x}>
                {taskLabels[x]}
              </option>
            ))}
          </Select>
          <span className="muted">{filtered.length} tasks</span>
          {(search || filter !== "all" || status !== "all") && (
            <button
              className="ghost"
              onClick={() => {
                setSearch("");
                window.history.replaceState(
                  null,
                  "",
                  `${window.location.pathname}?view=${view.toLowerCase()}`,
                );
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      )}
      {view === "Overview" && (
        <div className="learning-layout">
          <div className="learning-main">
            <section>
              <div className="block-heading">
                <h2>
                  Your learning paths{" "}
                  <span className="count">{active.length}</span>
                </h2>
                <Link href="/roadmaps">
                  All roadmaps
                  <Icon name="arrow" size={14} />
                </Link>
              </div>
              {active.length ? (
                <div className="learning-grid">
                  {active.slice(0, 4).map((r) => (
                    <RoadmapCard key={r.id} roadmap={r} />
                  ))}
                </div>
              ) : (
                <div className="start-learning">
                  <div className="empty-path" aria-hidden="true">
                    <span />
                    <i />
                    <span />
                    <i />
                    <span />
                  </div>
                  <h2>Start with something you want to build.</h2>
                  <p>
                    Set a goal, connect your project, and turn the next thing
                    you need to learn into a plan you can follow.
                  </p>
                  <div className="actions">
                    <Link className="button" href="/roadmaps?new=goal">
                      Create your first goal
                      <Icon name="arrow" size={15} />
                    </Link>
                    <Link className="button secondary" href="/projects">
                      <Icon name="project" size={15} />
                      Add a project
                    </Link>
                  </div>
                  <small>
                    Already have a draft? Open Roadmaps to review and adopt it.
                  </small>
                </div>
              )}
            </section>
            <section>
              <div className="block-heading">
                <h2>
                  Up next <span className="count">{next.length}</span>
                </h2>
                <button
                  className="ghost"
                  onClick={() => update("view", "list")}
                >
                  All tasks
                  <Icon name="arrow" size={14} />
                </button>
              </div>
              {next.length ? (
                <div className="task-list">
                  {next.slice(0, 6).map((x) => (
                    <TaskRow key={x.task.id} {...x} />
                  ))}
                </div>
              ) : (
                <div className="inline-empty">
                  <Icon name="checklist" size={22} />
                  <div>
                    <h3>
                      {all.length
                        ? "Your task list is clear."
                        : "Your next step will live here."}
                    </h3>
                    <p>
                      {all.length
                        ? "Review your progress or add the next milestone to a roadmap."
                        : "Tasks appear when you review and adopt a roadmap."}
                    </p>
                  </div>
                </div>
              )}
            </section>
            {(reviews.length > 0 || blockers.length > 0) && (
              <section>
                <div className="block-heading">
                  <h2>Needs your attention</h2>
                </div>
                {reviews.map((v) => (
                  <Link
                    className="review-row"
                    href={`/roadmaps/${v.roadmap_id}`}
                    key={v.id}
                  >
                    <Icon name="roadmap" size={18} />
                    <span>
                      <strong>
                        {s.roadmaps.find((r) => r.id === v.roadmap_id)?.title}
                      </strong>
                      <small>
                        Review proposed revision {v.version} before it changes
                        your plan.
                      </small>
                    </span>
                    <Icon name="arrow" size={16} />
                  </Link>
                ))}
                {blockers.map((b) => (
                  <Link className="review-row" key={b.id} href={b.url}>
                    <Icon name="alert" size={18} />
                    <span>
                      <strong>{b.title}</strong>
                      <small>{b.description}</small>
                    </span>
                    <Icon name="arrow" size={16} />
                  </Link>
                ))}
              </section>
            )}
          </div>
          {aside}
        </div>
      )}
      {view === "Board" && (
        <div className="task-board" aria-label="Task board">
          {taskStates
            .filter(
              (x) =>
                (status === "all" || x === status) &&
                (x !== "skipped" ||
                  status === "skipped" ||
                  filtered.some((t) => t.state === "skipped")),
            )
            .map((state) => {
              const entries = filtered.filter((x) => x.state === state);
              return (
                <section className="board-lane" key={state}>
                  <div className="lane-heading">
                    <StatusMark state={state} />
                    <h2>{taskLabels[state]}</h2>
                    <span>{entries.length}</span>
                  </div>
                  <div className="lane-content">
                    {entries.map((x) => (
                      <TaskRow key={x.task.id} {...x} card />
                    ))}
                    {!entries.length && (
                      <div className="lane-empty">
                        {state === "done"
                          ? "Completed tasks land here."
                          : state === "blocked"
                            ? "No blocked tasks."
                            : state === "in_progress"
                              ? "Ready when you are."
                              : state === "skipped"
                                ? "No skipped tasks."
                                : "No tasks to do."}
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
        </div>
      )}
      {view === "List" &&
        (filtered.length ? (
          <div className="task-list full-task-list">
            <div className="task-list-heading">
              <span>Task / learning path</span>
              <span>Status</span>
            </div>
            {filtered.map((x) => (
              <TaskRow key={x.task.id} {...x} />
            ))}
          </div>
        ) : (
          <Empty
            title={
              all.length
                ? "No tasks match these filters"
                : "Your task list starts with a roadmap"
            }
            icon="checklist"
          >
            <p>
              {all.length
                ? "Try another roadmap or clear your search."
                : "Create a goal and adopt a roadmap to start tracking your learning."}
            </p>
            <Link className="button secondary" href="/roadmaps">
              Open roadmaps
            </Link>
          </Empty>
        ))}
      {view === "Progress" && (
        <div className="learning-layout">
          <div>
            <div className="block-heading">
              <h2>Goal completion</h2>
            </div>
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
          {aside}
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
                onClick={() => update("view", "overview")}
              >
                Back to overview
              </button>
            </Empty>
          )}
        </section>
      )}
      {schedule && <Scheduling onClose={() => setSchedule(false)} />}
    </div>
  );
}
