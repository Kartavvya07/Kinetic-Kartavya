import { cpSync, existsSync, readFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { Store, dataDirectory } from "../src/server/db";
import { LearningService } from "../src/modules/service";
import { goalStarterTasks } from "../src/modules/goal-starter";

const reset = process.argv.includes("--reset");
const fixtures = resolve("resources/demo");

async function waitUntil(check: () => boolean, label: string) {
  for (let i = 0; i < 120; i++) {
    if (check()) return;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for ${label}.`);
}

function ensureStopped(dir: string) {
  const lock = join(dir, "runtime.json");
  if (!existsSync(lock)) return;
  try {
    const { pid } = JSON.parse(readFileSync(lock, "utf8")) as { pid?: number };
    if (pid) {
      process.kill(pid, 0);
      throw new Error(
        "Stop the running Kynetic process for this data directory before seeding.",
      );
    }
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("Stop the running"))
      throw err;
  }
}

async function main() {
  const dir = dataDirectory();
  if (reset) {
    ensureStopped(dir);
    for (const suffix of ["", "-shm", "-wal"])
      rmSync(join(dir, `kynetic.sqlite${suffix}`), { force: true });
    rmSync(join(dir, "demo-project"), { recursive: true, force: true });
  }

  const store = new Store(dir);
  const service = new LearningService(store);
  try {
    if (store.one("SELECT value FROM meta WHERE key='preferences'")) {
      console.log(
        `Workspace at ${dir} is already set up. Re-run with --reset to replace with demo data.`,
      );
      return;
    }

    const projectRoot = join(dir, "demo-project/taskboard-demo");
    cpSync(join(fixtures, "taskboard-demo"), projectRoot, { recursive: true });

    const project = (await service.perform({
      op: "project.add",
      name: "TaskBoard Demo",
      root: projectRoot,
      purpose:
        "Synthetic React, Node.js, and SQLite task tracker used for learning and interview prep.",
      analyze: true,
    })) as { id: string };

    await waitUntil(() => {
      const row = store.one<{ status: string }>(
        "SELECT status FROM project_analysis WHERE project_id=?",
        project.id,
      );
      return row?.status === "ready";
    }, "project analysis");

    const setupRes = (await service.perform({
      op: "setup",
      name: "Kynetic",
      defaultAgent: "none",
      initialGoal: {
        title: "Ship reliable full-stack APIs and SQLite writes",
        outcome:
          "Validate inputs at the API boundary and keep SQLite writes atomic without losing errors.",
        depth: "applied",
        startingPoint: "Built basic React forms and simple Express/Node endpoints",
        learningGap: "SQLite transaction boundaries and clear validation errors",
        projectId: project.id,
      },
    })) as { roadmapId?: string };

    const roadmap1Id = setupRes.roadmapId!;
    const v1 = store.one<{ id: string }>(
      "SELECT id FROM roadmap_versions WHERE roadmap_id=? ORDER BY version DESC LIMIT 1",
      roadmap1Id,
    )!;
    const r1 = store.one<{ revision: number }>(
      "SELECT revision FROM roadmaps WHERE id=?",
      roadmap1Id,
    )!;
    await service.perform({
      op: "roadmap.adopt",
      roadmapId: roadmap1Id,
      versionId: v1.id,
      revision: r1.revision,
    });

    const firstTask = store.one<{ id: string }>(
      "SELECT id FROM tasks WHERE roadmap_id=? ORDER BY rowid LIMIT 1",
      roadmap1Id,
    );
    if (firstTask) {
      await service.perform({
        op: "task.update",
        taskId: firstTask.id,
        state: "done",
        note: "Reviewed TaskForm.tsx validation and server/tasks.ts POST handler.",
      });
    }

    const goal2 = (await service.perform({
      op: "goal.save",
      title: "Prepare for Full-Stack Developer internship interviews",
      outcome:
        "Explain REST status codes, TypeScript narrowing, and Python fundamentals cleanly.",
      depth: "applied",
    })) as { id: string; roadmapId: string };
    const g2Roadmap = store.one<{ revision: number }>(
      "SELECT revision FROM roadmaps WHERE id=?",
      goal2.roadmapId,
    )!;
    const g2Prop = (await service.perform({
      op: "roadmap.propose",
      roadmapId: goal2.roadmapId,
      revision: g2Roadmap.revision,
      tasks: goalStarterTasks({
        title: "Prepare for Full-Stack Developer internship interviews",
        depth: "applied",
        paceMinutes: 35,
        skill: "TypeScript",
        outcome:
          "Explain REST status codes, TypeScript narrowing, and Python fundamentals cleanly.",
      }),
      rationale: "Interview preparation starter plan.",
    })) as { id: string };
    const g2RevAfter = store.one<{ revision: number }>(
      "SELECT revision FROM roadmaps WHERE id=?",
      goal2.roadmapId,
    )!;
    await service.perform({
      op: "roadmap.adopt",
      roadmapId: goal2.roadmapId,
      versionId: g2Prop.id,
      revision: g2RevAfter.revision,
    });

    service.documents.start();
    await service.documents.upload(
      "Jordan-Lee-Demo-Resume.txt",
      "text/plain",
      readFileSync(join(fixtures, "documents/Jordan-Lee-Demo-Resume.txt")),
    );
    await service.documents.upload(
      "TaskBoard-Learning-Notes.md",
      "text/markdown",
      readFileSync(join(fixtures, "documents/TaskBoard-Learning-Notes.md")),
    );
    await service.documents.idle();

    const jdText = readFileSync(
      join(fixtures, "documents/Full-Stack-Intern-JD.txt"),
      "utf8",
    );
    const jobRes = (await service.perform({
      op: "job.add",
      title: "Junior Full-Stack Developer Intern (Demo)",
      description: jdText,
    })) as { id: string };
    const jobRow = store.one<{ revision: number; requirements: string }>(
      "SELECT revision, requirements FROM jobs WHERE id=?",
      jobRes.id,
    )!;
    const parsedReqs = JSON.parse(jobRow.requirements) as {
      id: string;
      text: string;
    }[];
    await service.perform({
      op: "job.review",
      jobId: jobRes.id,
      revision: jobRow.revision,
      requirements: parsedReqs.map((req) => {
        const lower = req.text.toLowerCase();
        const skill = lower.includes("python")
          ? "Python"
          : lower.includes("sqlite")
            ? "SQLite"
            : lower.includes("node")
              ? "Node.js"
              : lower.includes("typescript")
                ? "TypeScript"
                : lower.includes("react")
                  ? "React"
                  : null;
        return {
          id: req.id,
          topic: null,
          skill,
          priority: "required" as const,
          included: true,
        };
      }),
    });
    const jobReviewed = store.one<{ revision: number }>(
      "SELECT revision FROM jobs WHERE id=?",
      jobRes.id,
    )!;
    await service.perform({
      op: "job.prepare",
      jobId: jobRes.id,
      revision: jobReviewed.revision,
      days: 14,
    });

    const firstModule = store.one<{ id: string }>(
      "SELECT id FROM modules WHERE project_id=? ORDER BY rowid LIMIT 1",
      project.id,
    );
    const interviewRes = (await service.perform({
      op: "interview.start",
      jobId: jobRes.id,
      moduleId: firstModule?.id ?? null,
      mode: "practice",
    })) as { id: string };
    const ivRow = store.one<{ questions: string }>(
      "SELECT questions FROM interviews WHERE id=?",
      interviewRes.id,
    )!;
    const ivQuestions = JSON.parse(ivRow.questions) as string[];
    await service.perform({
      op: "interview.submit",
      interviewId: interviewRes.id,
      assistance: "none",
      answers: ivQuestions.map((_, idx) =>
        idx === 0
          ? "I validate task inputs on both the client form and API boundary, and check HTTP status codes on failure."
          : "Sample demo reflection saved from TaskBoard Demo practice.",
      ),
    });

    const quiz = (await service.perform({
      op: "practice.start",
      surface: "quiz",
      quizFormat: "choice",
      skills: ["Python"],
      depth: "basic",
      mode: "assessed",
      moduleId: null,
      jobId: null,
      sourceIds: [],
      questionCount: 8,
    })) as { id: string };
    const quizQuestions = store.all<{ id: string; grading: string }>(
      "SELECT id, grading FROM issued_questions WHERE session_id=? ORDER BY sequence",
      quiz.id,
    );
    const answers: Record<string, number> = {};
    quizQuestions.forEach((q, idx) => {
      const g = JSON.parse(q.grading) as { correct?: number };
      answers[q.id] =
        idx === quizQuestions.length - 1
          ? ((g.correct ?? 0) + 1) % 4
          : (g.correct ?? 0);
    });
    await service.perform({
      op: "quiz.progress",
      sessionId: quiz.id,
      position: quizQuestions.length - 1,
      answers,
      submit: true,
    });

    const summary = await service.view();
    console.log(
      `Seeded demo workspace at ${dir}: ${summary.goals.length} goals, ${summary.projects.length} project, ${summary.documents.length} documents, ${summary.profileSkills.length} skills, ${summary.jobs.length} job.`,
    );
  } finally {
    store.close();
  }
  process.exit(0);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
