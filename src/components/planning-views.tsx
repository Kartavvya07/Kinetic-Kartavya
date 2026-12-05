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
import { GoalWizardModal } from "./goal-wizard";
import { RailToc, type RailTocItem } from "./rail-toc";
export { AgendaPage } from "./tracking-views";
import type { RoadmapTask } from "../modules/expansion-contracts";

const laneDefs = [
  { key: "active", title: "Active pathways" },
  { key: "draft", title: "Drafts & pending review" },
  { key: "paused", title: "Paused" },
  { key: "completed", title: "Completed" },
  { key: "archived", title: "Archived" },
] as const;

type LaneKey = (typeof laneDefs)[number]["key"];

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
  const [detailTab, setDetailTab] = useState(() =>
    query.get("review") === "1" ? "Revisions" : "Tasks",
  );
  const [goalEdit, setGoalEdit] = useState<string | null>(null);
  const goals = s.goals.map((goal) => ({
    goal,
    roadmaps: s.roadmaps
      .filter((r) => r.goal_id === goal.id)
      .sort(
        (a, b) =>
          a.created.localeCompare(b.created) || a.id.localeCompare(b.id),
      ),
  }));
  const visibleGoals = goals.filter(
    ({ roadmaps }) =>
      filter === "All" || roadmaps[0]?.status === filter.toLowerCase(),
  );

  if (roadmapId && !r) return <h1>Roadmap not found</h1>;

  if (!r) {
    const lanes = laneDefs
      .map((lane) => ({
        ...lane,
        items: visibleGoals.filter(
          ({ roadmaps }) => (roadmaps[0]?.status || "draft") === lane.key,
        ),
      }))
      .filter((lane) => lane.items.length > 0);

    const railItems: RailTocItem[] = [
      { id: "goals-overview", label: "Overview", depth: 0 },
    ];
    if (s.goals.length === 0) {
      railItems.push({
        id: "goals-launch",
        label: "Guided creation",
        depth: 0,
      });
    } else if (!visibleGoals.length) {
      railItems.push({
        id: "goals-empty-filter",
        label: `${filter} goals`,
        depth: 0,
      });
    } else {
      for (const lane of lanes) {
        railItems.push({
          id: `goals-lane-${lane.key}`,
          label: lane.title,
          depth: 0,
          meta: String(lane.items.length),
          status: lane.key as LaneKey,
        });
        for (const { goal, roadmaps } of lane.items) {
          const primary = roadmaps[0];
          const pending =
            primary &&
            s.roadmapVersions.some(
              (v) => v.roadmap_id === primary.id && v.status === "proposed",
            );
          railItems.push({
            id: `goal-${goal.id}`,
            label: goal.title,
            depth: 1,
            meta: pending
              ? "Review"
              : primary?.progress.total
                ? `${primary.progress.done}/${primary.progress.total}`
                : undefined,
            status: pending ? "review" : (lane.key as LaneKey),
          });
        }
      }
    }

    let runningIndex = 0;

    return (
      <div className="roadmaps-page goals-shell">
        <div className="goals-main">
          <section id="goals-overview" className="goals-section">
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
              <div className="filter-segments" aria-label="Goal status">
                {[
                  "All",
                  "Active",
                  "Paused",
                  "Completed",
                  "Draft",
                  "Archived",
                ].map((x) => (
                  <button
                    key={x}
                    aria-pressed={filter === x}
                    className={filter === x ? "selected" : ""}
                    onClick={() => setFilter(x)}
                  >
                    {x}
                  </button>
                ))}
              </div>
              <span className="muted">
                {visibleGoals.length}{" "}
                {visibleGoals.length === 1 ? "goal" : "goals"}
              </span>
            </div>
          </section>

          {s.goals.length === 0 && (
            <section id="goals-launch" className="goals-section">
              <Empty title="What would you like to be able to build?" icon="goal">
                <p>
                  Set your destination in 4 guided steps. Your goal’s
                  personalized roadmap brings together the skills, tasks and
                  resources to get you there.
                </p>
                <div className="goals-launch-steps" aria-hidden="true">
                  <span>1. Anchor</span>
                  <span>2. Outcome</span>
                  <span>3. Scope &amp; pace</span>
                  <span>4. Pathway</span>
                </div>
                <button
                  onClick={() => {
                    setGoalEdit(null);
                    setShowGoal(true);
                  }}
                >
                  Create your first goal
                  <Icon name="arrow" size={15} />
                </button>
              </Empty>
            </section>
          )}

          {s.goals.length > 0 && visibleGoals.length > 0 && (
            <div className="goals-lanes">
              {lanes.map((lane) => (
                <section
                  key={lane.key}
                  id={`goals-lane-${lane.key}`}
                  className="goals-lane"
                >
                  <header className="goals-lane-header">
                    <div className="goals-lane-title-row">
                      <span
                        className={`goals-lane-dot is-${lane.key}`}
                        aria-hidden="true"
                      />
                      <h2>{lane.title}</h2>
                      <span className="goals-lane-count">
                        {lane.items.length}
                      </span>
                    </div>
                  </header>
                  <div className="learning-grid roadmap-gallery goals-journey-list">
                    {lane.items.map(
                      ({ goal: g, roadmaps: [roadmap, ...earlier] }) => {
                        const cardIndex = runningIndex++;
                        return (
                          <section
                            className="goal-pathway"
                            id={`goal-${g.id}`}
                            key={g.id}
                          >
                            {roadmap ? (
                              <RoadmapCard
                                roadmap={roadmap}
                                index={cardIndex}
                                onEdit={() => {
                                  setGoalEdit(g.id);
                                  setShowGoal(true);
                                }}
                              />
                            ) : (
                              <article className="learning-card goal-journey-card">
                                <div className="goal-journey-body">
                                  <div className="goal-journey-meta">
                                    <span className="goal-waypoint-index">
                                      {String(cardIndex + 1).padStart(2, "0")}
                                    </span>
                                    <span className="state-label">
                                      Goal draft
                                    </span>
                                  </div>
                                  <h3>{g.title}</h3>
                                  <p>{g.outcome}</p>
                                </div>
                                <div className="goal-journey-aside">
                                  <div className="goal-journey-readiness muted">
                                    Ready to initialize personalized pathway
                                  </div>
                                  <div className="learning-card-footer">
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
                                    <button
                                      disabled={busy}
                                      onClick={() =>
                                        act(
                                          {
                                            op: "roadmap.create",
                                            goalId: g.id,
                                            title: g.title,
                                          },
                                          (r) => `/roadmaps/${r.id}`,
                                        )
                                      }
                                    >
                                      Plan roadmap
                                    </button>
                                  </div>
                                </div>
                              </article>
                            )}
                            {earlier.length > 0 && (
                              <details className="earlier-pathways">
                                <summary>
                                  Previously saved pathways ({earlier.length})
                                </summary>
                                <p className="muted">
                                  Your earlier work and learning history are
                                  preserved.
                                </p>
                                {earlier.map((r) => (
                                  <Link key={r.id} href={`/roadmaps/${r.id}`}>
                                    {r.title} · {r.status}
                                  </Link>
                                ))}
                              </details>
                            )}
                          </section>
                        );
                      },
                    )}
                  </div>
                </section>
              ))}
            </div>
          )}

          {s.goals.length > 0 && !visibleGoals.length && (
            <section id="goals-empty-filter" className="goals-section">
              <Empty title={`No ${filter.toLowerCase()} goals`} icon="goal">
                <p>Goals in this state will appear here.</p>
                <button className="secondary" onClick={() => setFilter("All")}>
                  View all goals
                </button>
              </Empty>
            </section>
          )}
        </div>

        <aside className="goals-rail-aside">
          <RailToc title="Goal map" items={railItems} offset={72} />
          <div id="goals-next" className="goals-rail-actions">
            <button
              className="secondary"
              onClick={() => {
                setGoalEdit(null);
                setShowGoal(true);
              }}
            >
              <Icon name="plus" size={15} />
              Start another goal
            </button>
          </div>
        </aside>

        {showGoal && !goalEdit && (
          <GoalWizardModal
            prefill={{
              projectId: query.get("project") || undefined,
              moduleId: query.get("module") || undefined,
              jobId: query.get("job") || undefined,
              skill: query.get("skill") || undefined,
            }}
            onClose={() => setShowGoal(false)}
          />
        )}
        {showGoal && goalEdit && (
          <Modal
            title="Edit goal"
            onClose={() => {
              setGoalEdit(null);
              setShowGoal(false);
            }}
          >
            <p className="muted">
              Refine your destination and target depth without losing existing
              roadmap history.
            </p>
            <form
              key={goalEdit}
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
                  onClick={() => {
                    setGoalEdit(null);
                    setShowGoal(false);
                  }}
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
  }

  const versions = s.roadmapVersions.filter((v) => v.roadmap_id === r.id);
  const currentTasks = current ? parse<RoadmapTask[]>(current.tasks) : [];
  const currentMilestones = [...new Set(currentTasks.map((t) => t.milestone))];
  const proposed = versions.find((v) => v.status === "proposed");
  const goalTitle =
    s.goals.find((g) => g.id === r.goal_id)?.title || r.title;

  const detailRailItems: RailTocItem[] = [
    { id: "roadmap-summary", label: goalTitle, depth: 0 },
    { id: "roadmap-work", label: detailTab, depth: 0 },
  ];
  if (
    (detailTab === "Tasks" || detailTab === "Progress") &&
    currentMilestones.length > 0
  ) {
    currentMilestones.forEach((m, idx) => {
      const mTasks = currentTasks.filter(
        (t) => t.milestone === m && (detailTab === "Tasks" || t.required),
      );
      const done = mTasks.filter(
        (t) => s.tasks.find((saved) => saved.id === t.id)?.state === "done",
      ).length;
      detailRailItems.push({
        id: `milestone-${idx}`,
        label: m,
        depth: 1,
        meta: `${done}/${mTasks.length}`,
      });
    });
  } else if (detailTab === "Tasks" && !current && proposed) {
    detailRailItems.push({
      id: "roadmap-proposal",
      label: `Revision ${proposed.version} proposal`,
      depth: 1,
      meta: "Review",
      status: "review",
    });
  } else if (detailTab === "Revisions" && versions.length > 0) {
    versions.forEach((v) => {
      detailRailItems.push({
        id: `revision-${v.version}`,
        label: `Revision ${v.version}`,
        depth: 1,
        meta: v.status,
      });
    });
  }

  return (
    <div className="roadmaps-page goals-shell">
      <div className="goals-main">
        <section id="roadmap-summary" className="goals-section">
          <div className="detail-back">
            <Link href="/roadmaps">
              <Icon name="back" size={14} />
              All goals
            </Link>
          </div>
          <PageHeader
            title={goalTitle}
            description={s.goals.find((g) => g.id === r.goal_id)?.outcome}
          />
          <div className="roadmap-progress-header">
            <span className="state-label">{r.status}</span>
            <Progress {...r.progress} label={`${r.title} work completion`} />
          </div>
          <p className="progress-basis">
            Completed required tasks in the adopted revision. Skips remain in
            the total. Work completion and assessed skill stay separate.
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
        </section>

        <section id="roadmap-work" className="goals-section">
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
                          [
                            "title",
                            "skill",
                            "moduleId",
                            "resourceId",
                          ] as const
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
                    rationale: value(
                      new FormData(e.currentTarget),
                      "rationale",
                    ),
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
                                  prerequisites: [
                                    ...e.target.selectedOptions,
                                  ].map((o) => o.value),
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
          {detailTab === "Tasks" && (() => {
            const proposedTasks = proposed
              ? parse<RoadmapTask[]>(proposed.tasks)
              : [];
            return (
              <>
                {current ? (
                  <div className="roadmap-milestone-groups">
                    {currentMilestones.map((m, idx) => {
                      const mTasks = currentTasks.filter(
                        (t) => t.milestone === m,
                      );
                      const mDone = mTasks.filter(
                        (t) =>
                          s.tasks.find((saved) => saved.id === t.id)?.state ===
                          "done",
                      ).length;
                      return (
                        <section
                          key={m}
                          id={`milestone-${idx}`}
                          className="roadmap-milestone-group"
                        >
                          <header className="roadmap-milestone-header">
                            <h2>{m}</h2>
                            <span className="badge">
                              {mDone}/{mTasks.length} complete
                            </span>
                          </header>
                          <div className="task-list">
                            {mTasks.map((t) => (
                              <TaskRow task={t} roadmap={r} key={t.id} />
                            ))}
                          </div>
                        </section>
                      );
                    })}
                  </div>
                ) : proposed ? (
                  <section
                    id="roadmap-proposal"
                    className="panel goal-proposal-banner"
                  >
                    <h2>
                      Proposed revision {proposed.version} is ready for your
                      review
                    </h2>
                    <p className="muted">
                      {proposed.rationale} · {proposedTasks.length}{" "}
                      {proposedTasks.length === 1 ? "task" : "tasks"} proposed.
                      Review and adopt it to start tracking tasks.
                    </p>
                    <div className="row">
                      <button
                        disabled={busy}
                        onClick={() =>
                          void act({
                            op: "roadmap.adopt",
                            roadmapId: r.id,
                            versionId: proposed.id,
                            revision: r.revision,
                          })
                        }
                      >
                        Adopt revision {proposed.version}
                      </button>
                      <button
                        className="secondary"
                        onClick={() => setDetailTab("Revisions")}
                      >
                        Review tasks & rationale
                      </button>
                    </div>
                  </section>
                ) : (
                  <Empty
                    title="Give this roadmap its first steps"
                    icon="checklist"
                  >
                    <p>
                      Add skills, milestones and tasks in a revision, then
                      review and adopt it to begin tracking.
                    </p>
                    <button
                      className="secondary"
                      onClick={() => setEditing(true)}
                    >
                      Plan the first revision
                    </button>
                  </Empty>
                )}
                {current && proposed && (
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
            );
          })()}
          {detailTab === "Progress" && (
            <section className="goal-progress-panel">
              <h2>Milestone progress</h2>
              {current ? (
                currentMilestones.map((m, idx) => {
                  const mTasks = currentTasks.filter(
                    (t) => t.milestone === m && t.required,
                  );
                  return (
                    <div
                      className="milestone-roadmap"
                      id={`milestone-${idx}`}
                      key={m}
                    >
                      <h3>{m}</h3>
                      <Progress
                        done={
                          mTasks.filter(
                            (t) =>
                              s.tasks.find((x) => x.id === t.id)?.state ===
                              "done",
                          ).length
                        }
                        total={mTasks.length}
                        label={`${m} work completion`}
                      />
                    </div>
                  );
                })
              ) : (
                <p className="muted">
                  Adopt a revision to see milestone progress.
                </p>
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
                    Each adopted revision keeps its own history. Start by
                    proposing the first one.
                  </p>
                </Empty>
              )}
              {versions.map((v) => {
                const ts = parse<RoadmapTask[]>(v.tasks),
                  old = current ? parse<RoadmapTask[]>(current.tasks) : [];
                return (
                  <section
                    key={v.id}
                    id={`revision-${v.version}`}
                    className="panel"
                  >
                    <h3>
                      Revision {v.version}: {v.status}
                    </h3>
                    <p>{v.rationale}</p>
                    <p>
                      {ts.filter((t) => t.required).length} required tasks.{" "}
                      {ts.filter((t) => !old.some((o) => o.id === t.id)).length}{" "}
                      added;{" "}
                      {old.filter((o) => !ts.some((t) => t.id === o.id)).length}{" "}
                      retired from current scope. Completed work remains in
                      history.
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
        </section>
      </div>

      <aside className="goals-rail-aside">
        <div className="goals-rail-card">
          <RailToc title="Pathway map" items={detailRailItems} offset={72} />
          <p className="goals-rail-caption">
            Jump across milestones or revisions along this goal’s pathway.
          </p>
        </div>
      </aside>
    </div>
  );
}
