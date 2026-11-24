"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Requirement } from "../modules/types";
import { skillKeys, technologySkill } from "../modules/technology-skills";
import { TechnologyLogo } from "./technology-logo";
import { Select } from "./select";
import {
  ActionForm,
  Icon,
  Modal,
  PageHeader,
  parse,
  stamp,
  useWorkspace,
  value,
  type IconName,
  type State,
} from "./ui";

function contextSkills(names: string[]) {
  return skillKeys(names.map((name) => name.trim().slice(0, 80)))
    .filter(Boolean)
    .slice(0, 10);
}

function QuizHistoryButton() {
  const { s } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const quizzes = s.adaptiveSessions
    .filter(
      (session) => session.surface === "quiz" && !session.state.upgradedQuizId,
    )
    .map((session) => {
      const module = s.modules.find(
        (item) => item.id === session.context.moduleId,
      );
      const project = s.projects.find(
        (item) => item.id === (session.context.projectId ?? module?.project_id),
      );
      const job = s.jobs.find((item) => item.id === session.context.jobId);
      const skills = session.skills.join(", ");
      const title =
        [project?.name, module?.name, job?.title].filter(Boolean).join(" / ") ||
        skills;
      return { session, title, skills };
    })
    .filter(({ title, skills }) =>
      `${title} ${skills}`.toLowerCase().includes(query),
    );

  return (
    <>
      <button
        type="button"
        className="secondary"
        aria-haspopup="dialog"
        onClick={() => {
          setSearch("");
          setOpen(true);
        }}
      >
        <Icon name="history" size={16} />
        History
      </button>
      {open && (
        <Modal title="Quiz history" onClose={() => setOpen(false)}>
          <label>
            Search quizzes
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Find a skill, project or job…"
            />
          </label>
          <div className="history-list">
            {quizzes.map(({ session, title }) => (
              <Link
                className="session-card"
                key={session.id}
                href={`/quiz/${session.id}`}
                onClick={() => setOpen(false)}
              >
                <Icon name="quiz" size={17} />
                <span>
                  <strong>{title}</strong>
                  <small>
                    {session.depth} · {session.status.replaceAll("_", " ")} ·{" "}
                    {stamp(session.created)}
                  </small>
                </span>
                <Icon name="arrow" size={15} />
              </Link>
            ))}
          </div>
          {!quizzes.length && (
            <p className="small-empty">
              {query
                ? "No quizzes match your search."
                : "Your quizzes will appear here after you start one."}
            </p>
          )}
        </Modal>
      )}
    </>
  );
}

const visibleSkills = 6;

export function QuizCardContent({
  name,
  icon,
  logo,
  color,
  lightLogo,
  note,
  interactive = true,
}: {
  name: string;
  icon: IconName;
  logo?: string;
  color?: string;
  lightLogo?: boolean;
  note?: string;
  interactive?: boolean;
}) {
  return (
    <>
      <span
        className={`quiz-skill-mark${lightLogo ? " light-logo" : ""}`}
        style={
          color
            ? {
                backgroundColor: `color-mix(in srgb, ${color} 16%, var(--surface))`,
              }
            : undefined
        }
        aria-hidden="true"
      >
        <TechnologyLogo
          key={logo}
          src={logo}
          size={48}
          fallback={icon}
          fallbackSize={30}
        />
      </span>
      <span className="quiz-skill-name">
        <span>
          {name}
          {note && <small>{note}</small>}
        </span>
        {interactive && <Icon name="arrow" size={15} />}
      </span>
    </>
  );
}

export function QuizBack() {
  return (
    <Link className="quiz-back" href="/quiz">
      <Icon name="arrow" size={15} />
      Back to Quiz
    </Link>
  );
}

export function QuizCreating({ children }: { children?: ReactNode }) {
  return (
    <div className="quiz-create-panel quiz-creation">
      <div role="status">
        <span className="quiz-creation-indicator" aria-hidden="true">
          <Icon name="quiz" size={23} />
        </span>
        <h1>Creating your quiz</h1>
        <p>Getting your questions ready.</p>
      </div>
      {children}
    </div>
  );
}

type QuizSource =
  | { kind: "skill"; name: string; skills: string[] }
  | { kind: "job"; name: string; id: string; requirements: Requirement[] };

function QuizConfiguration({ source }: { source: QuizSource }) {
  const { s, act, busy } = useWorkspace();
  const [creating, setCreating] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  return (
    <div className="quiz-create-layout">
      {creating ? <QuizCreating /> : <QuizBack />}
      <form
        className="quiz-create-panel"
        hidden={creating}
        aria-labelledby="quiz-create-title"
        onSubmit={async (event) => {
          event.preventDefault();
          if (busy) return;
          const form = new FormData(event.currentTarget);
          const topics = new Map(
            s.topics.map((topic) => [topic.id, topic.title]),
          );
          const skills =
            source.kind === "skill"
              ? source.skills
              : contextSkills(
                  source.requirements.map(
                    ({ skill, topic, text }) =>
                      skill || (topic && topics.get(topic)) || text,
                  ),
                );
          setCreating(true);
          const created = await act(
            {
              op: "practice.start",
              surface: "quiz",
              quizFormat: "choice",
              skills: skills.length ? skills : contextSkills([source.name]),
              depth: value(form, "depth") === "advanced" ? "advanced" : "basic",
              mode: "practice",
              moduleId: null,
              jobId: source.kind === "job" ? source.id : null,
              sourceIds: [],
              questionCount: Number(form.get("questions")),
            },
            (result) => `/quiz/${result.id}`,
          );
          if (!created) setCreating(false);
        }}
      >
        <header>
          <h1 id="quiz-create-title" ref={heading} tabIndex={-1}>
            Set up quiz
          </h1>
          <p>{source.name}</p>
        </header>
        <label>
          Exam level
          <Select aria-label="Exam level" name="depth">
            <option value="basic">Foundations</option>
            <option value="advanced">Advanced</option>
          </Select>
        </label>
        <label>
          Number of questions
          <input
            name="questions"
            type="number"
            required
            min={1}
            max={12}
            defaultValue={8}
          />
        </label>
        <div className="quiz-create-actions">
          <Link className="button secondary" href="/quiz">
            Cancel
          </Link>
          <button disabled={busy}>Create quiz</button>
        </div>
      </form>
    </div>
  );
}

function ProjectQuiz({
  project,
  onClose,
}: {
  project: { id: string; name: string; modules: State["modules"] };
  onClose: () => void;
}) {
  const { act } = useWorkspace();
  const allFresh = project.modules.every((module) => module.fresh);
  return (
    <Modal title="Start a project quiz" onClose={onClose}>
      <p>{project.name}</p>
      <ActionForm
        label="Start quiz"
        onCancel={onClose}
        submit={async (form) => {
          const selected = value(form, "projectModule");
          await act(
            {
              op: "practice.start",
              surface: "quiz",
              quizFormat: "choice",
              projectId: project.id,
              moduleId: selected === "all" ? null : selected,
              jobId: null,
              skills: contextSkills([project.name]),
              depth: "basic",
              mode: "practice",
              sourceIds: [],
            },
            (result) => `/quiz/${result.id}`,
          );
        }}
      >
        <label>
          Which modules?
          <Select
            aria-label="Which modules?"
            name="projectModule"
            defaultValue={
              allFresh
                ? "all"
                : project.modules.find((module) => module.fresh)?.id
            }
          >
            <option value="all" disabled={!allFresh}>
              All modules
            </option>
            {project.modules.map((module) => (
              <option
                key={module.id}
                value={module.id}
                disabled={!module.fresh}
              >
                {module.name}
              </option>
            ))}
          </Select>
        </label>
        {!allFresh && (
          <p className="muted">
            Analyze the project again to include modules whose files changed.
          </p>
        )}
      </ActionForm>
    </Modal>
  );
}

export function QuizSetup({ configuring = false }: { configuring?: boolean }) {
  const { s } = useWorkspace();
  const params = useSearchParams();
  const router = useRouter();
  const [moreOpen, setMoreOpen] = useState(false);
  const [projectSelection, setProjectSelection] = useState<string | null>(null);
  const skillName = params.get("skill");
  const projectId = params.get("project");
  const jobId = params.get("job");
  const skills = s.claimedSkills.filter((skill) =>
    skill.claims.some((claim) => claim.stance === "claimed"),
  );
  const projects = s.projects.map((project) => {
    const modules = s.modules
      .filter((module) => module.project_id === project.id && !module.archived)
      .sort((a, b) => a.name.localeCompare(b.name));
    const analyzing = s.projectAnalysis.some(
      (analysis) =>
        analysis.project_id === project.id &&
        ["queued", "running"].includes(analysis.status),
    );
    return {
      ...project,
      modules,
      analyzing,
      ready: !analyzing && modules.some((module) => module.fresh),
    };
  });
  const selectedProject = projects.find(
    (item) => item.id === (projectSelection ?? projectId) && item.ready,
  );
  const jobs = s.jobs.map((job) => ({
    ...job,
    requirements: parse<Requirement[]>(job.requirements).filter(
      (item) => item.included,
    ),
  }));

  if ((configuring && !projectId) || skillName) {
    const keys = skillName ? skillKeys([skillName]) : [];
    const hasSkills =
      keys.length > 0 &&
      keys.every((key) => s.profileSkills.some((item) => item.name === key));
    const job = jobs.find(
      (item) => item.id === jobId && item.reviewed && item.requirements.length,
    );
    const source: QuizSource | undefined = hasSkills
      ? {
          kind: "skill",
          name: keys
            .map(
              (key) =>
                technologySkill(key)?.name ??
                s.profileSkills.find((item) => item.name === key)?.branding
                  ?.name ??
                key,
            )
            .join(" / "),
          skills: keys,
        }
      : job
        ? {
            kind: "job",
            name: job.title,
            id: job.id,
            requirements: job.requirements,
          }
        : undefined;
    if (source)
      return (
        <QuizConfiguration
          key={`${source.kind}:${source.name}`}
          source={source}
        />
      );
    return (
      <div className="quiz-create-layout">
        <QuizBack />
        <div className="quiz-create-panel">
          <h1>Quiz source unavailable</h1>
          <p>Choose a current skill, project module or reviewed job.</p>
        </div>
      </div>
    );
  }

  const hasMore = skills.length > visibleSkills;
  const skillLink = ({ name, branding }: (typeof skills)[number]) => {
    const technology = technologySkill(name);
    const label = technology?.name ?? branding?.name ?? name;
    return (
      <Link
        className="quiz-skill-card"
        key={name}
        aria-label={`Set up ${label} quiz`}
        href={`/quiz/setup?skill=${encodeURIComponent(name)}`}
        onClick={() => setMoreOpen(false)}
      >
        <QuizCardContent
          icon="skills"
          name={label}
          logo={technology?.logo ?? branding?.logo}
          color={technology?.color}
          lightLogo={technology?.lightLogo}
        />
      </Link>
    );
  };

  return (
    <>
      <PageHeader
        title="Quiz"
        description="Choose a source for your next quiz."
      >
        <QuizHistoryButton />
      </PageHeader>
      <div className="quiz-launcher">
        <section className="quiz-skills" aria-labelledby="quiz-skill-title">
          <h2 id="quiz-skill-title">From a skill</h2>
          <div className="quiz-skill-grid">
            {skills
              .slice(0, hasMore ? visibleSkills - 1 : visibleSkills)
              .map(skillLink)}
            {hasMore && (
              <button
                className="quiz-skill-card"
                type="button"
                aria-haspopup="dialog"
                onClick={() => setMoreOpen(true)}
              >
                <QuizCardContent icon="skills" name="More skills" />
              </button>
            )}
            {!skills.length && (
              <Link className="quiz-skill-card quiz-add-card" href="/skills">
                <QuizCardContent icon="plus" name="Add skills" />
              </Link>
            )}
          </div>
        </section>
        <section className="quiz-skills" aria-labelledby="quiz-project-title">
          <h2 id="quiz-project-title">From a project</h2>
          <div className="quiz-skill-grid">
            {projects.map((project) =>
              project.ready ? (
                <button
                  className="quiz-skill-card"
                  type="button"
                  key={project.id}
                  aria-haspopup="dialog"
                  onClick={() => setProjectSelection(project.id)}
                >
                  <QuizCardContent icon="project" name={project.name} />
                </button>
              ) : (
                <Link
                  className="quiz-skill-card"
                  key={project.id}
                  href={`/projects/${project.id}`}
                >
                  <QuizCardContent
                    icon="project"
                    name={project.name}
                    note={
                      project.analyzing
                        ? "Analyzing project"
                        : "Analyze project"
                    }
                  />
                </Link>
              ),
            )}
            {!projects.length && (
              <Link
                className="quiz-skill-card quiz-add-card"
                href="/projects?add=1"
              >
                <QuizCardContent icon="plus" name="Add project" />
              </Link>
            )}
          </div>
        </section>
        <section className="quiz-skills" aria-labelledby="quiz-job-title">
          <h2 id="quiz-job-title">From a job</h2>
          <div className="quiz-skill-grid">
            {jobs.map((job) => {
              const ready = job.reviewed && job.requirements.length;
              return (
                <Link
                  className="quiz-skill-card"
                  key={job.id}
                  href={ready ? `/quiz/setup?job=${job.id}` : `/jobs/${job.id}`}
                >
                  <QuizCardContent
                    icon="briefcase"
                    name={job.title}
                    note={ready ? undefined : "Review requirements"}
                  />
                </Link>
              );
            })}
            {!jobs.length && (
              <Link
                className="quiz-skill-card quiz-add-card"
                href="/jobs?add=1"
              >
                <QuizCardContent icon="plus" name="Add job" />
              </Link>
            )}
          </div>
        </section>
      </div>
      {selectedProject && (
        <ProjectQuiz
          key={selectedProject.id}
          project={selectedProject}
          onClose={() => {
            setProjectSelection(null);
            if (projectId) router.replace("/quiz");
          }}
        />
      )}
      {moreOpen && (
        <Modal title="More skills" wide onClose={() => setMoreOpen(false)}>
          <div className="quiz-skill-grid history-list">
            {skills.slice(visibleSkills - 1).map(skillLink)}
          </div>
        </Modal>
      )}
    </>
  );
}
