"use client";
import { Select } from "./select";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Icon,
  PageHeader,
  Modal,
  ActionForm,
  Field,
  Tabs,
  Empty,
  useWorkspace,
  parse,
  value,
  moduleUrl,
  stamp,
  request,
} from "./ui";
import { ComparisonPanel } from "./source-resource-views";
import type { Requirement, TopicId } from "../modules/types";
export function JobsPage({ jobId }: { jobId?: string }) {
  const { s, act } = useWorkspace();
  const [add, setAdd] = useState(false),
    [tab, setTab] = useState("Requirements"),
    [review, setReview] = useState(false);
  const job =
      s.jobs.find((j) => j.id === jobId) || (!jobId ? s.jobs[0] : undefined),
    requirements = job ? parse<Requirement[]>(job.requirements) : [];
  return (
    <>
      <PageHeader
        title="Jobs"
        description="Turn a role’s requirements into focused preparation."
      >
        <button onClick={() => setAdd(true)}>
          <Icon name="plus" />
          Add job description
        </button>
      </PageHeader>
      <p className="form-hint career-discovery-note">
        <Icon name="info" size={14} />
        Job discovery is not connected yet. Add a job description to compare
        requirements with your learning.
      </p>
      <details className="career-context">
        <summary>Preferences & project comparison</summary>
        <p>
          Profile context:{" "}
          {s.claimedSkills.map((x) => x.name).join(", ") ||
            "No reviewed skill claims"}
          . Goals: {s.goals.map((g) => g.title).join("; ") || "No goals yet"}.
          Claims alone do not satisfy a requirement.
        </p>
        <details>
          <summary>Opportunity preferences</summary>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              await act({
                op: "job.preferences",
                location: value(f, "location"),
                remote: value(f, "remote") as "any",
                constraints: value(f, "constraints"),
              });
            }}
          >
            <label>
              Location preference
              <input
                name="location"
                maxLength={200}
                defaultValue={s.careerPreferences.location}
              />
            </label>
            <label>
              Work arrangement
              <Select
                name="remote"
                aria-label="Work arrangement"
                defaultValue={s.careerPreferences.remote}
              >
                {["any", "remote", "hybrid", "onsite"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </Select>
            </label>
            <label>
              Explicit opportunity constraints
              <textarea
                name="constraints"
                maxLength={2000}
                defaultValue={s.careerPreferences.constraints}
              />
            </label>
            <button>Save opportunity preferences</button>
          </form>
        </details>
        <ComparisonPanel jobId={job?.reviewed ? job.id : undefined} />
      </details>
      {s.jobs.length > 0 && (
        <div className="role-switcher">
          {s.jobs.map((j) => (
            <Link
              key={j.id}
              className={j.id === job?.id ? "selected" : ""}
              href={`/jobs/${j.id}`}
            >
              {j.title}
            </Link>
          ))}
        </div>
      )}
      {job ? (
        <>
          <div className="section-title">
            <div>
              <h2>{job.title}</h2>
              <p className="muted">
                {job.reviewed
                  ? `Requirements reviewed · Version ${job.revision}`
                  : "Requirements need your review"}
              </p>
            </div>
            <button className="text-button" onClick={() => setReview(true)}>
              <Icon name="edit" size={17} />
              Review requirements
            </button>
          </div>
          <Tabs
            items={["Requirements", "Preparation plan", "Job description"]}
            active={tab}
            onChange={setTab}
          />
          {!job.reviewed && (
            <div className="notice">
              Each JD line is a proposal. Review inclusion, priority and topic
              mappings before adopting a preparation plan.
              <button className="secondary" onClick={() => setReview(true)}>
                Review extracted requirements
              </button>
            </div>
          )}
          {tab === "Requirements" ? (
            <>
              <h2 className="section-heading">What the role asks for</h2>
              <p className="section-description">
                Evidence linked from your learning history.
              </p>
              <div className="panel table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Requirement</th>
                      <th>Priority</th>
                      <th>Your evidence</th>
                      <th>Next step</th>
                    </tr>
                  </thead>
                  <tbody>
                    {job.coverage.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <strong>{r.text}</strong>
                        </td>
                        <td>
                          <span className="badge">
                            {r.priority === "required"
                              ? "Required"
                              : "Preferred"}
                          </span>
                        </td>
                        <td>
                          <span className="row">
                            <Icon
                              name={
                                r.state === "partial: limited quiz evidence"
                                  ? "check"
                                  : "circle"
                              }
                            />
                            {r.state}
                          </span>
                          {r.skillEvidence.map((e) => (
                            <p key={e.sessionId}>
                              <Link href={`/${e.surface}/${e.sessionId}`}>
                                {e.scope}: {e.score}/100
                              </Link>{" "}
                              · limited scope; review against the requirement
                            </p>
                          ))}
                          <small>
                            {r.evidence.length
                              ? `${r.evidence.length} task results`
                              : "No eligible attempt yet"}
                          </small>
                        </td>
                        <td>
                          {r.evidence[0] ? (
                            <Link
                              href={`/assessments/${s.history.find((h) => h.id === r.evidence[0].attemptId)?.session_id}`}
                            >
                              Review evidence
                              <Icon name="arrow" size={18} />
                            </Link>
                          ) : (
                            <Link href="/projects">
                              Choose a module
                              <Icon name="arrow" size={18} />
                            </Link>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="two-columns">
                <section className="panel">
                  <h2>From the job description</h2>
                  <p className="quote">
                    “
                    {requirements
                      .filter((r) => r.included)
                      .slice(0, 2)
                      .map((r) => r.text)
                      .join(" ")}
                    ”
                  </p>
                  <small>Original source text · {job.title}</small>
                </section>
                <section className="panel">
                  <h2>Focus your preparation</h2>
                  {job.preparation ? (
                    <ol className="preparation-list">
                      {parse<{ tasks: { action: string }[] }>(job.preparation)
                        .tasks.slice(0, 3)
                        .map((t, i) => (
                          <li key={i}>{t.action}</li>
                        ))}
                    </ol>
                  ) : (
                    <p>
                      Review the requirements and choose your preparation
                      timeline. Unmapped items need other evidence.
                    </p>
                  )}
                  <button onClick={() => setTab("Preparation plan")}>
                    Review preparation plan
                    <Icon name="arrow" />
                  </button>
                </section>
              </div>
            </>
          ) : tab === "Job description" ? (
            <section className="panel">
              <h2>Original job description</h2>
              <p className="pre-wrap">{job.description}</p>
              <details>
                <summary>Source spans</summary>
                {requirements.map((r) => (
                  <p key={r.id}>
                    <code>
                      {r.start}–{r.end}
                    </code>{" "}
                    · {r.text}
                  </p>
                ))}
              </details>
            </section>
          ) : (
            <div className="content-with-aside">
              <div>
                <h2 className="section-heading">Focused preparation</h2>
                <p>
                  Review relevant topics, practise a check, then explain the
                  tradeoffs in a real module. Quizzes cannot establish
                  employment duration or credentials.
                </p>
                <section className="panel">
                  <ActionForm
                    label="Adopt this preparation plan"
                    submit={(f) =>
                      act({
                        op: "job.prepare",
                        jobId: job.id,
                        revision: job.revision,
                        days: Number(value(f, "days")),
                      })
                    }
                  >
                    <div className="field">
                      <label htmlFor="days">Available days</label>
                      <input
                        id="days"
                        name="days"
                        type="number"
                        defaultValue={14}
                        min={1}
                        max={365}
                        required
                      />
                    </div>
                    <ol className="preparation-list">
                      {requirements
                        .filter((r) => r.included)
                        .map((r) => (
                          <li key={r.id}>
                            {r.topic
                              ? `Review ${s.topics.find((t) => t.id === r.topic)?.title}, take a module check, and practise explaining a decision.`
                              : `Clarify “${r.text}” with your actual experience or other evidence.`}
                          </li>
                        ))}
                    </ol>
                    <p className="muted">
                      Timeline is saved with the plan. Tasks are not
                      automatically scheduled.
                    </p>
                  </ActionForm>
                </section>
                <details>
                  <summary>
                    Saved plan and requirement versions (
                    {s.careerVersions.filter((v) => v.job_id === job.id).length}
                    )
                  </summary>
                  {s.careerVersions
                    .filter((v) => v.job_id === job.id)
                    .map((v) => (
                      <details key={v.id}>
                        <summary>
                          {v.kind} · Version {v.revision} · {stamp(v.created)}
                        </summary>
                        <pre>{JSON.stringify(parse(v.payload), null, 2)}</pre>
                      </details>
                    ))}
                </details>
              </div>
              <section className="panel">
                <h2>Practise explaining your work</h2>
                <p>
                  Use reviewed requirements and an actual project module. No
                  personal achievements are invented.
                </p>
                {job.preparation ? (
                  <ActionForm
                    label="Start text interview"
                    submit={(f) =>
                      act(
                        {
                          op: "interview.start",
                          jobId: job.id,
                          moduleId: value(f, "module") || null,
                          mode: value(f, "mode") as "practice" | "coached",
                        },
                        (r) => `/interviews/${r.id}`,
                      )
                    }
                  >
                    <div className="field">
                      <label htmlFor="module">Project example (optional)</label>
                      <Select id="module" name="module">
                        <option value="">No selected module</option>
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
                      <label htmlFor="mode">Practice mode</label>
                      <Select id="mode" name="mode">
                        <option value="practice">Without coaching</option>
                        <option value="coached">Coached practice</option>
                      </Select>
                    </div>
                  </ActionForm>
                ) : (
                  <p className="muted">Adopt a preparation plan to start.</p>
                )}
              </section>
            </div>
          )}
        </>
      ) : (
        <Empty title="Prepare for a role" icon="briefcase">
          <p>
            Paste a job description, review its actual requirements, then
            compare them with your learning history.
          </p>
          <button onClick={() => setAdd(true)}>
            <Icon name="plus" />
            Add job description
          </button>
        </Empty>
      )}
      {add && (
        <Modal title="Add job description" wide onClose={() => setAdd(false)}>
          <ActionForm
            label="Extract lines for review"
            onCancel={() => setAdd(false)}
            submit={async (f) => {
              if (
                await act(
                  {
                    op: "job.add",
                    title: value(f, "title"),
                    description: value(f, "description"),
                  },
                  (r) => `/jobs/${r.id}`,
                )
              )
                setAdd(false);
            }}
          >
            <Field name="title" label="Role / company" max={150} />
            <Field
              name="description"
              label="Job description (up to 40 non-empty lines)"
              multiline
              max={20000}
            />
            <small>
              Original text spans are retained. Exclude headings and review
              mappings yourself.
            </small>
          </ActionForm>
        </Modal>
      )}
      {review && job && (
        <Modal
          title="Review requirements"
          wide
          onClose={() => setReview(false)}
        >
          <p>
            Keep actual requirements, exclude unrelated lines, and map only
            relevant topics.
          </p>
          <ActionForm
            label="Adopt reviewed requirement set"
            onCancel={() => setReview(false)}
            submit={async (f) => {
              if (
                await act({
                  op: "job.review",
                  jobId: job.id,
                  revision: job.revision,
                  requirements: requirements.map((r) => ({
                    id: r.id,
                    skill: value(f, `skill-${r.id}`) || null,
                    topic: (value(f, `topic-${r.id}`) ||
                      null) as TopicId | null,
                    priority: value(f, `priority-${r.id}`) as
                      | "required"
                      | "preferred",
                    included: f.has(`include-${r.id}`),
                  })),
                })
              )
                setReview(false);
            }}
          >
            {requirements.map((r) => (
              <fieldset className="requirement-field" key={r.id}>
                <legend>{r.text}</legend>
                <small>
                  Exact source characters {r.start}–{r.end}
                </small>
                <label className="inline-check">
                  <input
                    type="checkbox"
                    name={`include-${r.id}`}
                    defaultChecked={r.included}
                  />
                  Include requirement
                </label>
                <label>
                  Skill mapping (optional, any skill)
                  <input
                    name={`skill-${r.id}`}
                    defaultValue={r.skill || ""}
                    maxLength={80}
                    placeholder="python"
                  />
                </label>
                <div className="two-columns">
                  <div className="field">
                    <label htmlFor={`topic-${r.id}`}>Topic mapping</label>
                    <Select
                      id={`topic-${r.id}`}
                      name={`topic-${r.id}`}
                      defaultValue={r.topic || ""}
                    >
                      <option value="">Unmapped / needs other evidence</option>
                      {s.topics.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="field">
                    <label htmlFor={`priority-${r.id}`}>Priority</label>
                    <Select
                      id={`priority-${r.id}`}
                      name={`priority-${r.id}`}
                      defaultValue={r.priority}
                    >
                      <option value="required">Required</option>
                      <option value="preferred">Preferred</option>
                    </Select>
                  </div>
                </div>
              </fieldset>
            ))}
          </ActionForm>
        </Modal>
      )}
    </>
  );
}
export function InterviewsPage() {
  const { s } = useWorkspace();
  return (
    <>
      <PageHeader
        title="Interview practice"
        description="Explain the decisions behind your project."
      >
        <Link className="button" href="/jobs">
          Choose a role
          <Icon name="arrow" />
        </Link>
      </PageHeader>
      {s.interviews.length ? (
        <section className="panel activity-list">
          {s.interviews.map((i) => (
            <Link className="activity" key={i.id} href={`/interviews/${i.id}`}>
              <Icon name="interview" size={27} />
              <div>
                <strong>{s.jobs.find((j) => j.id === i.job_id)?.title}</strong>
                <p>
                  {i.mode} · {stamp(i.created)} ·{" "}
                  {i.answers ? "Review practice" : "Continue answering"}
                </p>
              </div>
              <Icon name="arrow" />
            </Link>
          ))}
        </section>
      ) : (
        <Empty title="Explain what you’ve built">
          <p>
            Review a job description and adopt a preparation plan to start
            grounded text practice.
          </p>
          <Link href="/jobs" className="button">
            Review a role
            <Icon name="arrow" />
          </Link>
        </Empty>
      )}
    </>
  );
}
export function InterviewPage({ interviewId }: { interviewId: string }) {
  const { s, act } = useWorkspace();
  const interview = s.interviews.find((i) => i.id === interviewId)!,
    job = s.jobs.find((j) => j.id === interview.job_id),
    module = s.modules.find((m) => m.id === interview.module_id),
    snapshot = s.snapshots.find((sn) => sn.id === interview.snapshot_id),
    qs = parse<string[]>(interview.questions),
    saved = interview.answers
      ? parse<{ values: string[]; assistance: string }>(interview.answers)
      : null,
    draft = s.interviewDrafts.find((d) => d.interview_id === interview.id),
    initial = draft
      ? parse<{ answers: string[]; assistance: string; index: number }>(
          draft.payload,
        )
      : null;
  const [index, setIndex] = useState(initial?.index || 0),
    [answers, setAnswers] = useState<string[]>(
      saved?.values || initial?.answers || qs.map(() => ""),
    ),
    [assistance, setAssistance] = useState(
      saved?.assistance || initial?.assistance || "unknown",
    ),
    [status, setStatus] = useState(draft ? "Draft saved" : ""),
    [hint, setHint] = useState(false);
  const changed = useRef(false),
    lastPayload = useRef("");
  async function save() {
    const payload = JSON.stringify({ answers, assistance, index });
    if (payload === lastPayload.current || saved) return true;
    setStatus("Saving draft…");
    try {
      await request({
        op: "interview.draft",
        interviewId: interview.id,
        answers,
        assistance: assistance as "none" | "notes" | "ai" | "unknown",
        index,
      });
      lastPayload.current = payload;
      setStatus("Draft saved");
      return true;
    } catch (e) {
      setStatus(
        e instanceof Error
          ? e.message
          : "Draft could not be saved. Retry before leaving.",
      );
      return false;
    }
  }
  useEffect(() => {
    if (!changed.current || saved) return;
    const timer = setTimeout(() => void save(), 700);
    return () => clearTimeout(timer);
  }, [answers, assistance, index]);
  async function exit() {
    if (await save()) location.href = "/interviews";
  }
  return (
    <>
      <PageHeader
        title="Interview practice"
        description="Explain the decisions behind your project."
      >
        <button className="secondary" onClick={() => void exit()}>
          Save & exit
        </button>
      </PageHeader>
      <div className="panel meta-strip">
        <span>
          <Icon name="user" />
          {job?.title}
        </span>
        <span>
          <Icon name="briefcase" />
          {qs[index].split(":")[0]}
        </span>
        <span>
          <Icon name="interview" />
          Question {index + 1} of {qs.length}
        </span>
        <span>
          <Icon name="circle" />
          {interview.mode === "coached" ? "Coached practice" : "Practice mode"}
        </span>
      </div>
      {saved && (
        <div className="notice">
          Saved · Ungraded practice. Review criteria and follow up with actual
          evidence.
        </div>
      )}
      <div className="content-with-aside interview-layout">
        <div>
          <h2 className="interview-question">{qs[index]}</h2>
          <p className="muted">
            State assumptions, describe your contribution, and explain a
            tradeoff. Use “No example yet” when you do not have one.
          </p>
          <section className="panel interview-answer">
            <label htmlFor="interview-answer">Your answer</label>
            {saved ? (
              <p className="pre-wrap">
                {answers[index] || "No answer recorded."}
              </p>
            ) : (
              <textarea
                id="interview-answer"
                value={answers[index]}
                rows={10}
                maxLength={8000}
                onChange={(e) => {
                  changed.current = true;
                  setAnswers(
                    answers.map((a, i) => (i === index ? e.target.value : a)),
                  );
                }}
              />
            )}
            <div className="row between">
              <small role="status">
                {saved
                  ? `Assistance: ${saved.assistance}`
                  : status || "Your draft stays local"}
              </small>
              <div className="row">
                {index > 0 && (
                  <button
                    className="secondary"
                    onClick={() => {
                      changed.current = true;
                      setIndex(index - 1);
                      setHint(false);
                    }}
                  >
                    <Icon name="back" />
                    Previous
                  </button>
                )}
                {index < qs.length - 1 ? (
                  <>
                    <button
                      className="secondary"
                      onClick={() => {
                        changed.current = true;
                        setIndex(index + 1);
                        setHint(false);
                      }}
                    >
                      Skip for now
                    </button>
                    <button
                      onClick={() => {
                        changed.current = true;
                        setIndex(index + 1);
                        setHint(false);
                      }}
                    >
                      Next question
                      <Icon name="arrow" />
                    </button>
                  </>
                ) : (
                  !saved && (
                    <button
                      disabled={answers.some((a) => !a.trim())}
                      onClick={() =>
                        void act({
                          op: "interview.submit",
                          interviewId: interview.id,
                          answers,
                          assistance: assistance as
                            | "none"
                            | "notes"
                            | "ai"
                            | "unknown",
                        })
                      }
                    >
                      Save interview and review prompts
                      <Icon name="arrow" />
                    </button>
                  )
                )}
              </div>
            </div>
          </section>
          {!saved && (
            <div className="field">
              <label htmlFor="assistance">
                Assistance used (self-declared)
              </label>
              <Select
                id="assistance"
                value={assistance}
                onChange={(e) => {
                  changed.current = true;
                  setAssistance(e.target.value);
                }}
              >
                <option value="unknown">Unknown / not declared</option>
                <option value="none">No help</option>
                <option value="notes">Notes or documentation</option>
                <option value="ai">AI or other coaching</option>
              </Select>
            </div>
          )}
          <details className="panel feedback-criteria" open={!!saved}>
            <summary>
              {saved ? "Review and follow up" : "What feedback covers"}
            </summary>
            <ul>
              {saved
                ? parse<{ criteria: string[] }>(
                    interview.feedback!,
                  ).criteria.map((c) => <li key={c}>{c}</li>)
                : [
                    "Technical reasoning",
                    "Grounded project evidence",
                    "Answer clarity",
                    "Uncertainty and follow-up checks",
                  ].map((c) => <li key={c}>{c}</li>)}
            </ul>
            <p className="muted">
              These are review prompts. No automatic conceptual grade is
              awarded.
            </p>
            {saved && (
              <Link href={`/jobs/${interview.job_id}`}>
                Return to requirement gaps and preparation
                <Icon name="arrow" />
              </Link>
            )}
          </details>
        </div>
        <div>
          {module && (
            <section className="panel">
              <h2>Your project context</h2>
              <p>
                {s.projects.find((p) => p.id === module.project_id)?.name}
                <span className="slash">/</span>
                {module.name}
              </p>
              <div className="file-links">
                {snapshot?.files.slice(0, 2).map((f) => (
                  <Link
                    className="file-link"
                    key={f.path}
                    href={moduleUrl(module)}
                  >
                    <Icon name="file" />
                    <code>{f.path}</code>
                  </Link>
                ))}
              </div>
              <Link href={moduleUrl(module)}>
                Review selected context
                <Icon name="arrow" />
              </Link>
            </section>
          )}
          {!saved && (
            <section className="panel">
              <h2>Need a nudge?</h2>
              {interview.mode === "coached" ? (
                <>
                  <p>
                    A hint is recorded as assistance with this practice attempt.
                  </p>
                  {hint ? (
                    <p className="notice">
                      Describe the context, your action, a tradeoff, a failure
                      case, and what you would validate. Separate your
                      contribution from agent assistance.
                    </p>
                  ) : (
                    <button
                      className="secondary full-width"
                      onClick={() => {
                        setHint(true);
                        setAssistance("ai");
                        changed.current = true;
                      }}
                    >
                      Show a hint
                    </button>
                  )}
                </>
              ) : (
                <p className="muted">
                  Coaching is off for this session. You can start a coached
                  practice from the preparation plan.
                </p>
              )}
            </section>
          )}
        </div>
      </div>
      <p className="footnote align-right">
        This is practice, not a credential.
      </p>
    </>
  );
}
