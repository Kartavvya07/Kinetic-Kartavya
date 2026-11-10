"use client";
import { useState } from "react";
import Link from "next/link";
import { Icon, useWorkspace, parse } from "./ui";

export type AgentSelection = {
  moduleIds: string[];
  sourceIds: string[];
  jobIds: string[];
  documentIds: string[];
  goalIds: string[];
  roadmapIds: string[];
};
export const emptySelection: AgentSelection = {
  moduleIds: [],
  sourceIds: [],
  jobIds: [],
  documentIds: [],
  goalIds: [],
  roadmapIds: [],
};
export const contextKinds = [
  { id: "projects", title: "Projects", icon: "project" },
  { id: "documents", title: "Documents", icon: "book" },
  { id: "goals", title: "Goals", icon: "circle" },
  { id: "roadmaps", title: "Roadmaps", icon: "roadmap" },
  { id: "jobs", title: "Jobs", icon: "interview" },
] as const;
export type ContextKind = (typeof contextKinds)[number]["id"];
export function ContextPicker({
  selection,
  onChange,
  kind,
  onKindChange,
  disabled = false,
}: {
  selection: AgentSelection;
  onChange: (next: AgentSelection) => void;
  kind: ContextKind;
  onKindChange: (kind: ContextKind) => void;
  disabled?: boolean;
}) {
  const { s } = useWorkspace();
  const [search, setSearch] = useState("");
  const matches = (text: string) =>
    text.toLowerCase().includes(search.toLowerCase());
  const count = (id: ContextKind) =>
    id === "projects"
      ? selection.moduleIds.length
      : id === "documents"
        ? selection.sourceIds.length + selection.documentIds.length
        : id === "goals"
          ? selection.goalIds.length
          : id === "roadmaps"
            ? selection.roadmapIds.length
            : selection.jobIds.length;
  const limits = {
    moduleIds: 5,
    sourceIds: 20,
    jobIds: 5,
    documentIds: 10,
    goalIds: 10,
    roadmapIds: 10,
  };
  const option = (
    key: keyof AgentSelection,
    id: string,
    title: string,
    detail: string,
  ) => (
    <label className="context-choice" key={id}>
      <input
        type="checkbox"
        checked={selection[key].includes(id)}
        disabled={
          disabled ||
          (!selection[key].includes(id) && selection[key].length >= limits[key])
        }
        onChange={(event) =>
          onChange({
            ...selection,
            [key]: event.target.checked
              ? [...selection[key], id]
              : selection[key].filter((item) => item !== id),
          })
        }
      />
      <span>
        <strong>{title}</strong>
        <small>{detail}</small>
      </span>
    </label>
  );
  const documents = [
    ...s.profileSources
      .filter((source) => source.included)
      .map((source) => ({
        key: "sourceIds" as const,
        id: source.id,
        title: source.name,
        detail: `${source.kind} · imported source`,
      })),
    ...s.learningResources.map((doc) => ({
      key: "documentIds" as const,
      id: doc.id,
      title: doc.title,
      detail: `${doc.chunks.length} sections · saved document`,
    })),
  ].filter((doc) => matches(doc.title));
  return (
    <div className="context-picker">
      <div
        className="context-kind-tabs"
        role="group"
        aria-label="Context categories"
      >
        {contextKinds.map((item) => (
          <button
            type="button"
            key={item.id}
            className={kind === item.id ? "is-selected" : ""}
            aria-pressed={kind === item.id}
            onClick={() => {
              setSearch("");
              onKindChange(item.id);
            }}
          >
            <Icon name={item.icon} size={16} />
            {item.title}
            {count(item.id) > 0 && <small>{count(item.id)}</small>}
          </button>
        ))}
      </div>
      <label className="context-search">
        Search {kind}
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={`Find ${kind}…`}
        />
      </label>
      <div className="context-options">
        {kind === "projects" && (
          <>
            <p className="context-help">
              Share only the module files you select. Stale and archived modules
              are unavailable.
            </p>
            {s.projects
              .filter(
                (p) =>
                  matches(p.name) ||
                  s.modules.some(
                    (m) => m.project_id === p.id && matches(m.name),
                  ),
              )
              .map((project) => (
                <section className="context-project" key={project.id}>
                  <h3>
                    <Icon name="project" size={16} />
                    {project.name}
                  </h3>
                  {s.modules
                    .filter(
                      (m) =>
                        m.project_id === project.id && m.fresh && !m.archived,
                    )
                    .map((m) =>
                      option(
                        "moduleIds",
                        m.id,
                        m.name,
                        parse<string[]>(m.paths).join(", "),
                      ),
                    )}
                  {!s.modules.some(
                    (m) =>
                      m.project_id === project.id && m.fresh && !m.archived,
                  ) && (
                    <p>
                      No current modules.{" "}
                      <Link href={`/projects/${project.id}`}>
                        Select module files
                      </Link>
                    </p>
                  )}
                </section>
              ))}
            {!s.projects.length && (
              <p className="context-empty">
                No projects yet. <Link href="/projects">Add a project</Link>
              </p>
            )}
          </>
        )}
        {kind === "documents" && (
          <>
            {documents.map((doc) =>
              option(doc.key, doc.id, doc.title, doc.detail),
            )}
            {!documents.length && (
              <p className="context-empty">
                No matching documents.{" "}
                <Link href="/resources">Open Documents</Link> or{" "}
                <Link href="/profile">import a source</Link>.
              </p>
            )}
            <p className="context-help">
              Only included profile sources are selectable. Saved documents
              share bounded excerpts: up to eight sections, 3,000 characters
              each.
            </p>
          </>
        )}
        {kind === "goals" && (
          <>
            {s.goals
              .filter((g) => matches(g.title))
              .map((g) => option("goalIds", g.id, g.title, g.outcome))}
            {!s.goals.filter((g) => matches(g.title)).length && (
              <p className="context-empty">
                No matching goals. Start with a new goal below, or{" "}
                <Link href="/roadmaps">manage goals</Link>.
              </p>
            )}
          </>
        )}
        {kind === "roadmaps" && (
          <>
            {s.roadmaps
              .filter((r) => matches(r.title))
              .map((r) =>
                option(
                  "roadmapIds",
                  r.id,
                  r.title,
                  `${r.status} · ${s.goals.find((g) => g.id === r.goal_id)?.title || "Personal roadmap"}`,
                ),
              )}
            {!s.roadmaps.filter((r) => matches(r.title)).length && (
              <p className="context-empty">
                No matching roadmaps. Describe what you want to learn below, or{" "}
                <Link href="/roadmaps">open Roadmaps</Link>.
              </p>
            )}
          </>
        )}
        {kind === "jobs" && (
          <>
            {s.jobs
              .filter((j) => matches(j.title))
              .map((j) =>
                option("jobIds", j.id, j.title, "Saved job requirements"),
              )}
            {!s.jobs.filter((j) => matches(j.title)).length && (
              <p className="context-empty">
                No matching jobs. Describe your interview below, or{" "}
                <Link href="/jobs">add a job description</Link>.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
