"use client";
import { useState } from "react";
import Link from "next/link";
import {
  useWorkspace,
  parse,
  value,
  PageHeader,
  Icon,
  Empty,
  Tabs,
  stamp,
} from "./ui";
import { HistoryPage } from "./learning-views";
import type { Feedback } from "../modules/adaptive";
import type { ConversationProvider } from "../agents/configured";
export function SkillsPage() {
  const { s } = useWorkspace();
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("Your skills");
  const skills = s.profileSkills.filter((skill) =>
    skill.name.toLowerCase().includes(search.toLowerCase()),
  );
  const results = s.adaptiveSessions.filter((se) => se.summary);
  return (
    <>
      <PageHeader
        title="Skills"
        description="What you’ve claimed, practised, and demonstrated—with the evidence to tell them apart."
      >
        <Link href="/profile" className="button secondary">
          <Icon name="plus" size={15} />
          Add skill sources
        </Link>
        <Link href="/quiz" className="button">
          <Icon name="checklist" size={15} />
          Assess a skill
        </Link>
      </PageHeader>
      <Tabs
        items={["Your skills", "Assessment results", "Module history"]}
        active={tab}
        onChange={setTab}
      />
      {tab === "Your skills" && (
        <>
          <div className="collection-toolbar">
            <div className="tracking-search">
              <Icon name="search" size={15} />
              <input
                aria-label="Search skills"
                placeholder="Search skills…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <span className="muted">{skills.length} skills</span>
          </div>
          {skills.length ? (
            <div className="skills-grid">
              {skills.map((skill) => {
                const assessed = results.filter((se) =>
                  se.skills.includes(skill.name),
                );
                return (
                  <section className="skill-card" key={skill.name}>
                    <div className="block-heading">
                      <Icon name="book" size={21} />
                      <span className="state-label">
                        {skill.conflict ? "Conflicting claims" : skill.status}
                      </span>
                    </div>
                    <h2>{skill.name}</h2>
                    <p>
                      {skill.claims.length} source claims
                      {skill.duplicates
                        ? ` · ${skill.duplicates} overlapping`
                        : ""}
                    </p>
                    <div className="skill-evidence">
                      {assessed.length ? (
                        assessed.map((se) => (
                          <p key={se.id}>
                            <Link href={`/${se.surface}/${se.id}`}>
                              {se.summary!.label}: {se.summary!.overall}/100
                            </Link>
                            <small>
                              {se.summary!.eligible
                                ? "Assessed · declared no assistance"
                                : "Practice / assisted result"}{" "}
                              · {se.status}
                            </small>
                          </p>
                        ))
                      ) : (
                        <p>Score: not assessed</p>
                      )}
                    </div>
                    <details>
                      <summary>Sources & context</summary>
                      {skill.artifactContexts.map((c) => (
                        <p key={c.moduleId}>
                          <Link
                            href={`/projects/${c.projectId}/modules/${c.moduleId}`}
                          >
                            {c.module}
                          </Link>
                          : {c.relevance}. Learning context, not assessed
                          ability; snapshot {c.snapshotId?.slice(0, 8)}.
                        </p>
                      ))}
                      {skill.claims.map((c, i) => (
                        <p key={i}>
                          <Link href={`/profile/${c.sourceId}`}>
                            {c.sourceName}
                          </Link>{" "}
                          · {c.stance} · characters {c.span.start}–{c.span.end}
                          {c.note ? ` · ${c.note}` : ""}
                        </p>
                      ))}
                    </details>
                    <Link
                      className="skill-card-action"
                      href={`/quiz?skill=${encodeURIComponent(skill.name)}`}
                    >
                      Start assessment
                      <Icon name="arrow" size={15} />
                    </Link>
                  </section>
                );
              })}
            </div>
          ) : (
            <Empty
              title={
                search
                  ? "No skills match your search"
                  : "Your skills, backed by your learning"
              }
              icon="book"
            >
              <p>
                {search
                  ? "Try another skill name."
                  : "Add a source to review your skill claims, or start a quiz with any skill. Imported claims stay unscored until assessed."}
              </p>
              <Link href="/quiz" className="button secondary">
                Start a skill-only quiz
                <Icon name="arrow" size={15} />
              </Link>
            </Empty>
          )}
          <p className="progress-basis">
            Reading, completing a task, and building working software record
            effort and context. Assessments record performance within their
            tested scope.
          </p>
        </>
      )}
      {tab === "Assessment results" &&
        (results.length ? (
          <div className="session-list">
            {results.map((se) => (
              <Link
                className="session-card"
                href={`/${se.surface}/${se.id}`}
                key={se.id}
              >
                <Icon name="checklist" size={20} />
                <span>
                  <strong>
                    {se.summary!.label} · {se.summary!.overall}/100
                  </strong>
                  <small>
                    {se.skills.join(", ")} ·{" "}
                    {se.summary!.eligible ? "Assessed" : "Practice / assisted"}{" "}
                    · {stamp(se.created)}
                  </small>
                </span>
                <Icon name="arrow" size={16} />
              </Link>
            ))}
          </div>
        ) : (
          <Empty title="Understanding takes a little practice" icon="checklist">
            <p>
              Completed assessments will appear here with their tested scope,
              feedback, and declared assistance.
            </p>
            <Link href="/quiz" className="button secondary">
              Start a quiz
            </Link>
          </Empty>
        ))}
      {tab === "Module history" && <HistoryPage />}
    </>
  );
}
export function PracticePage({
  surface,
  sessionId,
}: {
  surface: "quiz" | "interview";
  sessionId?: string;
}) {
  const { s, act, busy } = useWorkspace();
  const session = s.adaptiveSessions.find((x) => x.id === sessionId);
  const [key, setKey] = useState(() => crypto.randomUUID());
  if (!sessionId)
    return (
      <>
        <PageHeader
          title={surface === "quiz" ? "Quiz" : "Interview"}
          description={
            surface === "quiz"
              ? "Check what you understand. Find the next thing worth learning."
              : "Practise explaining your decisions, one question at a time."
          }
        >
          <Link className="button secondary" href="/skills">
            View skills
            <Icon name="arrow" size={15} />
          </Link>
        </PageHeader>
        <div className="practice-workbench">
          <form
            className="panel practice-setup"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              await act(
                {
                  op: "practice.start",
                  surface,
                  skills: value(f, "skills")
                    .split(",")
                    .map((x) => x.trim())
                    .filter(Boolean),
                  depth: value(f, "depth") as "basic",
                  mode: value(f, "mode") as "assessed",
                  moduleId: value(f, "module") || null,
                  jobId: value(f, "job") || null,
                  sourceIds: f.getAll("source").map(String),
                },
                (r) => `/${surface}/${r.id}`,
              );
            }}
          >
            <div className="form-intro">
              <Icon
                name={surface === "quiz" ? "checklist" : "chat"}
                size={24}
              />
              <h2>
                {surface === "quiz"
                  ? "Set up your quiz"
                  : "Set up your interview"}
              </h2>
              <p>
                Start with a skill. Add your project or a job description for
                more relevant questions.
              </p>
            </div>
            <label>
              Skills (comma separated)
              <input
                name="skills"
                required
                maxLength={800}
                defaultValue={
                  typeof window !== "undefined"
                    ? new URLSearchParams(window.location.search).get(
                        "skill",
                      ) || ""
                    : ""
                }
                placeholder="e.g. Python, SQL…"
                list="claimed-skills"
              />
            </label>
            <datalist id="claimed-skills">
              {s.claimedSkills.map((x) => (
                <option key={x.name}>{x.name}</option>
              ))}
            </datalist>
            <label>
              Depth
              <select aria-label="Depth" name="depth">
                <option value="basic">Basic language / foundations</option>
                <option value="advanced">
                  Advanced (separate optional scope)
                </option>
              </select>
            </label>
            <label>
              Conditions
              <select aria-label="Conditions" name="mode">
                <option value="assessed">
                  Assessed — declare all help used
                </option>
                <option value="practice">Practice</option>
                {surface === "interview" && (
                  <option value="coached">Coached practice</option>
                )}
              </select>
            </label>
            <details className="context-disclosure">
              <summary>
                Use project & career context <span>Optional</span>
              </summary>
              <div className="context-fields">
                <label>
                  Module context (optional)
                  <select aria-label="Module context (optional)" name="module">
                    <option value="">None — skill-only works</option>
                    {s.modules
                      .filter((m) => m.fresh && !m.archived)
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  Reviewed JD (optional)
                  <select aria-label="Reviewed JD (optional)" name="job">
                    <option value="">None</option>
                    {s.jobs
                      .filter((j) => j.reviewed)
                      .map((j) => (
                        <option key={j.id} value={j.id}>
                          {j.title}
                        </option>
                      ))}
                  </select>
                </label>
                <fieldset>
                  <legend>
                    Relevant authorized profile sources (optional)
                  </legend>
                  {s.profileSources
                    .filter((x) => x.included)
                    .map((x) => (
                      <label key={x.id}>
                        <input name="source" value={x.id} type="checkbox" />
                        {x.name}
                      </label>
                    ))}
                </fieldset>
              </div>
            </details>
            <details className="assessment-policy">
              <summary>Scope, scoring & assistance</summary>
              <p>
                Basic Python: eight dynamically generated choice items, two each
                for values/types, control flow, collections and functions. Equal
                subtopic weights; frameworks, DSA and advanced topics do not
                affect this score. About 10 minutes. Other scopes use
                configured-agent question generation with conceptual grading
                explicitly unavailable.
              </p>
            </details>
            <p className="form-hint">
              Basic Python takes about 10 minutes. Other skills use your
              configured agent; conceptual scores are currently unavailable.
            </p>
            <button disabled={busy}>
              {busy ? "Starting…" : `Start ${surface}`}
              <Icon name="arrow" size={15} />
            </button>
          </form>
          <aside className="practice-history">
            <div className="block-heading">
              <h2>Saved sessions</h2>
              <span className="count">
                {
                  s.adaptiveSessions.filter((se) => se.surface === surface)
                    .length
                }
              </span>
            </div>
            {!s.adaptiveSessions.some((se) => se.surface === surface) && (
              <div className="small-empty">
                <Icon name="clock" size={22} />
                <p>
                  No sessions yet.
                  <br />
                  Start one now, and come back to it whenever you’re ready.
                </p>
              </div>
            )}
            {s.adaptiveSessions
              .filter((se) => se.surface === surface)
              .map((se) => (
                <Link
                  className="session-card"
                  key={se.id}
                  href={`/${surface}/${se.id}`}
                >
                  <Icon
                    name={surface === "quiz" ? "checklist" : "chat"}
                    size={18}
                  />
                  <span>
                    <strong>{se.skills.join(", ")}</strong>
                    <small>
                      {se.depth} · {se.status} · {stamp(se.created)}
                    </small>
                  </span>
                  <Icon name="arrow" size={14} />
                </Link>
              ))}
            {surface === "interview" && (
              <p>
                <Link href="/interviews">
                  Earlier saved JD interview practice
                </Link>
              </p>
            )}
            <section className="practice-explainer">
              <h2>
                {surface === "quiz"
                  ? "Built around your understanding"
                  : "Bring your own experience"}
              </h2>
              <p>
                {surface === "quiz"
                  ? "Questions adapt within the scope you choose. Your answers, feedback, and assistance conditions stay in your history."
                  : "Connect a module or reviewed job description to practise with context from your own work. Coached practice stays separate from assessed performance."}
              </p>
              <Link className="inline-link" href="/projects">
                Explore project modules
                <Icon name="arrow" size={14} />
              </Link>
            </section>
          </aside>
        </div>
      </>
    );
  if (!session) return <h1>Session unavailable</h1>;
  const q = session.questions.at(-1);
  if (!q)
    return (
      <>
        <h1>{session.skills.join(", ")} — question generation</h1>
        <p role="status">
          {session.status}:{" "}
          {session.state.error ||
            "The configured agent is preparing a scoped question."}
        </p>
        {session.status === "generating" ? (
          <button
            onClick={() =>
              void act({ op: "practice.cancel", sessionId: session.id })
            }
          >
            Cancel question generation
          </button>
        ) : (
          <button
            disabled={busy}
            onClick={() =>
              void act({ op: "practice.next", sessionId: session.id })
            }
          >
            Retry question generation
          </button>
        )}
        <p>
          Provider/authentication failures do not create a learner score.{" "}
          <Link href={`/${surface}`}>Start another session</Link>
        </p>
      </>
    );
  const result = q.answer ? parse<Feedback>(q.answer.feedback) : null;
  const summary = session.summary;
  const draft =
    session.state.draft?.questionId === q.id ? session.state.draft.value : "";
  return (
    <>
      <p>
        <Link href={`/${surface}`}>
          {surface === "quiz" ? "Quiz (assessment)" : "Interview"}
        </Link>
      </p>
      <h1>
        {session.skills.join(", ")} — {session.depth}
      </h1>
      <p>
        {session.status} · {session.mode} · policy {session.policy}
      </p>
      <p>
        Context: {session.context.moduleId ? "selected module version; " : ""}
        {session.context.jobId ? "reviewed JD version; " : ""}
        {session.context.sourceVersions.length} selected profile sources.
        Assistance is self-declared.
      </p>
      {summary ? (
        <section className="panel">
          <h2>Overall basic-language score: {summary.overall}/100</h2>
          <p>
            {summary.eligible
              ? "Assessed under declared no-assistance conditions."
              : "Practice / assisted performance; no independent demonstration is awarded."}
          </p>
          <ul>
            {summary.subtopics.map((t) => (
              <li key={t.topic}>
                {t.topic}: {t.score}/100 ({t.correct}/{t.total})
              </li>
            ))}
          </ul>
          <p>
            Strengths on these items:{" "}
            {summary.strengths.join(", ") || "None demonstrated yet"}
          </p>
          <p>
            Areas to revisit:{" "}
            {summary.weaknesses.join(", ") || "None on these items"}
          </p>
          <p>{summary.limitations}</p>
        </section>
      ) : null}
      {["generating", "generation_failed", "cancelled"].includes(
        session.status,
      ) && (
        <section className="panel">
          <p role="status">
            {session.status} ·{" "}
            {session.state.error || "Generating the next scoped question."}
          </p>
          {session.status === "generating" ? (
            <button
              onClick={() =>
                void act({ op: "practice.cancel", sessionId: session.id })
              }
            >
              Cancel question generation
            </button>
          ) : (
            <button
              disabled={busy}
              onClick={() =>
                void act({ op: "practice.next", sessionId: session.id })
              }
            >
              Retry question generation
            </button>
          )}
        </section>
      )}
      {session.status === "active" && (
        <section className="panel">
          <h2>Question {q.sequence}</h2>
          <pre style={{ whiteSpace: "pre-wrap" }}>{q.public.prompt}</pre>
          <p>Criterion: {q.public.criterion}</p>
          <p>
            Scope: {q.public.scope}.{" "}
            {q.public.exposure === "repeat"
              ? "Previously answered item: practice only."
              : ""}
          </p>
          {result ? (
            <>
              <p>
                {result.outcome}: {result.feedback}
              </p>
              <button
                disabled={busy}
                onClick={async () => {
                  if (
                    await act({ op: "practice.next", sessionId: session.id })
                  ) {
                    setKey(crypto.randomUUID());
                  }
                }}
              >
                Generate next question
              </button>
            </>
          ) : (
            <form
              key={q.id}
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                await act({
                  op: "practice.answer",
                  sessionId: session.id,
                  questionId: q.id,
                  version: 1,
                  key,
                  value:
                    q.public.type === "choice"
                      ? Number(f.get("choice"))
                      : value(f, "answer"),
                  assistance: value(f, "assistance") as "none",
                });
              }}
            >
              {q.public.options ? (
                <fieldset>
                  <legend>Choose an answer</legend>
                  {q.public.options.map((o, i) => (
                    <label key={i}>
                      <input type="radio" name="choice" value={i} required />
                      {o}
                    </label>
                  ))}
                </fieldset>
              ) : (
                <label>
                  Your explanation
                  <textarea
                    name="answer"
                    required
                    maxLength={8000}
                    defaultValue={draft}
                    onBlur={(e) =>
                      void act({
                        op: "practice.draft",
                        sessionId: session.id,
                        questionId: q.id,
                        value: e.target.value,
                      })
                    }
                  />
                </label>
              )}
              <label>
                Assistance used
                <select
                  aria-label="Assistance used"
                  name="assistance"
                  defaultValue="unknown"
                >
                  <option value="unknown">Unknown / not declared</option>
                  <option value="none">No assistance (self-declared)</option>
                  <option value="notes">Notes / references</option>
                  <option value="ai">AI assistance / coaching</option>
                </select>
              </label>
              <button disabled={busy}>Submit answer</button>
            </form>
          )}
        </section>
      )}
      <h2>Issued questions and feedback</h2>
      {session.questions.map((item) => (
        <details key={item.id}>
          <summary>
            Question {item.sequence}: {item.public.subtopic} · v{item.version}
          </summary>
          <pre style={{ whiteSpace: "pre-wrap" }}>{item.public.prompt}</pre>
          {item.answer ? (
            <>
              <p>
                Your answer:{" "}
                {item.public.options
                  ? item.public.options[parse<number>(item.answer.value)]
                  : parse<string>(item.answer.value)}
              </p>
              <p>
                {parse<Feedback>(item.answer.feedback).outcome}:{" "}
                {parse<Feedback>(item.answer.feedback).feedback}
              </p>
              <p>Assistance: {item.answer.assistance}</p>
              <button
                className="secondary"
                disabled={busy}
                onClick={async () => {
                  const goal = await act({
                    op: "goal.save",
                    title: `Revisit ${item.public.subtopic}`,
                    outcome: item.public.criterion,
                    depth: session.depth as "basic",
                  });
                  if (goal?.id) {
                    const roadmap = await act({
                      op: "roadmap.create",
                      goalId: goal.id,
                      title: `Practice ${item.public.subtopic}`.slice(0, 150),
                    });
                    if (roadmap?.id)
                      await act(
                        {
                          op: "roadmap.propose",
                          roadmapId: roadmap.id,
                          revision: 0,
                          tasks: [
                            {
                              id: crypto.randomUUID(),
                              title:
                                `Practise ${item.public.subtopic}: ${item.public.criterion}`.slice(
                                  0,
                                  200,
                                ),
                              skill: item.public.subtopic,
                              milestone: "Targeted follow-up",
                              prerequisites: [],
                              required: true,
                              minutes: null,
                              resourceId: null,
                              moduleId: session.context.moduleId,
                            },
                          ],
                          rationale: `Follow-up from issued ${surface} question ${item.id}, policy ${session.policy}. Review before adoption; task completion awards no assessed skill.`,
                        },
                        `/roadmaps/${roadmap.id}`,
                      );
                  }
                }}
              >
                Create follow-up task proposal
              </button>
            </>
          ) : (
            <p>Awaiting answer</p>
          )}
        </details>
      ))}
      <h2>Adaptive decisions</h2>
      {session.state.decisions.map((d, i) => (
        <p key={i}>
          {d.target}: {d.reason}
        </p>
      ))}
    </>
  );
}
export function AgentPage({ conversationId }: { conversationId?: string }) {
  const { s, act, busy } = useWorkspace();
  const c = s.conversations.find((x) => x.id === conversationId);
  const [message, setMessage] = useState("");
  if (!conversationId)
    return (
      <>
        <PageHeader
          title="Agent"
          description="Think through your project. Turn the next question into a learning plan."
        >
          <Link className="button secondary" href="/settings">
            <Icon name="settings" size={15} />
            Agent settings
          </Link>
        </PageHeader>
        <div className="agent-workbench">
          <div>
            <form
              className="panel conversation-setup"
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                await act(
                  {
                    op: "conversation.create",
                    title: value(f, "title"),
                    provider: value(f, "provider") as ConversationProvider,
                    profile: value(f, "profile"),
                    moduleIds: f.getAll("module").map(String),
                    sourceIds: f.getAll("source").map(String),
                    jobIds: f.getAll("job").map(String),
                  },
                  (r) => `/agent/${r.id}`,
                );
              }}
            >
              <div className="form-intro">
                <Icon name="spark" size={24} />
                <h2>Start a conversation</h2>
                <p>
                  Use an installed agent with the project context you choose.
                  Conversations are saved locally.
                </p>
              </div>
              <label>
                Conversation title
                <input
                  name="title"
                  required
                  maxLength={150}
                  placeholder="What would you like to work on?…"
                />
              </label>
              <label>
                Installed agent
                <select aria-label="Installed agent" name="provider">
                  <option value="codex">Codex CLI</option>
                  <option value="claude">
                    Claude Code (availability checked on use)
                  </option>
                  <option value="antigravity">Antigravity CLI</option>
                </select>
              </label>
              <details className="context-disclosure">
                <summary>
                  Agent profile & selected context <span>Optional</span>
                </summary>
                <div className="context-fields">
                  <label>
                    Native profile / agent name (optional)
                    <input
                      name="profile"
                      maxLength={80}
                      pattern="[a-zA-Z0-9_-]*"
                    />
                  </label>
                  <p>
                    Antigravity uses its separate agy CLI in plan mode with the
                    sandbox enabled. OpenCode conversations are not yet
                    available.
                  </p>
                  <fieldset>
                    <legend>Selected module files</legend>
                    {s.modules
                      .filter((m) => m.fresh && !m.archived)
                      .map((m) => (
                        <label key={m.id}>
                          <input name="module" value={m.id} type="checkbox" />
                          {m.name} — {parse<string[]>(m.paths).join(", ")}
                        </label>
                      ))}
                  </fieldset>
                  <fieldset>
                    <legend>
                      Selected profile claims and relevant excerpts
                    </legend>
                    {s.profileSources
                      .filter((x) => x.included)
                      .map((x) => (
                        <label key={x.id}>
                          <input name="source" value={x.id} type="checkbox" />
                          {x.name}
                        </label>
                      ))}
                  </fieldset>
                  <fieldset>
                    <legend>Selected job requirements</legend>
                    {s.jobs.map((j) => (
                      <label key={j.id}>
                        <input name="job" value={j.id} type="checkbox" />
                        {j.title}
                      </label>
                    ))}
                  </fieldset>
                </div>
              </details>
              <p className="form-hint">
                Only selected context is shared with the agent’s provider.
                Sign-in and credentials stay with your installed agent.
              </p>
              <button disabled={busy}>
                {busy ? "Starting…" : "Start conversation"}
                <Icon name="arrow" size={15} />
              </button>
            </form>
          </div>
          <aside className="conversation-library">
            <div className="block-heading">
              <h2>Your conversations</h2>
              <span className="count">{s.conversations.length}</span>
            </div>
            {!s.conversations.length && (
              <div className="small-empty">
                <Icon name="chat" size={22} />
                <p>
                  Room for your next question.
                  <br />
                  Saved conversations will appear here.
                </p>
              </div>
            )}
            {s.conversations.map((c) => (
              <Link className="session-card" key={c.id} href={`/agent/${c.id}`}>
                <Icon name="chat" size={18} />
                <span>
                  <strong>{c.title}</strong>
                  <small>{c.provider}</small>
                </span>
                <Icon name="arrow" size={14} />
              </Link>
            ))}
            <section className="practice-explainer">
              <h2>Keep the work connected</h2>
              <p>
                Ask for help understanding a module, planning a roadmap, or
                choosing what to practise next. Proposed plans stay reviewable
                before you adopt them.
              </p>
              <Link className="inline-link" href="/projects">
                Choose a project
                <Icon name="arrow" size={14} />
              </Link>
            </section>
          </aside>
        </div>
      </>
    );
  if (!c) return <h1>Conversation unavailable</h1>;
  const turns = s.conversationTurns.filter((t) => t.conversation_id === c.id);
  const context = parse<{
    moduleIds: string[];
    sourceIds: string[];
    jobIds: string[];
  }>(c.context);
  return (
    <>
      <p>
        <Link href="/agent">Agent conversations</Link>
      </p>
      <h1>{c.title}</h1>
      <p>
        {c.provider} · native configuration {c.profile || "default"} · app
        operations through validated shared services. External MCP grants remain
        separate.
      </p>
      <details>
        <summary>Included context</summary>
        <p>
          {context.moduleIds
            .map((k) => s.modules.find((m) => m.id === k)?.name)
            .join(", ") || "No module files"}{" "}
          ·{" "}
          {context.sourceIds
            .map((k) => s.profileSources.find((x) => x.id === k)?.name)
            .join(", ") || "No profile sources"}{" "}
          ·{" "}
          {context.jobIds
            .map((k) => s.jobs.find((j) => j.id === k)?.title)
            .join(", ") || "No JDs"}
          . Goal/roadmap/task state is included for app control.
        </p>
      </details>
      {turns.map((t) => (
        <article className="panel" key={t.id}>
          <h2>Your request</h2>
          <p style={{ whiteSpace: "pre-wrap" }}>{t.message}</p>
          <p role="status">
            {t.status}
            {t.error ? ` · ${t.error}` : ""}
          </p>
          {t.response && <p style={{ whiteSpace: "pre-wrap" }}>{t.response}</p>}
          {t.status === "succeeded" &&
            parse<{ operation: string; reason: string }[]>(
              t.actions || "[]",
            ).map((a, i) => {
              const receipt = s.actionReceipts.find(
                (r) => r.turn_id === t.id && r.action_index === i,
              );
              return (
                <section key={i}>
                  <p>{a.reason}</p>
                  <details>
                    <summary>Inspect proposed action</summary>
                    <pre style={{ whiteSpace: "pre-wrap" }}>{a.operation}</pre>
                  </details>
                  {receipt ? (
                    <p>Actual action result: {receipt.result}</p>
                  ) : (
                    <button
                      disabled={busy}
                      onClick={() =>
                        void act({
                          op: "conversation.apply",
                          turnId: t.id,
                          index: i,
                        })
                      }
                    >
                      Apply this reviewed action
                    </button>
                  )}
                </section>
              );
            })}
          {["queued", "running"].includes(t.status) ? (
            <button
              className="secondary"
              onClick={() =>
                void act({ op: "conversation.cancel", turnId: t.id })
              }
            >
              Cancel agent turn
            </button>
          ) : (
            ["failed", "cancelled", "stale"].includes(t.status) && (
              <button
                className="secondary"
                disabled={busy}
                onClick={() =>
                  void act({ op: "conversation.retry", turnId: t.id })
                }
              >
                Retry with current context
              </button>
            )
          )}
        </article>
      ))}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          if (
            await act({
              op: "conversation.send",
              conversationId: c.id,
              key: crypto.randomUUID(),
              message,
              executeRequested: f.get("execute") === "on",
            })
          )
            setMessage("");
        }}
      >
        <label>
          Message
          <textarea
            value={message}
            required
            maxLength={12000}
            onChange={(e) => setMessage(e.target.value)}
          />
        </label>
        <label>
          <input type="checkbox" name="execute" defaultChecked />
          Carry out requested goal/task/scheduling actions. Generated plans and
          source/requirement changes remain reviewable.
        </label>
        <button
          disabled={
            busy || turns.some((t) => ["queued", "running"].includes(t.status))
          }
        >
          Send to {c.provider}
        </button>
      </form>
      <p>
        <Link href="/roadmaps">View roadmaps</Link> ·{" "}
        <Link href="/today">Today</Link> · <Link href="/jobs">Jobs</Link>
      </p>
      <button
        className="secondary"
        disabled={busy}
        onClick={() =>
          void act(
            { op: "conversation.remove", conversationId: c.id },
            "/agent",
          )
        }
      >
        Delete conversation and action records
      </button>
    </>
  );
}
