"use client";

import { useState } from "react";
import Link from "next/link";
import { canonicalSkill, technologySkill } from "../modules/technology-skills";
import type { CriterionResult } from "../modules/types";
import { TechnologyLogo } from "./technology-logo";
import { Empty, Icon, PageHeader, parse, useWorkspace, type State } from "./ui";

type Skill = State["profileSkills"][number];
type Quiz = {
  href: string;
  title: string;
  date: string;
  level: number | null;
  note: string;
};

const quizDate = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

export function skillLabel(skill: Skill, topics: State["topics"]) {
  return (
    topics.find((topic) => topic.id === skill.name && !topic.url)?.title ??
    technologySkill(skill.name)?.name ??
    skill.branding?.name ??
    skill.name
  );
}

export function skillHref(name: string) {
  // URL parsers treat bare dot segments as navigation.
  const segment = name === "." || name === ".." ? " " + name : name;
  return "/skills/" + encodeURIComponent(segment);
}

function skillQuizHistory(s: State) {
  const history = new Map<string, Quiz[]>();
  const add = (skills: string[], quiz: Quiz) => {
    for (const key of new Set(skills.map(canonicalSkill))) {
      const entries = history.get(key) ?? [];
      entries.push(quiz);
      history.set(key, entries);
    }
  };

  for (const session of s.adaptiveSessions) {
    // The project launcher records the project name in skills.
    if (
      session.surface !== "quiz" ||
      session.state.upgradedQuizId ||
      session.context.projectId
    )
      continue;

    const date = session.questions.reduce(
      (latest, question) =>
        question.answer && question.answer.created > latest
          ? question.answer.created
          : latest,
      session.created,
    );
    const stale = session.status === "stale";
    if (
      session.status !== "completed" &&
      !(stale && session.questions.some((question) => question.answer))
    )
      continue;
    const module = s.modules.find(
      (item) => item.id === session.context.moduleId,
    );
    const job = s.jobs.find((item) => item.id === session.context.jobId);
    add(session.skills, {
      href: `/quiz/${session.id}`,
      title: `${session.depth[0].toUpperCase()}${session.depth.slice(1)} quiz${module || job ? ` · ${module?.name ?? job?.title}` : ""}`,
      date,
      level:
        !stale &&
        session.skills.length === 1 &&
        !session.context.moduleId &&
        !session.context.jobId
          ? (session.quizResult?.skillLevel ?? null)
          : null,
      note: stale
        ? "Source changed"
        : session.mode === "assessed"
          ? "Assessment"
          : "Practice",
    });
  }

  for (const attempt of s.history) {
    const module = s.modules.find((item) => item.id === attempt.module_id);
    add(
      parse<CriterionResult[]>(attempt.results).map((result) => result.topic),
      {
        href: `/assessments/${attempt.session_id}`,
        title: module ? `${module.name} check` : "Module check",
        date: attempt.created,
        level: null,
        note: attempt.stale ? "Source or plan changed" : "Module quiz",
      },
    );
  }

  for (const entries of history.values())
    entries.sort((a, b) => b.date.localeCompare(a.date));
  return history;
}

export function SkillsPage() {
  const { s } = useWorkspace();
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const skills = s.profileSkills
    .map((skill) => ({ skill, name: skillLabel(skill, s.topics) }))
    .filter(
      ({ skill, name }) =>
        name.toLowerCase().includes(query) ||
        skill.name === canonicalSkill(query),
    );
  const quizzes = skillQuizHistory(s);

  return (
    <>
      <PageHeader title="Skills">
        <Link href="/resources" className="button secondary">
          <Icon name="plus" size={15} />
          Add skill sources
        </Link>
        <Link href="/quiz" className="button">
          <Icon name="quiz" size={15} />
          Assess a skill
        </Link>
      </PageHeader>
      <div className="collection-toolbar">
        <div className="tracking-search">
          <Icon name="search" size={15} />
          <input
            type="search"
            aria-label="Search skills"
            placeholder="Search skills…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <span className="muted">
          {skills.length} {skills.length === 1 ? "skill" : "skills"}
        </span>
      </div>
      {skills.length ? (
        <div className="skills-grid">
          {skills.map(({ skill, name }) => {
            const technology = technologySkill(skill.name);
            const logo = technology?.logo ?? skill.branding?.logo;
            const level = quizzes
              .get(skill.name)
              ?.find((quiz) => quiz.level != null)?.level;
            return (
              <Link
                className="skill-card"
                key={skill.name}
                href={skillHref(skill.name)}
              >
                <TechnologyLogo
                  key={logo}
                  src={logo}
                  size={24}
                  light={technology?.lightLogo}
                />
                <h2>{name}</h2>
                <span className="skill-score" data-scored={level != null}>
                  {level == null ? (
                    "Not assessed"
                  ) : (
                    <>
                      <span className="sr-only">Estimated skill level </span>
                      {level} / 100
                    </>
                  )}
                </span>
              </Link>
            );
          })}
        </div>
      ) : (
        <Empty
          title={query ? "No skills match your search" : "No skills yet"}
          icon="skills"
        >
          <p>
            {query
              ? "Try another skill name."
              : "Add a skill source or take a quiz to get started."}
          </p>
        </Empty>
      )}
    </>
  );
}

export function SkillDetail({ encodedSkill }: { encodedSkill: string }) {
  const { s } = useWorkspace();
  let key: string | undefined;
  try {
    key = canonicalSkill(decodeURIComponent(encodedSkill));
  } catch {
    // A malformed deep link uses the same unavailable state as a removed skill.
  }
  const skill = s.profileSkills.find((item) => item.name === key);
  const technology = skill && technologySkill(skill.name);
  const name = skill && skillLabel(skill, s.topics);
  const quizzes = skill ? (skillQuizHistory(s).get(skill.name) ?? []) : [];
  const projectIds = new Set(
    skill?.artifactContexts.map((context) => context.projectId),
  );
  const projects = s.projects.filter((project) => projectIds.has(project.id));
  const customModule =
    skill && s.topics.some((topic) => topic.id === skill.name && !topic.url)
      ? skill.artifactContexts[0]
      : undefined;
  const logo = technology?.logo ?? skill?.branding?.logo;

  return (
    <>
      <div className="detail-back skill-back">
        <Link href="/skills">
          <Icon name="back" size={15} />
          Back to Skills
        </Link>
      </div>
      {!skill ? (
        <PageHeader title="Skill unavailable" />
      ) : (
        <>
          <header className="page-header skill-detail-header">
            <div className="skill-detail-title">
              <TechnologyLogo
                key={logo}
                src={logo}
                size={36}
                light={technology?.lightLogo}
              />
              <h1>{name}</h1>
            </div>
            <div className="header-actions">
              <Link
                className="button secondary"
                href={`/roadmaps?new=goal&skill=${encodeURIComponent(skill.name)}`}
              >
                <Icon name="goal" size={15} />
                Plan goal
              </Link>
              {customModule ? (
                <Link
                  className="button"
                  href={`/projects/${customModule.projectId}/modules/${customModule.moduleId}`}
                >
                  Open module check
                </Link>
              ) : (
                <Link
                  className="button"
                  href={`/quiz/setup?skill=${encodeURIComponent(skill.name)}`}
                >
                  <Icon name="quiz" size={15} />
                  Start quiz
                </Link>
              )}
            </div>
          </header>

          <div className="skill-detail-layout">
            <section aria-labelledby="skill-quizzes">
              <h2 id="skill-quizzes">Previous quizzes</h2>
              {quizzes.length ? (
                <div className="session-list">
                  {quizzes.map((quiz) => (
                    <Link
                      className="session-card"
                      href={quiz.href}
                      key={quiz.href}
                    >
                      <Icon name="quiz" size={18} />
                      <span>
                        <strong>{quiz.title}</strong>
                        <small>
                          <time dateTime={quiz.date}>
                            {quizDate.format(new Date(quiz.date))}
                          </time>
                          {" · "}
                          {quiz.note}
                          {quiz.level == null
                            ? null
                            : ` · ${quiz.level} / 100 estimated`}
                        </small>
                      </span>
                      <Icon name="arrow" size={15} />
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="skill-detail-empty">
                  No quizzes taken for this skill yet.
                </p>
              )}
            </section>

            <aside
              className="skill-detail-projects"
              aria-labelledby="skill-projects"
            >
              <h2 id="skill-projects">Projects</h2>
              {projects.length ? (
                <div className="session-list">
                  {projects.map((project) => (
                    <Link
                      className="session-card"
                      href={{
                        pathname: `/projects/${project.id}`,
                        query: { fromSkill: skill.name },
                      }}
                      key={project.id}
                    >
                      <Icon name="project" size={18} />
                      <span>
                        <strong>{project.name}</strong>
                      </span>
                      <Icon name="arrow" size={15} />
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="skill-detail-empty">
                  No projects linked to this skill yet.
                </p>
              )}
            </aside>
          </div>
        </>
      )}
    </>
  );
}
