import test from "node:test";
import http from "node:http";
import assert from "node:assert/strict";
import { fixture } from "./helpers";
import { createRuntime } from "../src/server/runtime";
import { boundedProcess } from "../src/agents/process";
import { taskArgs, extractPayload } from "../src/agents/gateway";
import { configuredArgs } from "../src/agents/configured";
import { Conversations } from "../src/agents/conversations";
import { responsePreview } from "../src/agents/conversation-stream";

test("local service rejects unauthenticated requests, cross-origin access, bad hosts and mutation CSRF", async () => {
  const f = fixture();
  const runtime = await createRuntime({ store: f.store });
  try {
    assert.equal((await fetch(`${runtime.origin}/api/state`)).status, 401);
    assert.equal(
      (await fetch(`${runtime.origin}/connect?key=wrong`)).status,
      403,
    );
    const connect = await fetch(
      `${runtime.origin}/connect?key=${runtime.bootstrap}`,
      { redirect: "manual" },
    );
    assert.equal(connect.status, 303);
    const cookie = connect.headers.get("set-cookie")!.split(";")[0];
    assert.equal(
      (await fetch(`${runtime.origin}/api/state`, { headers: { cookie } }))
        .status,
      200,
    );
    assert.equal(
      (
        await fetch(`${runtime.origin}/api/state`, {
          headers: { cookie, origin: "https://unrelated.example" },
        })
      ).status,
      403,
    );
    const hostStatus = await new Promise<number>((resolve) => {
      const request = http.request(
        `${runtime.origin}/api/state`,
        { headers: { cookie, host: "evil.example" } },
        (response) => {
          response.resume();
          resolve(response.statusCode!);
        },
      );
      request.end();
    });
    assert.equal(hostStatus, 403);
    assert.equal(
      (
        await fetch(`${runtime.origin}/api/action`, {
          method: "POST",
          headers: { cookie, "content-type": "application/json" },
          body: "{}",
        })
      ).status,
      403,
    );
    const response = await fetch(`${runtime.origin}/api/action`, {
      method: "POST",
      headers: {
        cookie,
        origin: runtime.origin,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        op: "setup",
        name: "Synthetic",
        defaultAgent: "none",
      }),
    });
    assert.equal(response.status, 200);
  } finally {
    await runtime.close();
    f.close();
  }
});

test("conversation progress streams before completion and ends on cancellation", async () => {
  const f = fixture();
  const runtime = await createRuntime({ store: f.store });
  const learning = runtime.service;
  let publish!: () => void;
  const ready = new Promise<void>((resolve) => {
    learning.conversations = new Conversations(
      f.store,
      learning,
      async (_provider, _profile, _prompt, _cwd, signal, _model, observe) => {
        publish = () =>
          observe?.({ text: "Partial reply", summary: "A summary" });
        resolve();
        await new Promise<void>((done) =>
          signal.addEventListener("abort", () => done(), { once: true }),
        );
        return { response: "Must not be published", actions: [] };
      },
    );
  });
  try {
    const conversation = (await learning.perform({
      op: "conversation.create",
      title: "Synthetic streamed conversation",
      provider: "codex",
      profile: "",
      moduleIds: [],
      sourceIds: [],
      jobIds: [],
    })) as { id: string };
    const turn = (await learning.perform({
      op: "conversation.send",
      conversationId: conversation.id,
      key: crypto.randomUUID(),
      message: "Stream a reply.",
      executeRequested: false,
    })) as { id: string };
    await ready;
    const url = `${runtime.origin}/api/conversation-progress?turn=${turn.id}`;
    assert.equal((await fetch(url)).status, 401);
    const connect = await fetch(
      `${runtime.origin}/connect?key=${runtime.bootstrap}`,
      { redirect: "manual" },
    );
    const cookie = connect.headers.get("set-cookie")!.split(";")[0];
    const connection = await fetch(url, {
      headers: { cookie },
      signal: AbortSignal.timeout(5000),
    });
    assert.match(
      connection.headers.get("content-type")!,
      /^text\/event-stream/,
    );
    const reader = connection
      .body!.pipeThrough(new TextDecoderStream())
      .getReader();
    assert.match((await reader.read()).value!, /"stage":"thinking"/);
    publish();
    assert.match(
      (await reader.read()).value!,
      /"text":"Partial reply","summary":"A summary"/,
    );
    assert.equal(learning.conversations.turn(turn.id).response, null);
    await learning.perform({ op: "conversation.cancel", turnId: turn.id });
    assert.match((await reader.read()).value!, /event: settled/);
    assert.equal((await reader.read()).done, true);
    assert.equal(learning.conversations.turn(turn.id).status, "cancelled");
    assert.equal(learning.conversations.turn(turn.id).response, null);
    assert.doesNotMatch(
      await (await fetch(url, { headers: { cookie } })).text(),
      /Partial reply/,
    );
  } finally {
    await runtime.close();
    f.close();
  }
});

test("partial reply JSON decodes only complete text characters and excludes action data", () => {
  assert.equal(responsePreview(String.raw`{"response":"a\n\uD83D`), "a\n");
  assert.equal(
    responsePreview(String.raw`{"response":"a\n\uD83D\uDE00`),
    "a\n😀",
  );
  assert.equal(
    responsePreview(
      String.raw`{"response":"Escaped \"quote\"", "actions": ["private"]}`,
    ),
    'Escaped "quote"',
  );
  assert.equal(responsePreview('{"actions":["private"]'), "");
});

test("process uses direct stdin and argv; output, timeout and cancellation bounded", async () => {
  const f = fixture();
  try {
    assert.equal(
      await boundedProcess(
        process.execPath,
        ["-e", "process.stdin.pipe(process.stdout)"],
        { cwd: f.dir, input: "$(touch never); `echo nope`" },
      ),
      "$(touch never); `echo nope`",
    );
    await assert.rejects(
      () =>
        boundedProcess(process.execPath, ["-e", "setTimeout(()=>{},10000)"], {
          cwd: f.dir,
          timeout: 30,
        }),
      /timeout/,
    );
    await assert.rejects(
      () =>
        boundedProcess(
          process.execPath,
          ["-e", 'console.log("a".repeat(10000))'],
          { cwd: f.dir, limit: 100 },
        ),
      /output_limit/,
    );
    const controller = new AbortController();
    setTimeout(() => controller.abort(), 30);
    await assert.rejects(
      () =>
        boundedProcess(process.execPath, ["-e", "setTimeout(()=>{},10000)"], {
          cwd: f.dir,
          signal: controller.signal,
        }),
      /cancelled/,
    );
    await assert.rejects(
      () =>
        boundedProcess("kynetic-nonexistent-executable", [], { cwd: f.dir }),
      /not_installed/,
    );
  } finally {
    f.close();
  }
});
test("adapter results reject malformed payloads and provider errors; no bypass flags", () => {
  assert.deepEqual(
    extractPayload(
      "codex",
      '{"type":"item.completed","item":{"type":"agent_message","text":"{\\"ok\\":true}"}}',
    ),
    { ok: true },
  );
  assert.throws(() => extractPayload("codex", "not json"));
  assert.throws(() =>
    extractPayload("claude", '{"is_error":true,"result":"failure"}'),
  );
  for (const provider of ["codex", "claude"] as const)
    assert(
      !taskArgs(provider).some((arg) =>
        /bypass|auto-approve|danger-full/.test(arg),
      ),
    );
});

test("Antigravity accepts only one successful final turn and retains restricted native execution", () => {
  const event = (result: unknown) =>
    JSON.stringify({ event: "result", result });
  const successful = event({ status: "SUCCESS", response: '{"ok":true}' });
  assert.deepEqual(
    extractPayload("antigravity", '{"event":"init"}\n' + successful),
    { ok: true },
  );
  assert.deepEqual(
    extractPayload(
      "antigravity",
      event({ status: "SUCCESS", structured_output: { ok: true } }),
    ),
    { ok: true },
  );
  for (const output of [
    "not json",
    '{"event":"init"}',
    successful + "\n" + successful,
    successful + '\n{"event":"step_update"}',
    event({ status: "ERROR", response: '{"ok":true}' }),
    event({ status: "SUCCESS", response: "not json" }),
  ])
    assert.throws(() => extractPayload("antigravity", output));
  const args = configuredArgs("antigravity", "personal");
  assert.ok(args.includes("--sandbox"));
  assert.ok(args.includes("--disable-slash-commands"));
  assert.ok(!args.includes("--print-timeout"));
  const settings = JSON.parse(args[args.indexOf("--settings") + 1]);
  assert.equal(settings.toolPermission, "strict");
  assert.equal(settings.allowNonWorkspaceAccess, false);
  assert.deepEqual(settings.permissions.deny, [
    "read_file(*)",
    "write_file(*)",
    "read_url(*)",
    "execute_url(*)",
    "command(*)",
    "mcp(*)",
  ]);
  assert.equal(args[args.indexOf("--agent") + 1], "personal");
  assert.equal(args[args.indexOf("--input-format") + 1], "stream-json");
  assert.ok(!args.some((arg) => /skip-permissions|auto-approve/.test(arg)));
});

test("browser mode opens plain page URLs, renews restarted sessions and retains request boundaries", async () => {
  const f = fixture();
  const handler = async (
    _req: http.IncomingMessage,
    res: http.ServerResponse,
  ) => {
    res.writeHead(200, { "content-type": "text/html" });
    res.end("<h1>Synthetic app page</h1>");
  };
  let runtime = await createRuntime({
    store: f.store,
    browserAccess: true,
    handler,
  });
  const navigation = {
    "sec-fetch-mode": "navigate",
    "sec-fetch-dest": "document",
    "sec-fetch-site": "none",
  };
  const request = (pathname: string, headers: Record<string, string> = {}) =>
    new Promise<{ status: number; headers: http.IncomingHttpHeaders }>(
      (resolve, reject) => {
        const req = http.get(
          `${runtime.origin}${pathname}`,
          { headers, agent: false },
          (res) => {
            res.resume();
            res.once("end", () =>
              resolve({ status: res.statusCode!, headers: res.headers }),
            );
          },
        );
        req.once("error", reject);
      },
    );
  try {
    const page = await request("/today?view=board", navigation);
    assert.equal(page.status, 303);
    assert.equal(page.headers.location, "/today?view=board");
    const cookie = page.headers["set-cookie"]![0].split(";")[0];
    assert.equal(
      (await request("/today?view=board", { ...navigation, cookie })).status,
      200,
    );
    assert.equal((await request("/api/state", { cookie })).status, 200);
    assert.equal((await request("/api/state", navigation)).status, 401);
    assert.equal((await request("/today")).status, 401);
    for (const headers of [
      { ...navigation, "sec-fetch-site": "cross-site" },
      { ...navigation, "sec-fetch-dest": "iframe" },
      { ...navigation, "sec-fetch-mode": "cors" },
      { ...navigation, origin: "https://unrelated.example" },
      { ...navigation, host: "evil.example" },
    ]) {
      const rejected = await request("/today", headers);
      assert.ok([401, 403].includes(rejected.status));
      assert.equal(rejected.headers["set-cookie"], undefined);
    }
    const localhost = `localhost:${new URL(runtime.origin).port}`;
    assert.equal(
      (await request("/today", { ...navigation, host: localhost })).status,
      303,
    );
    assert.equal(
      (
        await request("/api/state", {
          host: localhost,
          cookie,
          origin: `http://${localhost}`,
        })
      ).status,
      200,
    );
    assert.equal(
      (
        await request("/api/state", {
          host: localhost,
          cookie,
          origin: runtime.origin,
        })
      ).status,
      403,
    );
    const port = Number(new URL(runtime.origin).port);
    await runtime.close();
    runtime = await createRuntime({
      store: f.store,
      browserAccess: true,
      port,
      handler,
    });
    const restarted = await request("/roadmaps", { ...navigation, cookie });
    assert.equal(restarted.status, 303);
    assert.equal(restarted.headers.location, "/roadmaps");
    assert.notEqual(restarted.headers["set-cookie"]![0].split(";")[0], cookie);
  } finally {
    await runtime.close();
    f.close();
  }
});
