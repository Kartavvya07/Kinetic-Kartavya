"use client";
import { Select } from "./select";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Icon,
  PageHeader,
  ActionForm,
  Tabs,
  Empty,
  useWorkspace,
  value,
  parse,
  stamp,
} from "./ui";
export function SetupPage() {
  const { s, act, busy } = useWorkspace();
  const [step, setStep] = useState(1);
  const [agent, setAgent] = useState<"none" | "codex" | "claude" | "opencode">(
    "none",
  );
  const [sourceKind, setSourceKind] = useState<
      "resume" | "github" | "gitlab" | "leetcode" | "linkedin" | "manual"
    >("resume"),
    [sourceName, setSourceName] = useState(""),
    [sourceText, setSourceText] = useState(""),
    [goalTitle, setGoalTitle] = useState(""),
    [goalOutcome, setGoalOutcome] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, [step]);
  const finish = (defaultAgent: typeof agent) =>
    act(
      {
        op: "setup",
        name: "Kynetic",
        defaultAgent,
        initialSource: sourceText.trim()
          ? {
              kind: sourceKind,
              name: sourceName.trim() || "Setup source",
              content: sourceText,
            }
          : undefined,
        initialGoal:
          goalTitle.trim() && goalOutcome.trim()
            ? { title: goalTitle, outcome: goalOutcome, depth: "applied" }
            : undefined,
      },
      "/projects",
    );
  return (
    <div className="setup-page">
      <div className="setup-steps" aria-label="Setup progress">
        <span
          className={step === 1 ? "selected" : ""}
          aria-current={step === 1 ? "step" : undefined}
        >
          1 <strong>Local data</strong>
        </span>
        <i aria-hidden="true" />
        <span
          className={step === 2 ? "selected" : ""}
          aria-current={step === 2 ? "step" : undefined}
        >
          2 <strong>Coding agent</strong>
        </span>
      </div>
      <PageHeader
        title="Set up Kynetic"
        description="A few details before you start learning from your projects."
      />
      <h2 ref={heading} tabIndex={-1}>
        {step === 1 ? "Your learning, on this device" : "Choose a coding agent"}
      </h2>
      {step === 1 ? (
        <ActionForm label="Continue" submit={async () => setStep(2)}>
          <p className="muted">
            Your projects and learning history are saved locally. Add your first
            project after setup.
          </p>
          <details className="panel data-location">
            <summary>
              Local data location <Icon name="arrow" />
            </summary>
            <p className="path">{s.dataDirectory}</p>
            <p>
              To use another data location, close Kynetic and set
              KYNETIC_DATA_DIR before launch.
            </p>
          </details>
        </ActionForm>
      ) : (
        <>
          <p className="muted">
            You can change this later in Settings. Credentials stay with your
            agent.
          </p>
          <ActionForm
            label="Finish setup"
            submit={() => finish(agent)}
            cancel="Back"
            onCancel={() => setStep(1)}
          >
            <div
              className="agent-choices"
              role="group"
              aria-label="Coding agent"
            >
              {[
                { id: "codex", name: "Codex" },
                { id: "claude", name: "Claude Code" },
                { id: "opencode", name: "OpenCode" },
                { id: "antigravity", name: "Antigravity" },
              ].map((provider) => {
                const found = s.agents.find((a) => a.provider === provider.id);
                return (
                  <div
                    className={
                      agent === provider.id
                        ? "agent-choice selected"
                        : "agent-choice"
                    }
                    key={provider.id}
                  >
                    <label>
                      <input
                        type="radio"
                        name="agent"
                        checked={agent === provider.id}
                        disabled={provider.id === "antigravity"}
                        onChange={() => setAgent(provider.id as typeof agent)}
                      />
                      <span>
                        <strong>{provider.name}</strong>
                        <small>
                          {found
                            ? `${found.version || "Version unverified"} · ${found.status.replaceAll("_", " ")}`
                            : "Connection not tested"}
                        </small>
                      </span>
                    </label>
                  </div>
                );
              })}
              <label className="check-row">
                <input
                  type="radio"
                  name="agent"
                  checked={agent === "none"}
                  onChange={() => setAgent("none")}
                />
                Continue without an agent
              </label>
            </div>
            <details>
              <summary>Optional goal and sources — skip or add later</summary>
              <p>
                Selected local folders are available in Projects after setup.
                Import resume text or permitted GitHub/GitLab/LeetCode/LinkedIn
                exports here; direct account synchronization is unavailable.
                Claims require review and start unverified.
              </p>
              <label>
                Initial goal title (optional)
                <input
                  value={goalTitle}
                  maxLength={150}
                  onChange={(e) => setGoalTitle(e.target.value)}
                />
              </label>
              <label>
                Initial goal outcome (optional)
                <textarea
                  value={goalOutcome}
                  maxLength={3000}
                  onChange={(e) => setGoalOutcome(e.target.value)}
                />
              </label>
              <label>
                Optional source type
                <Select
                  aria-label="Optional source type"
                  value={sourceKind}
                  onChange={(e) =>
                    setSourceKind(e.target.value as typeof sourceKind)
                  }
                >
                  {[
                    "resume",
                    "github",
                    "gitlab",
                    "leetcode",
                    "linkedin",
                    "manual",
                  ].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </Select>
              </label>
              <label>
                Optional source name
                <input
                  maxLength={150}
                  value={sourceName}
                  onChange={(e) => setSourceName(e.target.value)}
                />
              </label>
              <label>
                Optional source text
                <textarea
                  value={sourceText}
                  maxLength={60000}
                  onChange={(e) => setSourceText(e.target.value)}
                />
              </label>
            </details>
            <div className="row">
              <button
                type="button"
                className="secondary"
                disabled={busy}
                onClick={() => void act({ op: "agent.discover" })}
              >
                Detect installed agents
              </button>
              <button
                type="button"
                className="ghost"
                disabled={busy}
                onClick={() => void finish("none")}
              >
                Skip for now
              </button>
            </div>
          </ActionForm>
        </>
      )}
    </div>
  );
}
export function SettingsPage() {
  const { s, act, busy } = useWorkspace();
  const prefs = s.preferences
    ? parse<{ name: string; defaultAgent: string }>(s.preferences)
    : { name: "Kynetic", defaultAgent: "none" };
  const [tab, setTab] = useState("Agents"),
    [details, setDetails] = useState("");
  const active = s.runs.filter((r) => ["queued", "running"].includes(r.status));
  return (
    <>
      <PageHeader
        title="Settings"
        description="Agents, project access, and your local data."
      />
      <Tabs
        items={["Agents", "Project access", "Data & backups"]}
        active={tab}
        onChange={setTab}
      />
      {tab === "Agents" ? (
        <>
          <div className="section-title">
            <div>
              <h2>Coding agents</h2>
              <p className="muted">Use the tools you already have installed.</p>
            </div>
            <button
              className="secondary"
              disabled={busy}
              onClick={() => void act({ op: "agent.discover" })}
            >
              Detect agents
            </button>
          </div>
          <section className="panel agent-table">
            {[
              { id: "codex", label: "Codex" },
              { id: "claude", label: "Claude Code" },
              { id: "opencode", label: "OpenCode" },
              { id: "antigravity", label: "Antigravity" },
            ].map((provider) => {
              const state = s.agents.find((a) => a.provider === provider.id);
              return (
                <div className="agent-row-wrap" key={provider.id}>
                  <div className="agent-row">
                    <div className="object-icon">
                      <Icon name="terminal" size={24} />
                    </div>
                    <div>
                      <h3>{provider.label}</h3>
                      <small>
                        {state?.invocation
                          ? "Available for selected learning tasks; connection unverified"
                          : state?.detail || "Connection not tested"}
                      </small>
                    </div>
                    <span className="muted agent-status">
                      {state?.status.replaceAll("_", " ") || "Not checked"}
                    </span>
                    {prefs.defaultAgent === provider.id && (
                      <span className="badge">Default</span>
                    )}
                    <button
                      className="secondary"
                      onClick={() =>
                        setDetails(details === provider.id ? "" : provider.id)
                      }
                    >
                      {details === provider.id
                        ? "Hide details"
                        : "View connection"}
                    </button>
                  </div>
                  {details === provider.id && (
                    <div className="agent-detail">
                      <p>
                        {state?.detail ||
                          "Detect the installed executable and version first."}
                      </p>
                      <p>
                        Version: {state?.version || "Unknown"}. Authentication
                        and provider access are checked when you send a task or
                        start an Agent conversation.
                      </p>
                      <button
                        className="secondary"
                        disabled={busy}
                        onClick={() => void act({ op: "agent.discover" })}
                      >
                        Detect / retry discovery
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </section>
          <div className="two-columns">
            <section className="panel">
              <h2>Default agent</h2>
              <ActionForm
                label="Save default agent"
                submit={(f) =>
                  act({
                    op: "setup",
                    name: prefs.name,
                    defaultAgent: value(f, "agent") as
                      | "none"
                      | "codex"
                      | "claude"
                      | "opencode",
                  })
                }
              >
                <label className="sr-only" htmlFor="agent">
                  Default agent
                </label>
                <Select
                  id="agent"
                  name="agent"
                  defaultValue={prefs.defaultAgent}
                >
                  <option value="none">Choose for each task</option>
                  <option value="codex">Codex</option>
                  <option value="claude">Claude Code</option>
                  <option value="opencode">OpenCode (discovery only)</option>
                </Select>
              </ActionForm>
              <div className="review-feedback">
                <h3>When a task needs approval</h3>
                <p className="muted">
                  Native agent permission policies apply. Kynetic does not
                  bypass them. This MVP uses bounded restricted tasks; custom
                  provider profiles and extra MCP servers are not loaded.
                </p>
              </div>
            </section>
            <section className="panel">
              <h2>Active tasks</h2>
              {active.length ? (
                active.map((run) => (
                  <div className="activity" key={run.id}>
                    <Icon name="terminal" />
                    <div>
                      <strong>
                        {run.provider} · {run.kind}
                      </strong>
                      <p>{run.status}</p>
                    </div>
                    <button
                      className="secondary"
                      onClick={() =>
                        void act({ op: "run.cancel", runId: run.id })
                      }
                    >
                      Cancel
                    </button>
                  </div>
                ))
              ) : (
                <>
                  <p className="row">
                    <Icon name="terminal" />
                    <strong>No tasks running</strong>
                  </p>
                  <p className="muted">
                    Learning tasks will appear here while they run.
                  </p>
                </>
              )}
              {s.runs
                .filter((r) => !["running", "queued"].includes(r.status))
                .slice(0, 3)
                .map((run) => (
                  <p className="muted" key={run.id}>
                    {run.provider} · {run.kind} · {run.status}
                    {run.error ? ` · ${run.error}` : ""}
                  </p>
                ))}
            </section>
          </div>
          <section className="panel context-summary">
            <div>
              <h2>External agent access</h2>
              <p>Let an external coding agent read selected module context.</p>
              <small>Access is granted per module and can be revoked.</small>
            </div>
            <button onClick={() => setTab("Project access")}>
              Manage access
              <Icon name="arrow" />
            </button>
          </section>
        </>
      ) : tab === "Data & backups" ? (
        <section className="panel">
          <h2>Local data & backups</h2>
          <p className="path">{s.dataDirectory}</p>
          <p>
            Backups contain the database, selected source copies and saved
            learning history. Keep them outside Git and in a secure location.
          </p>
          <button
            disabled={busy}
            onClick={() => void act({ op: "backup.create" })}
          >
            Create consistent backup
          </button>
          <details>
            <summary>Restore a backup</summary>
            <p>Stop Kynetic and MCP clients first. From this checkout, run:</p>
            <pre>pnpm backup:restore /absolute/path/to/backup.sqlite</pre>
            <p>
              Restore validates the backup, respects known deletion intent and
              revokes restored grants. Set KYNETIC_DATA_DIR to this local data
              directory for maintenance.
            </p>
          </details>
          <details>
            <summary>Remove a project’s stored data</summary>
            <p>
              Use the project’s actions menu. Removing records deletes Kynetic’s
              copies and dependent history; it keeps the original folder.
              Existing external backups remain your responsibility.
            </p>
          </details>
        </section>
      ) : (
        <>
          <div className="section-title">
            <div>
              <h2>Project & MCP access</h2>
              <p className="muted">
                One module, explicit actions, and an expiry.
              </p>
            </div>
          </div>
          {s.modules.filter((m) => !m.archived).length ? (
            <section className="panel">
              <h3>Create a scoped grant</h3>
              <ActionForm
                label="Create scoped MCP grant"
                submit={(f) =>
                  act({
                    op: "grant.create",
                    moduleId: value(f, "module"),
                    permissions: f.getAll("permissions").map(String) as (
                      | "learning:read"
                      | "resources:read"
                      | "skills:read"
                      | "context:write"
                      | "evidence:write"
                    )[],
                    days: Number(value(f, "days")),
                  })
                }
              >
                <div className="two-columns">
                  <div className="field">
                    <label htmlFor="module">Module</label>
                    <Select id="module" name="module" required>
                      {s.modules
                        .filter((m) => !m.archived)
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                    </Select>
                  </div>
                  <div className="field">
                    <label htmlFor="days">Expires in days</label>
                    <input
                      id="days"
                      name="days"
                      type="number"
                      min={1}
                      max={30}
                      defaultValue={7}
                      required
                    />
                  </div>
                </div>
                <fieldset>
                  <legend>Allowed actions</legend>
                  {[
                    "learning:read",
                    "resources:read",
                    "skills:read",
                    "context:write",
                    "evidence:write",
                  ].map((permission) => (
                    <label key={permission}>
                      <input
                        type="checkbox"
                        name="permissions"
                        value={permission}
                        defaultChecked={permission === "learning:read"}
                      />
                      {permission}
                    </label>
                  ))}
                </fieldset>
              </ActionForm>
            </section>
          ) : (
            <Empty title="Add a module before granting access">
              <Link href="/projects" className="button">
                Open projects
                <Icon name="arrow" />
              </Link>
            </Empty>
          )}
          {s.grants.map((grant) => (
            <section className="panel" key={grant.id}>
              <div className="section-title">
                <h3>{s.modules.find((m) => m.id === grant.module_id)?.name}</h3>
                <button
                  className="secondary"
                  disabled={busy || !!grant.revoked}
                  onClick={() =>
                    void act({ op: "grant.revoke", grantId: grant.id })
                  }
                >
                  {grant.revoked ? "Revoked" : "Revoke grant"}
                </button>
              </div>
              <p>
                {grant.revoked
                  ? "Access revoked"
                  : `Expires ${stamp(grant.expires)}`}{" "}
                · {parse<string[]>(grant.permissions).join(", ")}
              </p>
              <pre>pnpm mcp --grant {grant.id}</pre>
              <small>
                Run from this app’s checkout with KYNETIC_DATA_DIR set to this
                app. Submitted reports remain pending review; they cannot award
                grades or adopt plans.
              </small>
            </section>
          ))}
          <section className="panel">
            <h2>External reports</h2>
            {s.submissions.length ? (
              s.submissions.map((sub) => (
                <div className="report" key={sub.id}>
                  <strong>
                    {sub.kind} · {sub.status}
                  </strong>
                  <p className="pre-wrap">
                    {parse<{ report?: string }>(sub.payload).report ||
                      "Report content removed."}
                  </p>
                  {sub.status === "pending" && (
                    <div className="row">
                      <button
                        onClick={() =>
                          void act({
                            op: "submission.review",
                            submissionId: sub.id,
                            decision: "reviewed",
                          })
                        }
                      >
                        Mark reviewed
                      </button>
                      <button
                        className="secondary"
                        onClick={() =>
                          void act({
                            op: "submission.review",
                            submissionId: sub.id,
                            decision: "rejected",
                          })
                        }
                      >
                        Reject
                      </button>
                    </div>
                  )}
                  <small>
                    Review acknowledges the report; it does not create assessed
                    evidence.
                  </small>
                </div>
              ))
            ) : (
              <p className="muted">No external reports.</p>
            )}
          </section>
        </>
      )}
    </>
  );
}
