# Development and build handoff

## Current repository state

The fresh root app is implemented. [mvp-status.md](mvp-status.md) is the current handoff; the later sections retain the target workflow and release checks. `implementation/` is still an unchanged reference checkout. The explicit build request authorized local scaffold, dependencies, migrations, synthetic fixtures and local checks. Cloud setup/publishing remains outside scope.

## Actual local commands

Use Node 22.16+ and pnpm 10.33.0. The build was checked with Node 25.8.2. There is one root pnpm lockfile.

| Command | Behavior |
| --- | --- |
| `pnpm install --frozen-lockfile` | Install root dependencies |
| `pnpm dev` | Run Next plus authenticated local service; development data directory |
| `pnpm open --dev` | Open that development workspace using its private launcher bootstrap |
| `pnpm build` | Build Next production output and bundle service/MCP entry points |
| `pnpm start`, then `pnpm open` | Run/open production workspace |
| `pnpm typecheck` / `pnpm lint` | Strict TypeScript / ESLint |
| `pnpm test` | Deterministic SQLite/service/process/HTTP/MCP tests |
| `pnpm test:e2e` | Production browser workflows and restart, with synthetic temporary data |
| `pnpm db:migrate` | Apply reviewed initial SQLite schema to selected data directory |
| `pnpm agent:smoke` | Explicit real Codex synthetic call (uses configured native authentication/provider access) |
| `pnpm agent:smoke --provider claude` | Explicit Claude synthetic call; currently fails/unavailable on this machine |
| `pnpm package` | Build Linux x64 Electron directory bundle from existing production build and locked production dependencies |
| `pnpm desktop:picker-smoke` | Exercise packaged folder selection IPC with a stubbed OS dialog and synthetic project; preserve renderer isolation |
| `pnpm desktop:smoke` | Launch package with temporary synthetic data; check renderer isolation, SQLite and shutdown |
| `pnpm desktop` | Launch the production build through Electron from the checkout |
| `pnpm backup:restore /absolute/path/backup.sqlite` | Restore offline; stop app and MCP clients first |

On Linux, defaults are `$XDG_DATA_HOME/kynetic/{development,default}` or `~/.local/share/kynetic/{development,default}`. `KYNETIC_DATA_DIR=/absolute/path` selects a separate workspace for **all** commands, including MCP/open/restore. Add `--dev` to restore for the default development directory. Data directories must be outside this source tree. The service chooses an available loopback port; do not paste/log its bootstrap secret or `runtime.json`. Shutdown removes runtime connection metadata.

In Settings, create a backup before maintenance. Each SQLite backup contains all stored snapshots and private history. CLI restore validates schema/integrity/foreign keys, saves the previous database, refuses backups predating a known source deletion, revokes all restored grants and cancels restored unfinished tasks. Keep external backups secure; project deletion does not erase them. Restore has no cross-process maintenance coordinator yet, so stop MCP clients as well as the app.

## Local MCP setup

Create an expiring grant in Agents/settings for one module and the actions needed. Configure your client to run from this app's directory, using the same `KYNETIC_DATA_DIR`. For example (replace the paths and grant ID with your own):

```json
{
  "mcpServers": {
    "kynetic": {
      "command": "/absolute/path/to/node",
      "args": ["/absolute/path/to/kynetic/dist/mcp.cjs", "--grant", "GRANT_UUID"],
      "cwd": "/absolute/path/to/kynetic",
      "env": {"KYNETIC_DATA_DIR": "/absolute/path/to/workspace-data"}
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
