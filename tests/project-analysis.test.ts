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
