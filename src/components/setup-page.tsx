"use client";

import { useEffect, useRef, useState } from "react";
import { DocumentUpload } from "./document-views";
import { GoalOutcomeFields } from "./goal-wizard";
import { AddProject } from "./project-views";
import { Select } from "./select";
import { ActionForm, Field, Icon, Modal, useWorkspace, value } from "./ui";
import type { Operation } from "../modules/contracts";

type SourceChoice = "Project" | "GitHub" | "GitLab" | "LinkedIn" | "Résumé";
type DefaultAgent = Extract<Operation, { op: "setup" }>["defaultAgent"];
const steps = [
  { label: "Goal", heading: "Set your first learning goal" },
  { label: "Starting point", heading: "Where are you starting?" },
  { label: "Sources", heading: "Add work you already have" },
];

export function SetupPage() {
  const { s, act, busy, error } = useWorkspace();
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState("");
  const [outcome, setOutcome] = useState("");
  const [startingPoint, setStartingPoint] = useState("");
  const [learningGap, setLearningGap] = useState("");
  const [agent, setAgent] = useState<DefaultAgent>("none");
  const [projectId, setProjectId] = useState("");
  const [source, setSource] = useState<SourceChoice | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const activeClones = s.projectTasks.filter((task) =>
    ["queued", "running"].includes(task.status),
  );

  useEffect(() => {
    heading.current?.focus();
  }, [step]);

  const finish = (withGoal: boolean) =>
    act(
      {
        op: "setup",
        name: "Kynetic",
        defaultAgent: agent,
        initialGoal: withGoal
          ? {
              title,
              outcome,
              depth: "applied",
              startingPoint,
              learningGap,
              projectId: projectId || undefined,
            }
          : undefined,
      },
      (result) =>
        withGoal && result.roadmapId
          ? `/roadmaps/${result.roadmapId}?review=1`
          : "/projects",
    );

  return (
    <section
      className="setup-page guided-setup"
      aria-labelledby="setup-heading"
    >
      <ol className="guided-setup-steps" aria-label="Setup progress">
        {steps.map(({ label }, index) => (
          <li key={label} aria-current={step === index ? "step" : undefined}>
            <span aria-hidden="true">{index + 1}</span>
            {label}
          </li>
        ))}
      </ol>

      <header>
        <h1 id="setup-heading" ref={heading} tabIndex={-1}>
          {steps[step].heading}
        </h1>
        <p className="muted">
          {step === 0
            ? "Pick something you want to build, understand, or explain. You’ll finish with a draft roadmap to review."
            : step === 1
              ? "Tell us what to build on and where you want more practice. Both answers are optional."
              : "Bring a project or résumé into Kynetic. This step is optional, and you can add sources later."}
        </p>
      </header>

      {step === 0 && (
        <ActionForm
          label="Continue"
          submit={async () => {
            if (!title.trim() || !outcome.trim())
              throw new Error(
                "Enter a goal and describe how you’ll know you’ve reached it.",
              );
            setStep(1);
          }}
        >
          <GoalOutcomeFields
            title={title}
            outcome={outcome}
            onTitle={setTitle}
            onOutcome={setOutcome}
            onboarding
          />
        </ActionForm>
      )}

      {step === 1 && (
        <ActionForm
          label="Continue"
          cancel="Back"
          onCancel={() => setStep(0)}
          submit={async () => setStep(2)}
        >
          <label>
            What can you already do?
            <textarea
              value={startingPoint}
              maxLength={500}
              onChange={(event) => setStartingPoint(event.target.value)}
              placeholder="e.g. I can queue a background job and read its logs."
            />
          </label>
          <label>
            Where do you need help?
            <textarea
              value={learningGap}
              maxLength={500}
              onChange={(event) => setLearningGap(event.target.value)}
              placeholder="e.g. I get stuck when a failed job retries."
            />
          </label>
        </ActionForm>
      )}

      {step === 2 && (
        <>
          <div className="guided-source-list" aria-label="Optional sources">
            {(
              [
                [
                  "Project",
                  "Open a local folder, clone a repo, or create a project",
                  "project",
                ],
                ["Résumé", "Upload a PDF, DOCX, or text document", "profile"],
                ["GitHub", "Import by repository URL", "project"],
                ["GitLab", "Import by repository URL", "project"],
                [
                  "LinkedIn",
                  "Import text from your profile or data export",
                  "profile",
                ],
              ] as const
            ).map(([name, description, icon]) => (
              <button
                key={name}
                type="button"
                className="secondary guided-source"
                disabled={busy}
                onClick={() => setSource(name)}
              >
                <Icon name={icon} size={18} />
                <span>
                  <strong>{name}</strong>
                  <small>{description}</small>
                </span>
                <Icon name="arrow" size={15} />
              </button>
            ))}
          </div>
          {(s.projects.length > 0 || s.profileSources.length > 0) && (
            <section className="guided-added">
              <h2>Added to your workspace</h2>
              <ul>
                {s.projects.map((project) => (
                  <li key={project.id}>{project.name}</li>
                ))}
                {s.profileSources.map((item) => (
                  <li key={item.id}>{item.name}</li>
                ))}
              </ul>
            </section>
          )}
          {s.projects.length > 0 && (
            <label className="guided-project-choice">
              Use a project in the roadmap (optional)
              <Select
                aria-label="Use a project in the roadmap (optional)"
                value={projectId}
                onChange={(event) => setProjectId(event.target.value)}
              >
                <option value="">No project</option>
                {s.projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </Select>
            </label>
          )}
          {s.projectTasks
            .filter((task) => !task.project_id)
            .slice(0, 3)
            .map((task) => (
              <div key={task.id} className="guided-clone-status">
                <p role="status">
                  {task.name} ·{" "}
                  {task.error ||
                    (task.status === "cancelled"
                      ? "Clone cancelled"
                      : "Cloning repository…")}
                </p>
                {activeClones.some((active) => active.id === task.id) && (
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={() =>
                      void act({ op: "project.cancel", taskId: task.id })
                    }
                  >
                    Cancel clone
                  </button>
                )}
              </div>
            ))}
          <details className="guided-setup-settings">
            <summary>Local data and coding agent</summary>
            <p className="muted">
              Your learning history and sources are stored on this device.
            </p>
            <p className="path">{s.dataDirectory}</p>
            <label>
              Coding agent (optional)
              <Select
                aria-label="Coding agent (optional)"
                value={agent}
                onChange={(event) =>
                  setAgent(event.target.value as DefaultAgent)
                }
              >
                <option value="none">Continue without an agent</option>
                <option value="codex">Codex</option>
                <option value="claude">Claude Code</option>
                <option value="opencode">OpenCode</option>
              </Select>
            </label>
            <p className="muted">
              You can detect installed agents and manage your choice in
              Settings.
            </p>
          </details>
          <div className="form-actions">
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={() => setStep(1)}
            >
              Back
            </button>
            <button
              type="button"
              disabled={busy || activeClones.length > 0}
              onClick={() => void finish(true)}
            >
              {busy ? "Saving…" : "Review draft roadmap"}
            </button>
          </div>
        </>
      )}

      {step < 2 && (
        <button
          type="button"
          className="text-button guided-skip"
          disabled={busy}
          onClick={() => void finish(false)}
        >
          Skip setup
        </button>
      )}

      {source === "Résumé" && (
        <Modal title="Upload a résumé" onClose={() => setSource(null)}>
          <DocumentUpload
            onUploaded={() => setSource(null)}
            onCancel={() => setSource(null)}
          />
        </Modal>
      )}
      {source === "LinkedIn" && (
        <Modal
          title="Import LinkedIn profile text"
          onClose={() => setSource(null)}
        >
          <p className="muted">
            Paste the skills or experience you want to bring into Kynetic. You
            can review imported claims in Documents.
          </p>
          <ActionForm
            label="Import LinkedIn text"
            onCancel={() => setSource(null)}
            submit={async (form) => {
              const result = await act({
                op: "source.import",
                kind: "linkedin",
                name: "LinkedIn profile",
                identity: "",
                content: value(form, "linkedin-content"),
              });
              if (result) setSource(null);
            }}
          >
            <Field
              name="linkedin-content"
              label="Profile or export text"
              max={60000}
              multiline
            />
            {error && <p className="error" role="alert">{error}</p>}
          </ActionForm>
        </Modal>
      )}
      {(source === "Project" || source === "GitHub" || source === "GitLab") && (
        <AddProject
          stayOnPage
          repositoryProvider={source === "Project" ? undefined : source}
          onClose={() => setSource(null)}
        />
      )}
    </section>
  );
}
