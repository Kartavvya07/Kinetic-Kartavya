import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Store } from "../src/server/db";
import { LearningService } from "../src/modules/service";
import type { Module } from "../src/modules/types";
export function fixture() {
  const dir = mkdtempSync(join(tmpdir(), "kynetic-test-"));
  const root = join(dir, "project");
  mkdirSync(root);
  writeFileSync(join(root, "worker.ts"), "export const retries = 3;\n");
  const store = new Store(join(dir, "data"));
  const service = new LearningService(store);
  return {
    dir,
    root,
    store,
    service,
    close() {
      try {
        store.close();
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
  };
}
export async function moduleFixture() {
  const f = fixture();
  const p = (await f.service.perform({
    op: "project.add",
    name: "Synthetic queue",
    root: f.root,
    purpose: "Learn duplicate-safe jobs",
  })) as { id: string };
  const m = (await f.service.perform({
    op: "module.add",
    projectId: p.id,
    name: "Worker",
    purpose: "Retry a job safely",
    paths: ["worker.ts"],
  })) as { id: string };
  return { ...f, projectId: p.id, moduleId: m.id };
}
export async function adoptedFixture() {
  const f = await moduleFixture();
  const plan = (await f.service.perform({
    op: "plan.propose",
    moduleId: f.moduleId,
    revision: 0,
    topics: [
      { id: "retries", relevance: "Jobs can be redelivered." },
      { id: "idempotency", relevance: "Prevent repeated side effects." },
    ],
  })) as { id: string };
  await f.service.perform({
    op: "plan.adopt",
    moduleId: f.moduleId,
    planId: plan.id,
    revision: 0,
  });
  return {
    ...f,
    planId: plan.id,
    module: () =>
      f.store.one<Module>("SELECT * FROM modules WHERE id=?", f.moduleId)!,
  };
}
