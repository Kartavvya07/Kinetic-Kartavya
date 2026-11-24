import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { Adaptive } from "../src/modules/adaptive";
import { parseQuizQuestions } from "../src/modules/quiz-questions";
import type { Operation } from "../src/modules/contracts";
import { moduleFixture } from "./helpers";

const renderItem = {
  prompt:
    "A game briefly displays incomplete frames while drawing. Which approach can prevent this?",
  options: [
    "Double buffering",
    "Drawing directly to the displayed buffer",
    "Nearest-neighbor scaling",
    "Sorting sprites by filename",
  ],
  correct: 0,
  explanation:
    "Double buffering presents a complete back buffer after the frame is drawn.",
};

test("choice questions reject code references and duplicate choices while preserving the shuffled answer key", () => {
  const parse = (item: typeof renderItem) =>
    parseQuizQuestions({ items: [item] }, ["Rendering"], ["bitmap_text.h"])[0];
  const item = parse(renderItem);
  assert.equal(item.options[item.correct], "Double buffering");
  assert.throws(
    () =>
      parse({
        ...renderItem,
        prompt: "What does drawText() print in src/bitmap_text.h?",
      }),
    /plain-language/,
  );
  assert.throws(
    () =>
      parse({
        ...renderItem,
        prompt: "How does bitmap_text.h choose a character?",
      }),
    /plain-language/,
  );
  assert.throws(
    () =>
      parse({
        ...renderItem,
        options: ["First", " first ", "Third", "Fourth"],
      }),
    /distinct/,
  );
  assert.doesNotThrow(() =>
    parse({
      ...renderItem,
      prompt: "What is the purpose of the event loop in Node.js?",
    }),
  );
});

test("a project Quiz issues a full conceptual set and saves revisions until one immutable submission", async () => {
  const f = await moduleFixture();
  try {
    writeFileSync(
      join(f.root, "render.cpp"),
      "void frame() { draw_to_back_buffer(); present_complete_frame(); }",
    );
    const { id: renderer } = (await f.service.perform({
      op: "module.add",
      projectId: f.projectId,
      name: "Renderer",
      purpose: "Present complete frames using double buffering",
      paths: ["render.cpp"],
    })) as { id: string };
    f.service.adaptive = new Adaptive(
      f.store,
      f.service,
      async (_, __, prompt) => {
        assert.match(prompt, /SLOTS \["Renderer","Worker"\]/);
        assert.match(prompt, /present_complete_frame/);
        assert.match(prompt, /without seeing the original project/);
        return {
          items: [
            renderItem,
            {
              prompt:
                "A background worker can receive the same job twice. Which property prevents duplicate side effects?",
              options: [
                "Idempotency",
                "Recursion",
                "Priority queue ordering",
                "Parallel execution",
              ],
              correct: 0,
              explanation:
                "Idempotency makes repeated processing have the same intended effect.",
            },
          ],
        };
      },
    );
    const start: Extract<Operation, { op: "practice.start" }> = {
      op: "practice.start",
      surface: "quiz",
      quizFormat: "choice",
      skills: ["Synthetic project"],
      depth: "basic",
      mode: "practice",
      questionCount: 2,
      moduleId: null,
      jobId: null,
      projectId: f.projectId,
      sourceIds: [],
    };
    const { id } = (await f.service.perform(start)) as { id: string };
    while (f.service.adaptive.controllers.size)
      await new Promise((resolve) => setTimeout(resolve, 5));
    const view = () =>
      f.service.adaptive
        .view()
        .adaptiveSessions.find((session) => session.id === id)!;
    assert.equal(view().status, "active", view().state.error);
    const [first, second] = view().questions;
    assert.equal(view().context.modules?.[0].id, renderer);
    assert.equal(first.public.type, "choice");
    assert.equal(first.grading, undefined);
    assert.equal(first.public.prompt, renderItem.prompt);
    assert.equal(second.public.subtopic, "Worker");
    const progress: Extract<Operation, { op: "quiz.progress" }> = {
      op: "quiz.progress",
      sessionId: id,
      position: 1,
      answers: { [first.id]: 0 },
      submit: false,
    };
    await f.service.perform(progress);
    assert.equal(view().state.quizProgress?.position, 1);
    assert.equal(view().questions[0].answer, undefined);
    assert.equal(view().quizResult, null);
    await assert.rejects(
      f.service.perform({ ...progress, submit: true }),
      /every question/,
    );
    await assert.rejects(
      f.service.perform({ ...progress, answers: { [randomUUID()]: 0 } }),
      /issued question/,
    );
    const revised = first.public.options!.indexOf("Double buffering");
    const submission = {
      ...progress,
      answers: {
        [first.id]: revised,
        [second.id]: second.public.options!.indexOf("Recursion"),
      },
      submit: true,
    };
    await f.service.perform(submission);
    await f.service.perform(submission);
    assert.equal(view().status, "completed");
    f.store.run(
      "UPDATE issued_questions SET created=? WHERE session_id=?",
      "2026-01-01T10:00:00.000Z",
      id,
    );
    f.store.run(
      "UPDATE adaptive_answers SET created=? WHERE operation_key=?",
      "2026-01-01T10:01:34.000Z",
      id,
    );
    assert.deepEqual(view().quizResult, {
      total: 2,
      correct: 1,
      elapsedSeconds: 94,
      accuracy: 50,
      skillLevel: 43,
    });
    const answer = view().questions[0].answer!;
    assert.equal(JSON.parse(answer.value), revised);
    assert.equal(answer.assistance, "unknown");
    assert.equal(JSON.parse(answer.feedback).eligible, false);
    await assert.rejects(
      f.service.perform({
        ...submission,
        answers: { ...submission.answers, [first.id]: (revised + 1) % 4 },
      }),
      /no longer active/,
    );
  } finally {
    await f.service.adaptive.stop();
    f.close();
  }
});

test("an earlier quiz gets one replacement while its original questions remain saved", async () => {
  const f = await moduleFixture();
  try {
    const previous = (await f.service.perform({
      op: "practice.start",
      surface: "quiz",
      skills: ["python"],
      depth: "basic",
      mode: "assessed",
      moduleId: null,
      jobId: null,
      sourceIds: [],
    })) as { id: string };
    const operation = { op: "quiz.upgrade" as const, sessionId: previous.id };
    const [first, second] = (await Promise.all([
      f.service.perform(operation),
      f.service.perform(operation),
    ])) as [{ id: string }, { id: string }];
    assert.equal(first.id, second.id);
    assert.notEqual(first.id, previous.id);
    const sessions = f.service.adaptive.view().adaptiveSessions;
    assert.match(
      sessions.find((item) => item.id === previous.id)!.questions[0].public
        .prompt,
      /print/,
    );
    const upgraded = sessions.find((item) => item.id === first.id)!;
    assert.equal(upgraded.questions.length, 8);
    assert.match(upgraded.questions[0].public.prompt, /Python type/);
    assert.deepEqual(await f.service.perform(operation), first);
  } finally {
    await f.service.adaptive.stop();
    f.close();
  }
});
