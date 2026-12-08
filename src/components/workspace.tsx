"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { WorkspaceContext, Icon, request, type State, type Act } from "./ui";
import { ProjectsPage, ProjectPage, ProjectImport } from "./project-views";
import { ModulePage, AssessmentPage } from "./learning-views";
import { JobsPage, InterviewsPage, InterviewPage } from "./career-views";
import { AgendaPage, RoadmapsPage } from "./planning-views";
import { DocumentsPage } from "./document-views";
import { PracticePage } from "./practice-agent-views";
import { SkillsPage, SkillDetail } from "./skills-view";
import { AgentPage } from "./agent-view";
import { SettingsPage } from "./settings-views";
import { SetupPage } from "./setup-page";
export default function Workspace() {
  const route = usePathname(),
    router = useRouter();
  const [s, setState] = useState<State | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [mobile, setMobile] = useState(false);
  const setupDestination = useRef<string | null>(null);
  const load = useCallback(async () => {
    const response = await fetch("/api/state", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.error || "Could not open your local data.");
    setState(data);
  }, []);
  useEffect(() => {
    void load().catch((e) => setError(e.message));
    setMobile(false);
    setNotice("");
  }, [route, load]);
  useEffect(() => {
    if (route === "/profile" || route.startsWith("/profile/"))
      router.replace(
        route
          .replace("/profile", "/resources/documents")
          .replace(/\/documents$/, ""),
      );
  }, [route, router]);
  useEffect(() => {
    if (!s) return;
    if (!s.preferences && route !== "/setup") router.replace("/setup");
    else if (s.preferences && route === "/setup")
      router.replace(setupDestination.current ?? "/projects");
    else if (route !== "/setup") setupDestination.current = null;
  }, [s, route, router]);
  const running =
    s?.documents.some((d) => ["queued", "indexing"].includes(d.status)) ||
    s?.resourceDiscoveries.some((d) => d.status === "running") ||
    s?.adaptiveSessions.some((se) => se.status === "generating") ||
    s?.conversationTurns.some((t) =>
      ["queued", "running"].includes(t.status),
    ) ||
    s?.runs.some((r) => ["queued", "running"].includes(r.status)) ||
    s?.projectAnalysis.some((item) =>
      ["queued", "running"].includes(item.status),
    ) ||
    s?.projectTasks.some((t) => ["queued", "running"].includes(t.status));
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(
      () => void load().catch((e) => setError(e.message)),
      1000,
    );
    return () => clearInterval(timer);
  }, [running, load]);
  const act: Act = async (operation, to) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await request(operation);
      const importing = [
        "project.add",
        "project.create",
        "project.clone",
      ].includes(operation.op);
      const destination = typeof to === "function" ? to(result) : to;
      if (operation.op === "setup" && destination)
        setupDestination.current = destination;
      if (destination && importing) router.push(destination);
      await load();
      if (
        operation.op === "assessment.submit" ||
        operation.op === "interview.submit"
      )
        requestAnimationFrame(() => {
          document.getElementById("main")?.focus({ preventScroll: true });
          window.scrollTo(0, 0);
        });
      setNotice(
        operation.op === "conversation.create" ||
        operation.op === "conversation.send" ||
        operation.op === "conversation.retry" ||
        (operation.op === "practice.start" && operation.surface === "quiz")
          ? ""
          : result.path
            ? `Backup saved: ${result.path}`
            : operation.op === "project.clone"
              ? "Cloning started. You can keep using Kynetic."
              : operation.op === "task.update"
                ? operation.state === "done"
                  ? "Task completed."
                  : "Task updated."
                : operation.op === "roadmap.adopt"
                  ? "Roadmap adopted. Your tasks are ready."
                  : "Saved.",
      );
      if (destination && !importing && operation.op !== "setup")
        router.push(destination);
      return result;
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Request failed. Retry after reloading.",
      );
      return undefined;
    } finally {
      setBusy(false);
    }
  };
  if (!s)
    return (
      <main id="main" className="startup-screen">
        <h1>Kynetic</h1>
        {error ? (
          <div className="error" role="alert">
            {error}
            <p>
              <button
                className="secondary"
                onClick={() => void load().catch((e) => setError(e.message))}
              >
                Retry
              </button>
            </p>
          </div>
        ) : (
          <div role="status">
            <p>Opening Kynetic…</p>
            <div className="startup-skeleton" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
          </div>
        )}
      </main>
    );
  const parts = route.split("/").filter(Boolean),
    project = s.projects.find((p) => p.id === parts[1]),
    module = s.modules.find(
      (m) => m.id === parts[3] && m.project_id === project?.id,
    ),
    assessment = s.sessions.find((se) => se.id === parts[1]),
    job = s.jobs.find((j) => j.id === parts[1]),
    interview = s.interviews.find((i) => i.id === parts[1]);
  const nav = [
    { url: "/agent", label: "Agent", icon: "agent" },
    { url: "/today", label: "Today", icon: "today" },
    { url: "/projects", label: "Projects", icon: "project" },
    { url: "/roadmaps", label: "Goals", icon: "goal" },
    { url: "/jobs", label: "Jobs", icon: "briefcase" },
    { url: "/skills", label: "Skills", icon: "skills" },
    { url: "/quiz", label: "Quiz", icon: "quiz" },
    { url: "/interview", label: "Interview", icon: "interview" },
  ] as const;
  const onboarding = !s.preferences;
  const content = onboarding ? (
    <SetupPage />
  ) : route === "/" || route === "/today" ? (
    <AgendaPage />
  ) : parts[0] === "agent" ? (
    <AgentPage key={parts[1] || "agent"} conversationId={parts[1]} />
  ) : parts[0] === "roadmaps" ? (
    <RoadmapsPage key={parts[1] || "roadmaps"} roadmapId={parts[1]} />
  ) : parts[0] === "profile" ? (
    <DocumentsPage sourceId={parts[1]} />
  ) : parts[0] === "resources" ? (
    <DocumentsPage
      key={parts.slice(1).join("/") || "resources"}
      sourceId={parts[1] === "documents" ? parts[2] : undefined}
      libraryId={parts[1] === "library" ? parts[2] : undefined}
      selectionId={
        parts[1] && !["documents", "library"].includes(parts[1])
          ? parts[1]
          : undefined
      }
    />
  ) : parts[0] === "quiz" || parts[0] === "interview" ? (
    <PracticePage
      key={route}
      surface={parts[0] as "quiz" | "interview"}
      sessionId={parts[1]}
    />
  ) : route === "/projects" || route === "/setup" ? (
    <ProjectsPage />
  ) : parts[0] === "projects" && parts[1] === "import" ? (
    <ProjectImport taskId={parts[2]} />
  ) : parts[0] === "projects" && !project && busy ? (
    <p role="status">Analyzing project…</p>
  ) : parts[0] === "projects" && module ? (
    <ModulePage key={module.id} module={module} />
  ) : parts[0] === "projects" && project ? (
    <ProjectPage key={project.id} project={project} />
  ) : parts[0] === "assessments" && assessment ? (
    <AssessmentPage key={assessment.id} sessionId={assessment.id} />
  ) : route === "/skills" ? (
    <SkillsPage />
  ) : parts[0] === "skills" && parts.length === 2 ? (
    <SkillDetail encodedSkill={parts[1]} />
  ) : route === "/jobs" || (job && parts[0] === "jobs") ? (
    <JobsPage key={job?.id || "jobs"} jobId={job?.id} />
  ) : route === "/interviews" ? (
    <InterviewsPage />
  ) : interview && parts[0] === "interviews" ? (
    <InterviewPage key={interview.id} interviewId={interview.id} />
  ) : route === "/settings" ? (
    <SettingsPage />
  ) : (
    <>
      <h1>Page not found</h1>
      <p>The record may have been removed.</p>
      <Link href="/today">Return to Today</Link>
    </>
  );
  return (
    <WorkspaceContext.Provider value={{ s, act, busy, error, reload: load }}>
      <div
        className={
          onboarding
            ? "app-shell onboarding"
            : mobile
              ? "app-shell navigation-open"
              : "app-shell"
        }
      >
        <aside className="sidebar">
          <Link className="brand" href="/today">
            <svg width="29" height="29" viewBox="0 0 30 30" aria-hidden="true">
              <path
                fill="currentColor"
                d="M3 3h7v10L20 3h9L16 16l13 11h-10l-9-9v9H3Z"
              />
            </svg>
            <span>kynetic</span>
          </Link>
          <button
            className="mobile-toggle secondary icon-button"
            aria-label="Toggle navigation"
            aria-expanded={mobile}
            onClick={() => setMobile(!mobile)}
          >
            <Icon name="menu" />
          </button>
          {!onboarding && (
            <>
              <p className="sidebar-label">Your learning</p>
              <nav aria-label="Main navigation">
                {nav.map((item) => (
                  <div key={item.url}>
                    <Link
                      href={item.url}
                      aria-current={
                        route.startsWith(item.url) ||
                        (item.url === "/projects" && parts[0] === "assessments")
                          ? "page"
                          : undefined
                      }
                    >
                      <Icon name={item.icon} size={17} />
                      {item.label}
                    </Link>
                  </div>
                ))}
              </nav>
              <div className="supporting-links">
                <p className="sidebar-label">Library</p>
                <Link
                  href="/resources"
                  aria-current={parts[0] === "resources" ? "page" : undefined}
                >
                  <Icon name="book" size={17} />
                  Documents
                </Link>
              </div>
              <Link
                className="sidebar-utility"
                href="/settings"
                aria-current={route === "/settings" ? "page" : undefined}
              >
                <Icon name="settings" size={17} />
                Settings
              </Link>
            </>
          )}
        </aside>
        <main id="main" tabIndex={-1}>
          <div className="toast-region" aria-live="polite">
            {notice && (
              <p role="status" className="toast">
                {notice}
                <button
                  className="icon-button ghost"
                  aria-label="Dismiss notification"
                  onClick={() => setNotice("")}
                >
                  <Icon name="close" size={15} />
                </button>
              </p>
            )}
          </div>
          {error && (
            <div className="error" role="alert">
              {error}
              <button
                className="secondary"
                onClick={() =>
                  void load()
                    .then(() => setError(""))
                    .catch((e) => setError(e.message))
                }
              >
                Reload and retry
              </button>
            </div>
          )}
          <div
            className={`page-content surface-${parts[0] || "today"}`}
            key={onboarding ? "setup" : route}
          >
            {content}
          </div>
        </main>
      </div>
    </WorkspaceContext.Provider>
  );
}
