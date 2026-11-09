import test from "node:test";
import assert from "node:assert/strict";
import { backup, DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import { writeFileSync, mkdirSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { adoptedFixture } from "./helpers";
import { restoreDatabase } from "../src/server/restore";
import { Gateway } from "../src/agents/gateway";
import { id, now } from "../src/server/db";

test("consistent backup restores snapshots; deletion intent blocks older backups", async () => {
  const f = await adoptedFixture();
  try {
    const path = join(f.dir, "backup.sqlite");
    await backup(f.store.db, path);
    const copy = new DatabaseSync(path, { readOnly: true });
    assert.equal(copy.prepare("SELECT COUNT(*) n FROM snapshots").get()?.n, 1);
    copy.close();
    await f.service.perform({ op: "project.remove", projectId: f.projectId });
    await assert.rejects(
      () => restoreDatabase(f.store.directory, path),
      /predates a source deletion/,
    );
    const after = join(f.dir, "after.sqlite");
    await backup(f.store.db, after);
    await restoreDatabase(f.store.directory, after);
  } finally {
    f.close();
  }
});
test("real MCP stdio transport initializes and rejects revoked grant", async () => {
  const f = await adoptedFixture();
  let client: Client | undefined;
  try {
    const grant = (await f.service.perform({
      op: "grant.create",
      moduleId: f.moduleId,
      permissions: ["learning:read", "evidence:write"],
      days: 1,
    })) as { id: string };
    const env = Object.fromEntries(
      Object.entries(process.env).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string",
      ),
    );
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: ["--import", "tsx", "src/mcp/main.ts", "--grant", grant.id],
      cwd: process.cwd(),
      env: { ...env, KYNETIC_DATA_DIR: f.store.directory },
      stderr: "pipe",
    });
    client = new Client({ name: "synthetic-mcp-client", version: "1.0.0" });
    await client.connect(transport);
    assert.equal((await client.listTools()).tools.length, 7);
    const context = await client.callTool({
      name: "get_learning_context",
      arguments: {},
    });
    assert(!context.isError);
    assert(JSON.stringify(context).includes("Worker"));
    assert(!JSON.stringify(context).includes("correct"));
    const report = await client.callTool({
      name: "submit_learning_evidence",
      arguments: { key: id(), report: "Synthetic report", assistance: "ai" },
    });
    assert(!report.isError);
    assert.equal((await f.service.history()).length, 0);
    await f.service.perform({ op: "grant.revoke", grantId: grant.id });
    assert.equal(
      (await client.callTool({ name: "get_learning_context", arguments: {} }))
        .isError,
      true,
    );
  } finally {
    await client?.close();
    f.close();
  }
});
test("durable runs recover as interrupted; queued stale runs cannot publish", async () => {
  const f = await adoptedFixture();
  try {
    const runId = id(),
      m = f.module();
    f.store.run(
      "INSERT INTO runs VALUES (?,?,?,?,?,?,?,?,?,?,?)",
      runId,
      m.id,
      m.snapshot_id,
      m.revision,
      "codex",
      "topics",
      "running",
      null,
      null,
      now(),
      now(),
    );
    const gateway = new Gateway(f.store, f.service);
    assert.equal(
      f.store.one<{ error: string }>(
        "SELECT error FROM runs WHERE id=?",
        runId,
      )!.error,
      "interrupted_by_restart",
    );
    f.store.run("UPDATE runs SET status='queued' WHERE id=?", runId);
    writeFileSync(join(f.root, "worker.ts"), "changed source");
    await gateway.dispatch();
    assert.equal(
      f.store.one<{ status: string }>(
        "SELECT status FROM runs WHERE id=?",
        runId,
      )!.status,
      "failed",
    );
    assert.equal(
      f.store.all("SELECT id FROM plans WHERE status='proposed'").length,
      0,
    );
    await gateway.stop();
  } finally {
    f.close();
  }
});

test("late agent output cannot publish after refresh or cancellation", async () => {
  const f = await adoptedFixture();
  const previous = process.env.PATH;
  let gateway: Gateway | undefined;
  try {
    const bin = join(f.dir, "bin");
    mkdirSync(bin);
    const payload = JSON.stringify({
      type: "item.completed",
      item: {
        type: "agent_message",
        text: JSON.stringify({
          topics: [{ id: "retries", relevance: "Synthetic retry rationale" }],
        }),
      },
    });
    writeFileSync(
      join(bin, "codex"),
      `#!${process.execPath}
if(process.argv.includes('--version')){console.log('codex-cli 0.167.0');process.exit(0)}
process.stdin.resume();process.stdin.on('end',()=>setTimeout(()=>console.log(${JSON.stringify(payload)}),200));`,
      { mode: 0o700 },
    );
    process.env.PATH = bin + ":" + previous;
    gateway = new Gateway(f.store, f.service);
    const run = await gateway.start(f.moduleId, "codex", "topics");
    await f.service.perform({
      op: "module.refresh",
      moduleId: f.moduleId,
      revision: f.module().revision,
      paths: ["worker.ts"],
    });
    for (let i = 0; i < 100 && gateway.controllers.size; i++)
      await new Promise((r) => setTimeout(r, 25));
    assert.equal(
      f.store.one<{ status: string }>(
        "SELECT status FROM runs WHERE id=?",
        run.id,
      )!.status,
      "stale",
    );
    assert.equal(
      f.store.all("SELECT id FROM plans WHERE status='proposed'").length,
      0,
    );
    const cancelled = await gateway.start(f.moduleId, "codex", "guidance");
    gateway.cancel(cancelled.id);
    for (let i = 0; i < 100 && gateway.controllers.size; i++)
      await new Promise((r) => setTimeout(r, 25));
    assert.equal(
      f.store.one<{ status: string; result: string | null }>(
        "SELECT status,result FROM runs WHERE id=?",
        cancelled.id,
      )!.result,
      null,
    );
  } finally {
    await gateway?.stop();
    process.env.PATH = previous;
    f.close();
  }
});
