"use client";
import { Select } from "./select";
import { useState } from "react";
import Link from "next/link";
import {
  Icon,
  PageHeader,
  Empty,
  Tabs,
  Modal,
  ActionForm,
  Field,
  useWorkspace,
  parse,
  value,
  moduleUrl,
  stamp,
} from "./ui";
import { FileChooser } from "./project-views";
import type {
  PlanTopic,
  CriterionResult,
  FileSnapshot,
  TopicId,
} from "../modules/types";
type ModuleView = ReturnType<typeof useWorkspace>["s"]["modules"][number];
export function TodayPage() {
  const { s, act, busy } = useWorkspace();
  const active = s.modules.filter((m) => !m.archived),
    current =
      active.find((m) => m.id === s.sessions[0]?.module_id) || active[0];
  const plan = s.plans.find((p) => p.id === current?.plan_id),
    selected = plan ? parse<PlanTopic[]>(plan.topics) : [],
    unread = selected.find(
      (t) =>
        !s.progress.some(
          (p) => p.plan_id === plan?.id && p.resource_id === t.id && p.is_read,
        ),
    ),
    resource = s.topics.find((t) => t.id === unread?.id);
  const attempts = s.history.filter((h) => h.module_id === current?.id),
    job = s.jobs.find((j) => j.preparation);
  return (
    <>
      <PageHeader title="Today" description="Pick up where you left off.">
        <span className="today-date">
          {new Date().toLocaleDateString(undefined, {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </span>
      </PageHeader>
      {!current ? (
        <Empty title="Learn from what you’re building">
          <p>
            Add a local project, define one module, and choose the concepts you
            want to understand.
          </p>
          <Link href="/projects" className="button">
            Add your first project
            <Icon name="arrow" />
          </Link>
        </Empty>
      ) : (
        <div className="dashboard-grid">
          <div>
            <section className="panel continue-panel">
              <span className="section-label">Continue learning</span>
              <p className="muted">
                {s.projects.find((p) => p.id === current.project_id)?.name}
                <span className="slash">/</span>
                {current.name}
              </p>
              <h2>
                {!current.fresh
                  ? "Review your selected context"
                  : resource
                    ? resource.title
                    : plan
                      ? "Put your understanding into words"
                      : "Choose the topics behind your module"}
              </h2>
              <p>
                {!current.fresh
                  ? "A source file changed or became unavailable. Capture a new version before another check."
                  : unread?.relevance || current.purpose}
              </p>
              {resource && (
                <p className="muted">
                  Resource {selected.findIndex((t) => t.id === unread?.id) + 1}{" "}
                  of {selected.length} · {s.catalogReview.effort}
                </p>
              )}
              <Link className="button" href={moduleUrl(current)}>
                Continue learning
                <Icon name="arrow" />
              </Link>
            </section>
            <h2 className="section-heading">Next up</h2>
            <section className="panel next-list">
              <div className="activity">
                <div className="object-icon">
                  <Icon name="quiz" size={27} />
                </div>
                <div>
                  <strong>Check your understanding</strong>
                  <p>
                    {current.name}
                    {selected.length
                      ? ` · ${selected.length + 1} questions`
                      : " · Review a topic plan first"}
                  </p>
                </div>
                <button
                  disabled={busy || !plan || !current.fresh}
                  onClick={() =>
                    void act(
                      {
                        op: "assessment.issue",
                        moduleId: current.id,
                        mode: "assessed",
                      },
                      (r) => `/assessments/${r.id}`,
                    )
                  }
                >
                  Start check
                </button>
              </div>
              <Link className="activity" href="/skills">
                <div className="object-icon">
                  <Icon name="file" size={27} />
                </div>
                <div>
                  <strong>Review your learning history</strong>
                  <p>
                    {s.history.length
                      ? "Revisit an attempt and its criteria"
                      : "Your first check will start the history"}
                  </p>
                </div>
                <Icon name="arrow" />
              </Link>
            </section>
            <h2 className="section-heading">Recent activity</h2>
            <section className="panel activity-list">
              {s.history.slice(0, 3).map((h) => (
                <Link
                  className="activity"
                  key={h.id}
                  href={`/assessments/${h.session_id}`}
                >
                  <div className="object-icon">
                    <Icon name="clock" size={26} />
                  </div>
                  <div>
                    <strong>
                      Submitted{" "}
                      {s.modules.find((m) => m.id === h.module_id)?.name} check
                    </strong>
                    <p>
                      {h.mode} · {stamp(h.created)} · Assistance: {h.assistance}
                    </p>
                  </div>
                  <Icon name="arrow" />
                </Link>
              ))}
              {!s.history.length && (
                <p className="muted">
                  No checks submitted yet. Reading progress stays separate from
                  assessed task evidence.
                </p>
              )}
            </section>
          </div>
          <div>
            <section className="panel current-module">
              <p className="muted">Your current module</p>
              <h2>{current.name}</h2>
              <ol className="learning-steps">
                {[
                  { label: "Review topics", done: !!plan },
                  { label: "Read selected sections", done: !!plan && !unread },
                  { label: "Take a check", done: attempts.length > 0 },
                ].map((step, index) => (
                  <li key={step.label}>
                    <span
                      className={step.done ? "step-number done" : "step-number"}
                    >
                      {index + 1}
                    </span>
                    {step.label}
                    <Icon name={step.done ? "check" : "circle"} size={20} />
                  </li>
                ))}
              </ol>
              <Link href={moduleUrl(current)}>
                Open module
                <Icon name="arrow" />
              </Link>
            </section>
            <section className="panel">
              <p className="muted">Interview preparation</p>
              <h2>{job?.title || "Connect your learning to a role"}</h2>
              <p>
                {job
                  ? "Explain your actual project decisions using the reviewed requirements."
                  : "Review a job description to find focused preparation tasks."}
              </p>
              <Link href={job ? `/jobs/${job.id}` : "/jobs"} className="button">
                {job ? "Start practice" : "Add a role"}
                <Icon name="arrow" />
              </Link>
            </section>
          </div>
        </div>
      )}
    </>
  );
}
export function SnapshotFiles({ snapshotId }: { snapshotId: string }) {
  const [files, setFiles] = useState<FileSnapshot[] | null>(null),
    [error, setError] = useState("");
  async function inspect() {
    try {
      const response = await fetch(`/api/snapshot?id=${snapshotId}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setFiles(JSON.parse(data.files));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not open snapshot.");
    }
  }
  return (
    <div>
      {!files ? (
        <button className="secondary" onClick={() => void inspect()}>
          Inspect saved source context
        </button>
      ) : (
        files.map((file) => (
          <details className="source-file" key={file.path}>
            <summary>
              <Icon name="file" />
              {file.path}
            </summary>
            <pre>{file.content}</pre>
          </details>
        ))
      )}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
export function ModulePage({ module: m }: { module: ModuleView }) {
  const { s, act, busy } = useWorkspace();
  const [tab, setTab] = useState("Topics"),
    [dialog, setDialog] = useState<
      "edit" | "files" | "context" | "plan" | null
    >(null),
    [paths, setPaths] = useState<string[]>(parse(m.paths));
  const project = s.projects.find((p) => p.id === m.project_id)!,
    snapshot = s.snapshots.find((sn) => sn.id === m.snapshot_id),
    plan = s.plans.find((p) => p.id === m.plan_id),
    plans = s.plans.filter((p) => p.module_id === m.id),
    selected = plan ? parse<PlanTopic[]>(plan.topics) : [],
    pending = plans.filter((p) => p.status === "proposed"),
    history = s.history.filter((h) => h.module_id === m.id);
  const resource =
    selected.find(
      (t) =>
        !s.progress.some(
          (p) => p.plan_id === plan?.id && p.resource_id === t.id && p.is_read,
        ),
    ) || selected[0];
  function TopicForm() {
    return (
      <ActionForm
        label="Propose selected topics for review"
        submit={async (f) => {
          const added: PlanTopic[] = [];
          const title = value(f, "new-topic-title");
          if (
            !title &&
            [
              "new-topic-description",
              "new-topic-criterion",
              "new-topic-aliases",
            ].some((key) => value(f, key))
          )
            throw new Error("Add a name for your new topic.");
          const prerequisiteIds = f
            .getAll("new-topic-prerequisite")
            .map(String);
          if (title) {
            const description = value(f, "new-topic-description");
            const criterion = value(f, "new-topic-criterion");
            if (!description || !criterion)
              throw new Error(
                "Add a description and check criterion for your new topic.",
              );
            added.push({
              id: `topic-${crypto.randomUUID()}`,
              relevance: description,
              definition: {
                version: 1,
                title,
                description,
                criterion,
                domain: "software",
                aliases: value(f, "new-topic-aliases")
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean),
                prerequisites: prerequisiteIds,
              },
            });
          }
          const ids = [
            ...new Set([
              ...f.getAll("topics").map(String),
              ...(title ? prerequisiteIds : []),
            ]),
          ];
          const result = await act({
            op: "plan.propose",
            moduleId: m.id,
            revision: m.revision,
            topics: [
              ...ids.map((id) => ({
                id,
                relevance: value(f, `reason-${id}`),
              })),
              ...added,
            ],
          });
          if (result) setDialog(null);
        }}
      >
        {s.topics.map((t) => (
          <fieldset className="topic-field" key={t.id}>
            <label>
              <input
                type="checkbox"
                name="topics"
                value={t.id}
                defaultChecked={selected.some((p) => p.id === t.id)}
              />
              {t.title}
              {t.prerequisites.length
                ? ` (prerequisite: ${t.prerequisites.join(", ")})`
                : ""}
            </label>
            <Field
              name={`reason-${t.id}`}
              label={`Relevance of ${t.title}`}
              defaultValue={
                selected.find((p) => p.id === t.id)?.relevance ||
                `Understand ${t.title.toLowerCase()} when explaining or modifying ${m.name}.`
              }
              max={1000}
            />
          </fieldset>
        ))}
        <details>
          <summary>Add a topic</summary>
          <p>
            New topics require review. Their check criteria support ungraded
            explanation practice.
          </p>
          <Field
            name="new-topic-title"
            label="Topic name"
            max={80}
            required={false}
          />
          <Field
            name="new-topic-description"
            label="Description and module relevance"
            multiline
            max={1000}
            required={false}
          />
          <Field
            name="new-topic-criterion"
            label="What should you be able to explain?"
            multiline
            max={1000}
            required={false}
          />
          <Field
            name="new-topic-aliases"
            label="Other names (comma-separated, optional)"
            max={1000}
            required={false}
          />
          <fieldset>
            <legend>Prerequisites (optional)</legend>
            {s.topics.map((t) => (
              <label key={t.id}>
                <input
                  type="checkbox"
                  name="new-topic-prerequisite"
                  value={t.id}
                />
                Requires {t.title}
              </label>
            ))}
          </fieldset>
        </details>
      </ActionForm>
    );
  }
  function ResourceCard({ topicId }: { topicId: TopicId }) {
    const topic = s.topics.find((t) => t.id === topicId)!,
      progress = s.progress.find(
        (p) => p.plan_id === plan?.id && p.resource_id === topicId,
      );
    if (!topic.url)
      return (
        <article className="panel resource-card">
          <h2>{topic.title}</h2>
          <p>No reviewed resource is linked yet. {topic.criterion}</p>
          <button
            className="button secondary"
            disabled={busy || !m.fresh}
            onClick={() =>
              void act(
                {
                  op: "assessment.issue",
                  moduleId: m.id,
                  mode: "practice",
                },
                (result) => `/assessments/${result.id}`,
              )
            }
          >
            Practise module topics
          </button>
        </article>
      );
    return (
      <article className="panel resource-card">
        <div>
          <small>{new URL(topic.url).hostname}</small>
          <h2>{topic.title}</h2>
          <p>Focus: {topic.section}</p>
          <small>
            Documentation · Selected sections · {s.catalogReview.language} ·{" "}
            {s.catalogReview.cost}
          </small>
        </div>
        <div className="row">
          <a
            className="button secondary"
            href={topic.url}
            target="_blank"
            rel="noreferrer"
          >
            Open resource
            <Icon name="external" size={17} />
          </a>
          <button
            disabled={busy}
            onClick={() =>
              void act({
                op: "resource.save",
                planId: plan!.id,
                resourceId: topicId,
                note: progress?.note || "",
                read: !progress?.is_read,
              })
            }
          >
            {progress?.is_read ? "Mark unread" : "Mark as read"}
          </button>
        </div>
      </article>
    );
  }
  return (
    <>
      <div className="breadcrumbs">
        <Link href="/projects">Projects</Link>
        <span>/</span>
        <Link href={`/projects/${project.id}`}>{project.name}</Link>
        <span>/</span>
        {m.name}
      </div>
      <PageHeader title={m.name} description={m.purpose}>
        <button className="secondary" onClick={() => setDialog("edit")}>
          Edit module
        </button>
        <button
          disabled={busy || !plan || !m.fresh || !!m.archived}
          onClick={() =>
            void act(
              { op: "assessment.issue", moduleId: m.id, mode: "assessed" },
              (r) => `/assessments/${r.id}`,
            )
          }
        >
          Start a check
        </button>
      </PageHeader>
      <div className="context-line">
        <span>
          Context v{snapshot?.version || 1} · {snapshot?.files.length || 0}{" "}
          selected files
        </span>
        <button className="text-button" onClick={() => setDialog("context")}>
          Review files
        </button>
        {!m.fresh && !m.archived && (
          <span className="status-warning">Needs refresh</span>
        )}
        {!!m.archived && <span>Archived</span>}
      </div>
      <Tabs
        items={["Overview", "Topics", "Resources", "Notes", "History"]}
        active={tab}
        onChange={setTab}
      />
      {m.archived ? (
        <div className="notice">
          This module is archived. History is preserved.{" "}
          <button
            className="secondary"
            disabled={busy}
            onClick={() =>
              void act({
                op: "module.archive",
                moduleId: m.id,
                revision: m.revision,
                archived: false,
              })
            }
          >
            Restore module
          </button>
        </div>
      ) : (
        !m.fresh && (
          <div className="notice">
            Selected files changed or are unavailable. Refresh context and
            review a current plan before another check.
            <button className="secondary" onClick={() => setDialog("files")}>
              Refresh selected files
            </button>
          </div>
        )
      )}
      {tab === "Topics" || tab === "Overview" ? (
        <div className="content-with-aside">
          <div>
            <div className="section-title">
              <div>
                <h2>Your learning plan</h2>
                <p className="muted">
                  {plan
                    ? `Adopted · Version ${plan.version}`
                    : "Choose relevant topics and necessary prerequisites"}
                </p>
              </div>
              <button
                className="text-button"
                disabled={!!m.archived}
                onClick={() => setDialog("plan")}
              >
                <Icon name="edit" size={18} />
                {plan ? "Revise plan" : "Choose topics"}
              </button>
            </div>
            {selected.length ? (
              <div className="topic-list">
                {selected.map((t, index) => (
                  <article className="panel topic-row" key={t.id}>
                    <span className="topic-order">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <h3>
                        {s.topics.find((topic) => topic.id === t.id)?.title}
                      </h3>
                      <p>{t.relevance}</p>
                    </div>
                    <span className="badge">
                      {s.progress.some(
                        (p) =>
                          p.plan_id === plan?.id &&
                          p.resource_id === t.id &&
                          p.is_read,
                      )
                        ? "Read"
                        : "To learn"}
                    </span>
                  </article>
                ))}
              </div>
            ) : pending.length === 0 ? (
              <div className="panel">
                <h3>Start with the concepts this module needs</h3>
                <p>
                  Choose relevant topics or add your own, then review the
                  proposal. An installed agent can also suggest topic maps.
                </p>
                <button className="secondary" onClick={() => setDialog("plan")}>
                  Choose topics manually
                </button>
              </div>
            ) : null}
            {pending.map((p) => (
              <section className="panel proposal" key={p.id}>
                <h3>Topic proposal · Version {p.version}</h3>
                <p className="muted">{p.provenance}</p>
                <ul>
                  {parse<PlanTopic[]>(p.topics).map((t) => (
                    <li key={t.id}>
                      <strong>
                        {t.definition?.title ||
                          s.topics.find((topic) => topic.id === t.id)?.title}
                      </strong>{" "}
                      — {t.relevance}
                      {t.definition && (
                        <p>
                          {t.definition.description} Check:{" "}
                          {t.definition.criterion}.
                          {t.definition.prerequisites.length
                            ? ` Prerequisites: ${t.definition.prerequisites.map((id) => parse<PlanTopic[]>(p.topics).find((t) => t.id === id)?.definition?.title || s.topics.find((t) => t.id === id)?.title || id).join(", ")}.`
                            : ""}{" "}
                          Ungraded explanation practice.
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
                <div className="row">
                  <button
                    disabled={
                      busy || !m.fresh || p.snapshot_id !== m.snapshot_id
                    }
                    onClick={() =>
                      void act({
                        op: "plan.adopt",
                        moduleId: m.id,
                        planId: p.id,
                        revision: m.revision,
                      })
                    }
                  >
                    Adopt this version
                  </button>
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={() =>
                      void act({ op: "plan.reject", planId: p.id })
                    }
                  >
                    Reject proposal
                  </button>
                </div>
              </section>
            ))}
            {resource && (
              <>
                <h2 className="section-heading">Selected resource</h2>
                <ResourceCard topicId={resource.id} />
              </>
            )}
            <p className="footnote">
              Reading progress and assessment results are recorded separately.
            </p>
          </div>
          <div>
            <section className="panel">
              <h2>In your project</h2>
              <div className="file-links">
                {snapshot?.files.slice(0, 3).map((file) => (
                  <button
                    className="file-link"
                    key={file.path}
                    onClick={() => setDialog("context")}
                  >
                    <Icon name="file" />
                    <code>{file.path}</code>
                  </button>
                ))}
              </div>
              <button
                className="text-button"
                onClick={() => setDialog("context")}
              >
                View all {snapshot?.files.length || 0} files
                <Icon name="arrow" />
              </button>
            </section>
            <section className="panel">
              <h2>Keep this question in mind</h2>
              <p>
                What would happen if this module failed halfway through its
                work?
              </p>
              <button
                className="text-button"
                onClick={() => {
                  setTab("Overview");
                  requestAnimationFrame(() =>
                    document.getElementById("agent-guidance")?.scrollIntoView({
                      behavior: matchMedia("(prefers-reduced-motion: reduce)")
                        .matches
                        ? "auto"
                        : "smooth",
                    }),
                  );
                }}
              >
                Ask for an explanation
                <Icon name="arrow" />
              </button>
            </section>
          </div>
        </div>
      ) : tab === "Resources" ? (
        <>
          <h2 className="section-heading">Selected resource sections</h2>
          {selected.some(
            (t) => s.topics.find((topic) => topic.id === t.id)?.url,
          ) && (
            <p className="muted">
              Reviewed public references · Checked {s.catalogReview.date} ·{" "}
              {s.catalogReview.effort}
            </p>
          )}
          {selected.map((t) => (
            <ResourceCard key={t.id} topicId={t.id} />
          ))}
          {!plan && (
            <Empty title="Adopt a topic plan first">
              <button onClick={() => setTab("Topics")}>Review topics</button>
            </Empty>
          )}
        </>
      ) : tab === "Notes" ? (
        <>
          <h2 className="section-heading">Your learning notes</h2>
          {selected.map((t) => {
            const progress = s.progress.find(
              (p) => p.plan_id === plan?.id && p.resource_id === t.id,
            );
            return (
              <section className="panel" key={t.id}>
                <h3>{s.topics.find((topic) => topic.id === t.id)?.title}</h3>
                <ActionForm
                  label="Save note"
                  submit={(f) =>
                    act({
                      op: "resource.save",
                      planId: plan!.id,
                      resourceId: t.id,
                      note: value(f, "note"),
                      read: !!progress?.is_read,
                    })
                  }
                >
                  <Field
                    name="note"
                    label="Note or question"
                    multiline
                    required={false}
                    defaultValue={progress?.note || ""}
                    max={4000}
                  />
                </ActionForm>
              </section>
            );
          })}
          {!selected.length && (
            <p>Adopt a topic plan to add notes alongside its resources.</p>
          )}
        </>
      ) : (
        <>
          <h2 className="section-heading">Module history</h2>
          <section className="panel">
            <h3>Checks and feedback</h3>
            {s.sessions
              .filter((se) => se.module_id === m.id)
              .map((se) => (
                <Link
                  className="activity"
                  href={`/assessments/${se.id}`}
                  key={se.id}
                >
                  <Icon name="quiz" />
                  <div>
                    <strong>
                      {se.status === "graded"
                        ? "Review feedback"
                        : "Continue check"}
                    </strong>
                    <p>
                      {se.mode} · {stamp(se.created)}
                    </p>
                  </div>
                  <Icon name="arrow" />
                </Link>
              ))}
            {!history.length && (
              <p className="muted">No submitted checks yet.</p>
            )}
          </section>
          <section className="panel">
            <h3>Topic plan versions</h3>
            {plans.map((p) => (
              <details key={p.id}>
                <summary>
                  Version {p.version} · {p.status} · {stamp(p.created)}
                </summary>
                <ul>
                  {parse<PlanTopic[]>(p.topics).map((t) => (
                    <li key={t.id}>
                      {t.id}: {t.relevance}
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </section>
        </>
      )}
      {tab === "Overview" && (
        <section className="panel" id="agent-guidance">
          <h2>Ask an installed agent</h2>
          <p>
            Send only the selected snapshot, module name and purpose. The agent
            may send them to its provider. Results require review and cannot
            award grades.
          </p>
          <ActionForm
            label="Send selected context"
            submit={(f) =>
              act({
                op: "run.start",
                moduleId: m.id,
                provider: value(f, "provider") as "codex" | "claude",
                kind: value(f, "kind") as "topics" | "guidance",
                consent: true,
              })
            }
          >
            <div className="row">
              <div className="field">
                <label htmlFor="provider">Agent</label>
                <Select
                  id="provider"
                  name="provider"
                  required
                  defaultValue={
                    s.preferences &&
                    ["codex", "claude"].includes(
                      parse<{ defaultAgent: string }>(s.preferences)
                        .defaultAgent,
                    )
                      ? parse<{ defaultAgent: string }>(s.preferences)
                          .defaultAgent
                      : ""
                  }
                >
                  <option value="">Choose an agent</option>
                  <option value="codex">Codex</option>
                  <option value="claude">Claude Code (unverified)</option>
                </Select>
              </div>
              <div className="field">
                <label htmlFor="kind">Task</label>
                <Select id="kind" name="kind">
                  <option value="guidance">Explain this module</option>
                  <option value="topics">Propose module topics</option>
                </Select>
              </div>
            </div>
            <small>
              Codex uses restricted native defaults; custom user
              configuration/provider profiles and extra MCP servers are not
              loaded. Claude uses tool-free restricted execution.
            </small>
            <label>
              <input type="checkbox" required />I agree to send this selected
              context to the chosen agent/provider.
            </label>
          </ActionForm>
          {s.runs
            .filter((r) => r.module_id === m.id)
            .slice(0, 5)
            .map((run) => (
              <div className="run-result" key={run.id}>
                <strong>
                  {run.provider} · {run.kind} · {run.status}
                </strong>
                {run.error && <p>{run.error}</p>}
                {run.result && (
                  <p className="pre-wrap">
                    {parse<{ explanation?: string }>(run.result).explanation ||
                      "Topic proposal is ready for review in Topics."}
                  </p>
                )}
                {["queued", "running"].includes(run.status) && (
                  <button
                    className="secondary"
                    onClick={() =>
                      void act({ op: "run.cancel", runId: run.id })
                    }
                  >
                    Cancel task
                  </button>
                )}
              </div>
            ))}
        </section>
      )}
      {dialog === "plan" && (
        <Modal
          title={plan ? "Revise your learning plan" : "Choose module topics"}
          wide
          onClose={() => setDialog(null)}
        >
          <p>
            A new proposal preserves earlier plans and attempts. Adopt it only
            after review.
          </p>
          {TopicForm()}
        </Modal>
      )}
      {dialog === "edit" && (
        <Modal title="Edit module" onClose={() => setDialog(null)}>
          <ActionForm
            label="Save module"
            onCancel={() => setDialog(null)}
            submit={async (f) => {
              if (
                await act({
                  op: "module.edit",
                  moduleId: m.id,
                  revision: m.revision,
                  name: value(f, "name"),
                  purpose: value(f, "purpose"),
                })
              )
                setDialog(null);
            }}
          >
            <Field
              name="name"
              label="Module name"
              defaultValue={m.name}
              max={100}
            />
            <Field
              name="purpose"
              label="Module purpose"
              defaultValue={m.purpose}
              multiline
            />
            <small>
              Changing the purpose requires a new reviewed plan. Previous
              attempts stay in history.
            </small>
          </ActionForm>
          <button
            className="text-button danger-text"
            disabled={busy}
            onClick={async () => {
              if (
                await act({
                  op: "module.archive",
                  moduleId: m.id,
                  revision: m.revision,
                  archived: !m.archived,
                })
              )
                setDialog(null);
            }}
          >
            {m.archived ? "Restore module" : "Archive module"}
          </button>
        </Modal>
      )}
      {dialog === "context" && (
        <Modal
          title={`Selected context · Version ${snapshot?.version}`}
          wide
          onClose={() => setDialog(null)}
        >
          <p>
            {snapshot?.files.length} explicitly selected files. This is a
            private saved snapshot.
          </p>
          {snapshot && <SnapshotFiles snapshotId={snapshot.id} />}
          <div className="form-actions">
            <button
              className="secondary"
              onClick={() => {
                setPaths(parse(m.paths));
                setDialog("files");
              }}
            >
              Change files / refresh context
            </button>
          </div>
        </Modal>
      )}
      {dialog === "files" && (
        <Modal
          title="Refresh selected context"
          wide
          onClose={() => setDialog(null)}
        >
          <p>
            A new snapshot retains earlier context versions and attempts. Remove
            the project from Kynetic to erase stored copies.
          </p>
          <ActionForm
            label="Capture a new context version"
            onCancel={() => setDialog(null)}
            submit={async () => {
              if (
                await act({
                  op: "module.refresh",
                  moduleId: m.id,
                  revision: m.revision,
                  paths,
                })
              )
                setDialog(null);
            }}
          >
            <FileChooser
              projectId={project.id}
              selected={paths}
              onChange={setPaths}
            />
          </ActionForm>
        </Modal>
      )}
    </>
  );
}
export function AssessmentPage({ sessionId }: { sessionId: string }) {
  const { s, act, busy } = useWorkspace();
  const session = s.sessions.find((se) => se.id === sessionId)!,
    m = s.modules.find((m) => m.id === session.module_id)!,
    attempt = s.history.find((a) => a.session_id === session.id);
  const [index, setIndex] = useState(0),
    [answers, setAnswers] = useState<Record<string, string | number>>({}),
    [assistance, setAssistance] = useState("unknown");
  const q = session.questions[index],
    results = attempt ? parse<CriterionResult[]>(attempt.results) : [],
    result = results[index],
    snapshot = s.snapshots.find((sn) => sn.id === session.snapshot_id),
    plan = s.plans.find((p) => p.id === session.plan_id),
    topic = s.topics.find((t) => t.id === q.topic);
  async function submit() {
    await act({
      op: "assessment.submit",
      sessionId: session.id,
      key: session.id,
      assistance: assistance as "none" | "notes" | "ai" | "unknown",
      answers: session.questions.map((question) => ({
        questionId: question.id,
        version: 1,
        value: answers[question.id] ?? "",
      })),
    });
  }
  return (
    <>
      <div className="breadcrumbs">
        <Link href={moduleUrl(m)}>{m.name}</Link>
        <span>/</span>Check
      </div>
      <PageHeader
        title={attempt ? "Your feedback" : "Check your understanding"}
        description={m.purpose}
      >
        <span className="muted">
          {attempt
            ? "Attempt saved"
            : session.mode === "practice"
              ? "Practice mode"
              : "Independent check"}
        </span>
        <Link className="button secondary" href={moduleUrl(m)}>
          <Icon name="back" />
          Back to module
        </Link>
      </PageHeader>
      <div className="panel meta-strip">
        <span>
          <Icon name="list" />
          {session.questions.length} questions
        </span>
        <span>
          <Icon name="layers" />
          Context v{snapshot?.version} · Plan v{plan?.version}
        </span>
        <span>
          <Icon name="shield" />
          Assistance:{" "}
          {attempt
            ? attempt.assistance
            : assistance === "unknown"
              ? "not declared"
              : assistance}
        </span>
      </div>
      {attempt?.stale && (
        <p className="notice">
          Historical result: the source or active plan has changed.
        </p>
      )}
      <div className="content-with-aside">
        <div>
          {attempt ? (
            <>
              <h2 className="section-heading">What this attempt showed</h2>
              <p className="muted">Feedback is specific to the questions.</p>
              <div className="feedback-list">
                {results.map((r, i) => (
                  <button
                    className={
                      index === i
                        ? "panel feedback-row selected"
                        : "panel feedback-row"
                    }
                    key={r.questionId}
                    onClick={() => setIndex(i)}
                  >
                    <Icon
                      name={
                        r.outcome === "demonstrated"
                          ? "check"
                          : r.outcome === "ungradable"
                            ? "edit"
                            : "shield"
                      }
                    />
                    <span>
                      <strong>{r.criterion}</strong>
                      <small
                        className={
                          r.outcome === "demonstrated" ? "success-text" : ""
                        }
                      >
                        {r.outcome === "demonstrated"
                          ? "Demonstrated on this task"
                          : r.outcome === "not_demonstrated"
                            ? "Not demonstrated on this task"
                            : "Needs review · ungraded"}
                      </small>
                    </span>
                    <Icon name="arrow" />
                  </button>
                ))}
              </div>
              <section className="panel answer-review">
                <h2>Question {index + 1}</h2>
                <small>
                  {q.type === "choice"
                    ? "Multiple choice"
                    : "Short explanation"}
                </small>
                <h3>{q.prompt}</h3>
                <p className="muted">Your answer</p>
                <p>
                  {(() => {
                    const a = parse<
                      { questionId: string; value: string | number }[]
                    >(attempt.answers).find(
                      (a) => a.questionId === q.id,
                    )?.value;
                    return typeof a === "number" ? q.options?.[a] : a;
                  })()}
                </p>
                <div className="review-feedback">
                  <p className="muted">Review feedback</p>
                  <p>{result?.feedback}</p>
                </div>
                <details>
                  <summary>Review criteria</summary>
                  <p>{q.criterion}</p>
                  <p className="muted">
                    Multiple-choice results are limited task evidence.
                    Explanations receive no automatic conceptual grade.
                  </p>
                </details>
              </section>
            </>
          ) : (
            <>
              <p className="notice">
                About 5–10 minutes.{" "}
                {session.mode === "practice"
                  ? "Help is allowed and remains visible in history."
                  : "Answer before consulting notes or agents for an independent check."}{" "}
                Assistance is self-declared. Explanations are saved for rubric
                review.
              </p>
              <section className="panel question-panel">
                <p className="muted">
                  Question {index + 1} of {session.questions.length}
                </p>
                <h2>{q.prompt}</h2>
                <p className="muted">Criterion: {q.criterion}</p>
                {q.type === "choice" ? (
                  <fieldset className="answer-options">
                    <legend className="sr-only">Choose one answer</legend>
                    {q.options?.map((option, i) => (
                      <label
                        className={
                          answers[q.id] === i
                            ? "answer-option selected"
                            : "answer-option"
                        }
                        key={option}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          checked={answers[q.id] === i}
                          onChange={() => setAnswers({ ...answers, [q.id]: i })}
                        />
                        {option}
                      </label>
                    ))}
                  </fieldset>
                ) : (
                  <div className="field">
                    <label htmlFor="explanation">
                      Your explanation or proposed change
                    </label>
                    <textarea
                      id="explanation"
                      value={String(answers[q.id] || "")}
                      onChange={(e) =>
                        setAnswers({ ...answers, [q.id]: e.target.value })
                      }
                      maxLength={8000}
                      rows={8}
                    />
                  </div>
                )}
                {index === session.questions.length - 1 && (
                  <div className="field">
                    <label htmlFor="assistance">
                      Assistance used (self-declared)
                    </label>
                    <Select
                      id="assistance"
                      value={assistance}
                      onChange={(e) => setAssistance(e.target.value)}
                    >
                      <option value="unknown">Unknown / not declared</option>
                      <option value="none">No help</option>
                      <option value="notes">Notes or documentation</option>
                      <option value="ai">AI or other coaching</option>
                    </Select>
                  </div>
                )}
              </section>
            </>
          )}
          <div className="question-navigation">
            <button
              className="secondary"
              disabled={index === 0}
              onClick={() => setIndex(index - 1)}
            >
              <Icon name="back" />
              Previous question
            </button>
            <span className="muted">
              {index + 1} of {session.questions.length}
            </span>
            {index < session.questions.length - 1 ? (
              <button
                className="secondary"
                disabled={!attempt && answers[q.id] === undefined}
                onClick={() => setIndex(index + 1)}
              >
                Next question
                <Icon name="arrow" />
              </button>
            ) : !attempt ? (
              <button
                disabled={
                  busy ||
                  session.questions.some(
                    (q) =>
                      answers[q.id] === undefined ||
                      String(answers[q.id]).trim() === "",
                  )
                }
                onClick={() => void submit()}
              >
                Submit issued answers
                <Icon name="arrow" />
              </button>
            ) : (
              <Link className="button secondary" href={moduleUrl(m)}>
                Back to module
                <Icon name="arrow" />
              </Link>
            )}
          </div>
        </div>
        <div>
          <section className="panel">
            <h2>A useful next step</h2>
            <h3>{topic?.title}</h3>
            <p>
              {topic?.url
                ? "Review the selected section, then explain its relevance to your module."
                : "Use the check criterion to revisit your explanation. No automatic conceptual grade has been awarded."}
            </p>
            {topic?.url && (
              <a
                className="button"
                href={topic?.url}
                target="_blank"
                rel="noreferrer"
              >
                Open selected section
                <Icon name="external" size={18} />
              </a>
            )}
          </section>
          {attempt && (
            <section className="panel">
              <h2>Try again in practice</h2>
              <p>
                Your original attempt stays in history. Repeated questions are
                labelled practice.
              </p>
              <button
                disabled={busy || !m.fresh || !!m.archived}
                onClick={() =>
                  void act(
                    {
                      op: "assessment.issue",
                      moduleId: m.id,
                      mode: "practice",
                    },
                    (r) => `/assessments/${r.id}`,
                  )
                }
              >
                Start practice
                <Icon name="arrow" />
              </button>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
export function HistoryPage() {
  const { s } = useWorkspace();
  const [tab, setTab] = useState("Topics"),
    [query, setQuery] = useState(""),
    [project, setProject] = useState(""),
    [filter, setFilter] = useState("all");
  const relevant = s.history.filter(
    (h) =>
      !project ||
      s.modules.find((m) => m.id === h.module_id)?.project_id === project,
  );
  const topics = s.topics
    .map((topic) => {
      const evidence = relevant.flatMap((h) =>
        parse<CriterionResult[]>(h.results)
          .filter((r) => r.topic === topic.id)
          .map((r) => ({ ...r, attempt: h })),
      );
      const current = evidence.filter((e) => !e.attempt.stale),
        passed = current.some((e) => e.outcome === "demonstrated"),
        failed = current.some((e) => e.outcome === "not_demonstrated"),
        practice =
          current.length > 0 &&
          current.every((e) => e.attempt.mode === "practice");
      const state = practice
        ? "Practice only"
        : passed && failed
          ? "Mixed task evidence"
          : passed
            ? "Demonstrated on a task"
            : failed
              ? "Needs review"
              : evidence.length
                ? "Awaiting review / stale"
                : "Not yet assessed";
      return { ...topic, evidence, state };
    })
    .filter(
      (t) =>
        t.title.toLowerCase().includes(query.toLowerCase()) &&
        (filter === "all" ||
          (filter === "unknown"
            ? t.state === "Not yet assessed"
            : filter === "practice"
              ? t.state === "Practice only"
              : t.state === "Demonstrated on a task")),
    );
  return (
    <>
      <PageHeader
        title="Learning history"
        description="What you’ve practised, demonstrated, and still want to revisit."
      >
        <button className="secondary" onClick={() => setTab("Timeline")}>
          View attempts
        </button>
      </PageHeader>
      <Tabs items={["Topics", "Timeline"]} active={tab} onChange={setTab} />
      <div className="list-toolbar">
        <div className="search-field">
          <Icon name="search" />
          <input
            aria-label="Find a topic"
            placeholder="Find a topic…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Select
          aria-label="Filter by project"
          value={project}
          onChange={(e) => setProject(e.target.value)}
        >
          <option value="">All projects</option>
          {s.projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Filter by evidence"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="all">All evidence</option>
          <option value="demonstrated">Demonstrated on a task</option>
          <option value="practice">Practice only</option>
          <option value="unknown">Not yet assessed</option>
        </Select>
      </div>
      {tab === "Topics" ? (
        <div className="panel table-wrap">
          <table>
            <thead>
              <tr>
                <th>Topic</th>
                <th>Current evidence</th>
                <th>From your work</th>
                <th>Last activity</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {topics.map((t) => {
                const latest = t.evidence[0],
                  module = latest
                    ? s.modules.find((m) => m.id === latest.attempt.module_id)
                    : null;
                return (
                  <tr key={t.id}>
                    <td>
                      <strong>{t.title}</strong>
                      <small>{t.criterion}</small>
                    </td>
                    <td>
                      <span className="row">
                        <Icon
                          name={
                            t.state === "Demonstrated on a task"
                              ? "check"
                              : "circle"
                          }
                          size={21}
                        />
                        {t.state}
                      </span>
                    </td>
                    <td>
                      {module
                        ? `${s.projects.find((p) => p.id === module.project_id)?.name} / ${module.name}`
                        : "No eligible attempt yet"}
                    </td>
                    <td>{latest ? stamp(latest.attempt.created) : "—"}</td>
                    <td>
                      {latest && (
                        <Link
                          aria-label={`Review ${t.title} feedback`}
                          href={`/assessments/${latest.attempt.session_id}`}
                        >
                          <Icon name="arrow" />
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!topics.length && <p>No topics match these filters.</p>}
        </div>
      ) : (
        <section className="panel activity-list">
          {relevant.map((h) => (
            <Link
              key={h.id}
              className="activity"
              href={`/assessments/${h.session_id}`}
            >
              <Icon name="history" />
              <div>
                <strong>
                  Submitted {s.modules.find((m) => m.id === h.module_id)?.name}{" "}
                  check
                </strong>
                <p>
                  {h.mode} · Assistance: {h.assistance} · {stamp(h.created)}
                  {h.stale ? " · Stale context or plan" : ""}
                </p>
              </div>
              <span>
                View feedback
                <Icon name="arrow" size={18} />
              </span>
            </Link>
          ))}
          {!relevant.length && (
            <p>
              No attempts yet. Complete a module check to start your history.
            </p>
          )}
        </section>
      )}
      <div className="two-columns">
        <section className="panel">
          <h2>Recent activity</h2>
          {relevant.slice(0, 3).map((h) => (
            <Link
              className="activity"
              key={h.id}
              href={`/assessments/${h.session_id}`}
            >
              <Icon name="history" />
              <div>
                <strong>
                  Submitted {s.modules.find((m) => m.id === h.module_id)?.name}{" "}
                  check
                </strong>
                <p>
                  {h.mode} · {stamp(h.created)}
                </p>
              </div>
              <Icon name="arrow" />
            </Link>
          ))}
          {!relevant.length && (
            <p className="muted">Your first check will appear here.</p>
          )}
        </section>
        <section className="panel">
          <h2>Evidence stays specific</h2>
          <p>
            Reading records effort. Successful choices demonstrate performance
            on that task; explanations remain ungraded until reviewed.
          </p>
          <p className="muted">
            Missing evidence means not yet assessed. Assistance is
            self-declared, not independently verified.
          </p>
        </section>
      </div>
    </>
  );
}
