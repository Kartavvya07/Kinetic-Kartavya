import type { LearningService } from "./service";
import { json } from "../server/db";
import { DomainError } from "../server/files";
import type { Operation } from "./contracts";
import type { Requirement, FileSnapshot, PlanTopic } from "./types";
export async function compare(
  learning: LearningService,
  input: Extract<Operation, { op: "project.compare" }>,
) {
  const project = learning.project(input.projectId);
  if (!!input.jobId === !!input.goalId)
    throw new DomainError("Choose a reviewed JD or an explicit goal.");
  let criteria: { id: string; text: string; topic: string | null }[];
  if (input.jobId) {
    const job = learning.job(input.jobId);
    if (!job.reviewed)
      throw new DomainError("Review JD requirements before comparison.");
    criteria = json<Requirement[]>(job.requirements)
      .filter((r) => r.included)
      .map((r) => ({ id: r.id, text: r.text, topic: r.topic }));
  } else {
    const goal = learning.must(
      learning.planner.view().goals.find((g) => g.id === input.goalId),
    );
    criteria = [{ id: goal.id, text: goal.outcome, topic: null }];
  }
  const modules = learning.store.all<import("./types").Module>(
    "SELECT * FROM modules WHERE project_id=? AND archived=0",
    project.id,
  );
  const history = await learning.history();
  return {
    project: project.name,
    criteria: await Promise.all(
      criteria.map(async (criterion) => ({
        criterion,
        artifacts: await Promise.all(
          modules.map(async (m) => ({
            moduleId: m.id,
            module: m.name,
            purpose: m.purpose,
            fresh: await learning.fresh(m),
            files: m.snapshot_id
              ? json<FileSnapshot[]>(
                  learning.snapshot(m.snapshot_id).files,
                ).map((f) => ({
                  path: f.path,
                  hash: f.hash,
                  snapshotId: m.snapshot_id,
                }))
              : [],
            reviewedTopics: m.plan_id
              ? json<PlanTopic[]>(learning.plan(m.plan_id).topics)
              : [],
          })),
        ),
        understanding: history
          .filter((h) => !h.stale && modules.some((m) => m.id === h.module_id))
          .map((h) => ({
            attemptId: h.id,
            assistance: h.assistance,
            mode: h.mode,
            criteria: json<import("./types").CriterionResult[]>(
              h.results,
            ).filter((r) => !criterion.topic || r.topic === criterion.topic),
          }))
          .filter((h) => h.criteria.length),
        conclusion:
          "Artifact context is available for review. File presence and mapped topics do not establish requirement satisfaction or learner understanding. Unmapped outcomes require criterion review.",
      })),
    ),
    discovery: "Unavailable: user-supplied job-finding tool is not configured.",
  };
}
