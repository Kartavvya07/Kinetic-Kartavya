import { mkdir, readdir, lstat, realpath, rm, rmdir } from "node:fs/promises";
import { homedir } from "node:os";
import { join, dirname, resolve, isAbsolute, relative } from "node:path";
import { Store, id, now } from "./db";
import { DomainError, projectRoot, inside, isExcluded } from "./files";
import { LearningService } from "../modules/service";
import { boundedProcess, ProcessFailure } from "../agents/process";
export type ProjectTask = {
  id: string;
  name: string;
  url: string;
  parent: string;
  folder: string;
  status: string;
  project_id: string | null;
  error: string | null;
  created: string;
  updated: string;
};
export function expandHome(path: string) {
  return path === "~"
    ? homedir()
    : path.startsWith("~/")
      ? join(homedir(), path.slice(2))
      : path;
}
export function folderName(name: string) {
  if (
    !/^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,99}$/u.test(name) ||
    name.endsWith(".") ||
    /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name)
  )
    throw new DomainError(
      "Use a folder name with letters, numbers, spaces, dots, hyphens or underscores, without slashes.",
    );
  return name;
}
export function repositoryUrl(raw: string) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new DomainError("Enter a valid HTTPS Git repository URL.");
  }
  if (
    url.protocol !== "https:" ||
    !url.hostname ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw new DomainError(
      "Use an HTTPS Git URL without embedded credentials, query parameters or fragments. Git manages authentication.",
    );
  return url.href;
}
export async function browseDirectory(path: string) {
  const root = await projectRoot(expandHome(path));
  const entries = await readdir(root, { withFileTypes: true });
  const dirs = entries
    .filter((e) => e.isDirectory() && !e.name.startsWith("."))
    .sort((a, b) => a.name.localeCompare(b.name));
  return {
    path: root,
    parent: dirname(root) === root ? null : dirname(root),
    entries: dirs
      .slice(0, 200)
      .map((e) => ({ name: e.name, path: join(root, e.name) })),
    truncated: dirs.length > 200,
  };
}
export async function projectFiles(
  service: LearningService,
  projectId: string,
  directory: string,
) {
  const project = service.project(projectId),
    root = await projectRoot(project.root);
  if (
    root !== project.root ||
    isAbsolute(directory) ||
    directory.includes("\\") ||
    directory.split("/").includes("..")
  )
    throw new DomainError("Choose a directory inside this project.");
  const selected = await realpath(resolve(root, directory));
  if (selected !== root && !inside(root, selected))
    throw new DomainError("Directory escaped the approved project.");
  if (
    (directory && isExcluded(directory)) ||
    isExcluded(relative(root, selected))
  )
    throw new DomainError("Generated and private directories are excluded.");
  const children = (await readdir(selected, { withFileTypes: true }))
    .filter(
      (e) =>
        !isExcluded(join(directory, e.name)) &&
        !e.isSymbolicLink() &&
        (e.isDirectory() || e.isFile()),
    )
    .sort(
      (a, b) =>
        Number(b.isDirectory()) - Number(a.isDirectory()) ||
        a.name.localeCompare(b.name),
    );
  return {
    directory,
    entries: children.slice(0, 200).map((e) => ({
      name: e.name,
      path: directory ? `${directory}/${e.name}` : e.name,
      directory: e.isDirectory(),
    })),
    truncated: children.length > 200,
  };
}
const gitConfig = [
  "-c",
  "core.hooksPath=/dev/null",
  "-c",
  "core.fsmonitor=false",
  "-c",
  "submodule.recurse=false",
  "-c",
  "protocol.allow=never",
  "-c",
  "protocol.https.allow=always",
  "-c",
  "init.templateDir=",
];
export const cloneArgs = (url: string, target: string) => [
  ...gitConfig,
  "clone",
  "--depth=1",
  "--single-branch",
  "--no-tags",
  "--no-checkout",
  "--",
  url,
  target,
];
export const checkoutArgs = (target: string) => [
  ...gitConfig,
  "-C",
  target,
  "-c",
  "core.autocrlf=false",
  "checkout",
  "--force",
  "HEAD",
  "--",
  ".",
];
export class ProjectManager {
  controllers = new Map<string, AbortController>();
  stopping = false;
  constructor(
    readonly store: Store,
    readonly service: LearningService,
    readonly execute = boundedProcess,
  ) {
    store.run(
      "UPDATE project_tasks SET status='failed',error='Interrupted by restart. Any partial folder was kept; choose a new name or inspect it before retrying.',updated=? WHERE status='running'",
      now(),
    );
  }
  async create(
    name: string,
    parent: string,
    folder: string,
    purpose: string,
    analyze = false,
  ) {
    folderName(folder);
    const canonical = await projectRoot(expandHome(parent));
    const target = join(canonical, folder);
    try {
      await mkdir(target, { mode: 0o700 });
    } catch {
      throw new DomainError(
        "That destination already exists or cannot be created. Choose another folder name.",
      );
    }
    try {
      return await this.service.perform({
        op: "project.add",
        name,
        root: target,
        purpose,
        analyze,
      });
    } catch (error) {
      try {
        await rmdir(target);
      } catch {}
      throw error;
    }
  }
  async clone(name: string, url: string, parent: string, folder: string) {
    if (
      this.controllers.size ||
      this.store.one("SELECT id FROM project_tasks WHERE status='queued'")
    )
      throw new DomainError(
        "A repository clone is already running. Wait or cancel it.",
      );
    repositoryUrl(url);
    folderName(folder);
    const canonical = await projectRoot(expandHome(parent));
    if (this.store.all("SELECT id FROM projects").length >= 100)
      throw new DomainError("Project limit reached (100).");
    if (this.store.all("SELECT id FROM project_tasks").length >= 200)
      throw new DomainError("Clone history limit reached (200).");
    try {
      await lstat(join(canonical, folder));
      throw new DomainError(
        "Destination already exists. Choose another folder name.",
      );
    } catch (error) {
      if (error instanceof DomainError) throw error;
      if ((error as NodeJS.ErrnoException).code !== "ENOENT")
        throw new DomainError("Destination is inaccessible.");
    }
    const taskId = id();
    this.store.run(
      "INSERT INTO project_tasks VALUES (?,?,?,?,?,?,?,?,?,?)",
      taskId,
      name,
      repositoryUrl(url),
      canonical,
      folder,
      "queued",
      null,
      null,
      now(),
      now(),
    );
    void this.dispatch();
    return { taskId };
  }
  async dispatch() {
    if (this.stopping || this.controllers.size) return;
    const task = this.store.one<ProjectTask>(
      "SELECT * FROM project_tasks WHERE status='queued' ORDER BY created LIMIT 1",
    );
    if (!task) return;
    const controller = new AbortController();
    this.controllers.set(task.id, controller);
    this.store.run(
      "UPDATE project_tasks SET status='running',updated=? WHERE id=?",
      now(),
      task.id,
    );
    const target = join(task.parent, task.folder);
    let owner: { ino: number; dev: number } | undefined;
    let monitor: ReturnType<typeof setInterval> | undefined;
    let quota = false;
    let budgetPromise: Promise<void> | undefined;
    try {
      if ((await projectRoot(task.parent)) !== task.parent)
        throw new DomainError(
          "Clone location changed. Choose the folder again.",
        );
      try {
        await mkdir(target, { mode: 0o700 });
      } catch {
        throw new DomainError(
          "Destination already exists or cannot be created. Choose another folder name.",
        );
      }
      const info = await lstat(target);
      owner = { ino: info.ino, dev: info.dev };
      const budget = () => {
        if (budgetPromise) return budgetPromise;
        budgetPromise = (async () => {
          try {
            let bytes = 0,
              count = 0;
            const pending = [target];
            while (pending.length) {
              const dir = pending.pop()!;
              for (const entry of await readdir(dir, { withFileTypes: true })) {
                if (++count > 25000) throw new Error();
                const path = join(dir, entry.name);
                if (entry.isDirectory()) pending.push(path);
                else if (entry.isFile()) {
                  try {
                    bytes += (await lstat(path)).size;
                  } catch (error) {
                    if ((error as NodeJS.ErrnoException).code === "ENOENT")
                      continue;
                    throw error;
                  }
                  if (bytes > 250_000_000) throw new Error();
                }
              }
            }
          } catch {
            quota = true;
            controller.abort();
          } finally {
            budgetPromise = undefined;
          }
        })();
        return budgetPromise;
      };
      monitor = setInterval(() => void budget(), 500);
      const env = {
        ...process.env,
        GIT_TERMINAL_PROMPT: "0",
        GCM_INTERACTIVE: "never",
        GIT_LFS_SKIP_SMUDGE: "1",
      };
      await this.execute("git", cloneArgs(task.url, target), {
        cwd: task.parent,
        env,
        signal: controller.signal,
        timeout: 120000,
        limit: 128000,
      });
      // Checkout ignores user/system filter definitions and never runs project hooks.
      await this.execute("git", checkoutArgs(target), {
        cwd: task.parent,
        env: {
          ...env,
          GIT_CONFIG_GLOBAL: process.platform === "win32" ? "NUL" : "/dev/null",
          GIT_CONFIG_NOSYSTEM: "1",
        },
        signal: controller.signal,
        timeout: 30000,
        limit: 128000,
      });
      if (monitor) {
        clearInterval(monitor);
        monitor = undefined;
      }
      await budget();
      if (
        controller.signal.aborted ||
        this.store.one<ProjectTask>(
          "SELECT * FROM project_tasks WHERE id=?",
          task.id,
        )?.status !== "running"
      )
        throw new DomainError("Clone cancelled.");
      if ((await realpath(target)) !== target)
        throw new DomainError("Destination changed during clone.");
      if (
        controller.signal.aborted ||
        this.store.one<ProjectTask>(
          "SELECT * FROM project_tasks WHERE id=?",
          task.id,
        )?.status !== "running"
      )
        throw new DomainError("Clone cancelled.");
      this.store.transaction(() => {
        const result = this.service.registerProject(task.name, target, "");
        this.store.run(
          "UPDATE project_tasks SET status='succeeded',project_id=?,updated=? WHERE id=?",
          result.id,
          now(),
          task.id,
        );
        this.service.projectAnalysis.queue(result.id);
      });
    } catch (error) {
      if (monitor) {
        clearInterval(monitor);
        monitor = undefined;
      }
      await budgetPromise;
      let cleaned = false;
      if (owner) {
        try {
          const info = await lstat(target);
          if (
            info.ino === owner.ino &&
            info.dev === owner.dev &&
            !info.isSymbolicLink()
          ) {
            await rm(target, { recursive: true, force: true });
            cleaned = true;
          }
        } catch {}
      }
      const message = quota
        ? "Clone exceeded the 250 MB / 25,000 entry limit."
        : error instanceof DomainError
          ? error.message
          : error instanceof ProcessFailure && error.kind === "not_installed"
            ? "Git is not installed or not on PATH."
            : error instanceof ProcessFailure && error.kind === "timeout"
              ? "Clone timed out. Check the connection and retry."
              : controller.signal.aborted
                ? "Clone cancelled."
                : "Git could not clone this repository. Check the HTTPS URL, network and native Git authentication; then retry.";
      this.store.run(
        "UPDATE project_tasks SET status=CASE WHEN status='cancelled' THEN status ELSE 'failed' END,error=?,updated=? WHERE id=?",
        message +
          (owner && !cleaned ? " Partial folder kept for inspection." : ""),
        now(),
        task.id,
      );
    } finally {
      if (monitor) clearInterval(monitor);
      this.controllers.delete(task.id);
      void this.dispatch();
    }
  }
  cancel(taskId: string) {
    const task = this.service.must(
      this.store.one<ProjectTask>(
        "SELECT * FROM project_tasks WHERE id=?",
        taskId,
      ),
    );
    if (!["queued", "running"].includes(task.status)) return { ok: true };
    this.store.run(
      "UPDATE project_tasks SET status='cancelled',updated=? WHERE id=?",
      now(),
      taskId,
    );
    this.controllers.get(taskId)?.abort();
    return { ok: true };
  }
  async stop() {
    this.stopping = true;
    for (const taskId of this.controllers.keys()) this.cancel(taskId);
    while (this.controllers.size) await new Promise((r) => setTimeout(r, 25));
  }
}
