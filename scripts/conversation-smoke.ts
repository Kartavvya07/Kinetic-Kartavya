import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Store } from "../src/server/db";
import { LearningService } from "../src/modules/service";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { configuredArgs, configuredTask } from "../src/agents/configured";
import { boundedProcess, ProcessFailure } from "../src/agents/process";
const directory = mkdtempSync(join(tmpdir(), "kynetic-conversation-smoke-"));
const store = new Store(directory),
  learning = new LearningService(store);
try {
  const c = (await learning.perform({
    op: "conversation.create",
    title: "Synthetic app-control smoke",
    provider: process.argv.includes("--antigravity")
      ? "antigravity"
      : process.argv.includes("--claude")
        ? "claude"
        : "codex",
    profile: "",
    moduleIds: [],
    sourceIds: [],
    jobIds: [],
  })) as { id: string };
  const t = (await learning.perform({
    op: "conversation.send",
    conversationId: c.id,
    key: randomUUID(),
    message:
      "Create a goal titled Synthetic Python foundations with outcome Explain basic Python values, loops, collections, and functions. Use basic depth. This explicitly authorizes creating this one goal. Do not use any external tools or change anything else.",
    executeRequested: true,
  })) as { id: string };
  while (
    ["queued", "running"].includes(learning.conversations.turn(t.id).status)
  )
    await new Promise((r) => setTimeout(r, 100));
  const turn = learning.conversations.turn(t.id);
  if (turn.status !== "succeeded")
    throw new Error(`Conversation unavailable: ${turn.error}`);
  const goals = learning.planner.view().goals;
  if (goals.length !== 1 || goals[0].title !== "Synthetic Python foundations")
    throw new Error(
      "Agent response did not execute the requested validated goal action.",
    );
  console.log(
    "Configured-agent conversation -> validated shared action -> persisted goal: passed (synthetic data only).",
  );
  if (process.argv.includes("--antigravity")) {
    await assert.rejects(
      boundedProcess(
        "agy",
        [
          ...configuredArgs("antigravity", ""),
          "--model",
          "kynetic-invalid-smoke-model",
        ],
        {
          cwd: directory,
          input:
            JSON.stringify({
              event: "user",
              message: { content: "Synthetic connection check only." },
            }) + "\n",
          timeout: 15000,
        },
      ),
      (error: unknown) =>
        error instanceof ProcessFailure && error.kind === "process_failed",
    );
    await assert.rejects(
      configuredTask(
        "antigravity",
        "",
        'No tools. Return only JSON {"ok":true}.',
        directory,
        AbortSignal.timeout(500),
      ),
      (error: unknown) =>
        error instanceof ProcessFailure && error.kind === "cancelled",
    );
    console.log(
      "Antigravity invalid-model failure and local process cancellation: passed.",
    );
  }
} finally {
  await learning.conversations.stop();
  store.close();
  rmSync(directory, { recursive: true, force: true });
}
