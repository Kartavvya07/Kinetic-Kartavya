"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Icon,
  Modal,
  ActionForm,
  Field,
  PageHeader,
  Empty,
  Tabs,
  useWorkspace,
  request,
  value,
  parse,
  moduleUrl,
  stamp,
} from "./ui";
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
export function AddProject({ onClose }: { onClose: () => void }) {
  const { s, act } = useWorkspace();
  const [step, setStep] = useState<"choose" | "open" | "clone" | "create">(
      "choose",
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
      back={step !== "choose" ? () => setStep("choose") : undefined}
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
                      name: value(f, "name"),
                      root: location,
                      purpose: value(f, "purpose"),
                    }
                  : step === "create"
                    ? {
                        op: "project.create" as const,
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
                step === "clone" ? undefined : (r) => `/projects/${r.id}`,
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
                  placeholder="https://github.com/you/my-project.git"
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
            {step !== "clone" && (
              <Field
                name="purpose"
                label="Description (optional)"
                required={false}
                max={2000}
              />
            )}
            {step === "open" && (
              <small>
                Connecting a folder does not read its contents. Select
                individual files when you add a module.
              </small>
            )}
          </ActionForm>
        </>
      )}
    </Modal>
  );
}
export function ProjectsPage() {
  const { s, act, busy } = useWorkspace();
  const [add, setAdd] = useState(false),
    [search, setSearch] = useState(""),
    [view, setView] = useState<"list" | "grid">("grid");
  const projects = s.projects.filter((p) =>
    `${p.name} ${p.root} ${p.purpose}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  return (
    <>
      <PageHeader
        title="Projects"
        description="Learn from what you’re building."
      >
        <button onClick={() => setAdd(true)}>
          <Icon name="plus" />
          Add project
        </button>
      </PageHeader>
      <div className="list-toolbar">
        <div className="search-field">
          <Icon name="search" />
          <input
            aria-label="Find a project"
            placeholder="Find a project…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="segmented" aria-label="Project layout">
          <button
            className={view === "grid" ? "selected" : ""}
            aria-label="Grid view"
            aria-pressed={view === "grid"}
            onClick={() => setView("grid")}
          >
            <Icon name="grid" />
          </button>
          <button
            className={view === "list" ? "selected" : ""}
            aria-label="List view"
            aria-pressed={view === "list"}
            onClick={() => setView("list")}
          >
            <Icon name="list" />
          </button>
        </div>
      </div>
      {projects.length ? (
        <div className={`project-list ${view}`}>
          {projects.map((project) => {
            const modules = s.modules.filter(
              (m) => m.project_id === project.id && !m.archived,
            );
            const current = modules.find((m) => m.plan_id) || modules[0];
            return (
              <article className="project-row panel" key={project.id}>
                <div className="object-icon">
                  <Icon name="project" size={25} />
                </div>
                <Link
                  className="object-description"
                  href={`/projects/${project.id}`}
                >
                  <h2>{project.name}</h2>
                  <code className="path">{project.root}</code>
                  {project.purpose && <p>{project.purpose}</p>}
                </Link>
                <span className="module-count">
                  {modules.length} {modules.length === 1 ? "module" : "modules"}
                </span>
                <Link
                  className="row-action"
                  href={
                    current ? moduleUrl(current) : `/projects/${project.id}`
                  }
                >
                  {current
                    ? current.plan_id
                      ? `Continue ${current.name}`
                      : `Open ${current.name}`
                    : "Define your next module"}
                  <Icon name="arrow" />
                </Link>
              </article>
            );
          })}
        </div>
      ) : (
        <Empty
          title={
            s.projects.length ? "No matching projects" : "Start with a project"
          }
        >
          <p>
            {s.projects.length
              ? "Try another project name, description or folder path."
              : "Open a folder, clone a repository, or create a new project to start learning."}
          </p>
          {!s.projects.length && (
            <button onClick={() => setAdd(true)}>
              <Icon name="plus" />
              Add project
            </button>
          )}
        </Empty>
      )}
      {s.projectTasks.length > 0 && (
        <section className="clone-tasks">
          <h2>Repository activity</h2>
          {s.projectTasks.slice(0, 5).map((task) => (
            <article className="panel task-row" key={task.id}>
              <Icon name="git" />
              <div>
                <strong>{task.name}</strong>
                <p>
                  {task.status === "running"
                    ? "Cloning repository…"
                    : task.status === "queued"
                      ? "Waiting to clone"
                      : task.status === "succeeded"
                        ? "Repository cloned"
                        : task.status === "cancelled"
                          ? "Clone cancelled"
                          : "Clone needs attention"}
                </p>
                {task.error && <p className="error-text">{task.error}</p>}
                <small className="path">
                  {task.parent}/{task.folder}
                </small>
              </div>
              {task.project_id ? (
                <Link
                  href={`/projects/${task.project_id}`}
                  className="secondary button"
                >
                  Open project
                  <Icon name="arrow" />
                </Link>
              ) : ["queued", "running"].includes(task.status) ? (
                <button
                  className="secondary"
                  disabled={busy}
                  onClick={() =>
                    void act({ op: "project.cancel", taskId: task.id })
                  }
                >
                  Cancel clone
                </button>
              ) : (
                <button className="secondary" onClick={() => setAdd(true)}>
                  Try again
                </button>
              )}
            </article>
          ))}
        </section>
      )}
      {add && <AddProject onClose={() => setAdd(false)} />}
    </>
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
export function AddModule({
  project,
  onClose,
}: {
  project: Project;
  onClose: () => void;
}) {
  const { act } = useWorkspace();
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <Modal title="Add a module" wide onClose={onClose}>
      <p>Choose a bounded part of {project.name} to learn from.</p>
      <ActionForm
        label="Capture selected files"
        onCancel={onClose}
        submit={(f) =>
          act(
            {
              op: "module.add",
              projectId: project.id,
              name: value(f, "name"),
              purpose: value(f, "purpose"),
              paths: selected,
            },
            (r) => `/projects/${project.id}/modules/${r.id}`,
          )
        }
      >
        <Field name="name" label="Module name" max={100} />
        <Field name="purpose" label="Module purpose" multiline />
        <FileChooser
          projectId={project.id}
          selected={selected}
          onChange={setSelected}
        />
      </ActionForm>
    </Modal>
  );
}
export function ProjectPage({ project }: { project: Project }) {
  const { s, act } = useWorkspace();
  const [tab, setTab] = useState("Modules"),
    [add, setAdd] = useState(false),
    [edit, setEdit] = useState(false),
    [remove, setRemove] = useState(false),
    [menu, setMenu] = useState(false),
    [archived, setArchived] = useState(false);
  const modules = s.modules.filter((m) => m.project_id === project.id);
  const selected = s.snapshots
    .filter((sn) => modules.some((m) => m.snapshot_id === sn.id))
    .flatMap((sn) =>
      sn.files.map((file) => ({
        ...file,
        module: modules.find((m) => m.id === sn.module_id)!,
      })),
    );
  return (
    <>
      <div className="breadcrumbs">
        <Link href="/projects">Projects</Link>
        <span>/</span>
        {project.name}
      </div>
      <PageHeader
        title={project.name}
        description={project.purpose || "Learn from the modules you build."}
      >
        <div className="menu-anchor">
          <button
            className="secondary icon-button"
            aria-label="Project actions"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            <Icon name="dots" />
          </button>
          {menu && (
            <div className="popover">
              <button
                onClick={() => {
                  setEdit(true);
                  setMenu(false);
                }}
              >
                <Icon name="edit" />
                Edit project
              </button>
              <button
                className="danger-text"
                onClick={() => {
                  setRemove(true);
                  setMenu(false);
                }}
              >
                Remove from Kynetic
              </button>
            </div>
          )}
        </div>
        <button onClick={() => setAdd(true)}>
          <Icon name="plus" />
          Add module
        </button>
      </PageHeader>
      <code className="path project-path">{project.root}</code>
      <Tabs
        items={["Modules", "Project files", "Activity"]}
        active={tab}
        onChange={setTab}
      />
      {tab === "Modules" ? (
        <>
          <h2 className="section-heading">Your modules</h2>
          <p className="section-description">
            Choose a part of your project to learn from.
          </p>
          {modules.length ? (
            <>
              <label className="inline-check">
                <input
                  type="checkbox"
                  checked={archived}
                  onChange={(e) => setArchived(e.target.checked)}
                />
                Show archived modules
              </label>
              <div className="module-list">
                {modules
                  .filter((m) => archived || !m.archived)
                  .map((m) => {
                    const plan = s.plans.find((p) => p.id === m.plan_id),
                      snapshot = s.snapshots.find(
                        (sn) => sn.id === m.snapshot_id,
                      );
                    return (
                      <article className="module-row panel" key={m.id}>
                        <div className="object-icon">
                          <Icon
                            name={
                              m.name.toLowerCase().includes("auth")
                                ? "lock"
                                : m.name.toLowerCase().includes("search")
                                  ? "search"
                                  : "layers"
                            }
                            size={28}
                          />
                        </div>
                        <div className="object-description">
                          <Link href={moduleUrl(m)}>
                            <h2>{m.name}</h2>
                          </Link>
                          <p>{m.purpose}</p>
                          {plan && (
                            <div className="topic-tags">
                              {parse<{ id: string }[]>(plan.topics).map((t) => (
                                <span key={t.id}>
                                  {
                                    s.topics.find((topic) => topic.id === t.id)
                                      ?.title
                                  }
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="module-state">
                          <strong>
                            {m.archived
                              ? "Archived"
                              : !m.fresh
                                ? "Context needs refresh"
                                : plan
                                  ? "Learning"
                                  : "Topics to review"}
                          </strong>
                          <small>
                            {snapshot?.files.length || 0} selected files
                          </small>
                        </div>
                        <Link className="button" href={moduleUrl(m)}>
                          {plan ? "Continue learning" : "Open module"}
                          <Icon name="arrow" />
                        </Link>
                      </article>
                    );
                  })}
              </div>
            </>
          ) : (
            <Empty title="Define your first module">
              <p>
                Authentication, search, background jobs—start with the part
                you’re building now.
              </p>
              <button onClick={() => setAdd(true)}>
                <Icon name="plus" />
                Add module
              </button>
            </Empty>
          )}
          <section className="panel context-summary">
            <div>
              <h2>Project context</h2>
              <p>
                {new Set(selected.map((f) => f.path)).size} files selected for
                learning
              </p>
              <small>
                Only selected module files are captured. No background scanning.
              </small>
            </div>
            <button
              className="secondary"
              onClick={() => setTab("Project files")}
            >
              Review selected files
            </button>
          </section>
          {modules.some((m) => !m.archived && !m.fresh) && (
            <div className="panel row between">
              <span className="row">
                <Icon name="file" />
                Selected context has changed or is unavailable.
              </span>
              <button className="ghost" onClick={() => setTab("Project files")}>
                Review changes
                <Icon name="arrow" />
              </button>
            </div>
          )}
        </>
      ) : tab === "Project files" ? (
        <section>
          <PageHeader
            title="Selected project files"
            description="Review the context you explicitly selected for each module."
          />
          {selected.length ? (
            <div className="panel table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>File</th>
                    <th>Module</th>
                    <th>Context</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {selected.map((file) => (
                    <tr key={`${file.module.id}-${file.path}`}>
                      <td>
                        <code>{file.path}</code>
                      </td>
                      <td>{file.module.name}</td>
                      <td>
                        {file.module.fresh
                          ? "Current snapshot"
                          : "Changed / unavailable"}
                      </td>
                      <td>
                        <Link href={moduleUrl(file.module)}>
                          Review
                          <Icon name="arrow" size={17} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty title="No files selected">
              <p>
                Add a module and select its files. Connecting a project does not
                capture the full repository.
              </p>
              <button onClick={() => setAdd(true)}>Add module</button>
            </Empty>
          )}
        </section>
      ) : (
        <section>
          <h2>Project activity</h2>
          <div className="panel activity-list">
            {modules
              .flatMap((m) =>
                s.snapshots
                  .filter((sn) => sn.module_id === m.id)
                  .map((sn) => ({ m, sn })),
              )
              .sort((a, b) => b.sn.created.localeCompare(a.sn.created))
              .map(({ m, sn }) => (
                <div className="activity" key={sn.id}>
                  <Icon name="clock" />
                  <div>
                    <strong>
                      Captured {m.name} context v{sn.version}
                    </strong>
                    <p>
                      {sn.files.length} selected files · {stamp(sn.created)}
                    </p>
                  </div>
                  <Link href={moduleUrl(m)}>
                    Open module
                    <Icon name="arrow" size={17} />
                  </Link>
                </div>
              ))}
            {!modules.length && <p>No module activity yet.</p>}
          </div>
        </section>
      )}
      {add && <AddModule project={project} onClose={() => setAdd(false)} />}{" "}
      {edit && (
        <Modal title="Edit project" onClose={() => setEdit(false)}>
          <ActionForm
            label="Save project"
            onCancel={() => setEdit(false)}
            submit={async (f) => {
              if (
                await act({
                  op: "project.update",
                  projectId: project.id,
                  name: value(f, "name"),
                  purpose: value(f, "purpose"),
                })
              )
                setEdit(false);
            }}
          >
            <Field
              name="name"
              label="Project name"
              defaultValue={project.name}
              max={100}
            />
            <Field
              name="purpose"
              label="Description"
              defaultValue={project.purpose}
              required={false}
              multiline
            />
            <p className="muted">The connected folder stays {project.root}.</p>
          </ActionForm>
        </Modal>
      )}
      {remove && (
        <Modal
          title="Remove project from Kynetic?"
          onClose={() => setRemove(false)}
        >
          <p>
            This removes saved context, modules, attempts and dependent
            evidence. Your original folder is kept. External backups remain your
            responsibility.
          </p>
          <ActionForm
            label="Remove project records"
            onCancel={() => setRemove(false)}
            submit={(f) => {
              if (value(f, "confirm") !== project.name)
                throw new Error("Type the project name exactly to confirm.");
              return act(
                { op: "project.remove", projectId: project.id },
                "/projects",
              );
            }}
          >
            <Field
              name="confirm"
              label={`Type “${project.name}” to confirm`}
              max={100}
            />
          </ActionForm>
        </Modal>
      )}
    </>
  );
}
