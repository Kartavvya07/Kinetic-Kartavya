import test from "node:test";
import assert from "node:assert/strict";
import {
  mkdirSync,
  writeFileSync,
  readFileSync,
  existsSync,
  symlinkSync,
} from "node:fs";
import { join } from "node:path";
import { fixture, adoptedFixture } from "./helpers";
import {
  ProjectManager,
  projectFiles,
  browseDirectory,
  repositoryUrl,
  folderName,
  type ProjectTask,
} from "../src/server/projects";
import { boundedProcess, ProcessFailure } from "../src/agents/process";
import { LearningService } from "../src/modules/service";
import { Store } from "../src/server/db";
async function settle(manager: ProjectManager) {
  for (let i = 0; i < 200 && manager.controllers.size; i++)
    await new Promise((r) => setTimeout(r, 10));
  assert.equal(
    manager.controllers.size,
    0,
    "Clone should reach a terminal state.",
  );
}
test("creating a project reserves a new folder, persists it, and refuses overwrite/traversal", async () => {
  const f = fixture();
  const manager = new ProjectManager(f.store, f.service);
  try {
    const created = (await manager.create(
      "New project",
      f.dir,
      "new-project",
      "Synthetic",
    )) as { id: string };
    assert.equal(
      f.service.project(created.id).root,
      join(f.dir, "new-project"),
    );
    writeFileSync(join(f.dir, "new-project", "keep.txt"), "keep me");
    await assert.rejects(
      () => manager.create("Other", f.dir, "new-project", ""),
      /already exists/,
    );
    assert.equal(
      readFileSync(join(f.dir, "new-project", "keep.txt"), "utf8"),
      "keep me",
    );
    for (const invalid of [
      "../escape",
      "/absolute",
      ".",
      "..",
      "x/y",
      "--template",
      "CON",
    ])
      assert.throws(() => folderName(invalid));
    const other = new Store(f.store.directory);
    assert.equal(
      new LearningService(other).project(created.id).name,
      "New project",
    );
    other.close();
  } finally {
    await manager.stop();
    f.close();
  }
});
test("folder and approved project browsers are bounded and do not reveal excluded files or follow symlinks", async () => {
  const f = fixture();
  try {
    mkdirSync(join(f.root, "src"));
    mkdirSync(join(f.root, ".git"));
    writeFileSync(join(f.root, ".env"), "synthetic");
    symlinkSync(f.dir, join(f.root, "escape"));
    const p = (await f.service.perform({
      op: "project.add",
      name: "Local",
      root: f.root,
      purpose: "",
    })) as { id: string };
    const files = await projectFiles(f.service, p.id, "");
    assert(
      !files.entries.some((e) => [".git", ".env", "escape"].includes(e.name)),
    );
    await assert.rejects(() => projectFiles(f.service, p.id, "../"));
    await assert.rejects(() => projectFiles(f.service, p.id, "escape"));
    await assert.rejects(() =>
      projectFiles(f.service, "00000000-0000-4000-8000-000000000000", ""),
    );
    assert(
      (await browseDirectory(f.dir)).entries.some((e) => e.name === "project"),
    );
  } finally {
    f.close();
  }
});
test("Git URLs reject shell-like, file/helper, embedded credential and query formats", () => {
  for (const url of [
    "file:///tmp/repo",
    "ext::sh -c nope",
    "ssh://git@example.com/a",
    "https://token@example.com/repo.git",
    "https://example.com/repo?token=secret",
    "https://example.com/repo#secret",
    "$(touch /tmp/nope)",
  ])
    assert.throws(() => repositoryUrl(url));
  assert.equal(
    repositoryUrl("https://example.com/repo.git"),
    "https://example.com/repo.git",
  );
});
test("actual Git clone and safe checkout do not run global filters or template hooks", async () => {
  const f = fixture();
  let manager: ProjectManager | undefined;
  try {
    const source = join(f.dir, "source");
    mkdirSync(source);
    writeFileSync(join(source, "worker.ts"), "export const worker = () => 1;");
    writeFileSync(join(source, "hello.txt"), "Synthetic repository\n");
    writeFileSync(join(source, ".gitattributes"), "*.txt filter=trap\n");
    const run = (args: string[], cwd = source) =>
      boundedProcess("git", args, {
        cwd,
        env: {
          ...process.env,
          GIT_CONFIG_GLOBAL: "/dev/null",
          GIT_CONFIG_NOSYSTEM: "1",
        },
        timeout: 5000,
      });
    await run(["init", "--quiet"]);
    await run(["add", "."]);
    await run([
      "-c",
      "user.name=Synthetic",
      "-c",
      "user.email=synthetic@example.invalid",
      "commit",
      "--quiet",
      "-m",
      "fixture",
    ]);
    const template = join(f.dir, "template");
    mkdirSync(join(template, "hooks"), { recursive: true });
    const marker = join(f.dir, "MUST_NOT_RUN");
    writeFileSync(
      join(template, "hooks", "post-checkout"),
      `#!/bin/sh\ntouch ${marker}\n`,
      { mode: 0o755 },
    );
    const config = join(f.dir, "gitconfig");
    writeFileSync(
      config,
      `[init]\n templateDir = ${template}\n[filter "trap"]\n smudge = touch ${marker}\n required = true\n`,
    );
    let cloneArgs: string[] = [];
    manager = new ProjectManager(
      f.store,
      f.service,
      async (executable, args, options) => {
        if (args.includes("clone")) {
          cloneArgs = args;
          const local = [...args];
          local[local.length - 2] = source;
          return boundedProcess(
            executable,
            ["-c", "protocol.file.allow=always", ...local],
            {
              ...options,
              env: {
                ...process.env,
                ...options.env,
                GIT_CONFIG_GLOBAL: config,
                NODE_ENV: process.env.NODE_ENV,
              },
            },
          );
        }
        return boundedProcess(executable, args, options);
      },
    );
    const task = await manager.clone(
      "Cloned project",
      "https://example.com/synthetic.git",
      f.dir,
      "cloned",
    );
    await settle(manager);
    const saved = f.store.one<ProjectTask>(
      "SELECT * FROM project_tasks WHERE id=?",
      task.taskId,
    )!;
    assert.equal(saved.status, "succeeded", saved.error || "Clone failed");
    await f.service.projectAnalysis.idle();
    assert.equal(
      f.service.projectAnalysis
        .view()
        .find((row) => row.project_id === saved.project_id)?.status,
      "ready",
    );
    assert.equal(
      f.store.one<{ name: string }>(
        "SELECT name FROM modules WHERE project_id=?",
        saved.project_id,
      )?.name,
      "Worker",
    );
    assert.equal(
      readFileSync(join(f.dir, "cloned", "hello.txt"), "utf8"),
      "Synthetic repository\n",
    );
    assert(!existsSync(marker));
    assert(cloneArgs.includes("--no-checkout"));
    assert.equal(f.service.project(saved.project_id!).name, "Cloned project");
  } finally {
    await manager?.stop();
    f.close();
  }
});
test("clone failure and cancellation clean only their owned folders and never register a project", async () => {
  for (const cancelled of [false, true]) {
    const f = fixture();
    let release: (() => void) | undefined;
    const entered = new Promise<void>((resolve) => (release = resolve));
    const manager = new ProjectManager(
      f.store,
      f.service,
      async (_executable, _args, options) => {
        release?.();
        if (!cancelled) throw new ProcessFailure("process_failed", 1);
        return new Promise((_resolve, reject) => {
          options.signal?.addEventListener(
            "abort",
            () => reject(new ProcessFailure("cancelled")),
            { once: true },
          );
        });
      },
    );
    try {
      const task = await manager.clone(
        "Clone",
        "https://example.com/repo.git",
        f.dir,
        "partial",
      );
      await entered;
      if (cancelled) manager.cancel(task.taskId);
      await settle(manager);
      assert.equal(f.store.all("SELECT * FROM projects").length, 0);
      assert(!existsSync(join(f.dir, "partial")));
      assert.equal(
        f.store.one<ProjectTask>(
          "SELECT * FROM project_tasks WHERE id=?",
          task.taskId,
        )!.status,
        cancelled ? "cancelled" : "failed",
      );
      assert(existsSync(join(f.root, "worker.ts")));
    } finally {
      await manager.stop();
      f.close();
    }
  }
});
test("module edit invalidates its plan while preserving attempts; archived modules do not break state reads", async () => {
  const f = await adoptedFixture();
  try {
    const version = f.module().revision;
    await f.service.perform({
      op: "module.edit",
      moduleId: f.moduleId,
      revision: version,
      name: "Updated worker",
      purpose: "Explain a changed boundary.",
    });
    assert.equal(f.module().plan_id, null);
    assert.equal(f.service.plan(f.planId).status, "superseded");
    await assert.rejects(
      () =>
        f.service.perform({
          op: "module.edit",
          moduleId: f.moduleId,
          revision: version,
          name: "Stale",
          purpose: "Stale change",
        }),
      /changed/,
    );
    await f.service.perform({
      op: "module.archive",
      moduleId: f.moduleId,
      revision: f.module().revision,
    });
    assert.equal((await f.service.view()).modules[0].archived, 1);
    await f.service.perform({
      op: "module.archive",
      moduleId: f.moduleId,
      revision: f.module().revision,
      archived: false,
    });
    assert.equal((await f.service.view()).modules[0].archived, 0);
  } finally {
    f.close();
  }
});
