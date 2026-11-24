import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync, symlinkSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { Adaptive } from "../src/modules/adaptive";
import type { Operation } from "../src/modules/contracts";
import type { Module, FileSnapshot } from "../src/modules/types";
import { json } from "../src/server/db";
import { fixture } from "./helpers";

function write(root: string, path: string, text: string) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

test("project analysis finds application layers, services and feature boundaries using bounded local snapshots", async () => {
  const f = fixture();
  const analysis = f.service.projectAnalysis;
  try {
    write(
      f.root,
      "frontend/src/App.tsx",
      "export const App = () => <h1>Tasks</h1>",
    );
    write(f.root, "backend/src/index.ts", "export const app = express();");
    write(f.root, "ai/main.py", "def embed(text): return model.encode(text)");
    write(
      f.root,
      "services/search/src/index.ts",
      "export const search = () => [];",
    );
    write(
      f.root,
      "src/features/invoices/create.ts",
      "export const create = () => 1;",
    );
    write(
      f.root,
      "src/features/invoices/pay.ts",
      "export const pay = () => 2;",
    );
    write(f.root, "src/empty/not_a_module.py", " ");
    write(f.root, "node_modules/private/main.ts", "must not capture");
    write(f.root, ".hidden/main.ts", "must not capture");
    write(f.root, "frontend/src/api_key.ts", "must not capture");
    write(f.root, "backend/server.test.ts", "must not capture");
    write(f.dir, "outside.ts", "must not capture");
    symlinkSync(join(f.dir, "outside.ts"), join(f.root, "external.ts"));
    const { id } = (await f.service.perform({
      op: "project.add",
      name: "Task suite",
      root: f.root,
      purpose: "",
      analyze: true,
    })) as { id: string };
    const state = () => analysis.view().find((row) => row.project_id === id);
    assert.equal(state()?.status, "running");
    await analysis.idle();
    assert.equal(state()?.status, "ready", state()?.notice || undefined);
    const modules = () =>
      f.store.all<Module>(
        "SELECT * FROM modules WHERE project_id=? ORDER BY name",
        id,
      );
    assert.deepEqual(
      modules().map((module) => module.name),
      ["AI", "Backend", "Frontend", "Invoices", "Search", "Worker"],
    );
    const frontend = modules().find((module) => module.name === "Frontend")!;
    assert.deepEqual(json<string[]>(frontend.paths), ["frontend/src/App.tsx"]);
    assert.equal(
      json<FileSnapshot[]>(
        f.service.snapshot(frontend.snapshot_id!).files,
      )[0].content.includes("<h1>Tasks"),
      true,
    );
    const invoices = modules().find((module) => module.name === "Invoices")!;
    assert.deepEqual(json<string[]>(invoices.paths), [
      "src/features/invoices/create.ts",
      "src/features/invoices/pay.ts",
    ]);

    write(
      f.root,
      "frontend/src/App.tsx",
      "export const App = () => <h1>Updated</h1>",
    );
    rmSync(join(f.root, "ai"), { recursive: true });
    analysis.queue(id);
    await analysis.idle();
    const updated = f.service.module(frontend.id);
    assert.notEqual(updated.snapshot_id, frontend.snapshot_id);
    assert.equal(updated.revision, 1);
    assert.equal(modules().find((m) => m.name === "AI")!.archived, 1);
    analysis.queue(id);
    await analysis.idle();
    assert.equal(f.service.module(frontend.id).revision, 1);
    assert.equal(modules().length, 6);

    analysis.queue(id);
    analysis.cancel(id);
    await analysis.idle();
    assert.equal(state()?.status, "cancelled");
    await f.service.perform({ op: "project.remove", projectId: id });
    assert.equal(state(), undefined);
    assert.equal(modules().length, 0);
  } finally {
    await analysis.stop();
    f.close();
  }
});

test("one-module and all-module quizzes use pinned source snapshots and reject stale or foreign scope", async () => {
  const f = fixture();
  const analysis = f.service.projectAnalysis;
  const prompts: string[] = [];
  f.service.adaptive = new Adaptive(
    f.store,
    f.service,
    async (_, __, prompt) => {
      prompts.push(prompt);
      const scope = prompt.match(/ SCOPE (.+) CONTEXT /)![1];
      return {
        ...JSON.parse(scope),
        depth: "basic",
        prompt: "How would you explain one behavior in this module?",
        criterion: "Identify the behavior and reason for it.",
        expectedPoints: ["Use an example from the module source."],
        reason: "Check understanding of the selected module.",
      };
    },
  );
  const settle = async () => {
    while (f.service.adaptive.controllers.size)
      await new Promise((resolve) => setTimeout(resolve, 5));
  };
  try {
    write(f.root, "frontend/App.tsx", "export const renderedList = <ul />;");
    const { id: projectId } = (await f.service.perform({
      op: "project.add",
      name: "Taskboard",
      root: f.root,
      purpose: "",
      analyze: true,
    })) as { id: string };
    await analysis.idle();
    const modules = f.store.all<Module>(
      "SELECT * FROM modules WHERE project_id=? ORDER BY name",
      projectId,
    );
    assert.deepEqual(
      modules.map((module) => module.name),
      ["Frontend", "Worker"],
    );
    const start: Extract<Operation, { op: "practice.start" }> = {
      op: "practice.start",
      surface: "quiz",
      skills: ["Taskboard"],
      depth: "basic",
      mode: "assessed",
      sourceIds: [],
      jobId: null,
      projectId,
      moduleId: null,
      questionCount: 2,
    };
    const { id: allId } = (await f.service.perform({ ...start })) as {
      id: string;
    };
    await settle();
    const session = (id: string) =>
      f.service.adaptive
        .view()
        .adaptiveSessions.find((item) => item.id === id)!;
    assert.equal(session(allId).context.modules?.length, 2);
    const first = session(allId).questions[0];
    assert.equal(first.public.subtopic, "Frontend");
    assert.match(prompts[0], /renderedList/);
    assert.doesNotMatch(prompts[0], /retries = 3/);
    await f.service.perform({
      op: "practice.answer",
      sessionId: allId,
      key: randomUUID(),
      questionId: first.id,
      version: 1,
      value: "This component renders the list.",
      assistance: "none",
    });
    await f.service.perform({ op: "practice.next", sessionId: allId });
    await settle();
    assert.equal(session(allId).questions[1].public.subtopic, "Worker");
    assert.match(prompts[1], /retries = 3/);
    assert.doesNotMatch(prompts[1], /renderedList/);
    const { id: oneId } = (await f.service.perform({
      ...start,
      moduleId: modules[1].id,
      questionCount: 1,
    })) as { id: string };
    await settle();
    assert.equal(session(oneId).questions[0].public.subtopic, "Worker");
    assert.equal(session(oneId).context.modules?.length, 1);
    await assert.rejects(
      f.service.perform({
        ...start,
        projectId: randomUUID(),
        moduleId: modules[0].id,
      }),
      /selected project/,
    );
    write(f.root, "frontend/App.tsx", "export const updated = <main />;");
    await assert.rejects(
      f.service.adaptive.fresh(f.service.adaptive.session(allId)),
      /Source context changed/,
    );
    await f.service.adaptive.fresh(f.service.adaptive.session(oneId));
    await assert.rejects(
      f.service.perform({ ...start }),
      /Source context changed/,
    );
    const { profileSkills } = await f.service.view();
    assert.equal(
      profileSkills.some((skill) => skill.name === "taskboard"),
      false,
    );
    assert.deepEqual(
      profileSkills.find((skill) => skill.name === "typescript")
        ?.artifactContexts,
      [{ moduleId: modules[1].id, projectId }],
    );
    await f.service.perform({ op: "project.remove", projectId });
    assert.equal(session(allId), undefined);
    assert.equal(session(oneId), undefined);
  } finally {
    await analysis.stop();
    await f.service.adaptive.stop();
    f.close();
  }
});
