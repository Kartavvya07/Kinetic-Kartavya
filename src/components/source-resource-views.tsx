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
export function ResourceTools({ selectionId }: { selectionId?: string }) {
  const { s, act, busy } = useWorkspace();
  const [query, setQuery] = useState(""),
    [found, setFound] = useState<
      {
        resourceId: string;
        id: string;
        heading: string;
        locator: string;
        text: string;
        title: string;
      }[]
    >([]),
    [error, setError] = useState("");
  const selection = s.resourceSelections.find((r) => r.id === selectionId);
  if (selectionId && selection)
    return (
      <>
        <p>
          <Link href="/resources">All documents</Link>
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
  if (selectionId)
    return (
      <>
        <PageHeader
          title="Resource unavailable"
          description="This saved section may have been removed."
        />
        <Link href="/resources" className="button secondary">
          Return to documents
        </Link>
      </>
    );
  return (
    <>
      {
        <div className="resource-discovery">
          <form
            className="panel"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              await act({
                op: "resource.discover",
                outcome: value(f, "outcome"),
                prerequisites: value(f, "prerequisites")
                  .split(",")
                  .map((x) => x.trim())
                  .filter(Boolean),
                depth: value(f, "depth") as "basic",
              });
              setQuery(value(f, "outcome"));
            }}
          >
            <h2>Discover around the internet</h2>
            <p>
              Uses installed Codex with its configured provider and native live
              web search. Only this public learning query is sent. Retrieved
              sections still require suitability review.
            </p>
            <label>
              Exact learning outcome
              <input name="outcome" required maxLength={2000} />
            </label>
            <label>
              Known prerequisites (comma separated)
              <input name="prerequisites" />
            </label>
            <label>
              Requested depth
              <Select aria-label="Requested depth" name="depth">
                <option>basic</option>
                <option>applied</option>
                <option>advanced</option>
              </Select>
            </label>
            <button
              disabled={
                busy ||
                s.resourceDiscoveries.some((d) => d.status === "running")
              }
            >
              Discover and validate candidate resources
            </button>
          </form>
          {s.resourceDiscoveries.map((d) => (
            <section className="panel" key={d.id}>
              <h3>{d.outcome}</h3>
              <p role="status">
                {d.status} {d.error || ""}
              </p>
              {parse<
                {
                  url: string;
                  reason: string;
                  resourceId?: string;
                  status: string;
                }[]
              >(d.results).map((c) => (
                <p key={c.url}>
                  {c.reason} · {c.status} · {c.url}
                </p>
              ))}
              {d.status === "running" ? (
                <button
                  onClick={() =>
                    void act({ op: "resource.cancel", discoveryId: d.id })
                  }
                >
                  Cancel resource discovery
                </button>
              ) : (
                d.status === "failed" && (
                  <button
                    disabled={busy}
                    onClick={() =>
                      void act({
                        op: "resource.discover",
                        outcome: d.outcome,
                        prerequisites: parse(d.prerequisites),
                        depth: d.depth as "basic",
                      })
                    }
                  >
                    Retry resource discovery
                  </button>
                )
              )}
            </section>
          ))}
          <p>
            Fetch public material, retrieve relevant sections locally, then
            review suitability for your learning outcome.{" "}
            <Link href="/agent">
              Ask your configured agent to discover candidate sources
            </Link>
            ; candidates require retrieval and section review.
          </p>
          <form
            className="panel"
            onSubmit={async (e) => {
              e.preventDefault();
              await act({
                op: "resource.fetch",
                url: value(new FormData(e.currentTarget), "url"),
              });
            }}
          >
            <label>
              Public HTTPS resource URL
              <input name="url" type="url" required maxLength={2000} />
            </label>
            <button disabled={busy}>Retrieve and split into sections</button>
          </form>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setError("");
              try {
                const r = await fetch(
                  `/api/resource-search?q=${encodeURIComponent(query)}`,
                );
                if (!r.ok) throw new Error("Search failed. Retry.");
                setFound(await r.json());
              } catch (e) {
                setError(e instanceof Error ? e.message : "Search failed.");
              }
            }}
          >
            <label>
              Learning outcome / prerequisites
              <input
                required
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                maxLength={2000}
              />
            </label>
            <button>Retrieve matching sections</button>
          </form>
          {error && <p role="alert">{error}</p>}
          {query && !found.length && (
            <p>
              No matching sections retrieved yet. Add relevant public material
              or ask the agent for candidates. Similarity does not establish
              suitability.
            </p>
          )}
          {found.map((c) => (
            <section className="panel" key={c.id}>
              <h2>
                {c.title}: {c.heading}
              </h2>
              <a target="_blank" rel="noreferrer" href={c.locator}>
                Open exact locator
              </a>
              <details>
                <summary>Inspect section</summary>
                <p>{c.text}</p>
              </details>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  await act(
                    {
                      op: "resource.select",
                      resourceId: c.resourceId,
                      chunkId: c.id,
                      outcome: query,
                      relevance: value(f, "relevance"),
                      prerequisites: value(f, "prerequisites")
                        .split(",")
                        .map((x) => x.trim())
                        .filter(Boolean),
                    },
                    (r) => `/resources/${r.id}`,
                  );
                }}
              >
                <label>
                  Why is this section suitable for the outcome and requested
                  depth?
                  <textarea name="relevance" required maxLength={2000} />
                </label>
                <label>
                  Prerequisites (comma separated)
                  <input name="prerequisites" />
                </label>
                <button disabled={busy}>Save reviewed section</button>
              </form>
            </section>
          ))}
          <details>
            <summary>
              Manual paper passage or available video transcript/segment
            </summary>
            <p>
              Use a permitted excerpt and a precise URL fragment, page/section
              link or timestamp. Manual content is explicitly unchecked by
              retrieval.
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                await act({
                  op: "resource.manual",
                  url: value(f, "url"),
                  title: value(f, "title"),
                  locator: value(f, "locator"),
                  excerpt: value(f, "excerpt"),
                  format: value(f, "format") as "paper",
                  language: value(f, "language"),
                  cost: value(f, "cost"),
                  effort: value(f, "effort"),
                });
              }}
            >
              <label>
                Source identity URL
                <input type="url" name="url" required />
              </label>
              <label>
                Section title
                <input name="title" maxLength={300} required />
              </label>
              <label>
                Exact section/page/timestamp URL
                <input type="url" name="locator" required />
              </label>
              <label>
                Permitted excerpt or available transcript
                <textarea name="excerpt" maxLength={12000} required />
              </label>
              <label>
                Resource format
                <Select name="format" aria-label="Resource format">
                  {[
                    "article",
                    "documentation",
                    "paper",
                    "video transcript",
                    "other",
                  ].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </Select>
              </label>
              <label>
                Language
                <input name="language" defaultValue="unknown" required />
              </label>
              <label>
                Cost
                <input name="cost" defaultValue="unknown" required />
              </label>
              <label>
                Effort
                <input name="effort" defaultValue="unknown" required />
              </label>
              <button disabled={busy}>
                Add manual section for retrieval and review
              </button>
            </form>
          </details>
        </div>
      }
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
