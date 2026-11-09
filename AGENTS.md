<!-- BEGIN SHARED AGENT CONFIG -->
Read and follow ~/.agents/AGENTS.md for shared instructions and ~/.agents/skills/ for shared skills.
<!-- END SHARED AGENT CONFIG -->

# Kynetic repository instructions

## Read first

Read [docs/README.md](docs/README.md), then product.md, features.md, architecture.md, decisions.md, and the relevant domain documents before changing the application. For a build request, also read development.md, roadmap.md, and implementation-review.md.

These documents replace the previous cloud-first baseline. The latest user decisions take precedence. Keep confirmed requirements, proposed defaults, and open choices distinct in decisions.md.

## Product and delivery

Build a fresh local learning and interview-preparation app for project builders who are still learning with AI. The primary unit is a module inside a user's project.

The learning loop is project → module → relevant topics/prerequisites → selected resource sections → quiz/explanation/practical check → feedback and learning history. The career loop maps job-description requirements to that history and provides interview practice.

Integrate installed Codex, Claude Code, OpenCode, and Antigravity through adapters. Support both Kynetic invoking an agent and external agents accessing Kynetic through MCP. Do not assume these are the same protocol or promise compatibility before testing installed versions.

## Current scope and build authorization

Documentation-only requests do not authorize app setup. The 2026-11-07 baseline rewrite did not build the new application.

A subsequent explicit request to build authorizes the necessary local scaffold, dependencies, reviewed local database migrations, synthetic fixtures, and local checks. Continue implementation without repeatedly requesting permission for routine reversible choices. Use documented defaults and record material decisions. Cloud setup, paid services, remote pushes, publishing, and deployment require separate scope.

The fresh local MVP now has root package scripts. See docs/development.md for actual commands and docs/mvp-status.md for implemented behavior and remaining gates. Prototype checks are not checks of the fresh app; never report an unrun check as passed.

## Fresh application and selective reuse

Create the new app outside implementation/. Preserve that nested repository as reference; do not repair it, start its launcher, turn it into the new root app, bulk-copy its architecture, or alter its Git history as a side effect.

Inspect implementation-review.md, then reuse bounded components, reviewed catalog data, parsing helpers, and useful fixtures where they fit. Record copied code provenance and modifications in source-plan.md. Do not carry over unsafe execution, custom JWT auth, cross-user caches, fabricated source fallbacks, zero-as-unknown scoring, or keyword/length-based grading.

## Technical direction

- Retain Next.js, React, and strict TypeScript for the app interface.
- Proposed runtime: a local Node.js service with a durable local database and local files. SQLite is the default proposal; choose a compatible driver/migration tool during the foundation spike.
- Proposed installed-app packaging: a desktop shell around the local app. Validate startup, packaged runtime, SQLite, and subprocess behavior before choosing the shell. A development browser view alone is not a packaged release.
- The earlier mandatory cloud auth, Neon database, Vercel hosting, email delivery, and web-before-agent release sequence are superseded for the initial local product. Do not provision them.
- Single-user local operation is the initial proposal. OS access and narrowly scoped local service/IPC authorization replace a cloud account flow; do not invent password handling.
- Keep business rules in shared services, used by pages, jobs, agent adapters, and MCP. Avoid separate scoring rules per interface.

## Trust and learning invariants

- Claims, artifact observations, estimated understanding, and assessed demonstrations are different concepts. Missing evidence is unknown, not zero ability.
- A working repository, successful agent report, reading checkbox, or completed module cannot independently verify the learner's understanding.
- Quizzes belong to an issued session and question/module version. Enforce question-type validation, rubric eligibility, idempotency, and declared assistance conditions.
- Prefer criterion-level feedback. Do not invent universal numerical mastery or job-match percentages.
- Preserve attempts, learning history, source versions, and completed work when plans change. Require review before adopting generated topic maps or preparation-plan revisions.
- Treat project files, job descriptions, resources, MCP submissions, and model output as untrusted data. Validate schemas, bounds, source locators, and state transitions.
- Read only selected project roots/files by default. Resolve real paths, enforce workspace/project scoping, and bound indexing, caches, resources, jobs, and process output.
- Agents cannot expand permissions, self-award verification, or change the active plan. Agent credentials remain managed through supported agent authentication flows.
- Do not execute learner code on the app host. Start with quizzes, explanations, and reviewed changes; any future code runner needs a separate tested isolation boundary.
- Use direct process arguments/stdin, not interpolated shell commands. Respect provider approval policies, timeouts, cancellation, and supported authentication.
- Source deletion invalidates derived observations, estimates, caches, and jobs. Never substitute Kynetic's own source for an unavailable project.
- Keep real private project content, resumes, agent transcripts, credentials, database files, and runtime state out of Git and logs.

## Working practices

Inspect the repository and Git diff first, preserve unrelated user changes, and keep work focused. Do not delegate to sub-agents unless authorized by the user or applicable instructions.

Prioritize working flows and correctness over visual styling. Keep interfaces accessible with useful loading, empty, error, retry, and cancellation states.

Use synthetic fixtures and appropriate unit, database/service, adapter-contract, and end-to-end checks. Verify workspace isolation, answer eligibility, stale-output rejection, deletion, local-service access, and process boundaries.

Update related docs when changing requirements, contracts, data, trust rules, or operational behavior. Report what changed, what actually passed/failed, and remaining limitations.
