import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Store } from "../src/server/db";
import { LearningService } from "../src/modules/service";
import { fixture } from "./helpers";
import type { RoadmapTask } from "../src/modules/expansion-contracts";
import { publicAddress, sectionChunks } from "../src/server/public-resources";
import {
  pythonItem,
  basicPythonSubtopics,
} from "../resources/assessment-policy";

test("first-launch setup rolls back invalid context and saves a single reviewable proposal", async () => {
  const f = fixture();
  try {
    const input = {
      op: "setup" as const,
      name: "Kynetic",
      defaultAgent: "none" as const,
      initialGoal: {
        title: "Learn reliable queues",
        outcome: "Demonstrate safe retries",
        depth: "applied" as const,
        startingPoint: "I can queue a job",
        learningGap: "Avoid duplicate sends",
      },
    };
    await assert.rejects(f.service.perform({
      ...input,
      initialGoal: { ...input.initialGoal, projectId: randomUUID() },
    }));
    assert.equal(f.service.planner.view().roadmaps.length, 0);
    assert.equal(f.store.one("SELECT value FROM meta WHERE key='preferences'"), undefined);

    const first = await f.service.perform(input) as { roadmapId: string };
    const retry = await f.service.perform(input);
    assert.deepEqual(retry, first);
    assert.equal(f.service.planner.roadmap(first.roadmapId).status, "draft");
    const versions = f.store.all<{ status: string; tasks: string; rationale: string }>(
      "SELECT status,tasks,rationale FROM roadmap_versions WHERE roadmap_id=?",
      first.roadmapId,
    );
    assert.equal(versions.length, 1);
    assert.equal(versions[0].status, "proposed");
    assert.match(versions[0].rationale, /Self-reported starting point: I can queue a job/);
    const tasks = JSON.parse(versions[0].tasks) as RoadmapTask[];
    assert.match(tasks[1].title, /Avoid duplicate sends/);
    assert.match(tasks[2].title, /Demonstrate safe retries/);
    assert.deepEqual(tasks[1].prerequisites, [tasks[0].id]);
  } finally {
    f.close();
  }
});

test("goals create one durable pathway and repeated creation cannot add siblings", async () => {
  const f = fixture();
  try {
    const input = {
      op: "goal.save" as const,
      title: "Learn reliable queues",
      outcome: "Explain duplicate delivery",
      depth: "applied" as const,
    };
    const goal = (await f.service.perform(input)) as {
      id: string;
      roadmapId: string;
    };
    const roadmap = f.service.planner.roadmap(goal.roadmapId);
    assert.equal(roadmap.goal_id, goal.id);
    assert.equal(roadmap.title, input.title);
    assert.equal(roadmap.status, "draft");
    const repeated = await Promise.all(
      Array.from({ length: 3 }, () =>
        f.service.perform({
          op: "roadmap.create",
          goalId: goal.id,
          title: "Alternate route",
        }),
      ),
    );
    assert.deepEqual(repeated, Array(3).fill({ id: roadmap.id }));
    assert.equal(f.service.planner.view().roadmaps.length, 1);
    assert.throws(
      () =>
        f.store.run(
          "INSERT INTO roadmaps (id,goal_id,title,created) VALUES (?,?,?,?)",
          randomUUID(),
          goal.id,
          "Duplicate",
          new Date().toISOString(),
        ),
      /already has a roadmap/,
    );
    await f.service.perform({
      ...input,
      id: goal.id,
      revision: 0,
      title: "Understand queue delivery",
    });
    assert.equal(
      f.service.planner.roadmap(roadmap.id).title,
      "Understand queue delivery",
    );
    assert.equal(f.service.planner.roadmap(roadmap.id).revision, 1);
    await assert.rejects(
      f.service.perform({ ...input, id: goal.id, revision: 0 }),
      /changed/,
    );
    const restarted = new Store(f.store.directory);
    assert.equal(
      new LearningService(restarted).planner.view().roadmaps.length,
      1,
    );
    restarted.close();
  } finally {
    f.close();
  }
});

test("single-pathway migration retains legacy alternate plans, versions and task history", async () => {
  const f = fixture();
  try {
    const goal = (await f.service.perform({
      op: "goal.save",
      title: "Legacy goal",
      outcome: "Preserve my learning",
      depth: "basic",
    })) as { id: string; roadmapId: string };
    f.store.db.exec("DROP TRIGGER one_roadmap_per_goal");
    const alternate = randomUUID();
    f.store.run(
      "INSERT INTO roadmaps (id,goal_id,title,created) VALUES (?,?,?,?)",
      alternate,
      goal.id,
      "Earlier alternative",
      "2099-01-01T00:00:00Z",
    );
    const task = randomUUID();
    f.store.run(
      "INSERT INTO tasks (id,roadmap_id,state,note,updated) VALUES (?,?,?,?,?)",
      task,
      alternate,
      "done",
      "Earlier demonstration",
      new Date().toISOString(),
    );
    f.store.run(
      "INSERT INTO task_events VALUES (?,?,?,?,?)",
      randomUUID(),
      task,
      "done",
      "Saved history",
      new Date().toISOString(),
    );
    const restarted = new Store(f.store.directory);
    const service = new LearningService(restarted);
    assert.equal(service.planner.view().roadmaps.length, 2);
    assert.equal(service.planner.view().tasks[0].state, "done");
    assert.equal(service.planner.view().taskEvents[0].note, "Saved history");
    assert.deepEqual(
      await service.perform({
        op: "roadmap.create",
        goalId: goal.id,
        title: "Retry",
      }),
      { id: goal.roadmapId },
    );
    assert.throws(
      () =>
        restarted.run(
          "INSERT INTO roadmaps (id,goal_id,title,created) VALUES (?,?,?,?)",
          randomUUID(),
          goal.id,
          "Third",
          new Date().toISOString(),
        ),
      /already has a roadmap/,
    );
    restarted.close();
  } finally {
    f.close();
  }
});

test("roadmap revisions preserve completed task identity and events, pause/scheduling and SQLite restart", async () => {
  const f = fixture();
  try {
    const goal = (await f.service.perform({
      op: "goal.save",
      title: "Learn Python",
      outcome: "Explain basic functions",
      depth: "basic",
    })) as { id: string };
    const r = (await f.service.perform({
      op: "roadmap.create",
      goalId: goal.id,
      title: "Personal route",
    })) as { id: string };
    const task: RoadmapTask = {
      id: randomUUID(),
      title: "Trace a function",
      skill: "python",
      milestone: "Basic functions",
      prerequisites: [],
      required: true,
      minutes: 10,
      resourceId: null,
      moduleId: null,
    };
    const p = (await f.service.perform({
      op: "roadmap.propose",
      roadmapId: r.id,
      revision: 0,
      tasks: [task],
      rationale: "My outcome",
    })) as { id: string };
    await f.service.perform({
      op: "roadmap.adopt",
      roadmapId: r.id,
      versionId: p.id,
      revision: 0,
    });
    await f.service.perform({
      op: "task.update",
      taskId: task.id,
      state: "done",
      note: "Read and practised",
    });
    assert.deepEqual(f.service.planner.view().roadmaps[0].progress, {
      done: 1,
      total: 1,
    });
    const p2 = (await f.service.perform({
      op: "roadmap.propose",
      roadmapId: r.id,
      revision: 1,
      tasks: [
        task,
        { ...task, id: randomUUID(), title: "Check a new example" },
      ],
      rationale: "More practice",
    })) as { id: string };
    await f.service.perform({
      op: "roadmap.adopt",
      roadmapId: r.id,
      versionId: p2.id,
      revision: 1,
    });
    assert.deepEqual(f.service.planner.view().roadmaps[0].progress, {
      done: 1,
      total: 2,
    });
    await f.service.perform({
      op: "roadmap.status",
      roadmapId: r.id,
      revision: 2,
      status: "paused",
    });
    await assert.rejects(
      f.service.perform({
        op: "roadmap.status",
        roadmapId: r.id,
        revision: 2,
        status: "active",
      }),
      /changed/,
    );
    const second = new Store(f.store.directory);
    assert.equal(
      new LearningService(second).planner.view().tasks[0].state,
      "done",
    );
    second.close();
    assert.equal(f.service.planner.view().taskEvents.length, 1);
    await assert.rejects(
      f.service.perform({
        op: "roadmap.propose",
        roadmapId: r.id,
        revision: 3,
        tasks: [{ ...task, title: "Different work with a completed ID" }],
        rationale: "Invalid retagging",
      }),
      /new task ID/,
    );
  } finally {
    f.close();
  }
});
test("all source claims combine with provenance/conflicts; deletion erases dependent practice and isolates workspaces", async () => {
  const f = fixture(),
    other = fixture();
  try {
    for (const [i, stance] of ["claimed", "disputed"].entries()) {
      const src = (await f.service.perform({
        op: "source.import",
        kind: "resume",
        name: `Resume ${i}`,
        identity: "",
        content: "Python project",
      })) as { id: string };
      await f.service.perform({
        op: "source.review",
        sourceId: src.id,
        revision: 0,
        included: true,
        claims: [
          {
            skill: "Python",
            start: 0,
            end: 6,
            stance: stance as "claimed",
            note: "",
          },
        ],
      });
    }
    const skills = f.service.sources.skills();
    assert.equal(skills.length, 1);
    assert.equal(skills[0].claims.length, 2);
    assert.equal(skills[0].score, null);
    assert.equal(skills[0].conflict, true);
    const sourceId = skills[0].claims[0].sourceId;
    const se = (await f.service.perform({
      op: "practice.start",
      surface: "quiz",
      skills: ["python"],
      depth: "basic",
      mode: "assessed",
      sourceIds: [sourceId],
      moduleId: null,
      jobId: null,
    })) as { id: string };
    await assert.rejects(
      other.service.perform({ op: "source.remove", sourceId }),
      /not found/,
    );
    await f.service.perform({ op: "source.remove", sourceId });
    assert.equal(
      f.store.one("SELECT id FROM adaptive_sessions WHERE id=?", se.id),
      undefined,
    );
    assert.equal(f.service.sources.skills()[0].claims.length, 1);
  } finally {
    f.close();
    other.close();
  }
});
test("basic Python dynamically issues bounded adaptive questions; exact scoring, hidden keys and immutable retry", async () => {
  const f = fixture();
  try {
    const se = (await f.service.perform({
      op: "practice.start",
      surface: "quiz",
      skills: ["python"],
      depth: "basic",
      mode: "assessed",
      sourceIds: [],
      moduleId: null,
      jobId: null,
    })) as { id: string };
    const keys: string[] = [];
    for (let i = 0; i < 8; i++) {
      const view = f.service.adaptive.view().adaptiveSessions[0];
      const q = view.questions.at(-1)!;
      keys.push(q.id);
      assert.equal(JSON.stringify(q).includes('"correct"'), false);
      const privateQ = f.store.one<{ grading: string }>(
        "SELECT grading FROM issued_questions WHERE id=?",
        q.id,
      )!;
      const correct = JSON.parse(privateQ.grading).correct as number;
      const answer = {
        op: "practice.answer" as const,
        sessionId: se.id,
        questionId: q.id,
        version: 1 as const,
        key: randomUUID(),
        value: i === 0 ? (correct + 1) % 3 : correct,
        assistance: "none" as const,
      };
      await f.service.perform(answer);
      await f.service.perform(answer);
      await assert.rejects(
        f.service.perform({ ...answer, value: (answer.value + 1) % 3 }),
        /immutable/,
      );
      if (i < 7) {
        await f.service.perform({ op: "practice.next", sessionId: se.id });
        await f.service.perform({ op: "practice.next", sessionId: se.id });
      }
    }
    const view = f.service.adaptive.view().adaptiveSessions[0];
    assert.equal(view.status, "completed");
    assert.equal(view.questions.length, 8);
    assert.equal(new Set(keys).size, 8);
    assert.equal(view.summary!.overall, 87.5);
    assert.equal(view.summary!.subtopics.length, 4);
    assert.equal(view.summary!.eligible, true);
    assert.match(view.state.decisions[1].reason, /remedial/);
    assert.equal(
      view.questions[1].public.subtopic,
      view.questions[0].public.subtopic,
    );
    assert.equal(new Set(view.questions.map((q) => q.public.subtopic)).size, 4);
  } finally {
    f.close();
  }
});
test("configured question and time limits survive reload and stop further answers", async () => {
  const { Adaptive } = await import("../src/modules/adaptive");
  const f = fixture();
  try {
    f.service.adaptive = new Adaptive(f.store, f.service, async () => ({
      skill: "python",
      depth: "basic",
      prompt: "How would you explain a Python function to a teammate?",
      criterion: "Describe what the function accepts and returns.",
      expectedPoints: ["Explain the role of arguments."],
      reason: "Check the configured foundation scope.",
    }));
    async function start() {
      const { id } = (await f.service.perform({
        op: "practice.start",
        surface: "quiz",
        skills: ["python"],
        depth: "basic",
        mode: "assessed",
        sourceIds: [],
        moduleId: null,
        jobId: null,
        questionCount: 1,
        timeLimitMinutes: 2,
      })) as { id: string };
      while (f.service.adaptive.controllers.size)
        await new Promise((resolve) => setTimeout(resolve, 5));
      return new LearningService(f.store).adaptive
        .view()
        .adaptiveSessions.find((quiz) => quiz.id === id)!;
    }
    const complete = await start();
    assert.equal(complete.state.questionCount, 1);
    assert.equal(complete.state.timeLimitMinutes, 2);
    assert.ok(complete.state.deadline! > Date.now());
    assert.equal(complete.policy, "criterion-practice-v1");
    const answer = (quiz: typeof complete) => ({
      op: "practice.answer" as const,
      sessionId: quiz.id,
      questionId: quiz.questions[0].id,
      version: 1 as const,
      key: randomUUID(),
      value: "A function accepts arguments and can return a value.",
      assistance: "none" as const,
    });
    await f.service.perform(answer(complete));
    await f.service.perform({ op: "practice.next", sessionId: complete.id });
    assert.equal(f.service.adaptive.session(complete.id).status, "completed");
    assert.equal(
      f.store.all(
        "SELECT id FROM issued_questions WHERE session_id=?",
        complete.id,
      ).length,
      1,
    );
    const expired = await start();
    f.store.run(
      "UPDATE adaptive_sessions SET state=? WHERE id=?",
      JSON.stringify({ ...expired.state, deadline: Date.now() - 1 }),
      expired.id,
    );
    await assert.rejects(f.service.perform(answer(expired)), /Time is up/);
    assert.equal(f.service.adaptive.session(expired.id).status, "expired");
    assert.equal(
      f.store.one(
        "SELECT id FROM adaptive_answers WHERE question_id=?",
        expired.questions[0].id,
      ),
      undefined,
    );
  } finally {
    await f.service.adaptive.stop();
    f.close();
  }
});
test("Python generator covers each basic criterion and rejects advanced topics; public fetch parsing isolates exact sections", () => {
  for (const topic of basicPythonSubtopics)
    for (let seed = 1; seed < 80; seed++)
      for (const remedial of [true, false]) {
        const item = pythonItem(topic, seed, remedial);
        assert.equal(new Set(item.options).size, 3);
        assert.ok(item.correct >= 0 && item.correct < 3);
        assert.equal(item.subtopic, topic);
      }
  assert.throws(() => pythonItem("Django", 10, false));
  for (const ip of [
    "127.0.0.1",
    "10.1.1.1",
    "169.254.169.254",
    "::1",
    "::ffff:127.0.0.1",
    "100.64.1.2",
    "192.168.1.1",
  ])
    assert.equal(publicAddress(ip), false);
  assert.equal(publicAddress("93.184.216.34"), true);
  const result = sectionChunks(
    '<title>Test</title><main><h2 id="loops">Loops</h2><p>range excludes its stop.</p><script>private()</script><h2 id="functions">Functions</h2><p>Return a value.</p></main>',
    "https://example.com/guide",
  );
  assert.equal(result.chunks.length, 2);
  assert.equal(result.chunks[0].locator, "https://example.com/guide#loops");
  assert.equal(result.chunks[0].text.includes("private"), false);
});

test("configured conversation validates actual app actions, idempotency, source staleness and cancellation", async () => {
  const { Conversations } = await import("../src/agents/conversations");
  const { configuredArgs } = await import("../src/agents/configured");
  assert.ok(
    !configuredArgs("codex", "personal").includes("--ignore-user-config"),
  );
  assert.ok(configuredArgs("codex", "personal").includes("personal"));
  assert.ok(!configuredArgs("claude", "").includes("--strict-mcp-config"));
  const f = fixture();
  try {
    const invoke = async () => ({
      response: "I propose the requested goal.",
      actions: [
        {
          operation: JSON.stringify({
            op: "goal.save",
            title: "Synthetic action",
            outcome: "Explain a function",
            depth: "basic",
          }),
          reason: "Requested goal",
        },
      ],
    });
    f.service.conversations = new Conversations(f.store, f.service, invoke);
    const c = (await f.service.perform({
      op: "conversation.create",
      title: "Synthetic",
      provider: "codex",
      profile: "personal",
      sourceIds: [],
      moduleIds: [],
      jobIds: [],
    })) as { id: string };
    const input = {
      op: "conversation.send" as const,
      conversationId: c.id,
      key: randomUUID(),
      message: "Create my requested goal.",
      executeRequested: true,
    };
    const turn = (await f.service.perform(input)) as { id: string };
    await f.service.perform(input);
    while (f.service.conversations.controllers.size)
      await new Promise((r) => setTimeout(r, 5));
    assert.equal(f.service.conversations.turn(turn.id).status, "succeeded");
    assert.equal(f.service.planner.view().goals.length, 1);
    await f.service.perform({
      op: "conversation.apply",
      turnId: turn.id,
      index: 0,
    });
    assert.equal(f.service.planner.view().goals.length, 1);
    let finish!: (v: unknown) => void;
    f.service.conversations = new Conversations(
      f.store,
      f.service,
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    const pending = (await f.service.perform({
      ...input,
      key: randomUUID(),
    })) as { id: string };
    while (!finish) await new Promise((r) => setTimeout(r, 5));
    await f.service.perform({ op: "conversation.cancel", turnId: pending.id });
    finish(await invoke());
    while (f.service.conversations.controllers.size)
      await new Promise((r) => setTimeout(r, 5));
    assert.equal(f.service.conversations.turn(pending.id).status, "cancelled");
    assert.equal(f.service.planner.view().goals.length, 1);
  } finally {
    await f.service.conversations.stop();
    f.close();
  }
});
test("agent-generated scoped practice persists issued rubrics; malformed/late output is recoverable without scores", async () => {
  const { Adaptive } = await import("../src/modules/adaptive");
  const f = fixture();
  try {
    let count = 0;
    f.service.adaptive = new Adaptive(f.store, f.service, async () => {
      count++;
      return {
        skill: "http",
        depth: "basic",
        prompt:
          count === 1
            ? "Why can a retry of an HTTP request repeat a side effect?"
            : "Your answer mentioned retries. What happens when the response is lost?",
        criterion:
          "Distinguish request transport from application side effects.",
        expectedPoints: [
          "A received request can succeed even if the response is lost.",
        ],
        reason: "Probe uncertainty about acknowledgement.",
      };
    });
    const se = (await f.service.perform({
      op: "practice.start",
      surface: "interview",
      skills: ["http"],
      depth: "basic",
      mode: "practice",
      moduleId: null,
      jobId: null,
      sourceIds: [],
    })) as { id: string };
    while (f.service.adaptive.controllers.size)
      await new Promise((r) => setTimeout(r, 5));
    let view = f.service.adaptive.view().adaptiveSessions[0];
    assert.equal(view.questions.length, 1);
    assert.equal(JSON.stringify(view).includes("expectedPoints"), false);
    const q = view.questions[0];
    await f.service.perform({
      op: "practice.answer",
      sessionId: se.id,
      questionId: q.id,
      version: 1,
      key: randomUUID(),
      value: "A response may be lost after the server changed state.",
      assistance: "none",
    });
    await f.service.perform({ op: "practice.next", sessionId: se.id });
    while (f.service.adaptive.controllers.size)
      await new Promise((r) => setTimeout(r, 5));
    view = f.service.adaptive.view().adaptiveSessions[0];
    assert.equal(view.questions.length, 2);
    assert.equal(view.summary, null);
    assert.match(view.questions[1].public.prompt, /response is lost/);
    await f.service.perform({
      op: "practice.answer",
      sessionId: se.id,
      questionId: view.questions[1].id,
      version: 1,
      key: randomUUID(),
      value: "Use a stable operation identity with durable deduplication.",
      assistance: "notes",
    });
    assert.equal(f.service.adaptive.session(se.id).status, "completed");
    f.service.adaptive = new Adaptive(f.store, f.service, async () => ({
      skill: "advanced SQL",
      depth: "advanced",
      prompt: "invalid scope",
    }));
    const broken = (await f.service.perform({
      op: "practice.start",
      surface: "quiz",
      skills: ["http"],
      depth: "basic",
      mode: "assessed",
      moduleId: null,
      jobId: null,
      sourceIds: [],
    })) as { id: string };
    while (f.service.adaptive.controllers.size)
      await new Promise((r) => setTimeout(r, 5));
    assert.equal(
      f.service.adaptive.session(broken.id).status,
      "generation_failed",
    );
    assert.equal(
      f.store.one<{ n: number }>(
        "SELECT COUNT(*) n FROM issued_questions WHERE session_id=?",
        broken.id,
      )!.n,
      0,
    );
  } finally {
    await f.service.adaptive.stop();
    f.close();
  }
});

test("resource discovery validates fetched sections, manual provenance, exact locators and removal", async () => {
  const { Resources } = await import("../src/modules/resources");
  const f = fixture();
  try {
    f.service.resources = new Resources(
      f.store,
      f.service,
      async () => ({
        candidates: [
          {
            url: "https://example.com/tutorial",
            reason: "Functions directly support the stated outcome.",
          },
        ],
      }),
      async () => ({
        url: "https://example.com/tutorial",
        html: '<title>Synthetic tutorial</title><main><h2 id="functions">Python functions</h2><p>A function returns a value to its caller.</p></main>',
      }),
    );
    await f.service.perform({
      op: "resource.discover",
      outcome: "Learn Python functions",
      depth: "basic",
      prerequisites: [],
    });
    while (f.service.resources.controllers.size)
      await new Promise((r) => setTimeout(r, 5));
    assert.equal(
      f.service.resources.view().resourceDiscoveries[0].status,
      "completed",
    );
    const chunk = f.service.resources.search("Python functions")[0];
    assert.equal(chunk.locator, "https://example.com/tutorial#functions");
    const selection = (await f.service.perform({
      op: "resource.select",
      resourceId: chunk.resourceId,
      chunkId: chunk.id,
      outcome: "Understand function return values",
      relevance:
        "The exact section explains the return to the caller; basic depth after values.",
      prerequisites: ["values"],
    })) as { id: string };
    await f.service.perform({
      op: "resource.annotate",
      selectionId: selection.id,
      read: true,
      note: "Synthetic note",
    });
    assert.equal(f.service.sources.skills().length, 0);
    await f.service.perform({
      op: "resource.remove",
      resourceId: chunk.resourceId,
    });
    assert.equal(f.service.resources.search("Python functions").length, 0);
    assert.equal(f.service.resources.view().resourceSelections.length, 0);
    await assert.rejects(
      f.service.perform({
        op: "resource.select",
        resourceId: chunk.resourceId,
        chunkId: chunk.id,
        outcome: "old",
        relevance: "old",
        prerequisites: [],
      }),
      /not found/,
    );
  } finally {
    await f.service.resources.stop();
    f.close();
  }
});
test("project and reviewed job quizzes use their context even when the only skill is Python", async () => {
  const { moduleFixture } = await import("./helpers");
  const { Adaptive } = await import("../src/modules/adaptive");
  const f = await moduleFixture();
  try {
    const job = (await f.service.perform({
      op: "job.add",
      title: "Backend engineer",
      description:
        "Explain Python functions in code reviews.\nDesign advanced deployment workflows.",
    })) as { id: string };
    const review = f.service.job(job.id);
    const requirements: { id: string }[] = JSON.parse(review.requirements);
    await f.service.perform({
      op: "job.review",
      jobId: job.id,
      revision: review.revision,
      requirements: requirements.map(({ id }, index) => ({
        id,
        topic: null,
        skill: index === 0 ? "python" : null,
        priority: "required",
        included: index === 0,
      })),
    });
    const prompts: string[] = [];
    f.service.adaptive = new Adaptive(
      f.store,
      f.service,
      async (_, __, prompt) => {
        prompts.push(prompt);
        return {
          skill: "python",
          depth: "basic",
          prompt: "How would you explain the behavior to a teammate?",
          criterion: "Identify the behavior and justify it with an example.",
          expectedPoints: ["Use a concrete case."],
          reason: "Probe the selected context.",
        };
      },
    );
    for (const context of [
      { moduleId: f.moduleId, jobId: null },
      { moduleId: null, jobId: job.id },
    ]) {
      const { id } = (await f.service.perform({
        op: "practice.start",
        surface: "quiz",
        skills: ["Python"],
        depth: "basic",
        mode: "assessed",
        sourceIds: [],
        ...context,
      })) as { id: string };
      while (f.service.adaptive.controllers.size)
        await new Promise((resolve) => setTimeout(resolve, 5));
      const session = f.service.adaptive
        .view()
        .adaptiveSessions.find((item) => item.id === id)!;
      assert.equal(session.policy, "criterion-practice-v1");
      assert.equal(session.questions[0]?.public.type, "explanation");
    }
    assert.match(prompts[0], /export const retries = 3/);
    assert.match(prompts[1], /Explain Python functions in code reviews/);
    assert.doesNotMatch(prompts[1], /Design advanced deployment workflows/);
  } finally {
    await f.service.adaptive.stop();
    f.close();
  }
});
test("deleted project rejects late generated questions", async () => {
  const { moduleFixture } = await import("./helpers");
  const { Adaptive } = await import("../src/modules/adaptive");
  const f = await moduleFixture();
  try {
    let finish!: (v: unknown) => void;
    f.service.adaptive = new Adaptive(
      f.store,
      f.service,
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    await f.service.perform({
      op: "practice.start",
      surface: "interview",
      skills: ["http"],
      depth: "basic",
      mode: "practice",
      sourceIds: [],
      moduleId: f.moduleId,
      jobId: null,
    });
    while (!finish) await new Promise((r) => setTimeout(r, 5));
    await f.service.perform({ op: "project.remove", projectId: f.projectId });
    finish({
      skill: "http",
      depth: "basic",
      prompt: "Why should a request retry preserve the operation identity?",
      criterion: "Explain retry identity.",
      expectedPoints: ["Stable identity"],
      reason: "Focus on retries.",
    });
    while (f.service.adaptive.controllers.size)
      await new Promise((r) => setTimeout(r, 5));
    assert.equal(f.service.adaptive.view().adaptiveSessions.length, 0);
    assert.equal(
      f.store.one<{ n: number }>("SELECT COUNT(*) n FROM issued_questions")!.n,
      0,
    );
  } finally {
    await f.service.adaptive.stop();
    f.close();
  }
});

test("additive expansion migration preserves an existing schema-1 workspace and is idempotent", async () => {
  const { DatabaseSync } = await import("node:sqlite");
  const { readFileSync } = await import("node:fs");
  const { join } = await import("node:path");
  const f = fixture();
  try {
    const oldDir = join(f.dir, "old-workspace");
    const { mkdirSync } = await import("node:fs");
    mkdirSync(oldDir);
    const db = new DatabaseSync(join(oldDir, "kynetic.sqlite"));
    db.exec(readFileSync("migrations/001_initial.sql", "utf8"));
    db.prepare("INSERT INTO meta VALUES (?,?)").run(
      "workspace",
      "synthetic-existing-workspace",
    );
    db.prepare("INSERT INTO meta VALUES (?,?)").run("schema", "1");
    db.prepare("INSERT INTO projects VALUES (?,?,?,?,?)").run(
      "synthetic-project",
      "Existing selected project",
      "/synthetic/selected",
      "Keep this record",
      "2026-01-01T00:00:00.000Z",
    );
    db.close();
    const upgraded = new Store(oldDir);
    assert.equal(upgraded.workspace, "synthetic-existing-workspace");
    assert.equal(
      upgraded.one<{ name: string }>("SELECT name FROM projects")!.name,
      "Existing selected project",
    );
    assert.ok(
      upgraded.one(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='adaptive_sessions'",
      ),
    );
    assert.equal(upgraded.all("PRAGMA foreign_key_check").length, 0);
    upgraded.close();
    const reopened = new Store(oldDir);
    assert.equal(reopened.all("SELECT * FROM projects").length, 1);
    reopened.close();
  } finally {
    f.close();
  }
});

test("conversation context selects bounded document excerpts and plan references; deletion cancels dependent work", async () => {
  const { Conversations } = await import("../src/agents/conversations");
  const f = fixture();
  try {
    const addDocument = (title: string, excerpt: string) =>
      f.service.perform({
        op: "resource.manual",
        url: "https://example.com/docs",
        locator: "https://example.com/docs#section",
        title,
        excerpt,
        format: "documentation",
        language: "English",
        cost: "free",
        effort: "short",
      }) as Promise<{ id: string }>;
    const selected = await addDocument(
      "Chosen document",
      "SELECTED_DOCUMENT_EXCERPT",
    );
    await addDocument(
      "Private unselected document",
      "UNSELECTED_DOCUMENT_EXCERPT",
    );
    const goal = (await f.service.perform({
      op: "goal.save",
      title: "Synthetic focus",
      outcome: "Explain a retry",
      depth: "basic",
    })) as { id: string };
    const roadmap = (await f.service.perform({
      op: "roadmap.create",
      goalId: goal.id,
      title: "Selected roadmap",
    })) as { id: string };
    let captured = "";
    f.service.conversations = new Conversations(
      f.store,
      f.service,
      async (_provider, _profile, prompt) => {
        captured = prompt;
        return { response: "Synthetic response", actions: [] };
      },
    );
    const create = {
      op: "conversation.create" as const,
      title: "Document context",
      provider: "codex" as const,
      profile: "",
      moduleIds: [],
      sourceIds: [],
      jobIds: [],
    };
    await assert.rejects(
      f.service.perform({ ...create, documentIds: [randomUUID()] }),
      /not found/,
    );
    const c = (await f.service.perform({
      ...create,
      documentIds: [selected.id],
      goalIds: [goal.id],
      roadmapIds: [roadmap.id],
    })) as { id: string };
    const context = await f.service.conversations.context(
      f.service.conversations.conversation(c.id),
    );
    assert.equal(
      context.documents[0].chunks[0].text,
      "SELECTED_DOCUMENT_EXCERPT",
    );
    assert.equal(context.goals[0].id, goal.id);
    assert.equal(context.roadmaps[0].id, roadmap.id);
    const send = {
      op: "conversation.send" as const,
      conversationId: c.id,
      key: randomUUID(),
      message: "Explain the selected document",
      executeRequested: false,
    };
    await f.service.perform(send);
    while (f.service.conversations.controllers.size)
      await new Promise((resolve) => setTimeout(resolve, 5));
    assert.ok(captured.includes("SELECTED_DOCUMENT_EXCERPT"));
    assert.ok(!captured.includes("UNSELECTED_DOCUMENT_EXCERPT"));
    const legacy = (await f.service.perform(create)) as { id: string };
    await f.service.perform({
      ...send,
      conversationId: legacy.id,
      key: randomUUID(),
    });
    while (f.service.conversations.controllers.size)
      await new Promise((resolve) => setTimeout(resolve, 5));
    assert.ok(!captured.includes("SELECTED_DOCUMENT_EXCERPT"));
    let finish!: (value: { response: string; actions: [] }) => void;
    let signal!: AbortSignal;
    f.service.conversations = new Conversations(
      f.store,
      f.service,
      async (_provider, _profile, _prompt, _cwd, abort) => {
        signal = abort;
        return new Promise((resolve) => {
          finish = resolve;
        });
      },
    );
    await f.service.perform({ ...send, key: randomUUID() });
    while (!finish) await new Promise((resolve) => setTimeout(resolve, 5));
    await f.service.perform({ op: "resource.remove", resourceId: selected.id });
    assert.equal(signal.aborted, true);
    finish({ response: "Late deleted content", actions: [] });
    while (f.service.conversations.controllers.size)
      await new Promise((resolve) => setTimeout(resolve, 5));
    assert.ok(
      !f.service.conversations
        .view()
        .conversations.some((item) => item.id === c.id),
    );
    assert.ok(
      !f.service.conversations
        .view()
        .conversationTurns.some((turn) =>
          turn.response?.includes("Late deleted content"),
        ),
    );
    assert.ok(
      f.service.conversations
        .view()
        .conversations.some((item) => item.id === legacy.id),
    );
  } finally {
    await f.service.conversations.stop();
    f.close();
  }
});

test("roadmap.generate validates context, builds acyclic proposed revision, and preserves manual adoption", async () => {
  const { writeFileSync } = await import("node:fs");
  const { join } = await import("node:path");
  const { Planner } = await import("../src/modules/planner");
  const { adoptedFixture } = await import("./helpers");
  const f = await adoptedFixture();
  try {
    const goal = (await f.service.perform({
      op: "goal.save",
      title: "Understand reliable workers",
      outcome: "Explain duplicate delivery and idempotency in Worker.",
      depth: "applied",
    })) as { id: string; roadmapId: string };

    const unreviewedJob = (await f.service.perform({
      op: "job.add",
      title: "Backend Engineer",
      description: "Design idempotent background workers\nDebug retry storms",
    })) as { id: string };

    let capturedPrompt = "";
    f.service.planner = new Planner(
      f.store,
      f.service,
      async (_provider, _profile, prompt) => {
        capturedPrompt = prompt;
        return {
          rationale: "Grounded in Worker retry semantics and reviewed JD gaps.",
          tasks: [
            {
              title: "Map retry boundaries in Worker",
              skill: "retries",
              milestone: "Foundations",
              required: true,
              minutes: 45,
              prerequisiteIndexes: [],
              moduleId: f.moduleId,
            },
            {
              title: "Verify idempotency under duplicate delivery",
              skill: "idempotency",
              milestone: "Verification",
              required: true,
              minutes: 30,
              prerequisiteIndexes: [0, 5],
              moduleId: randomUUID(),
            },
          ],
        };
      },
    );

    await assert.rejects(
      f.service.perform({
        op: "roadmap.generate",
        goalId: goal.id,
      }),
      /Configure Codex, Claude Code, or Antigravity/,
    );

    await assert.rejects(
      f.service.perform({
        op: "roadmap.generate",
        goalId: goal.id,
        provider: "codex",
        jobId: unreviewedJob.id,
      }),
      /Review the JD/,
    );

    await f.service.perform({
      op: "job.review",
      jobId: unreviewedJob.id,
      revision: 0,
      requirements: JSON.parse(f.service.job(unreviewedJob.id).requirements),
    });

    const generated = (await f.service.perform({
      op: "roadmap.generate",
      goalId: goal.id,
      provider: "codex",
      anchor: "project",
      moduleIds: [f.moduleId],
      jobId: unreviewedJob.id,
      skills: ["TypeScript", "retries"],
      paceMinutes: 45,
      horizon: "2_weeks",
    })) as { roadmapId: string; versionId: string; taskCount: number };

    assert.equal(generated.roadmapId, goal.roadmapId);
    assert.equal(generated.taskCount, 2);
    assert.ok(capturedPrompt.includes("Worker"));
    assert.ok(capturedPrompt.includes("Backend Engineer"));
    assert.ok(capturedPrompt.includes("typescript"));

    const roadmap = f.service.planner.roadmap(goal.roadmapId);
    assert.equal(roadmap.status, "draft");
    assert.equal(roadmap.active_version, null);

    const view = f.service.planner.view();
    const version = view.roadmapVersions.find(
      (v) => v.id === generated.versionId,
    )!;
    assert.equal(version.status, "proposed");
    const tasks = JSON.parse(version.tasks) as RoadmapTask[];
    assert.equal(tasks.length, 2);
    assert.equal(tasks[0].resourceId, null);
    assert.equal(tasks[0].moduleId, f.moduleId);
    // Out-of-bounds/forward index 5 is stripped; index 0 maps to first task ID; disallowed UUID falls back to single module.
    assert.deepEqual(tasks[1].prerequisites, [tasks[0].id]);
    assert.equal(tasks[1].moduleId, f.moduleId);

    // Modifying the module file makes it stale and rejects generation.
    writeFileSync(join(f.root, "worker.ts"), "export const retries = 99;\n");
    await assert.rejects(
      f.service.perform({
        op: "roadmap.generate",
        goalId: goal.id,
        provider: "codex",
        moduleIds: [f.moduleId],
      }),
      /Refresh selected files/,
    );
  } finally {
    f.close();
  }
});
