# Kynetic

**Learn from the modules you build. Prepare to explain them in interviews.**

Kynetic is a local learning and interview-preparation app for project builders who are still learning, including people building with AI. The creator's own projects are the first validation case.

For each project module, Kynetic identifies relevant topics and necessary prerequisites, selects focused learning resources, and tests understanding through quizzes and practical questions. That learning history also supports job-description comparisons and interview practice.

## Two connected workflows

1. Project → module → topics → selected resource sections → quiz and feedback → learning history.
2. Job description → reviewed requirements → evidence-based gap analysis → focused preparation → interview practice.

## Local application

The app will connect to installed Codex, Claude Code, OpenCode, and Antigravity through version-checked adapters. It can request bounded tasks from an agent and expose Kynetic context/evidence tools to external agents through MCP.

Project records, learning history, and application settings live locally by default. Selected context may be sent to the model providers used by an agent; local storage does not imply offline AI.

## Fresh implementation

The fresh application lives at the repository root. The local-only `implementation/` reference checkout is excluded from Git; its source and reviewed commit are recorded in the [reuse and defect review](docs/implementation-review.md). It supplies selectively reusable components, catalog entries and fixtures, rather than the application foundation.

Retain Next.js, React, and TypeScript for the application interface. The MVP uses a local Node.js service, built-in SQLite and a tested Electron Linux x64 feasibility package. Signed installers and other platforms remain unfinished. The earlier hosted SaaS, Better Auth, Neon, and Vercel setup is superseded as the initial delivery plan.

## Start here

Read [AGENTS.md](AGENTS.md), then [docs/README.md](docs/README.md). The latest target has eight ordered primary tabs: Agent, Today, Projects, Roadmaps, Jobs, Skills, Quiz, Interview. See the [feature specification](docs/features.md) and [expanded product plan](docs/product-expansion-proposal.md) for contracts, trust rules and acceptance criteria; the 2026-11-10 implementation status records the working subset and remaining gates.

The root app now includes versioned personal goals/roadmaps and Today tasks, combined source/skill review, configured-agent conversations/actions, live exact-section resource discovery, and skill-only dynamic/adaptive Quiz/Interview. Basic Python has scoped overall/subtopic scoring. Broader conceptual scoring and direct account synchronization remain unavailable; manual source imports and normal app controls work without an agent. See [MVP status and remaining work](docs/mvp-status.md).

## Run locally

Prerequisites for development: Node 22.16+ (tested with 25.8.2) and pnpm 10.33.0.

```sh
pnpm install --frozen-lockfile
pnpm dev:browser
```

This starts the local app at **http://localhost:3000**, opens it in Orca’s embedded browser, and reloads UI changes as you edit. You can open or bookmark the same plain URL in any browser without running a connection command. It keeps development data separate from desktop/production data. Keep the terminal running; stop with Ctrl+C.

For manual startup, run `pnpm dev` and open http://localhost:3000 directly. `PORT=3100 pnpm dev` selects another stable port. To populate a fresh local workspace with synthetic demo data (goals, sample project, documents, skills, job review, quiz, and interview) before launching, run `pnpm seed:demo --dev` (or `pnpm seed:demo` for the default/desktop workspace; add `--reset` to replace existing demo data). Production desktop access keeps its launcher session: `pnpm build`, then `pnpm start` and `pnpm open`. Data is stored outside the repository; `KYNETIC_DATA_DIR` selects a separate workspace.

For the tested Linux x64 desktop directory bundle: `pnpm build && pnpm package`, then launch `release/Kynetic-linux-x64/Kynetic`. The package includes its Node runtime.

Checks: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm test:e2e`, `pnpm build`, `pnpm desktop:smoke` (after packaging). See [development](docs/development.md) for MCP setup and backup/restore. Codex passed a synthetic task; Claude tasks remain unverified after a failed smoke; OpenCode and Antigravity are discovery-only.

The current dark UI includes local-folder opening, project creation and cancellable HTTPS cloning. The 2026-11-10 redesign keeps project/module workflows and adds learning cards, task views and progress tracking. Cloud setup, publishing and deployment remain deferred. See [interface design](DESIGN.md) and [MVP status](docs/mvp-status.md).
