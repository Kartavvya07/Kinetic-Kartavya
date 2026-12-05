import { z } from "zod";
const text = (max = 1000) => z.string().trim().min(1).max(max);
const uuid = z.string().uuid();
export const skillName = text(80);
export const taskPriority = z.enum(["do", "schedule", "delegate", "eliminate"]);
const plannedDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .nullable();
const conversationProvider = z.enum(["codex", "claude", "antigravity"]);
const nativeProfile = z
  .string()
  .trim()
  .max(80)
  .regex(/^[a-zA-Z0-9_-]*$/);
const modelId = z
  .string()
  .trim()
  .max(200)
  .regex(/^(?:[a-zA-Z0-9][a-zA-Z0-9._:/\[\]()+@-]*)?$/);
export const roadmapTask = z
  .object({
    id: uuid,
    title: text(200),
    skill: skillName,
    milestone: text(100),
    prerequisites: z.array(uuid).max(30),
    required: z.boolean(),
    minutes: z.number().int().min(1).max(10000).nullable(),
    resourceId: uuid.nullable(),
    moduleId: uuid.nullable(),
  })
  .strict();
export const sourceClaim = z
  .object({
    skill: skillName,
    start: z.number().int().nonnegative(),
    end: z.number().int().positive(),
    stance: z.enum(["claimed", "disputed", "excluded"]),
    note: z.string().trim().max(1000),
  })
  .strict();
export const expansionOperations = [
  z
    .object({
      op: z.literal("document.retry"),
      sourceId: uuid,
      revision: z.number().int().nonnegative(),
    })
    .strict(),
  z
    .object({
      op: z.literal("document.update"),
      sourceId: uuid,
      revision: z.number().int().nonnegative(),
      category: z.enum(["resume", "job_description", "learning", "other"]),
      included: z.boolean(),
    })
    .strict(),
  z
    .object({
      op: z.literal("resource.manual"),
      url: text(2000),
      title: text(300),
      locator: text(2000),
      excerpt: text(12000),
      format: z.enum([
        "article",
        "documentation",
        "paper",
        "video transcript",
        "other",
      ]),
      language: text(80),
      cost: text(100),
      effort: text(100),
    })
    .strict(),
  z
    .object({
      op: z.literal("job.preferences"),
      location: z.string().trim().max(200),
      remote: z.enum(["any", "remote", "hybrid", "onsite"]),
      constraints: z.string().trim().max(2000),
    })
    .strict(),
  z
    .object({
      op: z.literal("resource.discover"),
      outcome: text(2000),
      prerequisites: z.array(skillName).max(30),
      depth: z.enum(["basic", "applied", "advanced"]),
    })
    .strict(),
  z.object({ op: z.literal("resource.cancel"), discoveryId: uuid }).strict(),
  z.object({ op: z.literal("practice.cancel"), sessionId: uuid }).strict(),
  z
    .object({
      op: z.literal("project.compare"),
      projectId: uuid,
      jobId: uuid.nullable(),
      goalId: uuid.nullable(),
    })
    .strict(),
  z
    .object({
      op: z.literal("conversation.create"),
      title: text(150),
      provider: conversationProvider,
      profile: nativeProfile,
      model: modelId.optional(),
      moduleIds: z.array(uuid).max(5),
      sourceIds: z.array(uuid).max(20),
      jobIds: z.array(uuid).max(5),
      documentIds: z.array(uuid).max(10).optional(),
      goalIds: z.array(uuid).max(10).optional(),
      roadmapIds: z.array(uuid).max(10).optional(),
    })
    .strict(),
  z
    .object({
      op: z.literal("conversation.send"),
      conversationId: uuid,
      key: uuid,
      message: text(12000),
      revisesTurnId: uuid.optional(),
      executeRequested: z.boolean(),
      provider: conversationProvider.optional(),
      profile: nativeProfile.optional(),
      model: modelId.optional(),
    })
    .strict(),
  z
    .object({
      op: z.literal("conversation.models"),
      provider: conversationProvider,
      profile: nativeProfile,
    })
    .strict(),
  z.object({ op: z.literal("conversation.cancel"), turnId: uuid }).strict(),
  z.object({ op: z.literal("conversation.retry"), turnId: uuid }).strict(),
  z
    .object({
      op: z.literal("conversation.apply"),
      turnId: uuid,
      index: z.number().int().min(0).max(9),
    })
    .strict(),
  z
    .object({ op: z.literal("conversation.remove"), conversationId: uuid })
    .strict(),
  z
    .object({
      op: z.literal("practice.start"),
      provider: z.enum(["codex", "claude"]).optional(),
      quizFormat: z.literal("choice").optional(),
      surface: z.enum(["quiz", "interview"]),
      skills: z.array(skillName).min(1).max(10),
      depth: z.enum(["basic", "advanced"]),
      mode: z.enum(["assessed", "practice", "coached"]),
      projectId: uuid.optional(),
      moduleId: uuid.nullable(),
      jobId: uuid.nullable(),
      sourceIds: z.array(uuid).max(20),
      questionCount: z.number().int().min(1).max(100).optional(),
      timeLimitMinutes: z.number().int().min(1).max(120).optional(),
    })
    .strict(),
  z.object({ op: z.literal("quiz.upgrade"), sessionId: uuid }).strict(),
  z
    .object({
      op: z.literal("quiz.progress"),
      sessionId: uuid,
      position: z.number().int().min(0).max(99),
      answers: z
        .record(uuid, z.number().int().min(0).max(3))
        .refine((answers) => Object.keys(answers).length <= 100),
      submit: z.boolean(),
    })
    .strict(),
  z
    .object({
      op: z.literal("practice.answer"),
      sessionId: uuid,
      questionId: uuid,
      version: z.literal(1),
      key: uuid,
      value: z.union([z.number().int().min(0).max(20), text(8000)]),
      assistance: z.enum(["none", "notes", "ai", "unknown"]),
    })
    .strict(),
  z.object({ op: z.literal("practice.next"), sessionId: uuid }).strict(),
  z
    .object({
      op: z.literal("practice.draft"),
      sessionId: uuid,
      questionId: uuid,
      value: z.string().max(8000),
    })
    .strict(),
  z.object({ op: z.literal("resource.fetch"), url: text(2000) }).strict(),
  z
    .object({
      op: z.literal("resource.select"),
      resourceId: uuid,
      chunkId: text(100),
      outcome: text(2000),
      relevance: text(2000),
      prerequisites: z.array(skillName).max(30),
    })
    .strict(),
  z
    .object({
      op: z.literal("resource.annotate"),
      selectionId: uuid,
      note: z.string().max(4000),
      read: z.boolean(),
    })
    .strict(),
  z.object({ op: z.literal("resource.remove"), resourceId: uuid }).strict(),
  z
    .object({
      op: z.literal("goal.save"),
      id: uuid.optional(),
      revision: z.number().int().nonnegative().optional(),
      title: text(150),
      outcome: text(3000),
      depth: z.enum(["basic", "applied", "advanced"]),
    })
    .strict(),
  z
    .object({ op: z.literal("roadmap.create"), goalId: uuid, title: text(150) })
    .strict(),
  z
    .object({
      op: z.literal("roadmap.propose"),
      roadmapId: uuid,
      revision: z.number().int().nonnegative(),
      tasks: z.array(roadmapTask).max(100),
      rationale: text(3000),
    })
    .strict(),
  z
    .object({
      op: z.literal("roadmap.generate"),
      goalId: uuid,
      provider: z.enum(["codex", "claude", "antigravity"]).optional(),
      anchor: z.enum(["project", "job", "skill", "custom"]).optional(),
      moduleIds: z.array(uuid).max(10).optional(),
      jobId: uuid.nullable().optional(),
      skills: z.array(skillName).max(10).optional(),
      paceMinutes: z.number().int().min(10).max(480).optional(),
      horizon: z.enum(["1_week", "2_weeks", "1_month", "flexible"]).optional(),
    })
    .strict(),
  z
    .object({
      op: z.literal("roadmap.adopt"),
      roadmapId: uuid,
      versionId: uuid,
      revision: z.number().int().nonnegative(),
    })
    .strict(),
  z
    .object({
      op: z.literal("roadmap.status"),
      roadmapId: uuid,
      revision: z.number().int().nonnegative(),
      status: z.enum(["active", "paused", "completed", "archived"]),
    })
    .strict(),
  z
    .object({
      op: z.literal("task.update"),
      taskId: uuid,
      state: z.enum(["ready", "in_progress", "blocked", "done", "skipped"]),
      note: z.string().trim().max(2000),
      planning: z
        .object({ date: plannedDate, priority: taskPriority.nullable() })
        .strict()
        .optional(),
    })
    .strict(),
  z
    .object({
      op: z.literal("task.plan"),
      taskIds: z.array(uuid).min(1).max(100),
      date: plannedDate.optional(),
      priority: taskPriority.nullable().optional(),
    })
    .strict(),
  z
    .object({
      op: z.literal("schedule.save"),
      policy: z.enum(["manual", "focus", "split", "deadline"]),
      allocations: z
        .array(
          z
            .object({ roadmapId: uuid, value: z.number().min(0).max(168) })
            .strict(),
        )
        .max(100),
      focusId: uuid.nullable(),
      order: z.array(uuid).max(100).optional(),
      deadlines: z
        .array(
          z
            .object({
              roadmapId: uuid,
              date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
            })
            .strict(),
        )
        .max(100)
        .optional(),
    })
    .strict(),
  z
    .object({
      op: z.literal("source.import"),
      kind: z.enum([
        "resume",
        "github",
        "gitlab",
        "leetcode",
        "linkedin",
        "manual",
      ]),
      name: text(150),
      identity: z.string().trim().max(2000),
      content: text(60000),
      sourceId: uuid.optional(),
      revision: z.number().int().nonnegative().optional(),
    })
    .strict(),
  z
    .object({
      op: z.literal("source.review"),
      sourceId: uuid,
      revision: z.number().int().nonnegative(),
      included: z.boolean(),
      claims: z.array(sourceClaim).max(200),
    })
    .strict(),
  z.object({ op: z.literal("source.remove"), sourceId: uuid }).strict(),
  z
    .object({
      op: z.literal("source.logo"),
      sourceId: uuid,
      versionId: uuid,
      skill: skillName,
      url: z.url({ protocol: /^https$/ }).max(2000),
    })
    .strict(),
] as const;
export type RoadmapTask = z.infer<typeof roadmapTask>;
export type SourceClaim = z.infer<typeof sourceClaim>;
