"use client";
import { Select } from "./select";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  useWorkspace,
  parse,
  value,
  PageHeader,
  Tabs,
  Empty,
  Icon,
  stamp,
} from "./ui";
import type { SourceVersion } from "../modules/sources";
import type { SourceClaim } from "../modules/expansion-contracts";
export function SourcesPage({ sourceId }: { sourceId?: string }) {
  const { s, act, busy } = useWorkspace();
  const source = s.profileSources.find((x) => x.id === sourceId);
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
          <Link href="/profile">Sources</Link>
        </p>
        <h1>{source?.name || "Source unavailable"}</h1>
        {error && <p role="alert">{error}</p>}
        {source && doc && (
          <>
            <p>
              {source.kind} · import version {source.version} · manual/imported
              text
            </p>
            <details>
              <summary>Inspect imported source and locators</summary>
              <pre style={{ whiteSpace: "pre-wrap" }}>{doc.content}</pre>
            </details>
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
                Include reviewed claims in the skill profile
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
                            i === j ? { ...x, end: Number(e.target.value) } : x,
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
            <h2>Refresh this source</h2>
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
            <button
              className="secondary"
              disabled={busy}
              onClick={() =>
                void act(
                  { op: "source.remove", sourceId: source.id },
                  "/profile",
                )
              }
            >
              Remove source and dependent private context
            </button>
          </>
        )}
      </>
    );
  return (
    <>
      <PageHeader
        title="Profile sources"
        description="Bring your experience into focus. Review the claims you want to learn from."
      >
        <Link className="button secondary" href="/projects">
          <Icon name="project" size={15} />
          Project sources
        </Link>
        <Link className="button secondary" href="/skills">
          View skills
          <Icon name="arrow" size={15} />
        </Link>
      </PageHeader>
      <div className="sources-workbench">
        <div>
          <section className="panel">
            <h2>Add information</h2>
            <p>
              Direct account synchronization is unavailable. Paste permitted
              text/exports from GitHub, GitLab, LeetCode or LinkedIn, or resume
              text. A URL alone does not import information. Local repositories
              use Projects and selected module files.
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                await act(
                  {
                    op: "source.import",
                    kind: value(f, "kind") as "resume",
                    name: value(f, "name"),
                    identity: value(f, "identity"),
                    content: value(f, "content"),
                  },
                  (r) => `/profile/${r.id}`,
                );
              }}
            >
              <label>
                Source type
                <Select aria-label="Source type" name="kind">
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
                Source name
                <input name="name" required maxLength={150} />
              </label>
              <label>
                Source URL or identity (optional)
                <input name="identity" maxLength={2000} />
              </label>
              <label>
                Text or exported information
                <textarea name="content" required maxLength={60000} />
              </label>
              <button disabled={busy}>Import for review</button>
            </form>
          </section>
        </div>
        <div className="source-library">
          <div className="block-heading">
            <h2>Imported sources</h2>
            <span className="count">{s.profileSources.length}</span>
          </div>
          {s.profileSources.map((src) => (
            <section key={src.id} className="panel source-card">
              <h2>
                <Link href={`/profile/${src.id}`}>{src.name}</Link>
              </h2>
              <p>
                {src.kind} · version {src.version} ·{" "}
                {src.included ? "included" : "excluded"} ·{" "}
                {src.claims.filter((c) => c.stance !== "excluded").length}{" "}
                reviewed claims
              </p>
            </section>
          ))}
          {!s.profileSources.length && (
            <Empty title="Your experience has a place here" icon="profile">
              <p>
                Add resume text or permitted profile exports to review your
                skill claims. Sources are optional; you can start learning from
                a project right away.
              </p>
              <Link href="/projects" className="button secondary">
                Open projects
              </Link>
            </Empty>
          )}
        </div>
      </div>
    </>
  );
}
export function ResourcesPage({ selectionId }: { selectionId?: string }) {
  const { s, act, busy } = useWorkspace();
  const [tab, setTab] = useState("All documents");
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
          <Link href="/resources">Learning resources</Link>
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
          Return to resources
        </Link>
      </>
    );
  return (
    <>
      <PageHeader
        title="Documents"
        description="Imported documents and saved learning material available as context across Kynetic."
      >
        <button onClick={() => setTab("Find & review")}>
          <Icon name="plus" size={15} />
          Find a resource
        </button>
      </PageHeader>
      <Tabs
        items={[
          "All documents",
          "Saved sections",
          "Find & review",
          "Retrieved sources",
        ]}
        active={tab}
        onChange={setTab}
      />
      {tab === "All documents" && (
        <>
          <div className="documents-intro">
            <p>
              Choose documents in Agent to share their excerpts. Imported claims
              stay unverified until assessed.
            </p>
            <Link href="/profile" className="button secondary">
              <Icon name="plus" size={15} />
              Import a document
            </Link>
          </div>
          {s.profileSources.length + s.learningResources.length === 0 ? (
            <Empty title="Your documents, in one place" icon="file">
              <p>
                Import a resume or other source text, or save a learning
                document. Review sources before including them as agent context.
              </p>
              <Link href="/profile" className="button secondary">
                Import your first document
              </Link>
            </Empty>
          ) : (
            <div className="document-library">
              {s.profileSources.map((doc) => (
                <Link
                  key={doc.id}
                  href={`/profile/${doc.id}`}
                  className="document-library-row"
                >
                  <Icon name="file" size={20} />
                  <span>
                    <strong>{doc.name}</strong>
                    <small>
                      {doc.kind} · version {doc.version} ·{" "}
                      {doc.included
                        ? "Available as context"
                        : "Excluded from context"}
                    </small>
                  </span>
                  <Icon name="arrow" size={16} />
                </Link>
              ))}
              {s.learningResources.map((doc) => (
                <article key={doc.id} className="document-library-row">
                  <Icon name="book" size={20} />
                  <span>
                    <strong>{doc.title}</strong>
                    <small>
                      Saved learning document · {doc.chunks.length} sections ·
                      available as context
                    </small>
                  </span>
                  <button
                    className="secondary"
                    onClick={() => setTab("Retrieved sources")}
                  >
                    View source
                  </button>
                </article>
              ))}
            </div>
          )}
        </>
      )}
      {tab === "Find & review" && (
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
      )}
      {tab === "Saved sections" && (
        <>
          {s.resourceSelections.length ? (
            <div className="resource-gallery">
              {s.resourceSelections.map((x) => (
                <article className="saved-resource-card" key={x.id}>
                  <div className="block-heading">
                    <Icon name="bookmark" size={22} />
                    <span className="state-label">
                      {x.is_read ? "Read" : "To read"}
                    </span>
                  </div>
                  <h2>
                    <Link href={`/resources/${x.id}`}>{x.title}</Link>
                  </h2>
                  <p>{x.chunk.heading}</p>
                  <div className="resource-outcome">
                    <span>Learning outcome</span>
                    <strong>{x.outcome}</strong>
                  </div>
                  <Link
                    className="skill-card-action"
                    href={`/resources/${x.id}`}
                  >
                    Open section
                    <Icon name="arrow" size={15} />
                  </Link>
                </article>
              ))}
            </div>
          ) : (
            <Empty title="Save the part that matters" icon="bookmark">
              <p>
                Keep documentation sections, articles and video chapters here
                with your notes and read status. Find material when you need it,
                then link a reviewed section to a roadmap task.
              </p>
              <button
                className="secondary"
                onClick={() => setTab("Find & review")}
              >
                Find your first resource
                <Icon name="arrow" size={15} />
              </button>
            </Empty>
          )}
        </>
      )}
      {tab === "Retrieved sources" && (
        <>
          {!s.learningResources.length && (
            <Empty
              title="A library that grows with your projects"
              icon="layers"
            >
              <p>
                Retrieved public sources appear here with their sections and
                source versions.
              </p>
              <button
                className="secondary"
                onClick={() => setTab("Find & review")}
              >
                Add a resource
              </button>
            </Empty>
          )}
          {s.learningResources.map((r) => (
            <section key={r.id}>
              <h3>{r.title}</h3>
              <p>
                {r.chunks.length} sections · retrieved {stamp(r.created)} ·
                version {r.version.slice(0, 12)}
              </p>
              <p>{r.metadata}</p>
              <button
                className="secondary"
                disabled={busy}
                onClick={() =>
                  void act({ op: "resource.remove", resourceId: r.id })
                }
              >
                Remove cached source and selections
              </button>
            </section>
          ))}
        </>
      )}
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
