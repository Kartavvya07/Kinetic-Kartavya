import { z } from "zod";
import { expansionOperations } from "./expansion-contracts";
import { topicId, topicList } from "./topics";
export { topicId, topicList } from "./topics";
const text = (max = 1000) => z.string().trim().min(1).max(max);
const uuid = z.string().uuid();
export const permissions = z
  .array(
    z.enum([
      "learning:read",
      "resources:read",
      "skills:read",
      "career:read",
      "context:write",
      "evidence:write",
    ]),
  )
  .min(1)
  .max(6);
export const operations = z.discriminatedUnion("op", [
  ...expansionOperations,
  z
    .object({
      op: z.literal("setup"),
      name: text(80),
      defaultAgent: z.enum(["none", "codex", "claude", "opencode"]),
      initialSource: z
        .object({
          kind: z.enum([
            "resume",
            "github",
            "gitlab",
            "leetcode",
            "linkedin",
            "manual",
          ]),
          name: text(150),
          content: text(60000),
        })
        .strict()
        .optional(),
      initialGoal: z
        .object({
          title: text(150),
          outcome: text(3000),
          depth: z.enum(["basic", "applied", "advanced"]),
          startingPoint: z.string().trim().max(500).optional(),
          learningGap: z.string().trim().max(500).optional(),
          projectId: uuid.optional(),
        })
        .strict()
        .optional(),
    })
    .strict(),
  z
    .object({
      op: z.literal("project.add"),
      analyze: z.boolean().optional(),
      name: text(100),
      root: text(1000),
      purpose: z.string().trim().max(2000),
    })
    .strict(),
  z.object({ op: z.literal("project.analyze"), projectId: uuid }).strict(),
  z
    .object({ op: z.literal("project.analysis.cancel"), projectId: uuid })
    .strict(),
  z.object({ op: z.literal("directory.browse"), path: text(1000) }).strict(),
  z.object({ op: z.literal("directory.pick") }).strict(),
  z
    .object({
      op: z.literal("project.files"),
      projectId: uuid,
      directory: z.string().max(1000),
    })
    .strict(),
  z
    .object({
      op: z.literal("project.create"),
      analyze: z.boolean().optional(),
      name: text(100),
      parent: text(1000),
      folder: text(100),
      purpose: z.string().trim().max(2000),
    })
    .strict(),
  z
    .object({
      op: z.literal("project.clone"),
      name: text(100),
      url: text(2000),
      parent: text(1000),
      folder: text(100),
    })
    .strict(),
  z.object({ op: z.literal("project.cancel"), taskId: uuid }).strict(),
  z
    .object({
      op: z.literal("project.update"),
      projectId: uuid,
      name: text(100),
      purpose: z.string().trim().max(2000),
    })
    .strict(),
  z
    .object({
      op: z.literal("module.edit"),
      moduleId: uuid,
      revision: z.number().int().nonnegative(),
      name: text(100),
      purpose: text(2000),
    })
    .strict(),
  z.object({ op: z.literal("project.remove"), projectId: uuid }).strict(),
  z
    .object({
      op: z.literal("module.add"),
      projectId: uuid,
      name: text(100),
      purpose: text(2000),
      paths: z.array(text(500)).min(1).max(20),
    })
    .strict(),
  z
    .object({
      op: z.literal("module.refresh"),
      moduleId: uuid,
      revision: z.number().int().nonnegative(),
      paths: z.array(text(500)).min(1).max(20),
    })
    .strict(),
  z
    .object({
      op: z.literal("module.archive"),
      archived: z.boolean().optional(),
      moduleId: uuid,
      revision: z.number().int().nonnegative(),
    })
    .strict(),
  z
    .object({
      op: z.literal("plan.propose"),
      moduleId: uuid,
      revision: z.number().int().nonnegative(),
      topics: topicList,
    })
    .strict(),
  z
    .object({
      op: z.literal("plan.adopt"),
      moduleId: uuid,
      planId: uuid,
      revision: z.number().int().nonnegative(),
    })
    .strict(),
  z.object({ op: z.literal("plan.reject"), planId: uuid }).strict(),
  z
    .object({
      op: z.literal("resource.save"),
      planId: uuid,
      resourceId: topicId,
      note: z.string().max(4000),
      read: z.boolean(),
    })
    .strict(),
  z
    .object({
      op: z.literal("assessment.issue"),
      moduleId: uuid,
      mode: z.enum(["practice", "assessed"]),
    })
    .strict(),
  z
    .object({
      op: z.literal("assessment.submit"),
      sessionId: uuid,
      key: uuid,
      assistance: z.enum(["none", "notes", "ai", "unknown"]),
      answers: z
        .array(
          z
            .object({
              questionId: text(100),
              version: z.literal(1),
              value: z.union([
                z.string().trim().min(1).max(8000),
                z.number().int().min(0).max(10),
              ]),
            })
            .strict(),
        )
        .min(1)
        .max(25),
    })
    .strict(),
  z
    .object({
      op: z.literal("job.search"),
      keywords: z.string().trim().max(120),
      company: z.string().trim().max(100),
      location: z.string().trim().max(100),
      skill: z.string().trim().max(100).optional(),
      workplace: z.enum(["any", "remote", "hybrid", "onsite"]),
      page: z.number().int().min(1).max(2000),
    })
    .strict(),
  z
    .object({
      op: z.literal("job.import"),
      listingId: z
        .string()
        .regex(/^[\w-]+:[\w-]{1,100}$/)
        .max(140),
      revision: z.string().regex(/^[a-f0-9]{64}$/),
    })
    .strict(),
  z
    .object({
      op: z.literal("job.add"),
      title: text(150),
      description: text(20000),
    })
    .strict(),
  z
    .object({
      op: z.literal("job.review"),
      jobId: uuid,
      revision: z.number().int().nonnegative(),
      requirements: z
        .array(
          z
            .object({
              id: uuid,
              topic: topicId.nullable(),
              skill: text(80).nullable().optional(),
              priority: z.enum(["required", "preferred"]),
              included: z.boolean(),
            })
            .strict(),
        )
        .min(1)
        .max(40),
    })
    .strict(),
  z
    .object({
      op: z.literal("job.prepare"),
      jobId: uuid,
      revision: z.number().int().nonnegative(),
      days: z.number().int().min(1).max(365),
    })
    .strict(),
  z
    .object({
      op: z.literal("interview.start"),
      jobId: uuid,
      moduleId: uuid.nullable(),
      mode: z.enum(["practice", "coached"]),
    })
    .strict(),
  z
    .object({
      op: z.literal("interview.draft"),
      interviewId: uuid,
      answers: z.array(z.string().max(8000)).min(1).max(10),
      assistance: z.enum(["none", "notes", "ai", "unknown"]),
      index: z.number().int().min(0).max(9),
    })
    .strict(),
  z
    .object({
      op: z.literal("interview.submit"),
      interviewId: uuid,
      answers: z.array(text(8000)).min(1).max(10),
      assistance: z.enum(["none", "notes", "ai", "unknown"]),
    })
    .strict(),
  z.object({ op: z.literal("agent.discover") }).strict(),
  z
    .object({
      op: z.literal("run.start"),
      moduleId: uuid,
      provider: z.enum(["codex", "claude"]),
      kind: z.enum(["topics", "guidance"]),
      consent: z.literal(true),
    })
    .strict(),
  z.object({ op: z.literal("run.cancel"), runId: uuid }).strict(),
  z
    .object({
      op: z.literal("grant.create"),
      moduleId: uuid,
      permissions,
      days: z.number().int().min(1).max(30),
    })
    .strict(),
  z.object({ op: z.literal("grant.revoke"), grantId: uuid }).strict(),
  z
    .object({
      op: z.literal("submission.review"),
      submissionId: uuid,
      decision: z.enum(["reviewed", "rejected"]),
    })
    .strict(),
  z.object({ op: z.literal("backup.create") }).strict(),
]);
export type Operation = z.infer<typeof operations>;
