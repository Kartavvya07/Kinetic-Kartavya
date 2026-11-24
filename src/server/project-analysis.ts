import { lstat, opendir, realpath } from "node:fs/promises";
import { extname, join } from "node:path";
import type { LearningService } from "../modules/service";
import type { FileSnapshot } from "../modules/types";
import { digest, DomainError, capture, projectRoot, isExcluded } from "./files";
import { json, type Store } from "./db";

const source =
  /\.(?:[cm]?[jt]sx?|py|go|rs|java|kt|cs|cpp|cc|cxx|c|h|hpp|swift|rb|php|vue|svelte|dart|exs?|sql|html|css)$/i;
const skipped =
  /^(?:tests?|__tests__|__pycache__|fixtures|coverage|target|out|bin|obj|generated|third[-_]party|examples?|docs|migrations|assets|public|private|config)$/i;
const privateFile =
  /(?:^|[._-])(?:credentials?|secrets?|tokens?|passwords?|keys?)(?:[._-]|$)|(?:\.test|\.spec|\.config|\.min|\.gen|\.d|_test)\./i;
const wrappers =
  /^(?:src|lib|include|app|apps|packages|services|features|modules|domains|internal|cmd|components|pages|routes|controllers|models|views|utils|core)$/i;
const support =
  /^(?:main|index|app|mod|lib|init|page|layout|route|routes|types|utils|helpers|config|constants|style|styles|globals|global|base|common|shared|middleware|test)$/i;
const roles = new Map([
  ["frontend", "Frontend"],
  ["client", "Frontend"],
  ["web", "Frontend"],
  ["ui", "Frontend"],
  ["backend", "Backend"],
  ["server", "Backend"],
  ["api", "API"],
  ["ai", "AI"],
  ["ml", "Machine Learning"],
  ["worker", "Worker"],
  ["workers", "Workers"],
]);
const titles = new Map([
  ["api", "API"],
  ["ai", "AI"],
  ["ui", "UI"],
  ["oauth", "OAuth"],
  ["db", "Database"],
]);
const words = (part: string) =>
  part
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

function title(part: string) {
  return words(part)
    .map(
      (word) =>
        titles.get(word.toLowerCase()) || word[0].toUpperCase() + word.slice(1),
    )
    .join(" ");
}

function feature(path: string, topFolders: Set<string>) {
  const segments = path.split("/");
  const file = segments.pop()!;
  const stem = file.slice(0, -extname(file).length);
  const root = segments[0]?.toLowerCase();
  const second = segments[1]?.toLowerCase();
  if (root && /^(apps|services|packages)$/.test(root) && segments[1])
    return title(segments[1]);
  const layer =
    root && roles.get(root)
      ? roles.get(root)
      : second && wrappers.test(root)
        ? roles.get(second)
        : undefined;
  const explicitFeature = segments.findIndex((part) =>
    /^(features|modules|domains)$/i.test(part),
  );
  const explicitName =
    explicitFeature >= 0 ? segments[explicitFeature + 1] : undefined;
  if (explicitName && !wrappers.test(explicitName)) return title(explicitName);
  if (layer) return layer;
  const featureRoot = segments.findIndex((part) =>
    /^(features|modules|domains|routes|api|pages)$/.test(part),
  );
  if (featureRoot >= 0) {
    const part = [...segments.slice(featureRoot + 1), stem].find(
      (item) =>
        !wrappers.test(item) && !support.test(item) && !/^[[(]/.test(item),
    );
    if (part) return title(part);
  }
  const folder = segments.find(
    (part) => !wrappers.test(part) && !/^[[(]/.test(part),
  );
  if (folder) return title(folder);
  if (
    /^(?:app|pages|components)$/.test(root || "") ||
    /\.(jsx|tsx|vue|svelte|html|css)$/.test(file)
  )
    return "Frontend";
  for (const part of [stem.toLowerCase(), words(stem)[0]?.toLowerCase()]) {
    if (!part) continue;
    if (topFolders.has(part)) return title(part);
    const role = roles.get(part);
    if (role) return role;
  }
  if (support.test(stem)) return "";
  const parts = words(stem);
  if (
    parts.length > 1 &&
    /^(service|controller|router|repository|model|handler)$/i.test(
      parts.at(-1)!,
    )
  )
    parts.pop();
  return title(parts.join(" "));
}

async function discover(root: string, signal: AbortSignal) {
  if ((await projectRoot(root)) !== root)
    throw new DomainError(
      "The project folder changed. Connect its current location.",
    );
  const queue = [""];
  const paths: string[] = [];
  let visited = 0;
  let limited = false;
  for (const dir of queue) {
    signal.throwIfAborted();
    const location = join(root, dir);
    if ((await realpath(location)) !== location) continue;
    const entries = await opendir(location);
    const children: string[] = [];
    for await (const entry of entries) {
      signal.throwIfAborted();
      if (++visited > 6000) {
        limited = true;
        break;
      }
      const path = dir ? `${dir}/${entry.name}` : entry.name;
      if (
        entry.name.startsWith(".") ||
        /[\\\p{Cc}]/u.test(entry.name) ||
        path.length > 500 ||
        isExcluded(path)
      )
        continue;
      if (entry.isDirectory() && !skipped.test(entry.name)) {
        if (dir.split("/").length < 9) children.push(path);
        else limited = true;
      }
      if (
        entry.isFile() &&
        source.test(entry.name) &&
        !privateFile.test(entry.name)
      )
        paths.push(path);
    }
    if (visited > 6000) break;
    queue.push(...children.sort());
  }
  const topFolders = new Set(
    paths
      .flatMap((path) => path.split("/").slice(0, -1))
      .map((part) => part.toLowerCase()),
  );
  const grouped = new Map<string, string[]>();
  const entrypoints: string[] = [];
  for (const path of paths.sort(
    (a, b) => a.split("/").length - b.split("/").length || a.localeCompare(b),
  )) {
    const name = feature(path, topFolders).slice(0, 100);
    if (!name) {
      entrypoints.push(path);
      continue;
    }
    const group = grouped.get(name) || [];
    group.push(path);
    grouped.set(name, group);
  }
  if (!grouped.size && entrypoints.length) {
    const entry = entrypoints[0];
    grouped.set(
      /\.(?:html|css|tsx|jsx)$/.test(entry) ? "Frontend" : "Application",
      entrypoints,
    );
  } else if (grouped.size === 1) {
    grouped
      .values()
      .next()
      .value!.push(...entrypoints);
  }

  const modules: { name: string; files: FileSnapshot[] }[] = [];
  for (const [name, candidates] of [...grouped].sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    if (modules.length === 100) {
      limited = true;
      break;
    }
    const files: FileSnapshot[] = [];
    let bytes = 0;
    // Prefer implementation files and leave enough room for bounded quiz prompts.
    candidates.sort(
      (a, b) =>
        Number(/\.(?:h|hpp|css)$/.test(a)) - Number(/\.(?:h|hpp|css)$/.test(b)),
    );
    for (const path of candidates.slice(0, 24)) {
      signal.throwIfAborted();
      if (files.length === 8) break;
      try {
        const info = await lstat(join(root, path));
        if (!info.isFile() || info.size > 48_000 || bytes + info.size > 48_000)
          continue;
        const [file] = await capture(root, [path]);
        if (
          !file.content.trim() ||
          bytes + Buffer.byteLength(file.content) > 48_000
        )
          continue;
        files.push(file);
        bytes += Buffer.byteLength(file.content);
      } catch (error) {
        if (
          !(
            error instanceof DomainError ||
            error instanceof TypeError ||
            (error as NodeJS.ErrnoException).code === "ENOENT"
          )
        )
          throw error;
      }
    }
    if (!files.length) continue;
    if (name === "Application") {
      const content = files.map((file) => file.content).join("\n");
      const backend =
        /(?:\bfrom\s+(?:flask|fastapi|django)\b|\b(?:Flask|FastAPI|express|createServer)\s*\(|"net\/http")/.test(
          content,
        );
      const frontend =
        /\b(?:createRoot|hydrateRoot)\s*\(|from\s+['"](?:react-dom|vue|svelte)(?:\/|['"])/.test(
          content,
        );
      if (backend) modules.push({ name: "Backend", files });
      else if (frontend) modules.push({ name: "Frontend", files });
      else modules.push({ name, files });
    } else modules.push({ name, files });
  }
  signal.throwIfAborted();
  if ((await projectRoot(root)) !== root)
    throw new DomainError(
      "The project folder changed during analysis. Try again.",
    );
  return { modules, limited };
}

export type ProjectAnalysisState = {
  project_id: string;
  status: "queued" | "running" | "ready" | "failed" | "cancelled";
  notice: string | null;
};

export class ProjectAnalysis {
  private active?: { projectId: string; controller: AbortController };
  private pending?: Promise<void>;
  private stopping = false;
  constructor(
    readonly store: Store,
    readonly learning: LearningService,
  ) {}

  recover() {
    this.store.run(
      "UPDATE project_analysis SET status='failed',notice='Analysis was interrupted. Try again.' WHERE status='running'",
    );
    this.dispatch();
  }

  queue(projectId: string) {
    this.learning.project(projectId);
    this.store.run(
      `INSERT INTO project_analysis (project_id,status) VALUES (?,'queued')
      ON CONFLICT(project_id) DO UPDATE SET status='queued',notice=NULL
      WHERE status NOT IN ('queued','running')`,
      projectId,
    );
    this.dispatch();
    return { id: projectId };
  }

  cancel(projectId: string) {
    this.store.run(
      "UPDATE project_analysis SET status='cancelled',notice=NULL WHERE project_id=? AND status IN ('queued','running')",
      projectId,
    );
    if (this.active?.projectId === projectId) this.active.controller.abort();
    return { ok: true };
  }

  private dispatch() {
    if (this.stopping || this.pending) return;
    const row = this.store.one<ProjectAnalysisState & { module_ids: string }>(
      "SELECT * FROM project_analysis WHERE status='queued' ORDER BY rowid LIMIT 1",
    );
    if (!row) return;
    const projectId = row.project_id;
    const controller = new AbortController();
    this.active = { projectId, controller };
    this.store.run(
      "UPDATE project_analysis SET status='running' WHERE project_id=?",
      projectId,
    );
    this.pending = this.run(
      projectId,
      row.module_ids,
      controller.signal,
    ).finally(() => {
      this.active = undefined;
      this.pending = undefined;
      this.dispatch();
    });
  }

  private async run(projectId: string, recorded: string, signal: AbortSignal) {
    try {
      const project = this.learning.project(projectId);
      const { modules, limited } = await discover(project.root, signal);
      const previous = new Map(
        Object.entries(json<Record<string, string>>(recorded)),
      );
      const next = new Map(limited ? previous : []);
      this.store.transaction(() => {
        let omitted = limited;
        for (const { name, files } of modules) {
          const key = name.toLowerCase();
          const moduleId = previous.get(key);
          const purpose = `Source identified for ${name}.`;
          if (moduleId) {
            const module = this.learning.module(moduleId);
            if (
              digest(files) !==
              digest(json(this.learning.snapshot(module.snapshot_id!).files))
            )
              this.learning.refreshModule(module, files);
            if (module.archived)
              this.store.run(
                "UPDATE modules SET archived=0,revision=revision+1 WHERE id=?",
                moduleId,
              );
            next.set(key, moduleId);
          } else {
            const existing = this.store.all<{ id: string; name: string }>(
              "SELECT id,name FROM modules WHERE project_id=?",
              projectId,
            );
            const same = existing.find(
              (module) => module.name.toLowerCase() === key,
            );
            if (same) continue;
            if (existing.length >= 100) {
              omitted = true;
              continue;
            }
            next.set(
              key,
              this.learning.saveModule(projectId, name, purpose, files).id,
            );
          }
        }
        for (const [key, moduleId] of previous)
          if (!next.has(key))
            this.store.run(
              "UPDATE modules SET archived=1,revision=revision+1 WHERE id=? AND archived=0",
              moduleId,
            );
        // Keep archived identities so a returning feature can reuse its history.
        this.store.run(
          "UPDATE project_analysis SET status='ready',module_ids=?,notice=? WHERE project_id=?",
          JSON.stringify(Object.fromEntries([...previous, ...next])),
          omitted
            ? "Analysis reached its scan limit. Some modules may be missing."
            : null,
          projectId,
        );
      });
    } catch (error) {
      if (!signal.aborted)
        this.store.run(
          "UPDATE project_analysis SET status='failed',notice=? WHERE project_id=?",
          error instanceof DomainError
            ? error.message
            : "Could not read the project folder. Check its location and permissions, then try again.",
          projectId,
        );
    }
  }

  async idle() {
    while (this.pending) await this.pending;
  }

  async stop() {
    this.stopping = true;
    if (this.active) this.cancel(this.active.projectId);
    await this.idle();
  }

  view() {
    return this.store.all<ProjectAnalysisState>(
      "SELECT project_id,status,notice FROM project_analysis",
    );
  }
}
