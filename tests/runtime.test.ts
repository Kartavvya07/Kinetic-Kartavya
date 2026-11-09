import test from "node:test";
import http from "node:http";
import assert from "node:assert/strict";
import { fixture } from "./helpers";
import { createRuntime } from "../src/server/runtime";
import { boundedProcess } from "../src/agents/process";
import { taskArgs, extractPayload } from "../src/agents/gateway";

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
