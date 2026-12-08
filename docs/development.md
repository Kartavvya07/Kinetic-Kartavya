# Development and build handoff

Implementation resumed 2026-11-14: [release-validation.md](release-validation.md) records the reproducible-baseline/topic slice and actual current qualification boundaries. `pnpm verify` builds first (generating Next types), then runs typecheck, lint, service tests and production-browser checks. `pnpm test:assessment` runs the bounded Python semantic regression harness, not conceptual-grading calibration. The root pnpm lockfile is canonical; the competing Bun lockfile is removed. `.gitlab-ci.yml` adds automatic application checks and a separate manual Linux desktop job requiring the documented sandbox-capable runner. Its remote execution is not yet verified.

`pnpm package` currently produces an **portable x64 preview** for the build host (Windows ZIP or Linux tar.gz), plus an unpacked directory for local checks. It is not an authorized tester/customer distribution until commercial enforcement, real service configuration and the mandatory launch gates are implemented and verified. The packaged picker smoke uses **Skip setup** before checking the project folder picker.

## Current repository state

The fresh root app is implemented. [mvp-status.md](mvp-status.md) is the current handoff; the later sections retain the target workflow and release checks. `implementation/` is still an unchanged reference checkout. The explicit build request authorized local scaffold, dependencies, migrations, synthetic fixtures and local checks. Cloud setup/publishing remains outside scope.

## Actual local commands

Use Node 22.16+ and pnpm 10.33.0. The build was checked with Node 25.8.2. There is one root pnpm lockfile.

| Command                                            | Behavior                                                                                                           |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `pnpm install --frozen-lockfile`                   | Install root dependencies                                                                                          |
| `pnpm dev:browser` | Run the development app at localhost:3000 with hot reload and open it in Orca |
| `pnpm dev`                                         | Run Next plus authenticated local service; development data directory                                              |
| `pnpm open --dev`                                  | Optional system-browser opener; development pages also open directly                                               |
| `pnpm build`                                       | Build Next production output and bundle service/MCP entry points                                                   |
| `pnpm start`, then `pnpm open`                     | Run/open production workspace                                                                                      |
| `pnpm typecheck` / `pnpm lint`                     | Strict TypeScript / ESLint                                                                                         |
| `pnpm test`                                        | Deterministic SQLite/service/process/HTTP/MCP tests                                                                |
| `pnpm test:e2e`                                    | Production browser workflows and restart, with synthetic temporary data                                            |
| `pnpm db:migrate`                                  | Apply reviewed initial SQLite schema to selected data directory                                                    |
| `pnpm agent:smoke`                                 | Explicit real Codex synthetic call (uses configured native authentication/provider access)                         |
| `pnpm agent:smoke --provider claude`               | Explicit Claude synthetic call; currently fails/unavailable on this machine                                        |
| `pnpm package`                                     | Build a native Windows or Linux x64 Electron directory bundle and portable archive from the production build        |
| `pnpm desktop:picker-smoke`                        | Exercise packaged folder selection IPC with a stubbed OS dialog and synthetic project; preserve renderer isolation |
| `pnpm desktop:smoke`                               | Launch package with temporary synthetic data; check renderer isolation, SQLite and shutdown                        |
| `pnpm desktop`                                     | Launch the production build through Electron from the checkout                                                     |
| `pnpm backup:restore /absolute/path/backup.sqlite` | Restore offline; stop app and MCP clients first                                                                    |

After pulling dependency changes, run `pnpm install --frozen-lockfile` in the active checkout, even if validation passed in an isolated copy. Missing document-parser dependencies show “Document reader is unavailable”; repair the development installation with that command and retry the upload. An unreadable-document error is reserved for parsing/content failures.

On Linux, defaults are `$XDG_DATA_HOME/kynetic/{development,default}` or `~/.local/share/kynetic/{development,default}`. `KYNETIC_DATA_DIR=/absolute/path` selects a separate workspace for **all** commands, including MCP/open/restore. Add `--dev` to restore for the default development directory. Data directories must be outside this source tree. Production chooses an available loopback port; development uses port 3000 (override with `PORT`); do not paste/log its bootstrap secret or `runtime.json`. Shutdown removes runtime connection metadata.

In Settings, create a backup before maintenance. Each SQLite backup contains all stored snapshots and private history. CLI restore validates schema/integrity/foreign keys, saves the previous database, refuses backups predating a known source deletion, revokes all restored grants and cancels restored unfinished tasks. Keep external backups secure; project deletion does not erase them. Restore has no cross-process maintenance coordinator yet, so stop MCP clients as well as the app.

## Local MCP setup

Create an expiring grant in Agents/settings for one module and the actions needed. Configure your client to run from this app's directory, using the same `KYNETIC_DATA_DIR`. For example (replace the paths and grant ID with your own):

```json
{
  "mcpServers": {
    "kynetic": {
      "command": "/absolute/path/to/node",
      "args": [
        "/absolute/path/to/kynetic/dist/mcp.cjs",
        "--grant",
        "GRANT_UUID"
      ],
      "cwd": "/absolute/path/to/kynetic",
      "env": { "KYNETIC_DATA_DIR": "/absolute/path/to/workspace-data" }
    }
  }
}
```

Run `pnpm build` first. If the client does not support `cwd`, use a client-supported launcher setting that sets the working directory; do not assume every client's config schema is identical. Alternatively `pnpm --dir /absolute/path/to/kynetic mcp --grant GRANT_UUID` sets the app working directory. The included SDK-client stdio test passes; installed external clients have not yet been certified. No MCP configuration was written into your installed agents during this build.

The grant ID is an OS-owner local authorization reference; no provider credentials are copied. Each tool checks its permission, module, expiry and revocation. No tools expose answer keys, raw project content, plan adoption or grade-awarding. Career context requires a future explicit job scope and currently returns a clear restricted response.

## Required reading

Read root AGENTS.md and every document linked in docs/README.md. Product, features, architecture and decisions define the target; implementation-review and source-plan define selective reuse. Consult current official framework/agent documentation when resolving implementation details.

Inspect Git status/diff and existing root files first. Preserve unrelated changes, the outer repository remote, and the nested reference checkout.

## Foundation spike

Use the documented defaults unless inspection establishes a concrete blocker. Resolve packaging/runtime/driver choices in decisions.md rather than reopening the whole product brief.

1. Inventory local Node/package tools and installed Codex, Claude Code, OpenCode, and Antigravity executables using safe version/help commands. Record only non-secret versions/capabilities. An IDE binary is not proof of a headless agent.
2. Pick compatible Next.js/React/TypeScript/runtime versions and one package manager/lockfile. Proposed package manager: pnpm. Do not mix prototype lockfiles into the root app.
3. Establish a fresh source tree for the app. Keep UI minimal, accessible, and functional; no visual redesign project is required.
4. Validate a local service plus SQLite creation/migration/read/write in an app-data directory. Use reviewed migration files and a compatible supported driver; Drizzle is a default candidate, not a mandatory extra layer.
5. Validate desktop startup/shutdown and a packaged minimal app on the current machine. Default shell candidate: Electron. Confirm how the packaged Next.js/Node runtime and SQLite driver work together, rather than assuming the development setup will package unchanged.
6. Run a bounded synthetic subprocess/task through one real installed agent when supported and authenticated. Preserve native permissions and use selected synthetic context only. If unavailable, test the adapter contract with fixtures and expose the real connection status.
7. Create and document real scripts for development, typecheck, lint, focused/full tests, build, migrations and packaging as applicable. Do not report invented command names as verified.

Finish with a runnable foundation, not only a folder skeleton. Continue through roadmap.md according to the user's implementation scope; do not stop after scaffolding when the user asked for the complete app.

## Selective reuse process

Read the reference review, locate a candidate, inspect dependencies/callers and trust assumptions, and copy only a bounded piece into the fresh source tree. Preserve legitimate source attribution. Refactor it to the new contracts and run meaningful checks.

Good candidates include reviewed topic/resource data, selected question renderers, Markdown, accessible controls, bounded parsing helpers, and useful synthetic fixtures. Catalog labels such as validated are not proof of correctness. Do not copy the prototype's credentials, private data, build artifacts, database, package graph, auth, sandbox or scoring rules.

Record actual reuse in source-plan.md with original path/commit, destination, modifications, and verification.

## Local data and configuration

Use a platform-appropriate user-data directory with separate development/test/normal workspace locations. Store SQLite files, snapshots, caches, private notes, and backups outside Git; ignore any repository-local transient files before generating them.

Keep application configuration small: data location, agent executable/endpoint selection, per-project grants, bounded task limits and diagnostics preferences. Do not introduce hosted database URLs or provider API keys as required setup.

Keep agent authentication within supported agent flows. App-side connection secrets, if needed, belong in OS credential storage. Never scrape CLI config/auth files, print environment variables, or persist raw tokens in the repository.

## Verification

Use tests for changed nontrivial behavior and boundaries, not tests that only repeat constants.

- Unit/service: topic dependencies, answer schemas/eligibility, rubric behavior, JD coverage, plan adoption/version checks, idempotency and deletion invalidation.
- Database: real selected SQLite driver, foreign keys, transactions, migrations, restart consistency, scoped parent relations and backup/restore.
- Adapters/MCP: fake-process contract cases plus real synthetic smoke tests for supported installed versions; malformed output, denied permission, sign-in needed, cancellation and revocation.
- E2E: setup → project/module → adopted topics/resources → quiz → feedback/history; JD → reviewed requirements → gap plan → text interview → follow-up.
- Local runtime: loopback/IPC access, selected-root containment including symlinks, renderer isolation, no learner-code host execution, process cleanup and job recovery.
- UI: usable keyboard flow and loading/empty/error/retry states; small-screen usability where supported. Defer decorative polish.

Routine CI must not call paid providers or read personal projects. Use deterministic fixtures, with separately controlled real-agent checks. Test all claimed platforms/agents before advertising support.

## Session completion

Report implemented behavior, commands actually run and their results, selected defaults/decisions, remaining failures or unverified integrations, and any relevant source/data changes. Stop review-only servers/processes; document intentional app processes during development.

Update documentation status and real commands as implementation progresses. Keep a clear distinction between current implementation, proposed behavior, and the historical prototype.

## Project import and interface checks

The dark interface follows the user-supplied references, recorded in [DESIGN.md](../DESIGN.md). `pnpm test` includes real synthetic Git clone/checkout, filter/hook non-execution, destination protection, owned-folder failure/cancellation cleanup, module edit/archive/restore and scoped directory browsing. `pnpm test:e2e` covers open-folder and create-project dialogs, browser folder selection, search/list/grid/edit/remove, clone destination validation, learning/feedback/history, JD preparation, interview drafts, keyboard tabs and responsive screenshots. No real private project or external Git account is used by these checks.

`pnpm package` includes the self-hosted Inter font and its license. `pnpm desktop:picker-smoke` opens an isolated packaged app, replaces only the native OS dialog with a deterministic synthetic result, and exercises the real authenticated renderer → service → utility/main → renderer path. It verifies that folder opening registers the selected project, renderer Node access remains disabled, and shutdown removes runtime connection metadata. Manual platform-native chooser interaction remains a separate platform QA check.

## Expanded feature implementation — 2026-11-10

Additional actual root scripts:

- `pnpm conversation:smoke`: synthetic configured Codex conversation → validated shared action → persisted goal. Uses native configuration/authentication, not the older restricted topic adapter.
- `pnpm conversation:smoke -- --claude`: same candidate using Claude. This session returned `process_failed`; no Claude compatibility claim.
- `pnpm practice:smoke`: real configured Codex generates/persists a skill-only Interview question and private rubric. No conceptual grade is awarded.
- `pnpm resource:smoke`: real native Codex web search → independently fetched public pages → exact local chunk retrieval. Suitability remains a section review.

These real provider scripts are explicit opt-in checks; deterministic `pnpm test` never contacts a model provider. All fixtures use temporary synthetic data outside Git and are removed afterward. App data stays in the existing OS data directory; no setup/database is stored in this checkout.

`002_expansion.sql` is additive and idempotently loaded after the original schema on every Store open. It preserves existing source/plan/attempt tables and the backward-compatible schema-1 backup contract. Runtime startup marks interrupted conversation/question/discovery processes failed and exposes retry; it does not replay ambiguous completed actions. Existing migration/package commands include the migrations directory. Stop app and MCP clients before offline restore as before.

Working entry routes: `/agent`, `/today`, `/roadmaps`, `/jobs`, `/skills`, `/quiz`, `/interview`. Supporting `/profile`, `/resources`, `/projects`, `/settings`, `/setup`; legacy `/assessments/{id}` and `/interviews/{id}` remain valid.

Resource retrieval bounds: public HTTPS only, destination/redirect DNS validation and pinned connection, 5-second DNS bound, 15-second request deadline per hop, three redirects, 1.5 MB response, 200 cached sources / 20 MB chunks, 500 section selections. Unsupported/paywalled/binary sources have explicit unavailable/manual excerpt paths. Manual excerpt metadata is user supplied, never labeled fetched validation. No hosted vector store or embedding service is required.

New conceptual questions are generated within the selected skill/depth/context, but their semantic quality is provisional; only the reviewed Python symbolic policy has numeric grading. Imported claims stay unverified. Current job comparison does not invent a match percentage or automatically infer feature satisfaction from code detection.

Final verification for this expansion: typecheck, lint, all 30 root service tests, production build, all five production-browser checks, synthetic migration, real Codex conversation/question/resource smoke checks, Linux packaging, desktop launch/isolation/shutdown and stubbed desktop-picker IPC passed. The Claude conversation smoke failed (`process_failed`); no additional adapter/account-sync/job-discovery compatibility is claimed. See mvp-status.md for detailed coverage and remaining limits. The Next build warns about an unrelated parent-directory `bun.lock` outside this repository; it does not prevent this root build. Browser tooling emits a non-fatal NO_COLOR/FORCE_COLOR warning.


## Interface verification — 2026-11-10

The UI overhaul retains the same launch/build commands and shared services. `pnpm test:e2e` now has six production-browser workflows, including Today Overview/Board/List/Progress/Activity, explicit task-note saving, prerequisites, scheduling, retired-task history and responsive/reduced-motion checks. Tests launch an isolated temporary local data directory and never populate the normal workspace. Build the production app before browser checks; stop the development server before rebuilding and reviewing production assets. The UI revision passed typecheck, lint, 30 service tests, production build and six browser workflows; it did not rerun real providers or desktop packaging. DESIGN.md records the current interface rather than the superseded sage design.


## Browser UI iteration

Run `pnpm dev:browser` from the repository root. It starts the local app at **http://localhost:3000** and opens it in Orca's embedded browser for this workspace. The same plain address works in any browser: no `pnpm open`, bootstrap URL, pasted key, or sign-in is required. `http://127.0.0.1:3000` also works. Bookmark either URL; loading a page reconnects automatically after a server restart. The server must remain running in its terminal. Ctrl+C stops it.

`pnpm dev` starts the same web app without opening a tab. `PORT=3100 pnpm dev` chooses another fixed port. `pnpm open --dev --orca` optionally opens an Orca tab; `pnpm open --dev` remains an explicit system-browser option. Orca launch honors `ORCA_CLI_COMMAND`, then the dev-build selector, and otherwise uses `orca-ide` on Linux or `orca` on other platforms. It never silently falls back to Zen or another browser.

Development still uses the durable `kynetic/development` data directory, separate from desktop/production's `kynetic/default`; `KYNETIC_DATA_DIR` overrides it. Fresh data opens Setup once. No sample records or project content are copied automatically. Browser folder selection uses the existing folder browser/path input rather than Electron's native picker. UI edits hot reload; local server changes require restarting the terminal command.

Development page navigation establishes the local browser session automatically, including expired cookies after a restart. This applies to top-level page navigation on the two loopback hosts, not API/Next asset requests, cross-site requests or embedded frames. Host checks, same-origin mutation checks, HTTP-only cookies and loopback binding remain. Desktop/production keeps the existing explicit launcher bootstrap. No unauthenticated public or LAN service was added.

Verification for direct browser access: focused tests cover plain deep links, independent browser entry, stale-session renewal, both loopback hosts, retained cross-origin/host/API boundaries, Orca's exact CLI handoff, and no system-browser fallback. The real Orca tab reached Setup using only the plain URL. Browser checks also use two fresh isolated Chromium contexts without reading or submitting a bootstrap key. Previous default-browser and hot-reload checks describe the preceding launcher revision; the current default is Orca.


Direct-access verification: all 33 service/launcher tests, typecheck and lint passed. Orca reached Setup from plain localhost:3000, and two fresh isolated Chromium contexts opened localhost and 127.0.0.1 without any bootstrap URL. Runtime tests also renewed an old browser session after restarting on the same port. The visible Orca `Kynetic web` terminal is intentionally left running for UI iteration. Other browser engines and desktop packaging were not rerun for this change.


Navigation regression coverage: workspace state belongs to `src/app/(workspace)/layout.tsx`, above the changing catch-all segment. Today tabs and filters use native history updates rather than Next server navigation. The production-browser suite observes DOM continuity/startup flashes with delayed state responses, stable sidebar/tab bounds, and no RSC requests for local tab changes. Overflow checks allow the deliberately reserved scrollbar gutter while rejecting horizontal page overflow. After moving routes, regenerate Next route types before a standalone typecheck; production build also regenerates them.


Navigation-fix verification: the production build, typecheck, lint, all 33 service/launcher tests and all seven production-browser workflows passed. The added navigation check confirms persistent shell DOM under delayed state loads, zero startup flashes, stable tab/sidebar bounds, and zero route requests for local view switches. The actual Orca browser reproduced the original shell removal/startup flash and confirmed shell preservation with no flash after the fix. The localhost development preview was restarted in its existing Orca terminal afterward.


## Antigravity connection smoke

Run `pnpm conversation:smoke -- --antigravity` to exercise the installed `agy` CLI with normal native sign-in. It creates and removes a temporary Kynetic database, requests one synthetic goal through the real conversation/action path, rejects an invalid-model invocation and checks local process cancellation. It sends no real projects, profile sources or app state. The CLI can retain its own synthetic session history; the test does not erase provider-managed history or modify authentication. Native Antigravity sign-in is required. This does not certify external MCP, ACP, module tasks or adaptive assessment generation.


Agent design-feedback verification (2026-11-10): shared custom select and checkbox controls are exercised by the existing production browser suite. Agent adds category overlays and immediate starter submission; selected learning documents are bounded and checked at the same shared conversation boundary as files/sources/jobs. The synthetic context test verifies exclusion of unselected document excerpts and cancellation/erasure on removal. See mvp-status.md for the actual 40 service-test results and ten browser workflows (including the focused recovery-test rerun). Use `corepack pnpm` when the `pnpm` shim is absent from PATH; no dependency change is needed.


## Today daily views — 2026-11-11

`004_task_planning.sql` is an additive idempotent migration on Store open; it adds optional daily dates/priorities without rewriting existing tasks or roadmap versions. Restart an already-running development service after pulling this change. Existing work stays unscheduled until selected or dated. Today uses List/Kanban/Eisenhower tabs within the task panel and Activity in the page header; the user removed the former page scheduling/filter/header/footer controls. Scheduling preferences remain available to the shared service/agent, and dates can be edited in roadmap task details.

Validation used `corepack pnpm build`, `corepack pnpm typecheck`, `corepack pnpm lint`, `corepack pnpm test` (43 passed), and `corepack pnpm test:e2e` (10 passed). Run standalone typecheck after build, since Next regenerates its route types during build. Browser checks use isolated temporary data and cover the simplified Today surface, durable daily planning/priorities, task/goal continuity, and responsive layouts. No provider or packaging checks were rerun.


## Document development — 2026-11-11

`pnpm test` includes synthetic PDF/DOCX/text parsing, upload origin/session validation, persistent embeddings with injected deterministic test vectors, source/version isolation, interrupted/stale indexing, retry and deletion during a conversation. `tests/browser/workflows.spec.ts` exercises onboarding upload entry, real selected-file uploads, category filtering/correction, source review, legacy redirects, responsive document lists, rejection/cancel and drag/drop. Real local model inference is checked separately with synthetic text; routine service tests do not download a model or contact inference providers.

Dependencies added: Transformers.js, PDF.js and fflate. `pnpm build` copies the parser/embedding worker to `dist` alongside existing bundles. The fixed embedding model downloads on first use into the selected app-data `models` directory. Indexing can fail/retry independently while ordinary app flows remain usable; no embedding API key, remote vector database or cloud provisioning is required. Restart the local service after backend changes. Desktop packaging/platform validation remains separate.


## Single goal pathway and automatic Today — 2026-11-11

Store open applies additive `006_goal_roadmap.sql`, which prevents new sibling roadmaps while preserving existing alternate plans. Restart the local service to pick up this planner contract. Saving a goal creates its draft pathway atomically; old `roadmap.create` callers reuse it. Today includes undated unfinished active-goal tasks automatically; a future date defers work, and clearing the date makes it available again. There is no daily task picker.

Validation: production build, typecheck, lint and 53 service tests passed. Eleven production-browser workflows passed before the final tab-padding/rail refinement; the four affected workflows, including the added empty-state-to-goal creation check, passed on the final build. Production visual inspection of both pages passed with zero failures at desktop/tablet/phone widths. Provider and desktop/package checks were not rerun.


Today/Documents controls follow-up (2026-11-11): no migration or backend contract changed. The UI removes manual resource discovery and limits Documents collection rows to user-provided sources. Task surfaces open details; List/Kanban/Eisenhower expose only their relevant completion/status/priority controls. The browser workflow also checks priority preservation across a List detail save and the two resulting history events. Production build/typecheck/lint passed; eleven full-suite workflows passed and the corrected Today history assertion passed its focused production rerun. Visual inspectors passed both pages at three widths. No additional provider, service or packaging checks were run.

See [desktop downloads](../website/README.md) for archive filenames, checksums, and the separate static site.
