"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Select } from "./select";
import { TechnologyLogo } from "./technology-logo";
import { Icon, Modal, parse, request, useWorkspace, type State } from "./ui";
import { canonicalSkill, technologySkill } from "../modules/technology-skills";
import type { RoadmapTask } from "../modules/expansion-contracts";
import type { PlanTopic, Requirement } from "../modules/types";

export type GoalAnchor = "project" | "job" | "skill" | "custom";
export type GoalDepth = "basic" | "applied" | "advanced";
export type GoalHorizon = "1_week" | "2_weeks" | "1_month" | "flexible";
export type AgentProvider = "codex" | "claude" | "antigravity";
export type GoalWizardPrefill = {
  projectId?: string;
  moduleId?: string;
  jobId?: string;
  skill?: string;
};

type ModuleView = State["modules"][number];
type JobView = State["jobs"][number];

const popularSkills = [
  "Python",
  "TypeScript",
  "React",
  "PostgreSQL",
  "Docker",
  "Git",
  "Node.js",
  "System design",
];

const paceOptions = [20, 45, 60, 90] as const;

const horizonLabels: Record<GoalHorizon, string> = {
  flexible: "Flexible · No fixed deadline",
  "1_week": "1 week · Focused sprint",
  "2_weeks": "2 weeks · Balanced pace",
  "1_month": "1 month · Deep study",
};

const providerNames: Record<AgentProvider, string> = {
  codex: "Codex",
  claude: "Claude Code",
  antigravity: "Antigravity",
};

const outcomeCriteria = [
  {
    label: "+ Explain core mechanism",
    clause: "Explain the core mechanism clearly in my own words.",
  },
  {
    label: "+ Identify edge cases",
    clause: "Identify key edge cases, failure modes, and recovery paths.",
  },
  {
    label: "+ Compare tradeoffs",
    clause: "Compare practical design tradeoffs and when each fits.",
  },
  {
    label: "+ Pass verification check",
    clause: "Complete an unassisted explanation or understanding check.",
  },
];

function clip(value: string, max: number) {
  const trimmed = value.trim();
  return trimmed.length <= max ? trimmed : `${trimmed.slice(0, max - 1).trim()}…`;
}

function inferModuleSkill(
  module: ModuleView,
  plans: State["plans"],
  topics: State["topics"],
  profileSkills: State["profileSkills"],
) {
  const plan =
    plans.find((p) => p.id === module.plan_id) ||
    plans.find((p) => p.module_id === module.id);
  if (plan) {
    const firstTopic = parse<PlanTopic[]>(plan.topics)[0];
    if (firstTopic) {
      const topicTitle = topics.find((t) => t.id === firstTopic.id)?.title;
      return clip(topicTitle || canonicalSkill(firstTopic.id), 80);
    }
  }
  const linked = profileSkills.find((sk) =>
    sk.artifactContexts.some((c) => c.moduleId === module.id),
  );
  if (linked) return clip(linked.name, 80);
  return clip(module.name, 80);
}

function resolveSuggestions(
  anchor: GoalAnchor | null,
  selectedModules: ModuleView[],
  selectedJob: JobView | undefined,
  selectedSkills: string[],
  s: State,
) {
  if (anchor === "project" && selectedModules.length > 0) {
    const primary = selectedModules[0];
    const project = s.projects.find((p) => p.id === primary.project_id);
    const modLabel =
      selectedModules.length === 1
        ? primary.name
        : `${primary.name} + ${selectedModules.length - 1} more`;
    const scope = project ? `${modLabel} in ${project.name}` : modLabel;
    return {
      title: clip(`Understand ${scope}`, 150),
      outcome: clip(
        `Explain how ${modLabel} works (${primary.purpose || "core flow and boundaries"}), identify edge cases, and pass a module check without notes.`,
        3000,
      ),
      chips: [
        {
          label: "Architecture & flow",
          title: clip(`Understand ${scope}`, 150),
          outcome: clip(
            `Trace the end-to-end flow in ${modLabel}, explain key boundaries, and pass a module check.`,
            3000,
          ),
        },
        {
          label: "Debugging & edge cases",
          title: clip(`Harden and debug ${modLabel}`, 150),
          outcome: clip(
            `Identify failure modes, error handling, and assumptions inside ${modLabel} and explain fixes clearly.`,
            3000,
          ),
        },
      ],
    };
  }
  if (anchor === "job" && selectedJob) {
    const coverage = (
      selectedJob.coverage as Array<Requirement & { state: string }>
    ).filter((r) => r.included);
    const gaps = coverage.filter(
      (r) => r.state === "unknown" || r.state.startsWith("unknown") || r.state.startsWith("not demonstrated"),
    );
    const focus = (gaps.length ? gaps : coverage)
      .slice(0, 3)
      .map((r) => clip(r.text, 90));
    const focusBullets = focus.length
      ? focus.map((line) => `- ${line}`).join("\n")
      : `- Demonstrate core requirements for ${selectedJob.title}`;
    return {
      title: clip(`Prepare for ${selectedJob.title}`, 150),
      outcome: clip(
        `Close priority knowledge gaps for ${selectedJob.title} and practise explaining concrete project decisions:\n${focusBullets}`,
        3000,
      ),
      chips: [
        {
          label: "Priority gaps",
          title: clip(`Prepare for ${selectedJob.title}`, 150),
          outcome: clip(
            `Close priority knowledge gaps for ${selectedJob.title}:\n${focusBullets}`,
            3000,
          ),
        },
        {
          label: "Interview walkthroughs",
          title: clip(`Interview readiness: ${selectedJob.title}`, 150),
          outcome: clip(
            `Explain real project tradeoffs mapped to ${selectedJob.title} requirements and handle follow-up questions without assistance.`,
            3000,
          ),
        },
      ],
    };
  }
  if (anchor === "skill" && selectedSkills.length > 0) {
    const names = selectedSkills.map(
      (k) => technologySkill(k)?.name || k,
    );
    const label =
      names.length === 1
        ? names[0]
        : names.length === 2
          ? `${names[0]} & ${names[1]}`
          : `${names[0]}, ${names[1]} +${names.length - 2}`;
    return {
      title: clip(`Build working fluency in ${label}`, 150),
      outcome: clip(
        `Explain core concepts in ${label}, apply them to realistic problem scenarios, and complete an unassisted check.`,
        3000,
      ),
      chips: [
        {
          label: "Core fundamentals",
          title: clip(`Master ${label} fundamentals`, 150),
          outcome: clip(
            `Explain core mental models in ${label}, spot common mistakes, and pass a concept check independently.`,
            3000,
          ),
        },
        {
          label: "Applied tradeoffs",
          title: clip(`Apply ${label} in practice`, 150),
          outcome: clip(
            `Implement and debug realistic ${label} workflows while explaining design tradeoffs and failure modes.`,
            3000,
          ),
        },
      ],
    };
  }
  return {
    title: "",
    outcome: "",
    chips: [
      {
        label: "Understand & explain",
        title: "Build reliable background jobs",
        outcome:
          "Explain retry safety, duplicate delivery, and idempotency guarantees clearly and handle failure scenarios.",
      },
      {
        label: "Hands-on practice",
        title: "Design a focused project milestone",
        outcome:
          "Break down core concepts, build a minimal working example, and explain every tradeoff without AI assistance.",
      },
    ],
  };
}

function buildStarterTasks(params: {
  anchor: GoalAnchor;
  title: string;
  depth: GoalDepth;
  paceMinutes: number;
  selectedModules: ModuleView[];
  selectedJob: JobView | undefined;
  selectedSkills: string[];
  s: State;
}): RoadmapTask[] {
  const {
    anchor,
    title,
    depth,
    paceMinutes,
    selectedModules,
    selectedJob,
    selectedSkills,
    s,
  } = params;
  const tasks: RoadmapTask[] = [];
  const pushTask = (
    taskTitle: string,
    skill: string,
    milestone: string,
    minutes: number,
    moduleId: string | null = null,
    dependsOnPrev = true,
  ) => {
    const id = crypto.randomUUID();
    const prev = dependsOnPrev ? tasks.at(-1)?.id : undefined;
    tasks.push({
      id,
      title: clip(taskTitle, 200),
      skill: clip(skill || "fundamentals", 80),
      milestone: clip(milestone, 100),
      prerequisites: prev ? [prev] : [],
      required: true,
      minutes: Math.max(10, Math.min(480, Math.round(minutes))),
      resourceId: null,
      moduleId,
    });
  };

  if (anchor === "project" && selectedModules.length > 0) {
    for (const mod of selectedModules.slice(0, 3)) {
      const plan =
        s.plans.find((p) => p.id === mod.plan_id) ||
        s.plans.find((p) => p.module_id === mod.id);
      const planTopics = plan ? parse<PlanTopic[]>(plan.topics) : [];
      if (planTopics.length > 0 && selectedModules.length === 1) {
        for (const pt of planTopics.slice(0, 3)) {
          const topic = s.topics.find((t) => t.id === pt.id);
          pushTask(
            `Study ${topic?.title || pt.id} in ${mod.name}`,
            topic?.title || pt.id,
            "Foundations",
            paceMinutes,
            mod.id,
          );
        }
        pushTask(
          `Explain ${mod.name} tradeoffs and complete a module check`,
          inferModuleSkill(mod, s.plans, s.topics, s.profileSkills),
          "Verification",
          Math.max(20, Math.round(paceMinutes * 0.75)),
          mod.id,
        );
      } else {
        const modSkill = inferModuleSkill(
          mod,
          s.plans,
          s.topics,
          s.profileSkills,
        );
        pushTask(
          `Map responsibilities and interfaces of ${mod.name}`,
          modSkill,
          "Foundations",
          paceMinutes,
          mod.id,
        );
        if (selectedModules.length === 1) {
          pushTask(
            `Trace failure modes and edge cases in ${mod.name}`,
            modSkill,
            "Applied practice",
            paceMinutes,
            mod.id,
          );
        }
      }
    }
    if (selectedModules.length > 1) {
      pushTask(
        `Explain how selected modules interact and pass a module check`,
        selectedSkills[0] || selectedModules[0].name,
        "Verification",
        Math.max(20, Math.round(paceMinutes * 0.75)),
        selectedModules[0].id,
      );
    } else if (tasks.every((t) => t.milestone !== "Verification")) {
      pushTask(
        `Put ${selectedModules[0].name} understanding into words (module check)`,
        inferModuleSkill(
          selectedModules[0],
          s.plans,
          s.topics,
          s.profileSkills,
        ),
        "Verification",
        Math.max(20, Math.round(paceMinutes * 0.75)),
        selectedModules[0].id,
      );
    }
    return tasks;
  }

  if (anchor === "job" && selectedJob) {
    const coverage = (
      selectedJob.coverage as Array<Requirement & { state: string }>
    ).filter((r) => r.included);
    const prioritized = [
      ...coverage.filter(
        (r) =>
          r.state === "unknown" ||
          r.state.startsWith("unknown") ||
          r.state.startsWith("not demonstrated"),
      ),
      ...coverage.filter(
        (r) =>
          !(
            r.state === "unknown" ||
            r.state.startsWith("unknown") ||
            r.state.startsWith("not demonstrated")
          ),
      ),
    ];
    for (const [idx, req] of prioritized.slice(0, 3).entries()) {
      const skillLabel =
        req.skill ||
        (req.topic ? s.topics.find((t) => t.id === req.topic)?.title : null) ||
        selectedSkills[0] ||
        "role readiness";
      pushTask(
        `Address requirement: ${req.text}`,
        skillLabel,
        idx === 0 ? "Priority gaps" : "Role readiness",
        paceMinutes,
        null,
        idx > 0,
      );
    }
    if (tasks.length === 0) {
      pushTask(
        `Review key requirements for ${selectedJob.title}`,
        selectedSkills[0] || selectedJob.title,
        "Priority gaps",
        paceMinutes,
      );
    }
    pushTask(
      `Practise explaining project decisions for ${selectedJob.title}`,
      selectedSkills[0] || "interview communication",
      "Verification",
      Math.max(20, Math.round(paceMinutes * 0.75)),
    );
    return tasks;
  }

  if (anchor === "skill" && selectedSkills.length > 0) {
    if (selectedSkills.length === 1) {
      const key = selectedSkills[0];
      const display = technologySkill(key)?.name || key;
      pushTask(
        `Review ${display} mental models and core concepts`,
        key,
        "Foundations",
        paceMinutes,
      );
      pushTask(
        depth === "advanced"
          ? `Analyze ${display} internals, edge cases, and performance tradeoffs`
          : `Apply ${display} in a small focused debugging or build exercise`,
        key,
        "Applied practice",
        paceMinutes,
      );
      pushTask(
        `Take an unassisted ${display} check and write a concise summary`,
        key,
        "Verification",
        Math.max(20, Math.round(paceMinutes * 0.65)),
      );
      return tasks;
    }
    for (const [idx, key] of selectedSkills.slice(0, 4).entries()) {
      const display = technologySkill(key)?.name || key;
      pushTask(
        idx === 0
          ? `Strengthen ${display} core foundations`
          : `Practise ${display} scenarios and pitfalls`,
        key,
        idx === 0 ? "Foundations" : "Applied practice",
        paceMinutes,
        null,
        idx > 0,
      );
    }
    pushTask(
      "Connect selected skills in an unassisted explanation check",
      selectedSkills[0],
      "Verification",
      Math.max(20, Math.round(paceMinutes * 0.75)),
    );
    return tasks;
  }

  const fallbackSkill =
    selectedSkills[0] || clip(title || "core concepts", 80);
  const shortTitle = clip(title || "your goal", 90);
  pushTask(
    `Clarify core concepts and vocabulary for ${shortTitle}`,
    fallbackSkill,
    "Foundations",
    paceMinutes,
  );
  pushTask(
    depth === "advanced"
      ? `Investigate failure modes and tradeoffs in ${shortTitle}`
      : `Work through a concrete practical exercise for ${shortTitle}`,
    fallbackSkill,
    "Applied practice",
    paceMinutes,
  );
  pushTask(
    `Explain ${shortTitle} end-to-end without notes`,
    fallbackSkill,
    "Verification",
    Math.max(20, Math.round(paceMinutes * 0.65)),
  );
  return tasks;
}

export function GoalWizardModal({
  prefill,
  onClose,
}: {
  prefill?: GoalWizardPrefill;
  onClose: () => void;
}) {
  const { s, reload } = useWorkspace();
  const router = useRouter();

  const freshModules = s.modules.filter((m) => !m.archived && m.fresh);
  const reviewedJobs = s.jobs.filter((j) => Boolean(j.reviewed));
  const prefs = s.preferences
    ? parse<{ name?: string; defaultAgent?: string }>(s.preferences)
    : {};
  const configuredProvider = (
    ["codex", "claude", "antigravity"] as const
  ).find((p) => p === prefs.defaultAgent);
  const availableProvider: AgentProvider | undefined =
    configuredProvider ||
    (["codex", "claude", "antigravity"] as const).find((p) =>
      s.agents.some(
        (a) => a.provider === p && a.invocation && a.status === "ready",
      ),
    );

  const initialAnchor: GoalAnchor | null = (() => {
    if (prefill?.moduleId && freshModules.some((m) => m.id === prefill.moduleId))
      return "project";
    if (
      prefill?.projectId &&
      freshModules.some((m) => m.project_id === prefill.projectId)
    )
      return "project";
    if (prefill?.jobId && reviewedJobs.some((j) => j.id === prefill.jobId))
      return "job";
    if (prefill?.skill?.trim()) return "skill";
    return null;
  })();

  const initialModuleIds =
    prefill?.moduleId && freshModules.some((m) => m.id === prefill.moduleId)
      ? [prefill.moduleId]
      : prefill?.projectId
        ? freshModules
            .filter((m) => m.project_id === prefill.projectId)
            .slice(0, 3)
            .map((m) => m.id)
        : [];
  const initialJobId =
    prefill?.jobId && reviewedJobs.some((j) => j.id === prefill.jobId)
      ? prefill.jobId
      : "";
  const initialSkills = prefill?.skill?.trim()
    ? [canonicalSkill(prefill.skill)]
    : [];

  const initialSuggested = resolveSuggestions(
    initialAnchor,
    freshModules.filter((m) => initialModuleIds.includes(m.id)),
    reviewedJobs.find((j) => j.id === initialJobId),
    initialSkills,
    s,
  );

  const [step, setStep] = useState<1 | 2 | 3 | 4>(initialAnchor ? 2 : 1);
  const [anchor, setAnchor] = useState<GoalAnchor | null>(initialAnchor);
  const [selectedModuleIds, setSelectedModuleIds] =
    useState<string[]>(initialModuleIds);
  const [selectedJobId, setSelectedJobId] = useState<string>(initialJobId);
  const [selectedSkills, setSelectedSkills] = useState<string[]>(initialSkills);
  const [skillDraft, setSkillDraft] = useState("");

  const [title, setTitle] = useState(initialSuggested.title);
  const [outcome, setOutcome] = useState(initialSuggested.outcome);
  const [dirtyTitle, setDirtyTitle] = useState(false);
  const [dirtyOutcome, setDirtyOutcome] = useState(false);

  const [depth, setDepth] = useState<GoalDepth>("applied");
  const [paceMinutes, setPaceMinutes] = useState<number>(45);
  const [horizon, setHorizon] = useState<GoalHorizon>("flexible");

  const [pathwayMode, setPathwayMode] = useState<"starter" | "agent" | "empty">(
    availableProvider ? "agent" : "starter",
  );
  const [starterTasks, setStarterTasks] = useState<RoadmapTask[]>(() =>
    buildStarterTasks({
      anchor: initialAnchor || "custom",
      title: initialSuggested.title,
      depth: "applied",
      paceMinutes: 45,
      selectedModules: freshModules.filter((m) =>
        initialModuleIds.includes(m.id),
      ),
      selectedJob: reviewedJobs.find((j) => j.id === initialJobId),
      selectedSkills: initialSkills,
      s,
    }),
  );
  const [dirtyTasks, setDirtyTasks] = useState(false);

  const [savedGoal, setSavedGoal] = useState<{
    id: string;
    roadmapId: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [progressStage, setProgressStage] = useState("");
  const [wizardError, setWizardError] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const selectedModules = freshModules.filter((m) =>
    selectedModuleIds.includes(m.id),
  );
  const selectedJob = reviewedJobs.find((j) => j.id === selectedJobId);
  const suggestions = resolveSuggestions(
    anchor,
    selectedModules,
    selectedJob,
    selectedSkills,
    s,
  );

  const syncSuggestions = (
    nextAnchor: GoalAnchor,
    nextModIds = selectedModuleIds,
    nextJobId = selectedJobId,
    nextSkills = selectedSkills,
  ) => {
    const next = resolveSuggestions(
      nextAnchor,
      freshModules.filter((m) => nextModIds.includes(m.id)),
      reviewedJobs.find((j) => j.id === nextJobId),
      nextSkills,
      s,
    );
    if (!dirtyTitle) setTitle(next.title);
    if (!dirtyOutcome) setOutcome(next.outcome);
  };

  const refreshStarterTasks = (nextAnchor: GoalAnchor) => {
    if (dirtyTasks) return;
    setStarterTasks(
      buildStarterTasks({
        anchor: nextAnchor,
        title,
        depth,
        paceMinutes,
        selectedModules,
        selectedJob,
        selectedSkills,
        s,
      }),
    );
  };

  const canAdvanceStep1 =
    anchor === "custom" ||
    (anchor === "project" && selectedModuleIds.length > 0) ||
    (anchor === "job" && Boolean(selectedJobId)) ||
    (anchor === "skill" && selectedSkills.length > 0);

  const canAdvanceStep2 =
    title.trim().length > 0 && outcome.trim().length > 0;

  const knownSkillKeys = new Set<string>();
  const skillOptions: Array<{
    key: string;
    label: string;
    badge: string;
    logo?: string;
    lightLogo?: boolean;
  }> = [];

  for (const ps of s.profileSkills) {
    const key = canonicalSkill(ps.name);
    if (knownSkillKeys.has(key)) continue;
    knownSkillKeys.add(key);
    const tech = technologySkill(key);
    skillOptions.push({
      key,
      label:
        s.topics.find((t) => t.id === ps.name && !t.url)?.title ||
        tech?.name ||
        ps.branding?.name ||
        ps.name,
      badge:
        ps.score != null
          ? `${ps.score}/100`
          : ps.conflict
            ? "conflict"
            : "unassessed",
      logo: tech?.logo || ps.branding?.logo,
      lightLogo: tech?.lightLogo,
    });
  }
  for (const pop of popularSkills) {
    const key = canonicalSkill(pop);
    if (knownSkillKeys.has(key)) continue;
    knownSkillKeys.add(key);
    const tech = technologySkill(key);
    skillOptions.push({
      key,
      label: tech?.name || pop,
      badge: "suggested",
      logo: tech?.logo,
      lightLogo: tech?.lightLogo,
    });
  }
  for (const custom of selectedSkills) {
    if (knownSkillKeys.has(custom)) continue;
    knownSkillKeys.add(custom);
    const tech = technologySkill(custom);
    skillOptions.push({
      key: custom,
      label: tech?.name || custom,
      badge: "added",
      logo: tech?.logo,
      lightLogo: tech?.lightLogo,
    });
  }

  function addCustomSkill() {
    const normalized = canonicalSkill(skillDraft);
    if (!normalized) return;
    if (!selectedSkills.includes(normalized)) {
      setSelectedSkills([...selectedSkills, normalized]);
    }
    setSkillDraft("");
  }

  function toggleModule(id: string) {
    setSelectedModuleIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function toggleSkill(key: string) {
    setSelectedSkills((prev) =>
      prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key],
    );
  }

  function appendCriterion(clause: string) {
    setDirtyOutcome(true);
    setOutcome((prev) => {
      const trimmed = prev.trim();
      if (trimmed.toLowerCase().includes(clause.toLowerCase())) return prev;
      return trimmed ? `${trimmed}\n- ${clause}` : clause;
    });
  }

  const unassessedSelectedSkills = selectedSkills.filter((key) => {
    const found = s.profileSkills.find((p) => canonicalSkill(p.name) === key);
    return !found || found.score == null;
  }).length;
  const unassessedSelectedModules = selectedModules.filter(
    (m) => !s.history.some((h) => h.module_id === m.id && !h.stale),
  ).length;
  const includedDocs = s.profileSources.filter((src) => src.included);
  const indexedDocs = s.documents.filter((d) => d.status === "ready").length;

  async function ensureGoalSaved() {
    if (savedGoal) return savedGoal;
    const created = await request<{ id: string; roadmapId: string }>({
      op: "goal.save",
      title: title.trim(),
      outcome: outcome.trim(),
      depth,
    });
    if (!created.id || !created.roadmapId)
      throw new Error("Could not save goal.");
    const next = { id: created.id, roadmapId: created.roadmapId };
    setSavedGoal(next);
    return next;
  }

  async function finishWizard() {
    if (!canAdvanceStep2) {
      setWizardError("Add a goal title and concrete outcome first.");
      setStep(2);
      return;
    }
    setWizardError("");
    setSubmitting(true);
    try {
      if (pathwayMode === "empty") {
        setProgressStage("Saving goal and draft roadmap…");
        const target = await ensureGoalSaved();
        await reload();
        onClose();
        router.push(`/roadmaps/${target.roadmapId}`);
        return;
      }

      if (pathwayMode === "starter") {
        const cleaned = starterTasks.map((t) => ({
          ...t,
          title: t.title.trim(),
          skill: t.skill.trim(),
          milestone: t.milestone.trim() || "Foundations",
        }));
        if (cleaned.some((t) => !t.title || !t.skill)) {
          setWizardError(
            "Every starter task needs both a title and a skill or topic.",
          );
          setSubmitting(false);
          setProgressStage("");
          return;
        }
        setProgressStage("Saving goal…");
        const target = await ensureGoalSaved();
        const existingRoadmap = s.roadmaps.find(
          (rm) => rm.id === target.roadmapId,
        );
        setProgressStage("Creating proposed starter revision…");
        await request({
          op: "roadmap.propose",
          roadmapId: target.roadmapId,
          revision: existingRoadmap?.revision ?? 0,
          tasks: cleaned,
          rationale: `Guided starter proposal (${anchor || "custom"}, ${depth}, ~${paceMinutes} min/session).`,
        });
        await reload();
        onClose();
        router.push(`/roadmaps/${target.roadmapId}?review=1`);
        return;
      }

      if (!availableProvider) {
        setWizardError(
          "No supported coding agent is ready. Choose Starter proposal or configure one in Settings.",
        );
        setSubmitting(false);
        return;
      }

      setProgressStage("Saving goal & gathering workspace context…");
      const target = await ensureGoalSaved();
      const controller = new AbortController();
      abortRef.current = controller;
      setProgressStage(
        `Drafting ordered proposal with ${providerNames[availableProvider]}…`,
      );
      await request(
        {
          op: "roadmap.generate",
          goalId: target.id,
          provider: availableProvider,
          anchor: anchor || "custom",
          moduleIds: anchor === "project" ? selectedModuleIds : undefined,
          jobId: anchor === "job" ? selectedJobId || null : undefined,
          skills: selectedSkills.length ? selectedSkills : undefined,
          paceMinutes,
          horizon,
        },
        controller.signal,
      );
      await reload();
      onClose();
      router.push(`/roadmaps/${target.roadmapId}?review=1`);
    } catch (err) {
      const aborted =
        err instanceof DOMException && err.name === "AbortError";
      setWizardError(
        aborted
          ? "Proposal generation cancelled. Your goal draft is preserved — retry, switch to starter tasks, or open the empty draft."
          : err instanceof Error
            ? err.message
            : "Could not complete goal setup.",
      );
    } finally {
      abortRef.current = null;
      setSubmitting(false);
      setProgressStage("");
    }
  }

  const anchorSummary =
    anchor === "project" && selectedModules.length > 0
      ? `Modules: ${selectedModules.map((m) => m.name).join(", ")}`
      : anchor === "job" && selectedJob
        ? `Target job: ${selectedJob.title}`
        : anchor === "skill" && selectedSkills.length > 0
          ? `Skills: ${selectedSkills.map((k) => technologySkill(k)?.name || k).join(", ")}`
          : "Custom learning goal";

  return (
    <Modal
      title="Add a goal"
      wide
      back={step > 1 && !submitting ? () => setStep((step - 1) as 1 | 2 | 3) : undefined}
      onClose={() => {
        abortRef.current?.abort();
        onClose();
      }}
    >
      <div
        className="goal-wizard-steps"
        aria-label="Goal creation steps"
      >
        {(
          [
            { n: 1, label: "Anchor" },
            { n: 2, label: "Outcome" },
            { n: 3, label: "Scope & pace" },
            { n: 4, label: "Pathway" },
          ] as const
        ).map((item, idx) => {
          const disabled =
            submitting ||
            (item.n > step &&
              ((item.n >= 2 && !canAdvanceStep1) ||
                (item.n >= 3 && !canAdvanceStep2)));
          return (
            <span key={item.n} className="goal-wizard-step-group">
              <button
                type="button"
                className={
                  step === item.n
                    ? "goal-wizard-step selected"
                    : "goal-wizard-step"
                }
                aria-current={step === item.n ? "step" : undefined}
                disabled={disabled}
                onClick={() => {
                  if (item.n === 2 && anchor) syncSuggestions(anchor);
                  if (item.n === 4) refreshStarterTasks(anchor || "custom");
                  setStep(item.n);
                }}
              >
                <span>{item.n}</span>
                <strong>{item.label}</strong>
              </button>
              {idx < 3 && <i aria-hidden="true" />}
            </span>
          );
        })}
      </div>

      {wizardError && (
        <div className="error" role="alert">
          {wizardError}
          {savedGoal && (
            <div className="row goal-wizard-recovery">
              {availableProvider && (
                <button
                  type="button"
                  className="secondary"
                  disabled={submitting}
                  onClick={() => {
                    setPathwayMode("agent");
                    void finishWizard();
                  }}
                >
                  Retry with {providerNames[availableProvider]}
                </button>
              )}
              <button
                type="button"
                className="secondary"
                disabled={submitting}
                onClick={() => {
                  setWizardError("");
                  setPathwayMode("starter");
                }}
              >
                Use starter proposal
              </button>
              <button
                type="button"
                className="ghost"
                disabled={submitting}
                onClick={() => {
                  void reload().then(() => {
                    onClose();
                    router.push(`/roadmaps/${savedGoal.roadmapId}`);
                  });
                }}
              >
                Open empty draft
              </button>
            </div>
          )}
        </div>
      )}

      {step === 1 && (
        <div className="goal-wizard-body">
          <p className="muted">
            Start from something concrete in your workspace, or define a custom
            goal. You can still adjust everything next.
          </p>
          <div className="choice-list goal-wizard-anchors">
            <button
              type="button"
              className={`choice ${anchor === "project" ? "goal-wizard-choice-active" : ""}`}
              aria-pressed={anchor === "project"}
              onClick={() => {
                setAnchor("project");
                if (selectedModuleIds.length === 0 && freshModules.length === 1) {
                  setSelectedModuleIds([freshModules[0].id]);
                }
              }}
            >
              <Icon name="project" size={24} />
              <span>
                <strong>Understand or strengthen a project module</strong>
                <small>
                  {freshModules.length
                    ? `${freshModules.length} fresh module${freshModules.length === 1 ? "" : "s"} ready to link.`
                    : "No fresh modules captured yet — connect a project or choose another option."}
                </small>
              </span>
              <Icon name="arrow" size={16} />
            </button>

            <button
              type="button"
              className={`choice ${anchor === "job" ? "goal-wizard-choice-active" : ""}`}
              aria-pressed={anchor === "job"}
              onClick={() => {
                setAnchor("job");
                if (!selectedJobId && reviewedJobs.length === 1) {
                  setSelectedJobId(reviewedJobs[0].id);
                }
              }}
            >
              <Icon name="briefcase" size={24} />
              <span>
                <strong>Prepare for a target job</strong>
                <small>
                  {reviewedJobs.length
                    ? `${reviewedJobs.length} reviewed role${reviewedJobs.length === 1 ? "" : "s"} available.`
                    : "Review requirements on a job in Jobs first, or target individual skills."}
                </small>
              </span>
              <Icon name="arrow" size={16} />
            </button>

            <button
              type="button"
              className={`choice ${anchor === "skill" ? "goal-wizard-choice-active" : ""}`}
              aria-pressed={anchor === "skill"}
              onClick={() => setAnchor("skill")}
            >
              <Icon name="skills" size={24} />
              <span>
                <strong>Close a skill gap</strong>
                <small>
                  Pick claimed, unassessed, or new skills to build fluency in.
                </small>
              </span>
              <Icon name="arrow" size={16} />
            </button>

            <button
              type="button"
              className={`choice ${anchor === "custom" ? "goal-wizard-choice-active" : ""}`}
              aria-pressed={anchor === "custom"}
              onClick={() => {
                setAnchor("custom");
                syncSuggestions("custom");
                setStep(2);
              }}
            >
              <Icon name="goal" size={24} />
              <span>
                <strong>Custom learning goal</strong>
                <small>
                  Any topic, architecture challenge, or non-software destination.
                </small>
              </span>
              <Icon name="arrow" size={16} />
            </button>
          </div>

          {anchor === "project" && (
            <div className="panel goal-wizard-subpicker">
              <h3>Select fresh modules</h3>
              {freshModules.length === 0 ? (
                <div className="goal-wizard-empty-inline">
                  <p className="muted">
                    Only fresh, unarchived modules can anchor a roadmap.{" "}
                    <Link href="/projects" onClick={onClose}>
                      Open Projects
                    </Link>{" "}
                    to add or refresh one, or switch to a custom goal.
                  </p>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setAnchor("custom");
                      syncSuggestions("custom");
                      setStep(2);
                    }}
                  >
                    Use custom goal
                  </button>
                </div>
              ) : (
                <div className="goal-wizard-check-list">
                  {freshModules.map((mod) => {
                    const proj = s.projects.find(
                      (p) => p.id === mod.project_id,
                    );
                    const checked = selectedModuleIds.includes(mod.id);
                    const plan =
                      s.plans.find((p) => p.id === mod.plan_id) ||
                      s.plans.find((p) => p.module_id === mod.id);
                    const topicCount = plan
                      ? parse<PlanTopic[]>(plan.topics).length
                      : 0;
                    return (
                      <label
                        key={mod.id}
                        className={`goal-wizard-check ${checked ? "selected" : ""}`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleModule(mod.id)}
                        />
                        <span>
                          <strong>
                            {proj ? `${proj.name} / ` : ""}
                            {mod.name}
                          </strong>
                          <small>
                            {mod.purpose}
                            {topicCount > 0 ? ` · ${topicCount} planned topics` : ""}
                          </small>
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {anchor === "job" && (
            <div className="panel goal-wizard-subpicker">
              <h3>Select a reviewed job</h3>
              {reviewedJobs.length === 0 ? (
                <div className="goal-wizard-empty-inline">
                  <p className="muted">
                    Review a job’s requirements before anchoring a goal to it.{" "}
                    <Link href="/jobs" onClick={onClose}>
                      Open Jobs
                    </Link>{" "}
                    or target specific skills instead.
                  </p>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setAnchor("skill")}
                  >
                    Target skills instead
                  </button>
                </div>
              ) : (
                <div
                  className="goal-wizard-check-list"
                  role="radiogroup"
                  aria-label="Reviewed jobs"
                >
                  {reviewedJobs.map((job) => {
                    const coverage = (
                      job.coverage as Array<Requirement & { state: string }>
                    ).filter((r) => r.included);
                    const unassessedCount = coverage.filter(
                      (r) =>
                        r.state === "unknown" ||
                        r.state.startsWith("unknown") ||
                        r.state.startsWith("not demonstrated"),
                    ).length;
                    const checked = selectedJobId === job.id;
                    return (
                      <label
                        key={job.id}
                        className={`goal-wizard-check ${checked ? "selected" : ""}`}
                      >
                        <input
                          type="radio"
                          name="wizard-job"
                          checked={checked}
                          onChange={() => setSelectedJobId(job.id)}
                        />
                        <span>
                          <strong>{job.title}</strong>
                          <small>
                            {coverage.length} included requirements ·{" "}
                            {unassessedCount} unassessed or needs review
                          </small>
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {anchor === "skill" && (
            <div className="panel goal-wizard-subpicker">
              <h3>Select skills to focus on</h3>
              <div className="row goal-wizard-skill-add">
                <input
                  type="text"
                  aria-label="Add skill"
                  placeholder="Type any skill (e.g. Redis, GraphQL, Linear algebra)…"
                  value={skillDraft}
                  onChange={(e) => setSkillDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCustomSkill();
                    }
                  }}
                />
                <button
                  type="button"
                  className="secondary"
                  onClick={addCustomSkill}
                >
                  Add skill
                </button>
              </div>
              <div className="goal-wizard-skill-grid">
                {skillOptions.map((item) => {
                  const active = selectedSkills.includes(item.key);
                  return (
                    <label
                      key={item.key}
                      className={`goal-wizard-skill-pill ${active ? "selected" : ""}`}
                    >
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={() => toggleSkill(item.key)}
                      />
                      <TechnologyLogo
                        src={item.logo}
                        size={16}
                        light={item.lightLogo}
                      />
                      <span className="goal-wizard-skill-label">
                        {item.label}
                      </span>
                      <small>{item.badge}</small>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="form-actions">
            <button type="button" className="secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              disabled={!canAdvanceStep1}
              onClick={() => {
                if (anchor) syncSuggestions(anchor);
                setStep(2);
              }}
            >
              Continue
              <Icon name="arrow" size={15} />
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="goal-wizard-body">
          <div className="goal-wizard-context-bar">
            <span>{anchorSummary}</span>
            <button
              type="button"
              className="text-button"
              onClick={() => setStep(1)}
            >
              Change starting point
            </button>
          </div>

          <div className="goal-wizard-chips" aria-label="Starter outcome templates">
            <span className="muted">Quick templates:</span>
            {suggestions.chips.map((chip) => (
              <button
                key={chip.label}
                type="button"
                className="goal-wizard-chip"
                onClick={() => {
                  setTitle(chip.title);
                  setOutcome(chip.outcome);
                  setDirtyTitle(true);
                  setDirtyOutcome(true);
                }}
              >
                {chip.label}
              </button>
            ))}
          </div>

          <label>
            Goal title
            <input
              name="title"
              required
              maxLength={150}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setDirtyTitle(true);
              }}
              placeholder="e.g. Build reliable background jobs…"
            />
          </label>

          <label>
            Concrete outcome
            <textarea
              name="outcome"
              required
              maxLength={3000}
              value={outcome}
              onChange={(e) => {
                setOutcome(e.target.value);
                setDirtyOutcome(true);
              }}
              placeholder="What will you be able to do and explain?…"
            />
          </label>

          <div className="goal-wizard-criteria">
            <span className="muted">Add verifiable criteria:</span>
            <div className="row">
              {outcomeCriteria.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  className="goal-wizard-chip"
                  onClick={() => appendCriterion(item.clause)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <p className="goal-wizard-evidence">
            <Icon name="info" size={15} />
            <span>
              {includedDocs.length > 0
                ? `${includedDocs.length} included document${includedDocs.length === 1 ? "" : "s"} (${indexedDocs} indexed) will inform agent proposals without fabricating claims.`
                : "No Documents are currently included; your goal will rely on your selected modules, job, or skills."}
            </span>
          </p>

          <div className="form-actions">
            <button
              type="button"
              className="secondary"
              onClick={() => setStep(1)}
            >
              Back
            </button>
            <button
              type="button"
              disabled={!canAdvanceStep2}
              onClick={() => {
                setWizardError("");
                setStep(3);
              }}
            >
              Continue
              <Icon name="arrow" size={15} />
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="goal-wizard-body">
          <div className="field">
            <span className="goal-wizard-label">Target depth</span>
            <div
              className="quiz-options goal-wizard-depth"
              role="radiogroup"
              aria-label="Target depth"
            >
              {(
                [
                  {
                    value: "basic",
                    title: "Basic · Foundations",
                    desc: "Understand core mental models, terminology, and common pitfalls before abstractions.",
                  },
                  {
                    value: "applied",
                    title: "Applied · Use in a project",
                    desc: "Connect concepts to implementation choices, debugging, and practical checks.",
                  },
                  {
                    value: "advanced",
                    title: "Advanced · Tradeoffs & internals",
                    desc: "Evaluate failure modes, performance/security tradeoffs, and alternative designs.",
                  },
                ] as const
              ).map((opt) => (
                <label
                  key={opt.value}
                  className={`quiz-option goal-wizard-depth-card ${depth === opt.value ? "selected" : ""}`}
                >
                  <input
                    type="radio"
                    name="wizard-depth"
                    checked={depth === opt.value}
                    onChange={() => setDepth(opt.value)}
                  />
                  <span>
                    <strong>{opt.title}</strong>
                    <small>{opt.desc}</small>
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="two-columns goal-wizard-pace-row">
            <div className="field">
              <span className="goal-wizard-label">Session pace</span>
              <div className="goal-wizard-pace-pills" role="group" aria-label="Session pace">
                {paceOptions.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    className={
                      paceMinutes === mins
                        ? "goal-wizard-pill selected"
                        : "goal-wizard-pill"
                    }
                    aria-pressed={paceMinutes === mins}
                    onClick={() => setPaceMinutes(mins)}
                  >
                    {mins} min
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <label htmlFor="wizard-horizon">Target horizon</label>
              <Select
                id="wizard-horizon"
                aria-label="Target horizon"
                value={horizon}
                onChange={(e) => setHorizon(e.target.value as GoalHorizon)}
              >
                {(Object.keys(horizonLabels) as GoalHorizon[]).map((key) => (
                  <option key={key} value={key}>
                    {horizonLabels[key]}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="goal-wizard-evidence">
            <Icon name="shield" size={16} />
            <span>
              <strong>Evidence stays honest:</strong>{" "}
              {unassessedSelectedSkills > 0 || unassessedSelectedModules > 0
                ? `${unassessedSelectedSkills > 0 ? `${unassessedSelectedSkills} unassessed skill${unassessedSelectedSkills === 1 ? "" : "s"}` : ""}${unassessedSelectedSkills > 0 && unassessedSelectedModules > 0 ? " and " : ""}${unassessedSelectedModules > 0 ? `${unassessedSelectedModules} module${unassessedSelectedModules === 1 ? "" : "s"} without a current check` : ""} — your pathway will prioritize foundations and checks.`
                : "Completing tasks tracks work progress only; skill scores come from quizzes, module checks, and reviewed explanations."}
            </span>
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="secondary"
              onClick={() => setStep(2)}
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => {
                refreshStarterTasks(anchor || "custom");
                setStep(4);
              }}
            >
              Continue
              <Icon name="arrow" size={15} />
            </button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="goal-wizard-body">
          <div className="goal-wizard-summary">
            <div>
              <strong>{title.trim()}</strong>
              <small>
                {anchorSummary} · {depth} · {paceMinutes} min/session ·{" "}
                {horizonLabels[horizon]}
              </small>
            </div>
          </div>

          <div
            className="goal-wizard-mode-list"
            role="radiogroup"
            aria-label="Initial pathway creation mode"
          >
            <label
              className={`goal-wizard-mode-card ${pathwayMode === "starter" ? "selected" : ""}`}
            >
              <input
                type="radio"
                name="pathway-mode"
                checked={pathwayMode === "starter"}
                disabled={submitting}
                onChange={() => setPathwayMode("starter")}
              />
              <span>
                <strong>Structured starter proposal (Instant)</strong>
                <small>
                  Builds an editable {starterTasks.length}-task proposed
                  revision from your selected context. Works completely offline.
                </small>
              </span>
            </label>

            <label
              className={`goal-wizard-mode-card ${pathwayMode === "agent" ? "selected" : ""} ${!availableProvider ? "disabled" : ""}`}
            >
              <input
                type="radio"
                name="pathway-mode"
                checked={pathwayMode === "agent"}
                disabled={!availableProvider || submitting}
                onChange={() => setPathwayMode("agent")}
              />
              <span>
                <strong>
                  {availableProvider
                    ? `Tailor proposal with ${providerNames[availableProvider]}`
                    : "Tailor proposal with coding agent (Unavailable)"}
                </strong>
                <small>
                  {availableProvider
                    ? "Drafts an ordered 3–8 task proposal grounded in your modules, reviewed job, skills, and documents."
                    : "Configure Codex, Claude Code, or Antigravity in Settings to generate AI proposals."}
                </small>
              </span>
            </label>

            <label
              className={`goal-wizard-mode-card ${pathwayMode === "empty" ? "selected" : ""}`}
            >
              <input
                type="radio"
                name="pathway-mode"
                checked={pathwayMode === "empty"}
                disabled={submitting}
                onChange={() => setPathwayMode("empty")}
              />
              <span>
                <strong>Save goal only (empty draft)</strong>
                <small>
                  Save the goal now and manually author roadmap revisions later.
                </small>
              </span>
            </label>
          </div>

          {pathwayMode === "starter" && (
            <div className="panel goal-wizard-preview">
              <div className="row between">
                <h3>Starter tasks preview (editable)</h3>
                <button
                  type="button"
                  className="secondary"
                  disabled={submitting || starterTasks.length >= 8}
                  onClick={() => {
                    setDirtyTasks(true);
                    const last = starterTasks.at(-1);
                    setStarterTasks([
                      ...starterTasks,
                      {
                        id: crypto.randomUUID(),
                        title: "",
                        skill:
                          selectedSkills[0] ||
                          last?.skill ||
                          clip(title || "fundamentals", 80),
                        milestone: "Applied practice",
                        prerequisites: last ? [last.id] : [],
                        required: true,
                        minutes: paceMinutes,
                        resourceId: null,
                        moduleId: selectedModules[0]?.id ?? null,
                      },
                    ]);
                  }}
                >
                  <Icon name="plus" size={14} />
                  Add task
                </button>
              </div>
              <div className="goal-wizard-preview-list">
                {starterTasks.map((task, idx) => (
                  <div className="goal-wizard-preview-row" key={task.id}>
                    <span className="badge">{task.milestone}</span>
                    <input
                      type="text"
                      aria-label={`Starter task ${idx + 1} title`}
                      maxLength={200}
                      value={task.title}
                      placeholder="Task title…"
                      disabled={submitting}
                      onChange={(e) => {
                        setDirtyTasks(true);
                        setStarterTasks(
                          starterTasks.map((x, j) =>
                            j === idx ? { ...x, title: e.target.value } : x,
                          ),
                        );
                      }}
                    />
                    <input
                      type="text"
                      aria-label={`Starter task ${idx + 1} skill`}
                      className="goal-wizard-skill-input"
                      maxLength={80}
                      value={task.skill}
                      placeholder="Skill"
                      disabled={submitting}
                      onChange={(e) => {
                        setDirtyTasks(true);
                        setStarterTasks(
                          starterTasks.map((x, j) =>
                            j === idx ? { ...x, skill: e.target.value } : x,
                          ),
                        );
                      }}
                    />
                    <input
                      type="number"
                      aria-label={`Starter task ${idx + 1} minutes`}
                      className="goal-wizard-minutes-input"
                      min={1}
                      max={480}
                      value={task.minutes ?? ""}
                      disabled={submitting}
                      onChange={(e) => {
                        setDirtyTasks(true);
                        setStarterTasks(
                          starterTasks.map((x, j) =>
                            j === idx
                              ? {
                                  ...x,
                                  minutes: e.target.value
                                    ? Number(e.target.value)
                                    : null,
                                }
                              : x,
                          ),
                        );
                      }}
                    />
                    {starterTasks.length > 1 && (
                      <button
                        type="button"
                        className="icon-button ghost"
                        aria-label={`Remove starter task ${idx + 1}`}
                        disabled={submitting}
                        onClick={() => {
                          setDirtyTasks(true);
                          setStarterTasks(
                            starterTasks
                              .filter((_, j) => j !== idx)
                              .map((x) => ({
                                ...x,
                                prerequisites: x.prerequisites.filter(
                                  (p) => p !== task.id,
                                ),
                              })),
                          );
                        }}
                      >
                        <Icon name="close" size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <small className="muted">
                Saved as a proposed revision (not auto-adopted). You’ll review
                and adopt it on the roadmap page.
              </small>
            </div>
          )}

          {submitting && progressStage && (
            <div className="notice row between" role="status">
              <span>{progressStage}</span>
              {pathwayMode === "agent" && (
                <button
                  type="button"
                  className="secondary"
                  onClick={() => abortRef.current?.abort()}
                >
                  Cancel generation
                </button>
              )}
            </div>
          )}

          <div className="form-actions">
            <button
              type="button"
              className="secondary"
              disabled={submitting}
              onClick={() => setStep(3)}
            >
              Back
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void finishWizard()}
            >
              {submitting
                ? "Creating…"
                : pathwayMode === "agent" && availableProvider
                  ? `Generate with ${providerNames[availableProvider]}`
                  : pathwayMode === "starter"
                    ? "Create goal & starter proposal"
                    : "Save goal"}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
