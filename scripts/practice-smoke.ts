import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Store } from "../src/server/db";
import { LearningService } from "../src/modules/service";
const directory = mkdtempSync(join(tmpdir(), "kynetic-practice-smoke-"));
const store = new Store(directory),
  learning = new LearningService(store);
try {
  const se = (await learning.perform({
    op: "practice.start",
    surface: "interview",
    skills: ["http"],
    depth: "basic",
    mode: "practice",
    moduleId: null,
    jobId: null,
    sourceIds: [],
  })) as { id: string };
  while (learning.adaptive.controllers.size)
    await new Promise((r) => setTimeout(r, 100));
  const session = learning.adaptive
    .view()
    .adaptiveSessions.find((s) => s.id === se.id)!;
  if (session.status !== "active" || session.questions.length !== 1)
    throw new Error(
      `Question generation unavailable: ${session.state.error || session.status}`,
    );
  if (
    session.questions[0].public.subtopic !== "http" ||
    session.questions[0].public.type !== "explanation"
  )
    throw new Error("Wrong question scope.");
  console.log(
    "Configured Codex -> generated skill-only interview question -> persisted issued criterion/rubric: passed (synthetic context, no conceptual grade awarded).",
  );
} finally {
  await learning.adaptive.stop();
  store.close();
  rmSync(directory, { recursive: true, force: true });
}
