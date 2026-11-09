import test from "node:test";
import assert from "node:assert/strict";
import { writeFileSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { Store, json } from "../src/server/db";
import { capture } from "../src/server/files";
import { adoptedFixture, moduleFixture, fixture } from "./helpers";
import type { Question, Session, Job } from "../src/modules/types";
async function issued(f: Awaited<ReturnType<typeof adoptedFixture>>) {
  const result = (await f.service.perform({
    op: "assessment.issue",
    moduleId: f.moduleId,
    mode: "assessed",
  })) as { id: string };
  const session = f.store.one<Session>(
    "SELECT * FROM sessions WHERE id=?",
    result.id,
  )!;
  return { session, questions: json<Question[]>(session.questions) };
}

test("complete learning loop persists; reading does not create evidence; keys stay private", async () => {
  const f = await adoptedFixture();
  try {
    await f.service.perform({
      op: "resource.save",
      planId: f.planId,
      resourceId: "retries",
      read: true,
      note: "Reading is effort.",
    });
    assert.equal((await f.service.history()).length, 0);
    const { session, questions } = await issued(f);
    const view = await f.service.view();
    assert(!("correct" in view.sessions[0].questions[0]));
    assert(!("explanation" in view.sessions[0].questions[0]));
    const input = {
      op: "assessment.submit" as const,
      sessionId: session.id,
      key: randomUUID(),
      assistance: "none" as const,
      answers: questions.map((q) => ({
        questionId: q.id,
        version: 1 as const,
        value:
          q.type === "choice"
            ? q.correct!
            : "I would atomically record the job operation key alongside its effect and test recovery after a crash.",
      })),
    };
    const first = await f.service.perform(input);
    assert.deepEqual(await f.service.perform(input), first);
    assert.equal((await f.service.history()).length, 1);
    assert.equal(
      json<{ outcome: string }[]>((await f.service.history())[0].results).at(-1)
        ?.outcome,
      "ungradable",
    );
    await assert.rejects(
      () => f.service.perform({ ...input, assistance: "ai" }),
      /already submitted/,
    );
    f.store.close();
    const restarted = new Store(join(f.dir, "data"));
    assert.equal(restarted.all("SELECT * FROM attempts").length, 1);
    assert.equal(restarted.workspace, view.workspace);
    restarted.close();
  } finally {
    try {
      f.close();
    } catch {
      /* store closed during restart */
    }
  }
});
test("empty, foreign, wrong-type and unknown question answers cannot pass", async () => {
  const f = await adoptedFixture();
  try {
    const { session, questions } = await issued(f);
    const base = {
      op: "assessment.submit" as const,
      sessionId: session.id,
      key: randomUUID(),
      assistance: "unknown" as const,
      answers: questions.map((q) => ({
        questionId: q.id,
        version: 1 as const,
        value: q.type === "choice" ? 0 : "A saved explanation.",
      })),
    };
    await assert.rejects(
      () => f.service.perform({ ...base, answers: [] }),
      /each issued/,
    );
    await assert.rejects(
      () =>
        f.service.perform({
          ...base,
          answers: base.answers.map((a, i) =>
            i === 0
              ? {
                  ...a,
                  value:
                    "A long irrelevant paragraph containing all the right keywords",
                }
              : a,
          ),
        }),
      /issued choice/,
    );
    await assert.rejects(
      () =>
        f.service.perform({
          ...base,
          answers: base.answers.map((a, i) =>
            i === 0 ? { ...a, questionId: "unissued" } : a,
          ),
        }),
      /issued version/,
    );
    await assert.rejects(
      () =>
        f.service.perform({
          ...base,
          answers: base.answers.map((a, i) =>
            i === 2 ? { ...a, value: "" } : a,
          ),
        }),
      /explanation/,
    );
    assert.equal(f.store.all("SELECT * FROM attempts").length, 0);
    const keyless = questions.map((q) =>
      q.type === "choice" ? { ...q, correct: undefined } : q,
    );
    f.store.run(
      "UPDATE sessions SET questions=? WHERE id=?",
      JSON.stringify(keyless),
      session.id,
    );
    await assert.rejects(() => f.service.perform(base), /configuration/);
  } finally {
    f.close();
  }
});
test("source changes reject assessment publication; refresh preserves immutable attempts", async () => {
  const f = await adoptedFixture();
  try {
    const { session, questions } = await issued(f);
    const input = {
      op: "assessment.submit" as const,
      sessionId: session.id,
      key: randomUUID(),
      assistance: "none" as const,
      answers: questions.map((q) => ({
        questionId: q.id,
        version: 1 as const,
        value: q.type === "choice" ? q.correct! : "Explain changes.",
      })),
    };
    writeFileSync(join(f.root, "worker.ts"), "export const retries = 4;");
    await assert.rejects(
      () => f.service.perform(input),
      /Source context changed/,
    );
    writeFileSync(join(f.root, "worker.ts"), "export const retries = 3;\n");
    await f.service.perform(input);
    await f.service.perform({
      op: "module.refresh",
      moduleId: f.moduleId,
      revision: f.module().revision,
      paths: ["worker.ts"],
    });
    assert.equal((await f.service.history())[0].stale, true);
    assert.equal(f.store.all("SELECT * FROM attempts").length, 1);
  } finally {
    f.close();
  }
});
test("realpath containment, secret exclusions and missing sources; no fallback", async () => {
  const f = fixture();
  try {
    writeFileSync(join(f.dir, "outside.txt"), "private");
    writeFileSync(join(f.root, ".env"), "SECRET=synthetic");
    symlinkSync(join(f.dir, "outside.txt"), join(f.root, "escape.txt"));
    for (const path of ["../outside.txt", "escape.txt", ".env"])
      await assert.rejects(() => capture(f.root, [path]));
    writeFileSync(join(f.root, "big.txt"), "x".repeat(100001));
    await assert.rejects(() => capture(f.root, ["big.txt"]), /100 KB/);
    await assert.rejects(() => capture(f.root, ["missing.ts"]), /unavailable/);
  } finally {
    f.close();
  }
});
test("plan revisions and prerequisites enforced; foreign parent cannot be adopted", async () => {
  const f = await moduleFixture();
  try {
    await assert.rejects(
      () =>
        f.service.perform({
          op: "plan.propose",
          moduleId: f.moduleId,
          revision: 0,
          topics: [{ id: "idempotency", relevance: "Retries" }],
        }),
      /prerequisite/,
    );
    const p = (await f.service.perform({
      op: "plan.propose",
      moduleId: f.moduleId,
      revision: 0,
      topics: [{ id: "retries", relevance: "Delivery" }],
    })) as { id: string };
    await assert.rejects(
      () =>
        f.service.perform({
          op: "plan.adopt",
          moduleId: f.moduleId,
          planId: p.id,
          revision: 2,
        }),
      /view changed/,
    );
    const second = (await f.service.perform({
      op: "module.add",
      projectId: f.projectId,
      name: "Other",
      purpose: "Different scope",
      paths: ["worker.ts"],
    })) as { id: string };
    await assert.rejects(
      () =>
        f.service.perform({
          op: "plan.adopt",
          moduleId: second.id,
          planId: p.id,
          revision: 0,
        }),
      /current proposal/,
    );
  } finally {
    f.close();
  }
});
test("failed quiz is never satisfied JD coverage; unmapped requirements stay unknown", async () => {
  const f = await adoptedFixture();
  try {
    const { session, questions } = await issued(f);
    await f.service.perform({
      op: "assessment.submit",
      sessionId: session.id,
      key: randomUUID(),
      assistance: "unknown",
      answers: questions.map((q) => ({
        questionId: q.id,
        version: 1,
        value:
          q.type === "choice"
            ? (q.correct! + 1) % 3
            : "irrelevant text is not graded",
      })),
    });
    const added = (await f.service.perform({
      op: "job.add",
      title: "Queue engineer",
      description: "Build reliable retries\nFive years professional experience",
    })) as { id: string };
    let job = f.service.job(added.id);
    const reqs = json<{ id: string }[]>(job.requirements);
    await f.service.perform({
      op: "job.review",
      jobId: job.id,
      revision: 0,
      requirements: reqs.map((r, i) => ({
        id: r.id,
        topic: i === 0 ? "retries" : null,
        priority: "required",
        included: true,
      })),
    });
    job = f.service.job(job.id);
    const coverage = await f.service.coverage(job);
    assert.equal(coverage[0].state, "not demonstrated on this task");
    assert.equal(coverage[1].state, "unmapped / requires other evidence");
    await f.service.perform({
      op: "job.prepare",
      jobId: job.id,
      revision: 1,
      days: 10,
    });
    const interview = (await f.service.perform({
      op: "interview.start",
      jobId: job.id,
      moduleId: f.moduleId,
      mode: "coached",
    })) as { id: string };
    assert(interview.id);
    assert.equal(f.store.all<Job>("SELECT * FROM jobs").length, 1);
  } finally {
    f.close();
  }
});
test("MCP grants isolate modules, deduplicate reports, revoke access and never grade", async () => {
  const f = await adoptedFixture(),
    other = await moduleFixture();
  try {
    const grant = (await f.service.perform({
      op: "grant.create",
      moduleId: f.moduleId,
      permissions: ["learning:read", "evidence:write"],
      days: 1,
    })) as { id: string };
    const context = await f.service.mcp(grant.id, "get_learning_context", {});
    assert(!JSON.stringify(context).includes("correct"));
    assert(!JSON.stringify(context).includes("export const"));
    await assert.rejects(
      () => other.service.mcp(grant.id, "get_learning_context", {}),
      /Grant not found/,
    );
    await assert.rejects(
      () => f.service.mcp(grant.id, "get_module_resources", {}),
      /insufficient/,
    );
    const input = {
      key: randomUUID(),
      report: "An agent claims the worker is complete.",
      assistance: "ai",
    };
    const first = await f.service.mcp(
      grant.id,
      "submit_learning_evidence",
      input,
    );
    assert.deepEqual(
      await f.service.mcp(grant.id, "submit_learning_evidence", input),
      first,
    );
    assert.equal((await f.service.history()).length, 0);
    await assert.rejects(
      () =>
        f.service.mcp(grant.id, "submit_learning_evidence", {
          ...input,
          report: "Different",
        }),
      /different content/,
    );
    await f.service.perform({ op: "grant.revoke", grantId: grant.id });
    await assert.rejects(
      () => f.service.mcp(grant.id, "get_learning_context", {}),
      /revoked/,
    );
  } finally {
    f.close();
    other.close();
  }
});
test("project deletion removes private copies and dependencies, keeps original source", async () => {
  const f = await adoptedFixture();
  try {
    const g = (await f.service.perform({
      op: "grant.create",
      moduleId: f.moduleId,
      permissions: ["evidence:write"],
      days: 1,
    })) as { id: string };
    await f.service.mcp(g.id, "submit_learning_evidence", {
      key: randomUUID(),
      report: "Synthetic private report",
      assistance: "ai",
    });
    await f.service.perform({ op: "project.remove", projectId: f.projectId });
    for (const table of [
      "snapshots",
      "modules",
      "attempts",
      "grants",
      "submissions",
      "runs",
    ])
      assert.equal(f.store.all(`SELECT * FROM ${table}`).length, 0);
    assert.equal((await capture(f.root, ["worker.ts"])).length, 1);
    assert.equal(
      f.store.all("SELECT * FROM meta WHERE key LIKE 'removed:%'").length,
      1,
    );
  } finally {
    f.close();
  }
});
