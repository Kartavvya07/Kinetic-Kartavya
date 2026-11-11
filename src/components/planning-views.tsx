"use client";
import { Select } from "./select";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  useWorkspace,
  parse,
  value,
  PageHeader,
  Icon,
  Empty,
  Modal,
  Tabs,
} from "./ui";
import { ComparisonPanel } from "./source-resource-views";
import { TaskRow, Progress, RoadmapCard } from "./tracking-views";
export { AgendaPage } from "./tracking-views";
import type { RoadmapTask } from "../modules/expansion-contracts";
export function RoadmapsPage({ roadmapId }: { roadmapId?: string }) {
  const { s, act, busy } = useWorkspace();
  const r = s.roadmaps.find((r) => r.id === roadmapId);
  const current = s.roadmapVersions.find((v) => v.id === r?.active_version);
  const [editing, setEditing] = useState(false);
  const [tasks, setTasks] = useState<RoadmapTask[]>(
    current ? parse(current.tasks) : [],
  );
  const query = useSearchParams();
  const [showGoal, setShowGoal] = useState(query.get("new") === "goal");
  const [filter, setFilter] = useState("All");
  const [detailTab, setDetailTab] = useState("Tasks");
  const [goalEdit, setGoalEdit] = useState<string | null>(null);
  const roadmapCount = s.roadmaps.filter(
    (r) => filter === "All" || r.status === filter.toLowerCase(),
  ).length;
  if (roadmapId && !r) return <h1>Roadmap not found</h1>;
  if (!r)
    return (
      <div className="roadmaps-page">
        <PageHeader
          title="Goals"
          description="Turn your goals into learning paths with skills, tasks and resources."
        >
          <Link className="button secondary" href="/agent">
            <Icon name="agent" size={15} />
            Plan with agent
          </Link>
          <button
            onClick={() => {
              setGoalEdit(null);
              setShowGoal(true);
            }}
          >
            <Icon name="plus" size={15} />
            Add goal
          </button>
        </PageHeader>
        <div className="collection-toolbar">
          <div className="filter-segments" aria-label="Roadmap status">
            {["All", "Active", "Paused", "Completed", "Draft", "Archived"].map(
              (x) => (
                <button
                  key={x}
                  aria-pressed={filter === x}
                  className={filter === x ? "selected" : ""}
                  onClick={() => setFilter(x)}
                >
                  {x}
                </button>
              ),
            )}
          </div>
          <span className="muted">
            {roadmapCount} {roadmapCount === 1 ? "roadmap" : "roadmaps"}
          </span>
        </div>
        {s.goals.length === 0 && (
          <Empty
            title="What would you like to be able to build?"
            icon="goal"
          >
            <p>
              A goal describes your outcome; a roadmap breaks it into skills,
              tasks and resource sections. Start with a goal, then plan the
              steps.
            </p>
            <button onClick={() => setShowGoal(true)}>
              Create your first goal
              <Icon name="arrow" size={15} />
            </button>
          </Empty>
        )}
        {s.goals.map((g) => {
          const roadmaps = s.roadmaps.filter(
            (r) =>
              r.goal_id === g.id &&
              (filter === "All" || r.status === filter.toLowerCase()),
          );
          const allRoadmaps = s.roadmaps.filter((r) => r.goal_id === g.id);
          if (!roadmaps.length && filter !== "All") return null;
          return (
            <section className="goal-collection" key={g.id}>
              <div className="goal-heading">
                <div>
                  <h2>{g.title}</h2>
                  <p>{g.outcome}</p>
                </div>
                <button
                  className="ghost"
                  onClick={() => {
                    setGoalEdit(g.id);
                    setShowGoal(true);
                  }}
                >
                  <Icon name="edit" size={14} />
                  Edit goal
                </button>
              </div>
              <div className="learning-grid roadmap-gallery">
                {roadmaps.map((r) => (
                  <RoadmapCard key={r.id} roadmap={r} />
                ))}
              </div>
              <details
                className="add-roadmap-disclosure"
                open={allRoadmaps.length === 0}
              >
                <summary>
                  <Icon name="plus" size={14} />
                  Add a roadmap
                </summary>
                <form
                  className="inline-create"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await act(
                      {
                        op: "roadmap.create",
                        goalId: g.id,
                        title: value(new FormData(e.currentTarget), "title"),
                      },
                      (r) => `/roadmaps/${r.id}`,
                    );
                  }}
                >
                  <label>
                    New roadmap title
                    <input
                      name="title"
                      required
                      maxLength={150}
                      placeholder="e.g. Reliable background jobs…"
                    />
                  </label>
                  <button disabled={busy}>Create roadmap</button>
                </form>
              </details>
            </section>
          );
        })}
        {s.goals.length > 0 &&
          filter !== "All" &&
          !s.roadmaps.some((r) => r.status === filter.toLowerCase()) && (
            <Empty title={`No ${filter.toLowerCase()} roadmaps`} icon="roadmap">
              <p>
                {filter === "Active"
                  ? "Review and adopt a draft, or resume a paused roadmap."
                  : "Roadmaps in this state will appear here."}
              </p>
              <button className="secondary" onClick={() => setFilter("All")}>
                View all roadmaps
              </button>
            </Empty>
          )}
        {showGoal && (
          <Modal
            title={goalEdit ? "Edit goal" : "Add a goal"}
            onClose={() => setShowGoal(false)}
          >
            <p className="muted">
              Describe something you want to understand or build. You can shape
              the roadmap next.
            </p>
            <form
              key={goalEdit || "new"}
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget),
                  g = s.goals.find((g) => g.id === goalEdit);
                if (
                  await act({
                    op: "goal.save",
                    id: g?.id,
                    revision: g?.revision,
                    title: value(f, "title"),
                    outcome: value(f, "outcome"),
                    depth: value(f, "depth") as "basic",
                  })
                ) {
                  setGoalEdit(null);
                  setShowGoal(false);
                }
              }}
            >
              <label>
                Goal title
                <input
                  name="title"
                  required
                  maxLength={150}
                  defaultValue={s.goals.find((g) => g.id === goalEdit)?.title}
                  placeholder="e.g. Build reliable background jobs…"
                />
              </label>
              <label>
                Concrete outcome
                <textarea
                  name="outcome"
                  required
                  maxLength={3000}
                  defaultValue={s.goals.find((g) => g.id === goalEdit)?.outcome}
                  placeholder="What will you be able to do and explain?…"
                />
              </label>
              <label>
                Depth
                <Select
                  aria-label="Depth"
                  name="depth"
                  defaultValue={
                    s.goals.find((g) => g.id === goalEdit)?.depth || "applied"
                  }
                >
                  <option value="basic">
                    Basic · understand the foundations
                  </option>
                  <option value="applied">Applied · use it in a project</option>
                  <option value="advanced">
                    Advanced · explore the tradeoffs
                  </option>
                </Select>
              </label>
              <div className="form-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setShowGoal(false)}
                >
                  Cancel
                </button>
                <button disabled={busy}>
                  {busy ? "Saving…" : "Save goal"}
                </button>
              </div>
            </form>
          </Modal>
        )}
      </div>
    );
  const versions = s.roadmapVersions.filter((v) => v.roadmap_id === r.id);
  return (
    <>
      <div className="detail-back">
        <Link href="/roadmaps">
          <Icon name="back" size={14} />
          All goals
        </Link>
      </div>
      <PageHeader
        title={r.title}
        description={s.goals.find((g) => g.id === r.goal_id)?.outcome}
      >
        <Link className="button secondary" href="/resources?view=discover">
          <Icon name="bookmark" size={15} />
          Find resources
        </Link>
      </PageHeader>
      <div className="roadmap-progress-header">
        <span className="state-label">{r.status}</span>
        <Progress {...r.progress} label={`${r.title} work completion`} />
      </div>
      <p className="progress-basis">
        Completed required tasks in the adopted revision. Skips remain in the
        total. Work completion and assessed skill stay separate.
      </p>
      {r.active_version && (
        <div className="actions">
          {["active", "paused", "completed", "archived"]
            .filter((x) => x !== r.status)
            .map((status) => (
              <button
                className="secondary"
                disabled={busy}
                key={status}
                onClick={() =>
                  void act({
                    op: "roadmap.status",
                    roadmapId: r.id,
                    revision: r.revision,
                    status: status as "active",
                  })
                }
              >
                {status === "active"
                  ? "Resume"
                  : status === "paused"
                    ? "Pause"
                    : status === "completed"
                      ? "Complete roadmap"
                      : "Archive"}
              </button>
            ))}
        </div>
      )}
      <button
        onClick={() => {
          setTasks(current ? parse(current.tasks) : []);
          setEditing(!editing);
        }}
      >
        Edit roadmap revision
      </button>
      <Tabs
        items={["Tasks", "Progress", "Revisions", "Project context"]}
        active={detailTab}
        onChange={setDetailTab}
      />
      {editing && (
        <form
          className="panel roadmap-editor"
          onSubmit={async (e) => {
            e.preventDefault();
            const changed = new Map(
              tasks
                .filter((t) => {
                  const old = current
                    ? parse<RoadmapTask[]>(current.tasks).find(
                        (x) => x.id === t.id,
                      )
                    : null;
                  return (
                    old &&
                    (
                      ["title", "skill", "moduleId", "resourceId"] as const
                    ).some((k) => old[k] !== t[k])
                  );
                })
                .map((t) => [t.id, crypto.randomUUID()]),
            );
            const revisedTasks = tasks.map((t) => ({
              ...t,
              id: changed.get(t.id) || t.id,
              prerequisites: t.prerequisites.map((k) => changed.get(k) || k),
            }));
            if (
              await act({
                op: "roadmap.propose",
                roadmapId: r.id,
                revision: r.revision,
                tasks: revisedTasks,
                rationale: value(new FormData(e.currentTarget), "rationale"),
              })
            ) {
              setEditing(false);
              setDetailTab("Revisions");
            }
          }}
        >
          <h2>Propose revision</h2>
          {tasks.map((t, i) => (
            <fieldset key={t.id}>
              <legend>Task {i + 1}</legend>
              <label>
                Task title
                <input
                  required
                  maxLength={200}
                  value={t.title}
                  onChange={(e) =>
                    setTasks(
                      tasks.map((x, j) =>
                        j === i
                          ? {
                              ...x,
                              title: e.target.value,
                            }
                          : x,
                      ),
                    )
                  }
                />
              </label>
              <label>
                Skill/topic
                <input
                  required
                  value={t.skill}
                  onChange={(e) =>
                    setTasks(
                      tasks.map((x, j) =>
                        j === i ? { ...x, skill: e.target.value } : x,
                      ),
                    )
                  }
                />
              </label>
              <label>
                Estimated minutes (optional)
                <input
                  type="number"
                  min="1"
                  max="10000"
                  value={t.minutes || ""}
                  onChange={(e) =>
                    setTasks(
                      tasks.map((x, j) =>
                        j === i
                          ? {
                              ...x,
                              minutes: e.target.value
                                ? Number(e.target.value)
                                : null,
                            }
                          : x,
                      ),
                    )
                  }
                />
              </label>
              <div className="actions">
                <button
                  type="button"
                  className="secondary"
                  disabled={i === 0}
                  onClick={() => {
                    const copy = [...tasks];
                    [copy[i - 1], copy[i]] = [copy[i], copy[i - 1]];
                    setTasks(copy);
                  }}
                >
                  Move task up
                </button>
                <button
                  type="button"
                  className="secondary"
                  disabled={i === tasks.length - 1}
                  onClick={() => {
                    const copy = [...tasks];
                    [copy[i + 1], copy[i]] = [copy[i], copy[i + 1]];
                    setTasks(copy);
                  }}
                >
                  Move task down
                </button>
              </div>
              <label>
                Milestone
                <input
                  required
                  value={t.milestone}
                  onChange={(e) =>
                    setTasks(
                      tasks.map((x, j) =>
                        j === i ? { ...x, milestone: e.target.value } : x,
                      ),
                    )
                  }
                />
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={t.required}
                  onChange={(e) =>
                    setTasks(
                      tasks.map((x, j) =>
                        j === i ? { ...x, required: e.target.checked } : x,
                      ),
                    )
                  }
                />
                Required for completion
              </label>
              <label>
                Prerequisite tasks
                <Select
                  aria-label="Prerequisite tasks"
                  multiple
                  value={t.prerequisites}
                  onChange={(e) =>
                    setTasks(
                      tasks.map((x, j) =>
                        j === i
                          ? {
                              ...x,
                              prerequisites: [...e.target.selectedOptions].map(
                                (o) => o.value,
                              ),
                            }
                          : x,
                      ),
                    )
                  }
                >
                  {tasks
                    .filter((x) => x.id !== t.id)
                    .map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.title || "Untitled task"}
                      </option>
                    ))}
                </Select>
              </label>
              <label>
                Exact resource section
                <Select
                  aria-label="Exact resource section"
                  value={t.resourceId || ""}
                  onChange={(e) =>
                    setTasks(
                      tasks.map((x, j) =>
                        j === i
                          ? { ...x, resourceId: e.target.value || null }
                          : x,
                      ),
                    )
                  }
                >
                  <option value="">None</option>
                  {s.resourceSelections?.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.outcome} — {x.title}
                    </option>
                  ))}
                </Select>
              </label>
              <label>
                Module context
                <Select
                  aria-label="Module context"
                  value={t.moduleId || ""}
                  onChange={(e) =>
                    setTasks(
                      tasks.map((x, j) =>
                        j === i
                          ? { ...x, moduleId: e.target.value || null }
                          : x,
                      ),
                    )
                  }
                >
                  <option value="">None</option>
                  {s.modules.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </Select>
              </label>
              <button
                type="button"
                className="secondary"
                onClick={() =>
                  setTasks(
                    tasks
                      .filter((_, j) => i !== j)
                      .map((x) => ({
                        ...x,
                        prerequisites: x.prerequisites.filter(
                          (k) => k !== t.id,
                        ),
                      })),
                  )
                }
              >
                Retire task
              </button>
            </fieldset>
          ))}
          <button
            type="button"
            className="secondary"
            onClick={() =>
              setTasks([
                ...tasks,
                {
                  id: crypto.randomUUID(),
                  title: "",
                  skill: "",
                  milestone: "Foundations",
                  prerequisites: [],
                  required: true,
                  minutes: null,
                  resourceId: null,
                  moduleId: null,
                },
              ])
            }
          >
            Add task
          </button>
          <label>
            Reason for revision
            <textarea name="rationale" required maxLength={3000} />
          </label>
          <button disabled={busy}>Save proposal for review</button>
        </form>
      )}
      {detailTab === "Tasks" && (
        <>
          {current ? (
            <div className="task-list">
              {parse<RoadmapTask[]>(current.tasks).map((t) => (
                <TaskRow task={t} roadmap={r} key={t.id} />
              ))}
            </div>
          ) : (
            <Empty title="Give this roadmap its first steps" icon="checklist">
              <p>
                Add skills, milestones and tasks in a revision, then review and
                adopt it to begin tracking.
              </p>
              <button className="secondary" onClick={() => setEditing(true)}>
                Plan the first revision
              </button>
            </Empty>
          )}
          {versions.some((v) => v.status === "proposed") && (
            <div className="notice">
              A proposed revision is waiting for your review.{" "}
              <button
                className="secondary"
                onClick={() => setDetailTab("Revisions")}
              >
                Review proposal
              </button>
            </div>
          )}
        </>
      )}
      {detailTab === "Progress" && (
        <section className="goal-progress-panel">
          <h2>Milestone progress</h2>
          {current ? (
            [
              ...new Set(
                parse<RoadmapTask[]>(current.tasks).map((t) => t.milestone),
              ),
            ].map((m) => {
              const tasks = parse<RoadmapTask[]>(current.tasks).filter(
                (t) => t.milestone === m && t.required,
              );
              return (
                <div className="milestone-roadmap" key={m}>
                  <h3>{m}</h3>
                  <Progress
                    done={
                      tasks.filter(
                        (t) =>
                          s.tasks.find((x) => x.id === t.id)?.state === "done",
                      ).length
                    }
                    total={tasks.length}
                    label={`${m} work completion`}
                  />
                </div>
              );
            })
          ) : (
            <p className="muted">Adopt a revision to see milestone progress.</p>
          )}
        </section>
      )}
      {detailTab === "Project context" && <ComparisonPanel />}
      {detailTab === "Revisions" && (
        <>
          <h2 className="section-heading">Revision history and review</h2>
          {!versions.length && (
            <Empty title="Your plan can evolve" icon="roadmap">
              <p>
                Each adopted revision keeps its own history. Start by proposing
                the first one.
              </p>
            </Empty>
          )}
          {versions.map((v) => {
            const ts = parse<RoadmapTask[]>(v.tasks),
              old = current ? parse<RoadmapTask[]>(current.tasks) : [];
            return (
              <section key={v.id} className="panel">
                <h3>
                  Revision {v.version}: {v.status}
                </h3>
                <p>{v.rationale}</p>
                <p>
                  {ts.filter((t) => t.required).length} required tasks.{" "}
                  {ts.filter((t) => !old.some((o) => o.id === t.id)).length}{" "}
                  added;{" "}
                  {old.filter((o) => !ts.some((t) => t.id === o.id)).length}{" "}
                  retired from current scope. Completed work remains in history.
                </p>
                <ol>
                  {ts.map((t) => (
                    <li key={t.id}>
                      {t.title} · {t.skill} · {t.milestone}
                    </li>
                  ))}
                </ol>
                {v.status === "proposed" && (
                  <button
                    disabled={busy}
                    onClick={() =>
                      void act({
                        op: "roadmap.adopt",
                        roadmapId: r.id,
                        versionId: v.id,
                        revision: r.revision,
                      })
                    }
                  >
                    Adopt revision {v.version}
                  </button>
                )}
              </section>
            );
          })}
        </>
      )}
    </>
  );
}
