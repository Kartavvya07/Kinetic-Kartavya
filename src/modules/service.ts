import { compare } from "./comparison";
import { Conversations } from "../agents/conversations";
import { Adaptive } from "./adaptive";
import { Resources } from "./resources";
import { Sources } from "./sources";
import { Documents } from "./documents";
import { Planner } from "./planner";
import { goalStarterTasks } from "./goal-starter";
import { questions, catalogReview } from "../../resources/catalog";
import { Topics } from "./topics";
import { Store, id, now, json } from "../server/db";
import { DomainError, capture, projectRoot, digest } from "../server/files";
import { ProjectAnalysis } from "../server/project-analysis";
import type { AdaptiveContext } from "./adaptive";
import { JobListings } from "../server/job-listings";
import type { Operation } from "./contracts";
import { canonicalSkill, sourceFileSkill } from "./technology-skills";
import type {
  Project,
  Module,
  Snapshot,
  Plan,
  PlanTopic,
  Session,
  Question,
  Attempt,
  CriterionResult,
  Job,
  Requirement,
  Interview,
  Grant,
  Submission,
  Run,
  FileSnapshot,
} from "./types";

export class LearningService {
  topics: Topics;
  planner: Planner;
  sources: Sources;
  documents: Documents;
  resources: Resources;
  adaptive: Adaptive;
  projectAnalysis: ProjectAnalysis;
  conversations: Conversations;
  cancelDocumentRun?: (runId: string) => void;
  constructor(
    readonly store: Store,
    private readonly jobListings = new JobListings(),
  ) {
    this.topics = new Topics(store);
    this.planner = new Planner(store, this);
    this.sources = new Sources(store, this);
    this.documents = new Documents(store, this);
    this.resources = new Resources(store, this);
    this.projectAnalysis = new ProjectAnalysis(store, this);
    this.adaptive = new Adaptive(store, this);
    this.conversations = new Conversations(store, this);
  }
  must<T>(value: T | undefined, message = "Record not found."): T {
    if (!value) throw new DomainError(message, 404);
    return value;
  }
  project(projectId: string) {
    return this.must(
      this.store.one<Project>("SELECT * FROM projects WHERE id=?", projectId),
    );
  }
  module(moduleId: string) {
    return this.must(
      this.store.one<Module>("SELECT * FROM modules WHERE id=?", moduleId),
    );
  }
  plan(planId: string) {
    return this.must(
      this.store.one<Plan>("SELECT * FROM plans WHERE id=?", planId),
    );
  }
  snapshot(snapshotId: string) {
    return this.must(
      this.store.one<Snapshot>(
        "SELECT * FROM snapshots WHERE id=?",
        snapshotId,
      ),
    );
  }
  job(jobId: string) {
    return this.must(
      this.store.one<Job>("SELECT * FROM jobs WHERE id=?", jobId),
    );
  }
  private addJob(title: string, description: string, imported = false) {
    const s = this.store;
    if (
      s.one<{ count: number }>("SELECT count(*) AS count FROM jobs")!.count >=
      100
    )
      throw new DomainError("Saved job limit reached (100).");
    const requirements: Requirement[] = [];
    let offset = 0;
    for (const line of description.split("\n")) {
      const trimmed = line.trim();
      if (trimmed) {
        if (requirements.length === 40) {
          if (imported) break;
          throw new DomainError(
            "Use up to 40 non-empty lines; paste the relevant requirements only.",
          );
        }
        const start = offset + line.indexOf(trimmed);
        requirements.push({
          id: id(),
          start,
          end: start + trimmed.length,
          text: trimmed,
          priority: "required",
          topic: null,
          included: true,
        });
      }
      offset += line.length + 1;
    }
    const jobId = id();
    s.run(
      "INSERT INTO jobs (id,title,description,requirements,created) VALUES (?,?,?,?,?)",
      jobId,
      title,
      description,
      JSON.stringify(requirements),
      now(),
    );
    return { id: jobId };
  }
  revision(current: number, expected: number) {
    if (current !== expected)
      throw new DomainError(
        "This view changed. Reload before trying again.",
        409,
      );
  }
  active(module: Module) {
    if (module.archived) throw new DomainError("This module is archived.");
  }
  async fresh(module: Module) {
    if (module.archived) return false;
    if (!module.snapshot_id) return false;
    try {
      const current = await capture(
        this.project(module.project_id).root,
        json<string[]>(module.paths),
      );
      return (
        digest(current) ===
        digest(json<FileSnapshot[]>(this.snapshot(module.snapshot_id).files))
      );
    } catch {
      return false;
    }
  }
  contextBudget(bytes: number) {
    const used = this.store.one<{ n: number }>(
      "SELECT COALESCE(SUM(length(CAST(files AS BLOB))),0) n FROM snapshots",
    )!.n;
    if (used + bytes > 100_000_000)
      throw new DomainError(
        "Stored context limit reached (100 MB). Remove unused project records before capturing more.",
      );
  }
  async requireFresh(module: Module) {
    if (!(await this.fresh(module)))
      throw new DomainError(
        "Source context changed or is inaccessible. Refresh selected files before continuing.",
        409,
      );
  }
  validateTopics(selected: PlanTopic[]) {
    return this.topics.validate(selected);
  }
  propose(
    moduleId: string,
    revision: number,
    selected: PlanTopic[],
    provenance = "User-selected topic proposal; custom criteria are ungraded",
  ) {
    const m = this.module(moduleId);
    this.active(m);
    this.revision(m.revision, revision);
    selected = this.validateTopics(selected);
    if (!m.snapshot_id) throw new DomainError("Capture context first.");
    const planId = id();
    const version = this.store.one<{ n: number }>(
      "SELECT COALESCE(MAX(version),0)+1 n FROM plans WHERE module_id=?",
      moduleId,
    )!.n;
    if (version > 50)
      throw new DomainError(
        "Plan version limit reached (50). Export and start a new module.",
      );
    this.store.run(
      "INSERT INTO plans VALUES (?,?,?,?,?,?,?,?)",
      planId,
      moduleId,
      m.snapshot_id,
      version,
      JSON.stringify(selected),
      "proposed",
      provenance,
      now(),
    );
    return { id: planId };
  }
  registerProject(name: string, root: string, purpose: string) {
    const s = this.store;
    if (s.all("SELECT id FROM projects").length >= 100)
      throw new DomainError("Project limit reached (100).");
    if (s.one("SELECT id FROM projects WHERE root=?", root))
      throw new DomainError("That project is already connected.");
    const projectId = id();
    s.run(
      "INSERT INTO projects VALUES (?,?,?,?,?)",
      projectId,
      name,
      root,
      purpose,
      now(),
    );
    return { id: projectId };
  }
  saveModule(
    projectId: string,
    name: string,
    purpose: string,
    files: FileSnapshot[],
  ) {
    const s = this.store;
    if (
      s.all("SELECT id FROM modules WHERE project_id=?", projectId).length >=
      100
    )
      throw new DomainError("Module limit reached (100 per project).");
    const moduleId = id(),
      snapshotId = id();
    const contents = JSON.stringify(files);
    this.contextBudget(Buffer.byteLength(contents));
    s.run(
      "INSERT INTO modules (id,project_id,name,purpose,paths,snapshot_id,created) VALUES (?,?,?,?,?,?,?)",
      moduleId,
      projectId,
      name,
      purpose,
      JSON.stringify(files.map((file) => file.path)),
      snapshotId,
      now(),
    );
    s.run(
      "INSERT INTO snapshots VALUES (?,?,?,?,?)",
      snapshotId,
      moduleId,
      1,
      contents,
      now(),
    );
    return { id: moduleId };
  }

  refreshModule(module: Module, files: FileSnapshot[]) {
    const s = this.store;
    const snapshotId = id();
    const version = s.one<{ n: number }>(
      "SELECT MAX(version)+1 n FROM snapshots WHERE module_id=?",
      module.id,
    )!.n;
    if (version > 50)
      throw new DomainError("Snapshot limit reached (50 per module).");
    const contents = JSON.stringify(files);
    this.contextBudget(Buffer.byteLength(contents));
    s.run(
      "INSERT INTO snapshots VALUES (?,?,?,?,?)",
      snapshotId,
      module.id,
      version,
      contents,
      now(),
    );
    s.run(
      "UPDATE modules SET paths=?,snapshot_id=?,revision=revision+1 WHERE id=?",
      JSON.stringify(files.map((file) => file.path)),
      snapshotId,
      module.id,
    );
    s.run(
      "UPDATE runs SET status='stale',result=NULL,updated=? WHERE module_id=? AND status IN ('queued','running')",
      now(),
      module.id,
    );
    return { id: module.id };
  }

  async perform(input: Operation): Promise<unknown> {
    if (input.op.startsWith("document.")) return this.documents.perform(input);
    if (
      [
        "goal.save",
        "roadmap.create",
        "roadmap.propose",
        "roadmap.generate",
        "roadmap.adopt",
        "roadmap.status",
        "task.update",
        "task.plan",
        "schedule.save",
      ].includes(input.op)
    )
      return this.planner.perform(input);
    if (input.op.startsWith("source.")) return this.sources.perform(input);
    if (
      [
        "resource.fetch",
        "resource.manual",
        "resource.select",
        "resource.annotate",
        "resource.remove",
        "resource.discover",
        "resource.cancel",
      ].includes(input.op)
    )
      return this.resources.perform(input);
    if (
      [
        "practice.start",
        "quiz.upgrade",
        "quiz.progress",
        "practice.answer",
        "practice.next",
        "practice.draft",
        "practice.cancel",
      ].includes(input.op)
    )
      return this.adaptive.perform(input);
    if (input.op === "project.compare") return compare(this, input);
    if (input.op.startsWith("conversation."))
      return this.conversations.perform(input);
    const s = this.store;
    switch (input.op) {
      case "setup": {
        const existing = () => {
          const row = s.one<{ value: string }>(
            "SELECT value FROM meta WHERE key='preferences'",
          );
          return row && json<{ initialRoadmapId?: string }>(row.value);
        };
        const preferences = existing();
        if (preferences)
          return { ok: true, roadmapId: preferences.initialRoadmapId };
        if (input.initialSource)
          await this.sources.perform({
            op: "source.import",
            ...input.initialSource,
            identity: "",
          });
        return s.transaction(() => {
          const completed = existing();
          if (completed)
            return { ok: true, roadmapId: completed.initialRoadmapId };
          const goal = input.initialGoal;
          const roadmapId = goal && this.planner.saveGoal(goal).roadmapId;
          if (goal && roadmapId && goal.startingPoint !== undefined) {
            const project = goal.projectId && this.must(
              s.one<Project>("SELECT * FROM projects WHERE id=?", goal.projectId),
            );
            const projectName = project ? project.name : undefined;
            this.planner.propose({
              roadmapId,
              revision: 0,
              tasks: goalStarterTasks({ ...goal, projectName, paceMinutes: 45 }),
              rationale: [
                "First-launch starter plan based on your goal.",
                goal.startingPoint && `Self-reported starting point: ${goal.startingPoint}`,
                goal.learningGap && `Requested practice: ${goal.learningGap}`,
                projectName && `Selected project: ${projectName}`,
              ].filter(Boolean).join("\n"),
            });
          }
          s.run(
            "INSERT INTO meta VALUES (?,?)",
            "preferences",
            JSON.stringify({
              name: input.name,
              defaultAgent: input.defaultAgent,
              initialRoadmapId: roadmapId,
            }),
          );
          return { ok: true, roadmapId };
        });
      }
      case "project.add": {
        const root = await projectRoot(input.root);
        return s.transaction(() => {
          const project = this.registerProject(input.name, root, input.purpose);
          return input.analyze
            ? this.projectAnalysis.queue(project.id)
            : project;
        });
      }
      case "project.analyze":
        return this.projectAnalysis.queue(input.projectId);
      case "project.analysis.cancel":
        return this.projectAnalysis.cancel(input.projectId);
      case "project.update": {
        this.project(input.projectId);
        s.run(
          "UPDATE projects SET name=?,purpose=? WHERE id=?",
          input.name,
          input.purpose,
          input.projectId,
        );
        return { ok: true };
      }
      case "module.edit": {
        const m = this.module(input.moduleId);
        this.revision(m.revision, input.revision);
        s.transaction(() => {
          s.run(
            "UPDATE modules SET name=?,purpose=?,revision=revision+1,plan_id=NULL WHERE id=?",
            input.name,
            input.purpose,
            m.id,
          );
          s.run(
            "UPDATE plans SET status='superseded' WHERE module_id=? AND status='adopted'",
            m.id,
          );
          s.run(
            "UPDATE runs SET status='stale',result=NULL WHERE module_id=? AND status IN ('queued','running')",
            m.id,
          );
        });
        return { ok: true };
      }
      case "interview.draft": {
        const interview = this.must(
          s.one<Interview>(
            "SELECT * FROM interviews WHERE id=?",
            input.interviewId,
          ),
        );
        if (interview.answers)
          throw new DomainError("This interview is already submitted.");
        if (
          input.answers.length !== json<string[]>(interview.questions).length ||
          input.index >= input.answers.length
        )
          throw new DomainError("Draft must match the issued interview.");
        s.run(
          "INSERT OR REPLACE INTO interview_drafts VALUES (?,?,?)",
          interview.id,
          JSON.stringify({
            answers: input.answers,
            assistance: input.assistance,
            index: input.index,
          }),
          now(),
        );
        return { ok: true };
      }
      case "project.remove": {
        this.project(input.projectId);
        this.projectAnalysis.cancel(input.projectId);
        const removedModules = s
          .all<{
            id: string;
          }>("SELECT id FROM modules WHERE project_id=?", input.projectId)
          .map((m) => m.id);
        for (const se of s.all<{ id: string; context: string }>(
          "SELECT id,context FROM adaptive_sessions",
        ))
          if (
            this.adaptive.usesProject(
              json<AdaptiveContext>(se.context),
              input.projectId,
              removedModules,
            )
          ) {
            this.adaptive.controllers.get(se.id)?.abort();
            s.run("DELETE FROM adaptive_sessions WHERE id=?", se.id);
          }
        for (const c of s.all<{ id: string; context: string }>(
          "SELECT id,context FROM conversations",
        ))
          if (
            json<{ moduleIds: string[] }>(c.context).moduleIds.some((k) =>
              removedModules.includes(k),
            )
          ) {
            for (const t of s.all<{ id: string }>(
              "SELECT id FROM conversation_turns WHERE conversation_id=?",
              c.id,
            ))
              this.conversations.controllers.get(t.id)?.abort();
            s.run("DELETE FROM conversations WHERE id=?", c.id);
          }
        const count = s.one<{ n: number }>(
          "SELECT COUNT(*) n FROM attempts a JOIN sessions se ON se.id=a.session_id JOIN modules m ON m.id=se.module_id WHERE m.project_id=?",
          input.projectId,
        )!.n;
        s.transaction(() => {
          s.run(
            "DELETE FROM project_tasks WHERE project_id=?",
            input.projectId,
          );
          s.run("DELETE FROM projects WHERE id=?", input.projectId);
          s.run(
            "INSERT OR REPLACE INTO meta VALUES (?,?)",
            `removed:${id()}`,
            JSON.stringify({ date: now(), attemptsRemoved: count }),
          );
        });
        s.db.exec("PRAGMA wal_checkpoint(TRUNCATE); VACUUM;");
        return { ok: true };
      }
      case "module.add": {
        const project = this.project(input.projectId);
        const files = await capture(project.root, input.paths);
        this.project(project.id);
        return s.transaction(() =>
          this.saveModule(project.id, input.name, input.purpose, files),
        );
      }
      case "module.refresh": {
        const module = this.module(input.moduleId);
        this.active(module);
        this.revision(module.revision, input.revision);
        const files = await capture(
          this.project(module.project_id).root,
          input.paths,
        );
        return s.transaction(() => {
          this.revision(this.module(module.id).revision, input.revision);
          return this.refreshModule(module, files);
        });
      }
      case "module.archive": {
        const m = this.module(input.moduleId);
        this.revision(m.revision, input.revision);
        s.run(
          "UPDATE modules SET archived=?,revision=revision+1 WHERE id=?",
          (input.archived ?? true) ? 1 : 0,
          m.id,
        );
        return { ok: true };
      }
      case "plan.propose":
        await this.requireFresh(this.module(input.moduleId));
        return this.propose(input.moduleId, input.revision, input.topics);
      case "plan.adopt": {
        const m = this.module(input.moduleId),
          p = this.plan(input.planId);
        await this.requireFresh(m);
        s.transaction(() => {
          this.revision(this.module(m.id).revision, input.revision);
          if (
            p.module_id !== m.id ||
            p.snapshot_id !== m.snapshot_id ||
            p.status !== "proposed"
          )
            throw new DomainError(
              "Only a current proposal can be adopted.",
              409,
            );
          this.validateTopics(json(p.topics));
          s.run(
            "UPDATE plans SET status='superseded' WHERE module_id=? AND status='adopted'",
            m.id,
          );
          s.run("UPDATE plans SET status='adopted' WHERE id=?", p.id);
          s.run(
            "UPDATE modules SET plan_id=?,revision=revision+1 WHERE id=?",
            p.id,
            m.id,
          );
        });
        return { ok: true };
      }
      case "plan.reject": {
        const p = this.plan(input.planId);
        if (p.status !== "proposed")
          throw new DomainError("Only proposals can be rejected.");
        s.run("UPDATE plans SET status='rejected' WHERE id=?", p.id);
        return { ok: true };
      }
      case "resource.save": {
        const p = this.plan(input.planId);
        if (!json<PlanTopic[]>(p.topics).some((t) => t.id === input.resourceId))
          throw new DomainError("Resource is outside this plan.");
        if (input.read && !this.topics.get(input.resourceId).url)
          throw new DomainError(
            "This topic has no reviewed resource to mark as read. You can still save a note.",
          );
        s.run(
          "INSERT OR REPLACE INTO progress VALUES (?,?,?,?)",
          p.id,
          input.resourceId,
          input.note,
          input.read ? 1 : 0,
        );
        return { ok: true };
      }
      case "assessment.issue": {
        const m = this.module(input.moduleId);
        await this.requireFresh(m);
        const p = this.plan(m.plan_id || "");
        if (p.snapshot_id !== m.snapshot_id || p.status !== "adopted")
          throw new DomainError("Adopt a plan for the current snapshot first.");
        if (
          s.all("SELECT id FROM sessions WHERE module_id=?", m.id).length >= 200
        )
          throw new DomainError("Session limit reached (200 per module).");
        const selected = json<PlanTopic[]>(p.topics);
        const assigned = questions.filter((q) =>
          selected.some((t) => t.id === q.topic),
        );
        const explanations = selected.filter(
          (t) => !questions.some((q) => q.topic === t.id),
        );
        if (!explanations.length) explanations.push(selected[0]);
        for (const topic of explanations)
          assigned.push({
            id: `explain-${topic.id}`,
            version: 1,
            topic: topic.id,
            type: "explanation",
            prompt: `For ${m.name}, explain one decision involving ${this.topics.get(topic.id).title}. Describe a failure case and a change you would make. No code will be executed.`,
            criterion: questions.some((q) => q.topic === topic.id)
              ? "Explain the decision, failure case, tradeoff and a concrete change using your selected module."
              : this.topics.get(topic.id).criterion,
          });
        const seen = s.one("SELECT id FROM sessions WHERE plan_id=?", p.id);
        const sessionId = id(),
          mode =
            seen ||
            s
              .all<{
                questions: string;
              }>("SELECT questions FROM sessions WHERE status='graded'")
              .some((previous) =>
                json<Question[]>(previous.questions).some((q) =>
                  assigned.some((a) => a.id === q.id),
                ),
              )
              ? "practice"
              : input.mode;
        s.run(
          "INSERT INTO sessions VALUES (?,?,?,?,?,?,?,?)",
          sessionId,
          m.id,
          m.snapshot_id,
          p.id,
          mode,
          JSON.stringify(assigned),
          "issued",
          now(),
        );
        return { id: sessionId };
      }
      case "assessment.submit": {
        const session = this.must(
          s.one<Session>("SELECT * FROM sessions WHERE id=?", input.sessionId),
        );
        const existing = s.one<Attempt>(
          "SELECT * FROM attempts WHERE session_id=?",
          session.id,
        );
        const hash = digest(input);
        if (existing) {
          if (existing.operation_key !== input.key || existing.digest !== hash)
            throw new DomainError(
              "This session was already submitted. Start a new practice attempt.",
              409,
            );
          return { id: existing.id };
        }
        const m = this.module(session.module_id);
        await this.requireFresh(m);
        this.revision(this.module(m.id).revision, m.revision);
        if (
          m.snapshot_id !== session.snapshot_id ||
          m.plan_id !== session.plan_id
        )
          throw new DomainError(
            "This assessment belongs to an older context or plan. Start a new session.",
            409,
          );
        const assigned = json<Question[]>(session.questions);
        if (
          session.status !== "issued" ||
          input.answers.length !== assigned.length ||
          new Set(input.answers.map((a) => a.questionId)).size !==
            assigned.length
        )
          throw new DomainError("Submit each issued question exactly once.");
        const results: CriterionResult[] = assigned.map((q) => {
          const answer = input.answers.find((a) => a.questionId === q.id);
          if (!answer || answer.version !== q.version)
            throw new DomainError(
              "Answer does not belong to this issued version.",
            );
          if (q.type === "choice") {
            if (
              q.correct === undefined ||
              !q.options ||
              !Number.isInteger(q.correct) ||
              !q.options[q.correct]
            )
              throw new DomainError(
                "Question grading configuration is missing.",
              );
            if (typeof answer.value !== "number" || !q.options[answer.value])
              throw new DomainError("Select one issued choice.");
            return {
              questionId: q.id,
              topic: q.topic,
              criterion: q.criterion,
              outcome:
                answer.value === q.correct
                  ? "demonstrated"
                  : "not_demonstrated",
              feedback: q.explanation || "Reviewed exact-choice rubric.",
            };
          }
          if (typeof answer.value !== "string" || !answer.value.trim())
            throw new DomainError("Write an explanation for the issued task.");
          return {
            questionId: q.id,
            topic: q.topic,
            criterion: q.criterion,
            outcome: "ungradable",
            feedback:
              "Saved for rubric review. Check the decision, failure case, tradeoff and concrete change. No automatic conceptual grade has been awarded.",
          };
        });
        const attemptId = id();
        s.transaction(() => {
          s.run(
            "INSERT INTO attempts VALUES (?,?,?,?,?,?,?,?)",
            attemptId,
            session.id,
            input.key,
            hash,
            JSON.stringify(input.answers),
            input.assistance,
            JSON.stringify(results),
            now(),
          );
          s.run("UPDATE sessions SET status='graded' WHERE id=?", session.id);
        });
        return { id: attemptId };
      }
      case "job.preferences":
        s.run(
          "INSERT OR REPLACE INTO meta VALUES (?,?)",
          "careerPreferences",
          JSON.stringify({
            location: input.location,
            remote: input.remote,
            constraints: input.constraints,
          }),
        );
        return { ok: true };
      case "job.search":
        return this.jobListings.search(input);
      case "job.add":
        return this.addJob(input.title, input.description);
      case "job.import": {
        const saved = s.one<{ id: string }>(
          "SELECT job_id AS id FROM job_listing_sources WHERE listing_id=?",
          input.listingId,
        );
        if (saved) return { id: saved.id };
        const listing = await this.jobListings.forImport(
          input.listingId,
          input.revision,
        );
        return s.transaction(() => {
          const existing = s.one<{ id: string }>(
            "SELECT job_id AS id FROM job_listing_sources WHERE listing_id=? OR url=?",
            listing.id,
            listing.url,
          );
          if (existing) return { id: existing.id };
          const result = this.addJob(
            `${listing.title} · ${listing.company}`.slice(0, 150),
            listing.description,
            true,
          );
          s.run(
            "INSERT INTO job_listing_sources (job_id,listing_id,url,description_truncated) VALUES (?,?,?,?)",
            result.id,
            listing.id,
            listing.url,
            Number(listing.descriptionTruncated),
          );
          return result;
        });
      }
      case "job.review": {
        const job = this.job(input.jobId);
        this.revision(job.revision, input.revision);
        const requirements = json<Requirement[]>(job.requirements);
        if (
          input.requirements.length !== requirements.length ||
          new Set(input.requirements.map((r) => r.id)).size !==
            requirements.length
        )
          throw new DomainError("Review each extracted line exactly once.");
        for (const req of requirements) {
          const edit = this.must(
            input.requirements.find((r) => r.id === req.id),
            "Unknown requirement.",
          );
          if (job.description.slice(req.start, req.end) !== req.text)
            throw new DomainError("Requirement source span is invalid.");
          if (edit.topic) this.topics.get(edit.topic);
          Object.assign(req, {
            topic: edit.topic,
            skill: edit.skill ? canonicalSkill(edit.skill) : edit.topic || null,
            priority: edit.priority,
            included: edit.included,
          });
        }
        if (!requirements.some((r) => r.included))
          throw new DomainError(
            "Include at least one requirement or paste a clearer JD.",
          );
        s.run(
          "INSERT INTO career_versions VALUES (?,?,?,?,?,?)",
          id(),
          job.id,
          "requirements",
          job.revision + 1,
          JSON.stringify(requirements),
          now(),
        );
        s.run(
          "UPDATE jobs SET requirements=?,reviewed=1,preparation=NULL,revision=revision+1 WHERE id=?",
          JSON.stringify(requirements),
          job.id,
        );
        return { ok: true };
      }
      case "job.prepare": {
        const job = this.job(input.jobId);
        this.revision(job.revision, input.revision);
        if (!job.reviewed)
          throw new DomainError(
            "Review requirements before adopting a preparation plan.",
          );
        let roadmapId = s.one<{ value: string }>(
          "SELECT value FROM meta WHERE key=?",
          `job-roadmap:${job.id}`,
        )?.value;
        if (!roadmapId) {
          const goal = (await this.planner.perform({
            op: "goal.save",
            title: `Prepare for ${job.title}`.slice(0, 150),
            outcome:
              "Address the reviewed job requirements with concrete evidence and practice.",
            depth: "applied",
          })) as { id: string };
          const roadmap = (await this.planner.perform({
            op: "roadmap.create",
            goalId: goal.id,
            title: `Preparation: ${job.title}`.slice(0, 150),
          })) as { id: string };
          roadmapId = roadmap.id;
          s.run(
            "INSERT OR REPLACE INTO meta VALUES (?,?)",
            `job-roadmap:${job.id}`,
            roadmapId,
          );
        }
        const roadmap = this.planner.roadmap(roadmapId),
          oldTasks = this.planner.currentTasks(roadmap);
        const roadmapTasks = json<Requirement[]>(job.requirements)
          .filter((r) => r.included)
          .map((r) => {
            const title = `Prepare: ${r.text}`.slice(0, 200),
              skill = r.skill || r.topic || "evidence review";
            return {
              id:
                oldTasks.find((t) => t.title === title && t.skill === skill)
                  ?.id || id(),
              title,
              skill,
              milestone:
                r.priority === "required"
                  ? "Required JD criteria"
                  : "Preferred JD criteria",
              prerequisites: [],
              required: r.priority === "required",
              minutes: null,
              resourceId: null,
              moduleId: null,
            };
          });
        const proposal = (await this.planner.perform({
          op: "roadmap.propose",
          roadmapId,
          revision: roadmap.revision,
          tasks: roadmapTasks,
          rationale: `User-adopted preparation for reviewed JD version ${job.revision}; ${input.days} days. Work completion does not establish job eligibility.`,
        })) as { id: string };
        await this.planner.perform({
          op: "roadmap.adopt",
          roadmapId,
          versionId: proposal.id,
          revision: roadmap.revision,
        });
        const plan = {
          roadmapId,
          version: job.revision,
          days: input.days,
          adopted: now(),
          tasks: json<Requirement[]>(job.requirements)
            .filter((r) => r.included)
            .map((r) => ({
              requirementId: r.id,
              topic: r.topic,
              action: r.topic
                ? `Review ${r.topic}, practise its module check, then explain a tradeoff in an interview.`
                : "Clarify this requirement with your own evidence; project quizzes cannot establish tenure or credentials.",
            })),
        };
        s.run(
          "INSERT INTO career_versions VALUES (?,?,?,?,?,?)",
          id(),
          job.id,
          "preparation",
          job.revision,
          JSON.stringify(plan),
          now(),
        );
        s.run(
          "UPDATE jobs SET preparation=? WHERE id=?",
          JSON.stringify(plan),
          job.id,
        );
        return { ok: true };
      }
      case "interview.start": {
        const job = this.job(input.jobId);
        if (!job.reviewed || !job.preparation)
          throw new DomainError(
            "Review the JD and adopt a preparation plan first.",
          );
        const m = input.moduleId ? this.module(input.moduleId) : null;
        if (m) await this.requireFresh(m);
        const relevant = json<Requirement[]>(job.requirements)
          .filter((r) => r.included)
          .slice(0, 3);
        const prompts = relevant.map((r) =>
          r.topic
            ? `Technical: How would you approach “${r.text}”? State assumptions, explain a tradeoff, and describe what you would validate.`
            : `Evidence review: For “${r.text}”, what actual experience or credentials can you provide? State when evidence is missing; project quizzes cannot establish this.`,
        );
        prompts.push(
          m
            ? `Project walkthrough: In ${m.name} (${m.purpose}), explain a decision you personally made. Distinguish your work from agent assistance.`
            : "Project walkthrough: Describe a real project decision you made. State your contribution and any agent assistance.",
        );
        prompts.push(
          "Behavioural: Describe a real occasion when your first approach failed. What did you change and what did you learn? Leave this unanswered if you have no example yet.",
        );
        const interviewId = id();
        s.run(
          "INSERT INTO interviews (id,job_id,job_revision,snapshot_id,module_id,mode,questions,created) VALUES (?,?,?,?,?,?,?,?)",
          interviewId,
          job.id,
          job.revision,
          m?.snapshot_id || null,
          m?.id || null,
          input.mode,
          JSON.stringify(prompts),
          now(),
        );
        return { id: interviewId };
      }
      case "interview.submit": {
        const interview = this.must(
          s.one<Interview>(
            "SELECT * FROM interviews WHERE id=?",
            input.interviewId,
          ),
        );
        if (interview.answers) {
          if (
            interview.answers ===
            JSON.stringify({
              values: input.answers,
              assistance: input.assistance,
            })
          )
            return { ok: true };
          throw new DomainError(
            "Interview already submitted. Start another session.",
            409,
          );
        }
        if (this.job(interview.job_id).revision !== interview.job_revision)
          throw new DomainError(
            "JD review changed; start a new interview.",
            409,
          );
        if (interview.module_id) {
          const selected = this.module(interview.module_id);
          await this.requireFresh(selected);
          if (this.module(selected.id).snapshot_id !== interview.snapshot_id)
            throw new DomainError(
              "Interview source version changed; start a new session.",
              409,
            );
        }
        this.revision(
          this.job(interview.job_id).revision,
          interview.job_revision,
        );
        if (input.answers.length !== json<string[]>(interview.questions).length)
          throw new DomainError("Answer each issued interview question.");
        const feedback = {
          status: "ungraded practice",
          criteria: [
            "Conceptual correctness: verify claims against the requirement and resource.",
            "Reasoning: describe alternatives, constraints, failure cases and tradeoffs.",
            "Project evidence: use actual decisions and your own contribution.",
            "Clarity: explain context, action and result; state uncertainty.",
          ],
          followups: json<Requirement[]>(
            this.job(interview.job_id).requirements,
          )
            .filter((r) => r.included)
            .map((r) => ({
              requirementId: r.id,
              topic: r.topic,
              action: "Revisit this requirement and record a concrete example.",
            })),
        };
        s.run(
          "UPDATE interviews SET answers=?,feedback=? WHERE id=?",
          JSON.stringify({
            values: input.answers,
            assistance: input.assistance,
          }),
          JSON.stringify(feedback),
          interview.id,
        );
        return { ok: true };
      }
      case "grant.create": {
        const m = this.module(input.moduleId);
        await this.requireFresh(m);
        const grantId = id();
        const expires = new Date(
          Date.now() + input.days * 86400000,
        ).toISOString();
        s.run(
          "INSERT INTO grants VALUES (?,?,?,?,?,?)",
          grantId,
          m.id,
          JSON.stringify([...new Set(input.permissions)]),
          0,
          expires,
          now(),
        );
        return { id: grantId };
      }
      case "grant.revoke": {
        this.must(s.one("SELECT id FROM grants WHERE id=?", input.grantId));
        s.run("UPDATE grants SET revoked=1 WHERE id=?", input.grantId);
        s.run(
          "UPDATE submissions SET status='rejected',payload='{}' WHERE grant_id=? AND status='pending'",
          input.grantId,
        );
        return { ok: true };
      }
      case "submission.review": {
        this.must(
          s.one("SELECT id FROM submissions WHERE id=?", input.submissionId),
        );
        s.run(
          "UPDATE submissions SET status=? WHERE id=?",
          input.decision,
          input.submissionId,
        );
        return { ok: true };
      }
      default:
        throw new DomainError("Operation requires the runtime manager.");
    }
  }
  async history(freshness?: Map<string, boolean>) {
    const rows = this.store.all<
      Attempt & {
        module_id: string;
        snapshot_id: string;
        plan_id: string;
        mode: string;
      }
    >(
      "SELECT a.*,se.module_id,se.snapshot_id,se.plan_id,se.mode FROM attempts a JOIN sessions se ON se.id=a.session_id ORDER BY a.created DESC LIMIT 500",
    );
    return Promise.all(
      rows.map(async (row) => {
        const m = this.module(row.module_id);
        const fresh = freshness?.get(m.id) ?? (await this.fresh(m));
        return {
          ...row,
          stale:
            !fresh ||
            m.snapshot_id !== row.snapshot_id ||
            m.plan_id !== row.plan_id,
          limited: true,
        };
      }),
    );
  }
  async coverage(job: Job) {
    const history = await this.history();
    return json<Requirement[]>(job.requirements)
      .filter((r) => r.included)
      .map((req) => {
        const evidence = history
          .filter((h) => !h.stale)
          .flatMap((h) =>
            json<CriterionResult[]>(h.results)
              .filter((r) => r.topic === req.topic)
              .map((r) => ({
                ...r,
                attemptId: h.id,
                assistance: h.assistance,
                mode: h.mode,
              })),
          );
        const exact = evidence.filter(
          (e) =>
            e.outcome !== "ungradable" &&
            e.mode === "assessed" &&
            e.assistance === "none",
        );
        const skillEvidence = this.adaptive
          .view()
          .adaptiveSessions.filter(
            (se) =>
              se.status === "completed" &&
              se.skills.some(
                (skill) =>
                  canonicalSkill(skill) ===
                  canonicalSkill(req.skill || req.topic || ""),
              ) &&
              se.summary?.eligible,
          )
          .map((se) => ({
            sessionId: se.id,
            surface: se.surface,
            scope: se.summary!.label,
            score: se.summary!.overall,
            subtopics: se.summary!.subtopics,
            limitations: se.summary!.limitations,
          }));
        const pass = exact.some((e) => e.outcome === "demonstrated"),
          fail = evidence.some((e) => e.outcome === "not_demonstrated");
        return {
          ...req,
          state: !job.reviewed
            ? "unreviewed"
            : !req.topic
              ? skillEvidence.length
                ? skillEvidence.every((e) => e.score === 0)
                  ? "not demonstrated in the basic-language assessment"
                  : skillEvidence.some((e) => e.score === 0)
                    ? "conflicting scoped performance; review requirement-specific evidence"
                    : "partial: scoped basic-language assessment; requirement coverage needs review"
                : req.skill
                  ? "unknown: claimed skill needs eligible assessment"
                  : "unmapped / requires other evidence"
              : pass && fail
                ? "conflicting task evidence"
                : pass
                  ? "partial: limited quiz evidence"
                  : fail
                    ? "not demonstrated on this task"
                    : "unknown",
          evidence,
          skillEvidence,
        };
      });
  }
  private skillInventory(
    modules: Module[],
    freshness: ReadonlyMap<string, boolean>,
  ) {
    const entries = new Map(
      this.sources.skills().map((s) => [
        s.name,
        {
          ...s,
          artifactContexts: [] as {
            moduleId: string;
            projectId: string;
          }[],
        },
      ]),
    );
    const ensure = (name: string) => {
      const key = canonicalSkill(name);
      if (!entries.has(key))
        entries.set(key, {
          name: key,
          claims: [],
          score: null,
          conflict: false,
          status: "unassessed learning context",
          duplicates: 0,
          branding: undefined,
          artifactContexts: [],
        });
      return entries.get(key)!;
    };
    for (const m of modules) {
      if (m.archived) continue;
      const topics = m.plan_id
        ? json<PlanTopic[]>(this.plan(m.plan_id).topics)
        : [];
      const skills = new Set(topics.map((topic) => canonicalSkill(topic.id)));
      const fresh = freshness.get(m.id);
      if (fresh)
        for (const path of json<string[]>(m.paths)) {
          const skill = sourceFileSkill(path);
          if (skill) skills.add(canonicalSkill(skill));
        }
      for (const skill of skills) {
        const entry = ensure(skill);
        if (fresh)
          entry.artifactContexts.push({
            moduleId: m.id,
            projectId: m.project_id,
          });
      }
    }
    for (const se of this.store.all<{ skills: string }>(
      "SELECT skills FROM adaptive_sessions WHERE json_extract(context,'$.projectId') IS NULL",
    ))
      for (const skill of json<string[]>(se.skills)) ensure(skill);
    return [...entries.values()];
  }
  async view() {
    const s = this.store,
      modules = s.all<Module>("SELECT * FROM modules ORDER BY created DESC");
    const freshness = new Map(
      await Promise.all(
        modules.map(async (m) => [m.id, await this.fresh(m)] as const),
      ),
    );
    return {
      ...this.planner.view(),
      ...this.sources.view(),
      ...this.documents.view(),
      profileSkills: this.skillInventory(modules, freshness),
      ...this.resources.view(),
      ...this.adaptive.view(),
      ...this.conversations.view(),
      careerPreferences: json<{
        location: string;
        remote: "any" | "remote" | "hybrid" | "onsite";
        constraints: string;
      }>(
        s.one<{ value: string }>(
          "SELECT value FROM meta WHERE key='careerPreferences'",
        )?.value || '{"location":"","remote":"any","constraints":""}',
      ),
      workspace: s.workspace,
      projectAnalysis: this.projectAnalysis.view(),
      projectTasks: s.all<import("../server/projects").ProjectTask>(
        "SELECT * FROM project_tasks ORDER BY created DESC LIMIT 50",
      ),
      interviewDrafts: s.all<{
        interview_id: string;
        payload: string;
        updated: string;
      }>("SELECT * FROM interview_drafts"),
      dataDirectory: s.directory,
      preferences:
        s.one<{ value: string }>(
          "SELECT value FROM meta WHERE key=?",
          "preferences",
        )?.value || null,
      careerVersions: s.all<{
        id: string;
        job_id: string;
        kind: string;
        revision: number;
        payload: string;
        created: string;
      }>("SELECT * FROM career_versions ORDER BY created DESC LIMIT 500"),
      projects: s.all<Project>("SELECT * FROM projects ORDER BY created DESC"),
      modules: modules.map((m) => ({ ...m, fresh: freshness.get(m.id) })),
      snapshots: s
        .all<Snapshot>("SELECT * FROM snapshots ORDER BY created DESC")
        .map((snap) => ({
          ...snap,
          files: json<FileSnapshot[]>(snap.files).map(({ path, hash }) => ({
            path,
            hash,
          })),
        })),
      plans: s.all<Plan>("SELECT * FROM plans ORDER BY created DESC"),
      progress: s.all<{
        plan_id: string;
        resource_id: string;
        note: string;
        is_read: number;
      }>("SELECT * FROM progress"),
      sessions: s
        .all<Session>("SELECT * FROM sessions ORDER BY created DESC LIMIT 500")
        .map((session) => ({
          ...session,
          questions: json<Question[]>(session.questions).map(
            ({ correct, explanation, ...publicQuestion }) => {
              void correct;
              void explanation;
              return publicQuestion;
            },
          ),
        })),
      history: await this.history(freshness),
      jobs: await Promise.all(
        s
          .all<
            Job & {
              listing_id: string | null;
              source_url: string | null;
              source_description_truncated: number | null;
            }
          >(
            `SELECT jobs.*, listing_id, url AS source_url, description_truncated AS source_description_truncated
             FROM jobs LEFT JOIN job_listing_sources ON job_listing_sources.job_id=jobs.id
             ORDER BY jobs.created DESC`,
          )
          .map(async (job) => ({ ...job, coverage: await this.coverage(job) })),
      ),
      interviews: s.all<Interview>(
        "SELECT * FROM interviews ORDER BY created DESC LIMIT 500",
      ),
      runs: s.all<Run>("SELECT * FROM runs ORDER BY created DESC LIMIT 100"),
      grants: s.all<Grant>(
        "SELECT * FROM grants ORDER BY created DESC LIMIT 100",
      ),
      submissions: s.all<Submission>(
        "SELECT * FROM submissions ORDER BY created DESC LIMIT 100",
      ),
      topics: this.topics.list(),
      catalogReview,
    };
  }
  grant(grantId: string, permission: string) {
    const grant = this.must(
      this.store.one<Grant>("SELECT * FROM grants WHERE id=?", grantId),
      "Grant not found.",
    );
    if (
      grant.revoked ||
      grant.expires < now() ||
      !json<string[]>(grant.permissions).includes(permission)
    )
      throw new DomainError("Grant is revoked, expired or insufficient.", 403);
    this.active(this.module(grant.module_id));
    return grant;
  }
  async mcp(
    grantId: string,
    tool: string,
    input: {
      key?: string;
      report?: string;
      assistance?: string;
      submissionId?: string;
    },
  ) {
    let permission = (
      {
        get_learning_context: "learning:read",
        get_module_resources: "resources:read",
        get_skill_evidence: "skills:read",
        get_job_preparation_context: "career:read",
        submit_module_context: "context:write",
        submit_learning_evidence: "evidence:write",
        get_processing_status: "evidence:write",
      } as Record<string, string>
    )[tool];
    if (!permission) throw new DomainError("Unknown MCP tool.");
    if (tool === "get_processing_status") {
      const owned = this.must(
        this.store.one<Submission>(
          "SELECT * FROM submissions WHERE id=? AND grant_id=?",
          input.submissionId || "",
          grantId,
        ),
      );
      permission =
        owned.kind === "submit_module_context"
          ? "context:write"
          : "evidence:write";
    }
    const grant = this.grant(grantId, permission),
      m = this.module(grant.module_id);
    const plan = m.plan_id ? this.plan(m.plan_id) : null;
    if (tool === "get_learning_context") {
      const fresh = await this.fresh(m);
      this.grant(grantId, permission);
      return {
        module: { id: m.id, name: m.name, purpose: m.purpose },
        fresh,
        topics: plan ? json(plan.topics) : [],
        next: plan
          ? "Learn resources and take a module check."
          : "Review a topic proposal in Kynetic.",
      };
    }
    if (tool === "get_module_resources")
      return {
        resources: plan
          ? this.topics
              .list()
              .filter(
                (t) =>
                  t.url &&
                  json<PlanTopic[]>(plan.topics).some((p) => p.id === t.id),
              )
          : [],
        catalogReview,
      };
    if (tool === "get_skill_evidence") {
      const history = await this.history();
      this.grant(grantId, permission);
      return {
        evidence: history
          .filter((h) => h.module_id === m.id)
          .map((h) => ({
            attemptId: h.id,
            stale: h.stale,
            assistance: h.assistance,
            mode: h.mode,
            results: json(h.results),
          })),
      };
    }
    if (tool === "get_job_preparation_context")
      return {
        module: { name: m.name, purpose: m.purpose },
        note: "This module grant does not grant access to private JDs. Review preparation in Kynetic.",
      };
    if (tool === "get_processing_status") {
      const sub = this.must(
        this.store.one<Submission>(
          "SELECT * FROM submissions WHERE id=? AND grant_id=?",
          input.submissionId || "",
          grant.id,
        ),
      );
      return { id: sub.id, status: sub.status };
    }
    await this.requireFresh(m);
    if (
      !input.key ||
      !input.report?.trim() ||
      input.report.length > 10000 ||
      !["none", "notes", "ai", "unknown"].includes(input.assistance || "")
    )
      throw new DomainError(
        "Evidence needs an operation key, bounded report, and assistance declaration.",
      );
    const payload = {
      report: input.report,
      assistance: input.assistance,
      snapshotId: m.snapshot_id,
      revision: m.revision,
    };
    const hash = digest({ kind: tool, payload });
    const existing = this.store.one<Submission>(
      "SELECT * FROM submissions WHERE grant_id=? AND operation_key=?",
      grant.id,
      input.key,
    );
    if (existing) {
      if (existing.digest !== hash)
        throw new DomainError(
          "Idempotency key already used for different content.",
          409,
        );
      return {
        id: existing.id,
        status: existing.status,
        note: "Pending review only; no grades or plan adoption.",
      };
    }
    if (
      this.store.all("SELECT id FROM submissions WHERE grant_id=?", grant.id)
        .length >= 100
    )
      throw new DomainError("Submission limit reached for this grant.");
    this.grant(grantId, permission);
    const latest = this.module(m.id);
    if (latest.revision !== m.revision || latest.snapshot_id !== m.snapshot_id)
      throw new DomainError("Source context changed during submission.", 409);
    const submissionId = id();
    this.store.run(
      "INSERT INTO submissions (id,grant_id,operation_key,kind,digest,payload,created) VALUES (?,?,?,?,?,?,?)",
      submissionId,
      grant.id,
      input.key,
      tool,
      hash,
      JSON.stringify(payload),
      now(),
    );
    return {
      id: submissionId,
      status: "pending",
      note: "Pending review only; no grades or plan adoption.",
    };
  }
}
export type View = Awaited<ReturnType<LearningService["view"]>>;
