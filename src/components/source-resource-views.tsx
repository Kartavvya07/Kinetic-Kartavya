"use client";
import { Select } from "./select";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useWorkspace, parse, value, PageHeader } from "./ui";
import type { SourceVersion } from "../modules/sources";
import type { SourceClaim } from "../modules/expansion-contracts";
export function SourcesPage({ sourceId }: { sourceId?: string }) {
  const { s, act, busy } = useWorkspace();
  const source = s.profileSources.find((x) => x.id === sourceId);
  const metadata = s.documents.find((d) => d.source_id === sourceId);
  const [doc, setDoc] = useState<SourceVersion | null>(null),
    [error, setError] = useState(""),
    [claims, setClaims] = useState<SourceClaim[]>([]);
  useEffect(() => {
    if (!sourceId) return;
    let cancelled = false;
    void fetch(`/api/source?id=${sourceId}`)
      .then(async (r) => {
        if (!r.ok) throw new Error("Source unavailable. Reload and retry.");
        return r.json() as Promise<SourceVersion>;
      })
      .then((d) => {
        if (!cancelled) {
          setDoc(d);
          setClaims(parse(d.claims));
        }
      })
      .catch((e) => setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [sourceId, source?.revision]);
  if (sourceId)
    return (
      <>
        <p>
          <Link href="/resources">All documents</Link>
        </p>
        <h1>{source?.name || "Document unavailable"}</h1>
        {error && <p role="alert">{error}</p>}
        {source && doc && (
          <>
            <p>
              {metadata?.filename || source.kind} · version {source.version} ·{" "}
              {metadata?.status || "queued"}
            </p>
            {metadata && (
              <form
                className="document-settings"
                key={source.revision}
                onSubmit={async (e) => {
                  e.preventDefault();
                  const data = new FormData(e.currentTarget);
                  await act({
                    op: "document.update",
                    sourceId: source.id,
                    revision: source.revision,
                    category: String(data.get("category")) as "resume",
                    included: data.get("included") === "on",
                  });
                }}
              >
                <label>
                  Document type
                  <Select
                    aria-label="Document type"
                    name="category"
                    defaultValue={metadata.category}
                  >
                    <option value="resume">Resume</option>
                    <option value="job_description">Job description</option>
                    <option value="learning">Learning material</option>
                    <option value="other">Other</option>
                  </Select>
                </label>
                <label>
                  <input
                    type="checkbox"
                    name="included"
                    defaultChecked={!!source.included}
                  />
                  Use relevant passages as context across Kynetic
                </label>
                <button disabled={busy}>Save document settings</button>
              </form>
            )}
            {metadata?.status === "failed" && (
              <div role="alert">
                <p>{metadata.error}</p>
                <button
                  disabled={busy}
                  onClick={() =>
                    void act({
                      op: "document.retry",
                      sourceId: source.id,
                      revision: source.revision,
                    })
                  }
                >
                  Retry indexing
                </button>
              </div>
            )}
            <details>
              <summary>Read document text</summary>
              <pre style={{ whiteSpace: "pre-wrap" }}>{doc.content}</pre>
            </details>
            <details className="document-claims">
              <summary>Review skill claims</summary>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await act({
                    op: "source.review",
                    sourceId: source.id,
                    revision: source.revision,
                    included:
                      new FormData(e.currentTarget).get("include") === "on",
                    claims,
                  });
                }}
              >
                <label>
                  <input
                    type="checkbox"
                    name="include"
                    defaultChecked={!!source.included}
                  />
                  Include this document and reviewed claims
                </label>
                <p>
                  Literal mentions are proposals. Review claims and disputes; no
                  import awards a score.
                </p>
                {claims.map((c, i) => (
                  <fieldset key={i}>
                    <legend>Claim {i + 1}</legend>
                    <label>
                      Skill
                      <input
                        value={c.skill}
                        maxLength={80}
                        required
                        onChange={(e) =>
                          setClaims(
                            claims.map((x, j) =>
                              i === j ? { ...x, skill: e.target.value } : x,
                            ),
                          )
                        }
                      />
                    </label>
                    <blockquote>{doc.content.slice(c.start, c.end)}</blockquote>
                    <label>
                      Start character
                      <input
                        type="number"
                        min={0}
                        value={c.start}
                        onChange={(e) =>
                          setClaims(
                            claims.map((x, j) =>
                              i === j
                                ? { ...x, start: Number(e.target.value) }
                                : x,
                            ),
                          )
                        }
                      />
                    </label>
                    <label>
                      End character
                      <input
                        type="number"
                        min={1}
                        max={doc.content.length}
                        value={c.end}
                        onChange={(e) =>
                          setClaims(
                            claims.map((x, j) =>
                              i === j
                                ? { ...x, end: Number(e.target.value) }
                                : x,
                            ),
                          )
                        }
                      />
                    </label>
                    <label>
                      Interpretation
                      <Select
                        aria-label="Interpretation"
                        value={c.stance}
                        onChange={(e) =>
                          setClaims(
                            claims.map((x, j) =>
                              i === j
                                ? { ...x, stance: e.target.value as "claimed" }
                                : x,
                            ),
                          )
                        }
                      >
                        <option value="excluded">
                          Excluded / awaiting review
                        </option>
                        <option value="claimed">
                          Claimed skill (unverified)
                        </option>
                        <option value="disputed">Disputed / correction</option>
                      </Select>
                    </label>
                    <label>
                      Correction note
                      <input
                        value={c.note}
                        onChange={(e) =>
                          setClaims(
                            claims.map((x, j) =>
                              i === j ? { ...x, note: e.target.value } : x,
                            ),
                          )
                        }
                      />
                    </label>
                  </fieldset>
                ))}
                <button
                  type="button"
                  className="secondary"
                  onClick={() =>
                    setClaims([
                      ...claims,
                      {
                        skill: "",
                        start: 0,
                        end: doc.content.length,
                        stance: "claimed",
                        note: "",
                      },
                    ])
                  }
                >
                  Add a claim with a source span
                </button>
                <button disabled={busy}>Save source review</button>
              </form>
            </details>
            <details className="document-claims">
              <summary>Replace document text</summary>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await act({
                    op: "source.import",
                    sourceId: source.id,
                    revision: source.revision,
                    kind: source.kind as "resume",
                    name: source.name,
                    identity: source.identity,
                    content: value(new FormData(e.currentTarget), "content"),
                  });
                }}
              >
                <label>
                  Replacement text
                  <textarea name="content" required maxLength={60000} />
                </label>
                <button disabled={busy}>Import new version for review</button>
              </form>
            </details>
            <button
              className="secondary"
              disabled={busy}
              onClick={() =>
                void act(
                  { op: "source.remove", sourceId: source.id },
                  "/resources",
                )
              }
            >
              Remove document and dependent private context
            </button>
          </>
        )}
      </>
    );
  return <Link href="/resources">Open Documents</Link>;
}
export function ResourceSection({ selectionId }: { selectionId: string }) {
  const { s, act, busy } = useWorkspace();
  const selection = s.resourceSelections.find((r) => r.id === selectionId);
  if (selectionId && selection)
    return (
      <>
        <p>
          <Link href="/roadmaps">All goals</Link>
        </p>
        <h1>{selection.title}</h1>
        <p>{selection.outcome}</p>
        <p>{selection.relevance}</p>
        <a href={selection.chunk.locator} target="_blank" rel="noreferrer">
          Open exact section: {selection.chunk.heading}
        </a>
        <blockquote>{selection.chunk.text}</blockquote>
        <p>Provenance: {selection.provenance}</p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            await act({
              op: "resource.annotate",
              selectionId: selection.id,
              note: value(f, "note"),
              read: f.get("read") === "on",
            });
          }}
        >
          <label>
            Notes
            <textarea name="note" defaultValue={selection.note} />
          </label>
          <label>
            <input
              type="checkbox"
              name="read"
              defaultChecked={!!selection.is_read}
            />
            Read (records effort only)
          </label>
          <button disabled={busy}>Save resource notes</button>
        </form>
      </>
    );
  return (
    <>
      <PageHeader
        title="Resource unavailable"
        description="This saved section may have been removed."
      />
      <Link href="/roadmaps" className="button secondary">
        Return to goals
      </Link>
    </>
  );
}

export function ComparisonPanel({ jobId }: { jobId?: string }) {
  const { s, busy } = useWorkspace();
  const [result, setResult] = useState<Awaited<
      ReturnType<typeof import("../modules/comparison").compare>
    > | null>(null),
    [error, setError] = useState("");
  return (
    <section className="panel">
      <h2>Compare project context with a JD or goal</h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          setError("");
          try {
            const { request } = await import("./ui");
            setResult(
              await request({
                op: "project.compare",
                projectId: value(f, "project"),
                jobId: jobId || null,
                goalId: jobId ? null : value(f, "goal"),
              }),
            );
          } catch (e) {
            setError(e instanceof Error ? e.message : "Comparison failed.");
          }
        }}
      >
        <label>
          Selected project
          <Select aria-label="Selected project" name="project" required>
            <option value="">Choose a project</option>
            {s.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </label>
        {!jobId && (
          <label>
            Explicit goal outcome
            <Select aria-label="Explicit goal outcome" name="goal" required>
              <option value="">Choose a goal</option>
              {s.goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </Select>
          </label>
        )}
        <button disabled={busy}>Compare selected project</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {result?.criteria.map((c) => (
        <section key={c.criterion.id}>
          <h3>{c.criterion.text}</h3>
          <p>{c.conclusion}</p>
          <h4>Artifact observations</h4>
          {c.artifacts.map((a) => (
            <div key={a.moduleId}>
              <p>
                {a.module}: {a.purpose} ·{" "}
                {a.fresh ? "current selected snapshot" : "stale / inaccessible"}
              </p>
              <ul>
                {a.files.map((f) => (
                  <li key={f.path}>
                    {f.path} · snapshot {f.snapshotId} · hash{" "}
                    {f.hash.slice(0, 12)}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <h4>Learner demonstrations</h4>
          {c.understanding.length ? (
            c.understanding.map((a) => (
              <p key={a.attemptId}>
                Attempt {a.attemptId} · {a.assistance} ·{" "}
                {a.criteria
                  .map((r) => `${r.criterion}: ${r.outcome}`)
                  .join("; ")}
              </p>
            ))
          ) : (
            <p>Unknown — no matching eligible demonstration.</p>
          )}
        </section>
      ))}
    </section>
  );
}
