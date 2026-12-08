"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Icon,
  Modal,
  ActionForm,
  Field,
  PageHeader,
  useWorkspace,
  request,
  value,
} from "./ui";
import { QuizCardContent } from "./quiz-setup";
import { skillHref, skillLabel } from "./skills-view";
import type { Project } from "../modules/types";
type Directory = {
  path: string;
  parent: string | null;
  entries: { name: string; path: string }[];
  truncated: boolean;
};
export function FolderPicker({
  initial = "~",
  onSelect,
  onClose,
}: {
  initial?: string;
  onSelect: (path: string) => void;
  onClose: () => void;
}) {
  const [directory, setDirectory] = useState<Directory | null>(null),
    [path, setPath] = useState(initial),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false);
  const browseGeneration = useRef(0);
  async function browse(next: string) {
    const generation = ++browseGeneration.current;
    setDirectory(null);
    setPath(next);
    setLoading(true);
    setError("");
    try {
      const data = await request<Directory>({
        op: "directory.browse",
        path: next,
      });
      if (generation !== browseGeneration.current) return;
      setDirectory(data);
      setPath(data.path);
    } catch (e) {
      if (generation === browseGeneration.current)
        setError(e instanceof Error ? e.message : "Folder unavailable.");
    } finally {
      if (generation === browseGeneration.current) setLoading(false);
    }
  }
  useEffect(() => {
    void browse(initial);
    return () => {
      browseGeneration.current++;
    };
  }, [initial]);
  return (
    <Modal title="Choose a local folder" onClose={onClose}>
      <p>Browse folders, then select the location you want to use.</p>
      <form
        className="path-browser"
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          void browse(path);
        }}
      >
        <label className="sr-only" htmlFor="browse-path">
          Folder path
        </label>
        <input
          id="browse-path"
          value={path}
          onChange={(e) => {
            browseGeneration.current++;
            setPath(e.target.value);
            setDirectory(null);
            setLoading(false);
            setError("");
          }}
        />
        <button type="submit" className="secondary" disabled={loading}>
          Go
        </button>
      </form>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="directory-list" aria-busy={loading}>
        {directory?.parent && (
          <button
            className="directory-row"
            onClick={() => void browse(directory.parent!)}
          >
            <Icon name="back" />
            Parent folder
          </button>
        )}
        {directory?.entries.map((entry) => (
          <button
            key={entry.path}
            className="directory-row"
            onClick={() => void browse(entry.path)}
          >
            <Icon name="folder" />
            {entry.name}
            <Icon name="arrow" />
          </button>
        ))}
        {!loading && directory?.entries.length === 0 && (
          <p className="muted">No child folders. You can select this folder.</p>
        )}
        {loading && <p role="status">Opening folder…</p>}
      </div>
      {directory?.truncated && (
        <p className="muted">
          Showing 200 folders. Enter a more specific path to find another.
        </p>
      )}
      <div className="form-actions">
        <button className="secondary" onClick={onClose}>
          Cancel
        </button>
        <button
          disabled={!directory || loading}
          onClick={() => {
            onSelect(directory!.path);
            onClose();
          }}
        >
          Select this folder
        </button>
      </div>
    </Modal>
  );
}
export function LocationField({
  label,
  name,
  path,
  onChange,
}: {
  label: string;
  name: string;
  path: string;
  onChange: (path: string) => void;
}) {
  const { s } = useWorkspace();
  const [browse, setBrowse] = useState(false),
    [error, setError] = useState("");
  async function choose() {
    setError("");
    if (s.nativeDirectoryPicker) {
      try {
        const result = await request<{ path: string | null }>({
          op: "directory.pick",
        });
        if (result.path) onChange(result.path);
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Could not open folder dialog.",
        );
      }
    } else setBrowse(true);
  }
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <div className="location-field">
        <input
          id={name}
          name={name}
          value={path}
          required
          maxLength={1000}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          className="secondary"
          type="button"
          onClick={() => void choose()}
        >
          Browse…
        </button>
      </div>
      {error && <p className="error">{error}</p>}
      {browse && (
        <FolderPicker
          initial={path || "~"}
          onSelect={onChange}
          onClose={() => setBrowse(false)}
        />
      )}
    </div>
  );
}
export function AddProject({
  onClose,
  stayOnPage = false,
  repositoryProvider,
}: {
  onClose: () => void;
  stayOnPage?: boolean;
  repositoryProvider?: "GitHub" | "GitLab";
}) {
  const { s, act, error } = useWorkspace();
  const [step, setStep] = useState<"choose" | "open" | "clone" | "create">(
      repositoryProvider ? "clone" : "choose",
    ),
    [location, setLocation] = useState("~/Projects"),
    [folder, setFolder] = useState(""),
    [name, setName] = useState(""),
    [url, setUrl] = useState("");
  async function pickExisting() {
    setStep("open");
    if (s.nativeDirectoryPicker) {
      try {
        const picked = await request<{ path: string | null }>({
          op: "directory.pick",
        });
        if (picked.path) {
          setLocation(picked.path);
          setName(
            picked.path.split("/").filter(Boolean).at(-1) || "My project",
          );
        }
      } catch {
        /* manual path remains available */
      }
    }
  }
  function inferRepo(raw: string) {
    setUrl(raw);
    if (!folder) {
      try {
        const inferred =
          new URL(raw).pathname
            .split("/")
            .filter(Boolean)
            .at(-1)
            ?.replace(/\.git$/, "") || "";
        setName(inferred);
      } catch {}
    }
  }
  const effectiveFolder = step === "clone" ? folder || name : name;
  return (
    <Modal
      title={
        step === "choose"
          ? "Add a project"
          : step === "open"
            ? "Open local folder"
            : step === "clone"
              ? "Clone from Git"
              : "Create new project"
      }
      onClose={onClose}
      back={step !== "choose" && !repositoryProvider ? () => setStep("choose") : undefined}
    >
      {step === "choose" ? (
        <div className="choice-list">
          {(
            [
              {
                id: "open",
                icon: "folder",
                title: "Open local folder",
                description: "Add an existing project from your computer",
              },
              {
                id: "clone",
                icon: "git",
                title: "Clone from Git",
                description: "Clone a remote repository to your computer",
              },
              {
                id: "create",
                icon: "plus",
                title: "Create new project",
                description: "Start with a new project folder",
              },
            ] as const
          ).map((choice) => (
            <button
              className="choice"
              key={choice.id}
              onClick={() =>
                choice.id === "open"
                  ? void pickExisting()
                  : setStep(choice.id as "clone" | "create")
              }
            >
              <Icon name={choice.icon} size={28} />
              <span>
                <strong>{choice.title}</strong>
                <small>{choice.description}</small>
              </span>
              <Icon name="arrow" />
            </button>
          ))}
        </div>
      ) : (
        <>
          <p>
            {step === "open"
              ? "Choose the existing folder you want to learn from."
              : step === "clone"
                ? "Clone a repository into a new local folder."
                : "Choose a name and a place for your project."}
          </p>
          <ActionForm
            label={
              step === "open"
                ? "Open project"
                : step === "clone"
                  ? "Clone repository"
                  : "Create project"
            }
            onCancel={onClose}
            submit={async (f) => {
              const operation =
                step === "open"
                  ? {
                      op: "project.add" as const,
                      analyze: true,
                      name: value(f, "name"),
                      root: location,
                      purpose: value(f, "purpose"),
                    }
                  : step === "create"
                    ? {
                        op: "project.create" as const,
                        analyze: true,
                        name,
                        parent: location,
                        folder: name,
                        purpose: value(f, "purpose"),
                      }
                    : {
                        op: "project.clone" as const,
                        name: name || effectiveFolder,
                        url,
                        parent: location,
                        folder: effectiveFolder,
                      };
              const result = await act(
                operation,
                stayOnPage ? undefined : (r) =>
                  step === "clone"
                    ? `/projects/import/${r.taskId}`
                    : `/projects/${r.id}`,
              );
              if (result) onClose();
            }}
          >
            {step === "clone" ? (
              <div className="field">
                <label htmlFor="url">Repository URL</label>
                <input
                  id="url"
                  name="url"
                  type="url"
                  placeholder={repositoryProvider === "GitLab"
                    ? "https://gitlab.com/you/my-project.git"
                    : "https://github.com/you/my-project.git"}
                  value={url}
                  onChange={(e) => inferRepo(e.target.value)}
                  required
                  maxLength={2000}
                />
                <small>
                  HTTPS only. Use Git’s existing authentication; never paste a
                  token in the URL.
                </small>
              </div>
            ) : step === "create" ? (
              <div className="field">
                <label htmlFor="name">Project name</label>
                <input
                  id="name"
                  name="name"
                  placeholder="my-new-project"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={100}
                  required
                />
              </div>
            ) : (
              <Field
                name="name"
                label="Project name"
                defaultValue={name}
                max={100}
              />
            )}
            <LocationField
              name="location"
              label={
                step === "open"
                  ? "Local folder"
                  : step === "clone"
                    ? "Clone location"
                    : "Project location"
              }
              path={location}
              onChange={setLocation}
            />
            {step === "clone" && (
              <div className="field">
                <label htmlFor="folder">Folder name</label>
                <input
                  id="folder"
                  name="folder"
                  placeholder="my-project"
                  value={effectiveFolder}
                  onChange={(e) => setFolder(e.target.value)}
                  required
                  maxLength={100}
                />
              </div>
            )}
            {step !== "open" && (
              <small className="destination">
                Will be created at{" "}
                <span>
                  {location.replace(/\/$/, "")}/{effectiveFolder || "…"}
                </span>
              </small>
            )}
            {stayOnPage && error && <p role="alert" className="error">{error}</p>}
            {step !== "clone" && (
              <Field
                name="purpose"
                label="Description (optional)"
                required={false}
                max={2000}
              />
            )}
            <small>
              Kynetic reads a sample of source files locally to identify
              modules.
            </small>
          </ActionForm>
        </>
      )}
    </Modal>
  );
}
export function ProjectsPage() {
  const { s } = useWorkspace();
  const params = useSearchParams();
  const [add, setAdd] = useState(() => params.get("add") === "1");
  return (
    <>
      <PageHeader title="Projects">
        <button onClick={() => setAdd(true)}>
          <Icon name="plus" />
          Add project
        </button>
      </PageHeader>
      {s.projects.length ? (
        <div className="quiz-skill-grid">
          {s.projects.map((project) => (
            <Link
              className="quiz-skill-card"
              key={project.id}
              href={`/projects/${project.id}`}
            >
              <QuizCardContent icon="project" name={project.name} />
            </Link>
          ))}
        </div>
      ) : (
        <p>No projects yet.</p>
      )}
      {add && <AddProject onClose={() => setAdd(false)} />}
    </>
  );
}

export function ProjectImport({ taskId }: { taskId: string }) {
  const { s, act, busy } = useWorkspace();
  const router = useRouter();
  const task = s.projectTasks.find((item) => item.id === taskId);
  const projectId = task?.project_id;
  useEffect(() => {
    if (projectId) router.replace(`/projects/${projectId}`);
  }, [projectId, router]);
  const running =
    task && ["queued", "running", "succeeded"].includes(task.status);
  return (
    <>
      <ProjectBack />
      <PageHeader title={task?.name || "Import project"} />
      {running ? (
        <div className="project-analysis-state">
          <p role="status">
            {projectId ? "Opening project…" : "Cloning repository…"}
          </p>
          {!projectId && (
            <button
              className="secondary"
              disabled={busy}
              onClick={() => void act({ op: "project.cancel", taskId })}
            >
              Cancel clone
            </button>
          )}
        </div>
      ) : (
        <div className="project-analysis-state">
          <p role="status">
            {task?.error ||
              (task?.status === "cancelled"
                ? "Clone cancelled."
                : "Import unavailable.")}
          </p>
          <Link className="button secondary" href="/projects?add=1">
            Try again
          </Link>
        </div>
      )}
    </>
  );
}

function ProjectBack() {
  const { s } = useWorkspace();
  const fromSkill = useSearchParams().get("fromSkill");
  const skill = s.profileSkills.find((item) => item.name === fromSkill);
  if (skill)
    return (
      <div className="detail-back skill-back">
        <Link href={skillHref(skill.name)}>
          <Icon name="back" size={15} />
          Back to {skillLabel(skill, s.topics)}
        </Link>
      </div>
    );
  return (
    <div className="breadcrumbs">
      <Link href="/projects">Projects</Link>
    </div>
  );
}

type FileListing = {
  directory: string;
  entries: { name: string; path: string; directory: boolean }[];
  truncated: boolean;
};
export function FileChooser({
  projectId,
  selected,
  onChange,
}: {
  projectId: string;
  selected: string[];
  onChange: (paths: string[]) => void;
}) {
  const [rawPaths, setRawPaths] = useState(selected.join("\n"));
  const update = (paths: string[]) => {
    setRawPaths(paths.join("\n"));
    onChange(paths);
  };
  const [listing, setListing] = useState<FileListing | null>(null),
    [error, setError] = useState("");
  async function browse(directory = "") {
    try {
      setError("");
      setListing(
        await request<FileListing>({
          op: "project.files",
          projectId,
          directory,
        }),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not list files.");
    }
  }
  useEffect(() => {
    void browse();
  }, [projectId]);
  return (
    <div className="file-chooser">
      <div className="row between">
        <strong>Selected files · {selected.length} / 20</strong>
        <button type="button" className="ghost" onClick={() => void browse("")}>
          Project root
        </button>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="file-browser">
        {listing?.directory && (
          <button
            className="directory-row"
            type="button"
            onClick={() =>
              void browse(listing.directory.split("/").slice(0, -1).join("/"))
            }
          >
            <Icon name="back" />
            Parent folder
          </button>
        )}
        {listing?.entries.map((entry) =>
          entry.directory ? (
            <button
              className="directory-row"
              type="button"
              key={entry.path}
              onClick={() => void browse(entry.path)}
            >
              <Icon name="folder" />
              {entry.name}
              <Icon name="arrow" />
            </button>
          ) : (
            <label className="file-choice" key={entry.path}>
              <input
                type="checkbox"
                checked={selected.includes(entry.path)}
                disabled={
                  !selected.includes(entry.path) && selected.length >= 20
                }
                onChange={(e) =>
                  update(
                    e.target.checked
                      ? [...selected, entry.path]
                      : selected.filter((p) => p !== entry.path),
                  )
                }
              />
              <Icon name="file" />
              {entry.name}
            </label>
          ),
        )}
        {listing?.entries.length === 0 && (
          <p className="muted">No selectable files in this folder.</p>
        )}
      </div>
      {listing?.truncated && (
        <small>
          First 200 entries shown. Use relative paths below for other files.
        </small>
      )}
      <label htmlFor="selected-paths">
        Selected relative file paths, one per line
      </label>
      <textarea
        id="selected-paths"
        name="paths"
        value={rawPaths}
        onChange={(e) => {
          setRawPaths(e.target.value);
          onChange(
            e.target.value
              .split("\n")
              .map((p) => p.trim())
              .filter(Boolean),
          );
        }}
        required
        maxLength={10000}
      />
      <small>
        Text only. Up to 100 KB per file and 500 KB total. Secrets, generated
        files, and paths outside this project are excluded.
      </small>
    </div>
  );
}
export function ProjectPage({ project }: { project: Project }) {
  const { s, act, busy } = useWorkspace();
  const analysis = s.projectAnalysis.find(
    (item) => item.project_id === project.id,
  );
  const modules = s.modules
    .filter((module) => module.project_id === project.id && !module.archived)
    .sort((a, b) => a.name.localeCompare(b.name));
  const running =
    analysis?.status === "queued" || analysis?.status === "running";
  const analyze = () =>
    void act({ op: "project.analyze", projectId: project.id });

  return (
    <>
      <ProjectBack />
      <PageHeader title={project.name} />
      {running ? (
        <div className="project-analysis-state">
          <div role="status">
            <span className="quiz-creation-indicator" aria-hidden="true">
              <Icon name="project" size={23} />
            </span>
            <h2>
              {analysis.status === "queued"
                ? "Waiting to analyze"
                : "Analyzing project…"}
            </h2>
            <p>Looking for features and components in your source files.</p>
          </div>
          <button
            className="secondary"
            disabled={busy}
            onClick={() =>
              void act({ op: "project.analysis.cancel", projectId: project.id })
            }
          >
            Cancel analysis
          </button>
        </div>
      ) : (
        <section
          className="project-modules"
          aria-labelledby="project-modules-heading"
        >
          <div className="project-modules-heading">
            <h2 id="project-modules-heading">Modules</h2>
            {modules.length > 0 && (
              <button className="secondary" disabled={busy} onClick={analyze}>
                Analyze again
              </button>
            )}
          </div>
          {analysis?.notice && <p role="status">{analysis.notice}</p>}
          {modules.length ? (
            <ul className="quiz-skill-grid project-module-grid">
              {modules.map((module) => (
                <li
                  className="quiz-skill-card project-module-card"
                  key={module.id}
                >
                  <QuizCardContent
                    icon="folder"
                    name={module.name}
                    note={module.fresh ? undefined : "Source changed"}
                    interactive={false}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div className="project-analysis-state">
              {!analysis?.notice && (
                <p role="status">
                  {analysis?.status === "ready"
                    ? "No modules found in the source files."
                    : analysis?.status === "cancelled"
                      ? "Analysis cancelled."
                      : "Analyze this project to find its modules."}
                </p>
              )}
              <button className="secondary" disabled={busy} onClick={analyze}>
                {analysis ? "Try again" : "Analyze project"}
              </button>
            </div>
          )}
        </section>
      )}
    </>
  );
}
