import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fixture } from "./helpers";
import { Conversations } from "../src/agents/conversations";
import {
  configuredArgs,
  type ConversationProvider,
} from "../src/agents/configured";
import { operations } from "../src/modules/contracts";
import { Store } from "../src/server/db";
import { installedModels } from "../src/agents/models";

async function settled(conversations: Conversations) {
  while (conversations.controllers.size)
    await new Promise((resolve) => setTimeout(resolve, 5));
}

test("agent/model switching snapshots each turn, preserves history and survives reopening", async () => {
  const f = fixture();
  const calls: {
    provider: string;
    profile: string;
    model: string;
    prompt: string;
  }[] = [];
  f.service.conversations = new Conversations(
    f.store,
    f.service,
    async (provider, profile, prompt, _cwd, _signal, model = "") => {
      calls.push({ provider, profile, model, prompt });
      return { response: `Synthetic reply ${calls.length}`, actions: [] };
    },
  );
  try {
    const conversations = f.service.conversations;
    const { id } = (await conversations.perform({
      op: "conversation.create",
      title: "Shared thread",
      provider: "codex",
      profile: "personal",
      model: "synthetic-code-model",
      moduleIds: [],
      sourceIds: [],
      jobIds: [],
    })) as { id: string };
    const firstInput = {
      op: "conversation.send" as const,
      conversationId: id,
      key: randomUUID(),
      message: "Explain this concept",
      executeRequested: false,
    };
    const first = (await conversations.perform(firstInput)) as { id: string };
    await settled(conversations);
    const next = {
      ...firstInput,
      key: randomUUID(),
      message: "Question the previous explanation",
      provider: "claude" as const,
      model: "sonnet",
    };
    const second = (await conversations.perform(next)) as { id: string };
    await settled(conversations);
    assert.deepEqual(
      calls.map(({ provider, profile, model }) => ({
        provider,
        profile,
        model,
      })),
      [
        {
          provider: "codex",
          profile: "personal",
          model: "synthetic-code-model",
        },
        { provider: "claude", profile: "", model: "sonnet" },
      ],
    );
    assert.match(calls[1].prompt, /Synthetic reply 1/);
    assert.match(calls[1].prompt, /Explain this concept/);
    assert.match(calls[1].prompt, /"agent":"codex"/);
    assert.equal(conversations.turn(first.id).provider, "codex");
    assert.equal(conversations.turn(first.id).model, "synthetic-code-model");
    assert.equal(conversations.turn(second.id).provider, "claude");
    assert.equal(conversations.conversation(id).provider, "claude");
    assert.equal(conversations.conversation(id).model, "sonnet");
    // Original request remains idempotent after another agent has answered.
    assert.deepEqual(await conversations.perform(firstInput), first);
    for (const patch of [
      { provider: "antigravity" as const },
      { model: "opus" },
      { profile: "other" },
    ])
      await assert.rejects(
        conversations.perform({ ...next, ...patch }),
        /Operation key already used/,
      );
    assert.equal(calls.length, 2);
    const third = (await conversations.perform({
      ...firstInput,
      key: randomUUID(),
      message: "Use the other agent's native defaults",
      provider: "antigravity",
    })) as { id: string };
    await settled(conversations);
    assert.equal(conversations.turn(third.id).profile, "");
    assert.equal(conversations.turn(third.id).model, "");
    assert.equal(conversations.turn(second.id).model, "sonnet");
    const reopened = new Store(f.store.directory);
    try {
      const durable = new Conversations(reopened, f.service);
      assert.equal(durable.conversation(id).provider, "antigravity");
      assert.equal(durable.view().conversationTurns.length, 3);
      assert.equal(durable.turn(first.id).profile, "personal");
      assert.equal(durable.turn(second.id).model, "sonnet");
      assert.equal(reopened.all("PRAGMA foreign_key_check").length, 0);
    } finally {
      reopened.close();
    }
    await conversations.perform({
      op: "conversation.remove",
      conversationId: id,
    });
    assert.equal(
      f.store.all("SELECT * FROM conversation_turn_agents").length,
      0,
    );
    assert.equal(f.store.all("SELECT * FROM conversation_settings").length, 0);
  } finally {
    await f.service.conversations.stop();
    f.close();
  }
});

test("editing a message uses its original context and agent while preserving its history and receipts", async () => {
  const f = fixture();
  const calls: { provider: string; model: string; history: string }[] = [];
  const c = new Conversations(
    f.store,
    f.service,
    async (provider, _profile, prompt, _cwd, _signal, model = "") => {
      const [history, request] = prompt
        .split("\nHISTORY ")
        .at(-1)!
        .split("\nUSER REQUEST ");
      const message = JSON.parse(request) as string;
      calls.push({ provider, model, history });
      return {
        response: `Reply to ${message}`,
        actions: message.includes("request")
          ? [
              {
                operation: JSON.stringify({
                  op: "goal.save",
                  title: message,
                  outcome: "Explain synthetic examples",
                  depth: "basic",
                }),
                reason: "Synthetic goal proposal",
              },
            ]
          : [],
      };
    },
  );
  f.service.conversations = c;
  try {
    const create = {
      op: "conversation.create" as const,
      title: "Synthetic edit thread",
      provider: "codex" as const,
      profile: "",
      model: "synthetic-codex",
      moduleIds: [],
      sourceIds: [],
      jobIds: [],
    };
    const { id } = (await c.perform(create)) as { id: string };
    const other = (await c.perform(create)) as { id: string };
    const send = {
      op: "conversation.send" as const,
      conversationId: id,
      executeRequested: true,
    };
    await c.perform({ ...send, key: randomUUID(), message: "Earlier context" });
    await settled(c);
    const original = (await c.perform({
      ...send,
      key: randomUUID(),
      message: "Original request",
    })) as { id: string };
    await settled(c);
    await c.perform({
      ...send,
      key: randomUUID(),
      message: "Later turn",
      provider: "claude",
      model: "sonnet",
    });
    await settled(c);
    const edit = {
      ...send,
      key: randomUUID(),
      message: "Revised request",
      revisesTurnId: original.id,
    };
    await assert.rejects(
      c.perform({ ...edit, conversationId: other.id }),
      /different conversation/,
    );
    const revised = (await c.perform(edit)) as { id: string };
    assert.deepEqual(await c.perform(edit), revised);
    await assert.rejects(
      c.perform({ ...edit, revisesTurnId: undefined }),
      /Operation key already used/,
    );
    await settled(c);
    assert.equal(calls.length, 4);
    assert.equal(calls[3].provider, "codex");
    assert.equal(calls[3].model, "synthetic-codex");
    assert.match(calls[3].history, /Earlier context/);
    assert.doesNotMatch(calls[3].history, /Original request|Later turn/);
    assert.equal(c.conversation(id).provider, "claude");
    assert.equal(c.turn(original.id).response, "Reply to Original request");
    assert.equal(c.turn(revised.id).response, "Reply to Revised request");
    assert.equal(c.turn(revised.id).original_turn_id, original.id);
    assert.equal(c.view().actionReceipts[0]?.turn_id, original.id);
    assert.deepEqual(
      f.service.planner.view().goals.map((goal) => goal.title),
      ["Original request"],
    );
    const reopened = new Store(f.store.directory);
    try {
      assert.equal(
        new Conversations(reopened, f.service).turn(revised.id)
          .original_turn_id,
        original.id,
      );
    } finally {
      reopened.close();
    }
    await c.perform({ op: "conversation.remove", conversationId: id });
    assert.equal(
      f.store.all("SELECT * FROM conversation_turn_edits").length,
      0,
    );
  } finally {
    await c.stop();
    f.close();
  }
});

test("running turns keep their model; retries preserve the failed turn's agent and model", async () => {
  const f = fixture();
  let finish: ((value: unknown) => void) | undefined;
  const calls: string[] = [];
  f.service.conversations = new Conversations(
    f.store,
    f.service,
    async (provider, _profile, _prompt, _cwd, _signal, model) => {
      calls.push(`${provider}:${model}`);
      return new Promise((resolve) => {
        finish = resolve;
      });
    },
  );
  const c = f.service.conversations;
  try {
    const { id } = (await c.perform({
      op: "conversation.create",
      title: "Retry",
      provider: "codex",
      profile: "",
      moduleIds: [],
      sourceIds: [],
      jobIds: [],
    })) as { id: string };
    const input = {
      op: "conversation.send" as const,
      conversationId: id,
      key: randomUUID(),
      message: "Synthetic request",
      provider: "claude" as const,
      model: "opus",
      executeRequested: false,
    };
    const turn = (await c.perform(input)) as { id: string };
    while (!finish) await new Promise((resolve) => setTimeout(resolve, 5));
    await assert.rejects(
      c.perform({
        ...input,
        key: randomUUID(),
        provider: "antigravity",
        model: "other",
      }),
      /busy/,
    );
    assert.equal(c.conversation(id).provider, "claude");
    finish({ response: "", actions: [] });
    await settled(c);
    assert.equal(c.turn(turn.id).status, "failed");
    // Simulate subsequent default selection, ensuring retry uses its own snapshot.
    f.store.run(
      "UPDATE conversations SET provider='antigravity' WHERE id=?",
      id,
    );
    f.store.run(
      "UPDATE conversation_settings SET model='different' WHERE conversation_id=?",
      id,
    );
    finish = undefined;
    const retry = (await c.perform({
      op: "conversation.retry",
      turnId: turn.id,
    })) as { id: string };
    while (!finish) await new Promise((resolve) => setTimeout(resolve, 5));
    assert.equal(c.turn(retry.id).model, "opus");
    assert.equal(c.turn(retry.id).provider, "claude");
    await c.perform({ op: "conversation.cancel", turnId: retry.id });
    (finish as (value: unknown) => void)({
      response: "Late result",
      actions: [],
    });
    await settled(c);
    assert.equal(c.turn(retry.id).status, "cancelled");
    assert.equal(c.turn(retry.id).response, null);
    assert.deepEqual(calls, ["claude:opus", "claude:opus"]);
  } finally {
    await c.stop();
    f.close();
  }
});

test("schema-2 conversations migrate without losing records or relabelling original turns", () => {
  const f = fixture();
  const directory = join(f.dir, "legacy");
  mkdirSync(directory);
  const db = new DatabaseSync(join(directory, "kynetic.sqlite"));
  const id = randomUUID(),
    turn = randomUUID(),
    date = new Date().toISOString();
  db.exec(readFileSync("migrations/001_initial.sql", "utf8"));
  db.exec(readFileSync("migrations/002_expansion.sql", "utf8"));
  db.prepare("INSERT INTO conversations VALUES (?,?,?,?,?,?)").run(
    id,
    "Existing thread",
    "codex",
    "existing",
    '{"moduleIds":[],"sourceIds":[],"jobIds":[]}',
    date,
  );
  db.prepare("INSERT INTO conversation_turns VALUES (?,?,?,?,?,?,?,?,?,?)").run(
    turn,
    id,
    randomUUID(),
    "Original",
    "succeeded",
    "Keep this response",
    "[]",
    null,
    date,
    date,
  );
  db.close();
  try {
    for (let i = 0; i < 2; i++) {
      const store = new Store(directory);
      try {
        const c = new Conversations(store, f.service);
        assert.equal(c.turn(turn).response, "Keep this response");
        assert.equal(c.turn(turn).provider, "codex");
        assert.equal(c.turn(turn).profile, "existing");
        assert.equal(c.turn(turn).model, "");
        assert.equal(
          store.all("SELECT * FROM conversation_turn_agents").length,
          1,
        );
      } finally {
        store.close();
      }
    }
  } finally {
    f.close();
  }
});

test("model selection is bounded, validated and passed as one native argument", () => {
  for (const provider of [
    "codex",
    "claude",
    "antigravity",
  ] satisfies ConversationProvider[]) {
    const args = configuredArgs(
      provider,
      "native-profile",
      "vendor/model.v1:alias",
    );
    assert.equal(args[args.indexOf("--model") + 1], "vendor/model.v1:alias");
    assert.ok(args.includes("native-profile"));
    assert.ok(!configuredArgs(provider, "").includes("--model"));
    assert.ok(
      !args.some(
        (arg) => arg.includes("bypass") || arg.includes("skip-permissions"),
      ),
    );
  }
  const base = {
    op: "conversation.send",
    conversationId: randomUUID(),
    key: randomUUID(),
    message: "Synthetic",
    executeRequested: false,
  };
  for (const model of [
    "--model=other",
    "a b",
    "a\nb",
    "$(id)",
    "x".repeat(201),
  ])
    assert.equal(operations.safeParse({ ...base, model }).success, false);
  for (const model of ["", "sonnet", "opus[1m]", "vendor/model.v1:alias"])
    assert.equal(operations.safeParse({ ...base, model }).success, true);
  assert.equal(
    operations.safeParse({ ...base, provider: "unsupported" }).success,
    false,
  );
});

test("native model discovery handshakes, bounds responses, cancels and handles missing installations", async () => {
  const f = fixture(),
    originalPath = process.env.PATH;
  const bin = join(f.dir, "bin");
  mkdirSync(bin);
  const fakeCodex = (body: string) =>
    writeFileSync(join(bin, "codex"), `#!${process.execPath}\n${body}`, {
      mode: 0o700,
    });
  try {
    process.env.PATH = bin;
    fakeCodex(`const rl=require('node:readline').createInterface({input:process.stdin});
      rl.on('line',line=>{const m=JSON.parse(line);if(m.id===1)console.log(JSON.stringify({id:1,result:{}}));
      if(m.id===2)console.log(JSON.stringify({id:2,result:{data:[{model:'synthetic-model',displayName:'Synthetic model'},{model:'hidden-model',displayName:'Hidden',hidden:true}]}}));});`);
    const catalog = await installedModels(
      "codex",
      "",
      f.dir,
      new AbortController().signal,
    );
    assert.deepEqual(catalog, {
      source: "installed",
      models: [{ id: "synthetic-model", label: "Synthetic model" }],
    });
    writeFileSync(
      join(bin, "agy"),
      `#!${process.execPath}\nconsole.log('synthetic-gemini\\tSynthetic Gemini (High)');\nconsole.log('synthetic-other  Synthetic Other');`,
      { mode: 0o700 },
    );
    assert.deepEqual(
      await installedModels(
        "antigravity",
        "",
        f.dir,
        new AbortController().signal,
      ),
      {
        source: "installed",
        models: [
          { id: "synthetic-gemini", label: "Synthetic Gemini (High)" },
          { id: "synthetic-other", label: "Synthetic Other" },
        ],
      },
    );
    fakeCodex(
      "process.stdout.write('x'.repeat(256001));setInterval(()=>{},1000);",
    );
    await assert.rejects(
      installedModels("codex", "", f.dir, new AbortController().signal),
      /output_limit/,
    );
    fakeCodex("setInterval(()=>{},1000);");
    await assert.rejects(
      installedModels("codex", "", f.dir, AbortSignal.timeout(50)),
      /cancelled/,
    );
    fakeCodex("console.log('not-json');setInterval(()=>{},1000);");
    await assert.rejects(
      installedModels("codex", "", f.dir, new AbortController().signal),
      /Invalid model discovery/,
    );
    process.env.PATH = join(f.dir, "missing-bin");
    const unavailable = await f.service.conversations.perform({
      op: "conversation.models",
      provider: "codex",
      profile: "",
    });
    assert.equal((unavailable as { source: string }).source, "unavailable");
    assert.match(
      (unavailable as { reason: string }).reason,
      /Codex is not installed/,
    );
    process.env.PATH = bin;
    writeFileSync(
      join(bin, "claude"),
      `#!${process.execPath}\nconsole.log('2.1.synthetic');`,
      { mode: 0o700 },
    );
    const aliases = await installedModels(
      "claude",
      "",
      f.dir,
      new AbortController().signal,
    );
    assert.equal(aliases.source, "aliases");
    assert.equal(
      aliases.models.some((m) => m.id === "sonnet"),
      true,
    );
  } finally {
    if (originalPath === undefined) delete process.env.PATH;
    else process.env.PATH = originalPath;
    await f.service.conversations.stop();
    f.close();
  }
});
