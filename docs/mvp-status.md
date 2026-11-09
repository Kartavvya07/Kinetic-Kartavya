# Local MVP status — 2026-11-07

This is the fresh app in the repository root. It is an MVP of the two core workflows, not completion of every roadmap release gate. `implementation/` remains a separate, unchanged reference checkout.

The later 2026-11-09 requirements in [features.md](features.md) and [product-expansion-proposal.md](product-expansion-proposal.md) add seven ordered primary tabs, personalized internet-resource retrieval, multiple-source skill synthesis, dynamic/adaptive Quiz and Interview, and goal progress on Today. They defer visual redesign and exclude curriculum browsing, an assessment hub, resume building, themes and project progress tracking. That planning update changes documentation only; it does not implement these features or extend the test results below.

## Working now

- Nine functional areas: Setup, Today, Projects, module workspace, assessments/feedback, skills/history, Jobs/gaps, Interviews, Agents/settings.
- Single local workspace per data directory. SQLite holds settings, selected snapshots, plans, notes, issued checks, immutable submitted attempts, JDs, requirement/preparation versions, interviews, runs and MCP grants.
- Explicit folder and relative-file selection; realpath/symlink containment, secret/generated-file exclusions, file/output/request/storage bounds. No project mutation, watching or learner-code execution.
- Manual selection from six reviewed topics (HTTP, CSRF, TypeScript narrowing, retries, idempotency and transactions), prerequisite checks, proposed/rejected/adopted/superseded plans and exact resource sections.
- Reading and notes are separate from ability. Reviewed multiple-choice checks have exact grading; explanations are saved with review criteria and remain ungradable. Repeated issued questions become practice, including across plan changes. Assistance is self-declared, never claimed as observed independence.
- Issued question/version/type validation, immutable submissions, idempotency, hidden answer keys, stale context/plan rejection, persisted feedback and learning history. Source freshness is checked deliberately on view/action, without a watcher.
- JD lines become proposed requirements with exact spans. Users review inclusion, priority and topic mappings. Coverage distinguishes unknown, unmapped, failed, conflicting and limited successful task evidence; nothing becomes a universal job-match score.
- Explicit preparation adoption; retained requirement/preparation versions; text technical/project/behavioural interviews and separate evidence-review questions for unmapped requirements. Saved answers receive rubric review prompts, not invented model grades or accomplishments.
- Codex and Claude invocation candidates for topic proposals and contextual explanations. Jobs are persisted before spawn; output/schema/IDs/prerequisites are validated; tasks have cancellation, deadlines and one active process slot. A crash marks an in-flight task interrupted; queued tasks resume on startup. Invalid/stale output cannot adopt plans.
- Seven local stdio MCP tools backed by the same services. A grant selects one module, allowed actions and expiry. Reports are idempotent and pending-only; acknowledgement cannot create grades. Reads omit private source bodies and hidden keys. Revocation is checked on every operation.
- Consistent SQLite backup (including stored source copies), offline restore with schema/integrity/FK checks, source-deletion reconciliation, and revocation of all restored grants. Removing a project erases Kynetic's copies/dependent records and keeps the original folder. Content-free deletion tombstones remain.
- Loopback binding, exact Host/Origin checks, private launcher bootstrap, HttpOnly/SameSite session cookie, same-origin JSON mutations, and no private data without local authorization.
- Electron Linux x64 package with its own Node runtime, isolated/sandboxed renderer and app-owned service lifecycle. No separately installed Node is needed to run this package. This is a directory bundle, not a signed installer.

## Checks actually run

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`.
- `pnpm test:e2e`: real production browser learning → feedback/history → JD review/coverage → preparation → interview; process restart retains history. Desktop and 390px screenshots inspected.
- SQLite/service regressions cover answer eligibility, missing grading data, wrong/empty answers, plan ownership/revisions/prerequisites, source changes, history retention, failed JD evidence, workspace isolation, MCP revocation/idempotency, deletion, backup/restore and durable run recovery.
- HTTP tests reject unauthenticated requests, foreign Host/Origin and mutation requests without origin authorization.
- Subprocess tests cover direct argv/stdin, output bounds, missing executables, deadlines and cancellation. No CI test calls a model provider.
- A real MCP SDK client initializes over stdio, reads its module, submits pending evidence, and loses access after revocation. This does **not** certify all installed external agent clients.
- `pnpm agent:smoke`: Codex 0.167.0 returned validated synthetic JSON. `pnpm agent:smoke --provider claude`: failed/unavailable; no Claude task compatibility claim.
- `pnpm package` and packaged launch: Electron 45.2.3, bundled Node 24.22.2, Linux x64. UI title loads, `require` is undefined in the renderer, SQLite persists, and runtime metadata is removed on shutdown. Wayland colour-management diagnostics were non-fatal.

See [development.md](development.md) for commands, [decisions.md](decisions.md) for defaults adopted, and [source-plan.md](source-plan.md) for the bounded reuse ledger.

## Remaining work, in recommended order

1. **Useful first personal module.** Select your own project/files in the UI; refine topic relevance/questions against that module. No private project was imported during this build. The catalog is intentionally small and topic selection is still manual/reviewed.
2. **Agent coverage.** Diagnose Claude's actual task/auth/provider failure without reading credentials. Implement bounded OpenCode invocation for installed v2.2.5 and determine whether this Antigravity installation has a supported headless/ACP client (its current desktop launcher is not one). Test real cancellation, approvals, provider failures and reconnects for each advertised version. Add versioned capability profiles, user-selected executable paths and better redacted errors.
3. **Richer AI workflows.** Agent-backed module discovery, broader/custom topics, exact grounded resource recommendations, reviewed question proposals, structured JD extraction, conceptual evaluation, interview feedback and focused follow-up suggestions. Today’s agent tasks only propose catalog topics or explain selected context. Calibrate any conceptual grader before enabling stronger labels.
4. **External client integration.** Connect and smoke-test MCP from the installed Codex/Claude/OpenCode/Antigravity clients. Current grant configuration is manual. Career MCP deliberately returns no private JD data because grants have module scope only; add explicit job grants before exposing JDs. Context reports accept text, not arbitrary filesystem references. Reviewing reports currently acknowledges them; conversion into reviewed observations is a later workflow.
5. **Learning depth.** Custom topic graphs, resource replacement/dismissal, reminders, review/correction of qualitative feedback and practical-change review. There is no automatic resource cache/reachability recheck. Refresh retains old source snapshots for history; to erase stored private content, remove the project. Individual-file erasure is not yet a separate workflow.
6. **Career depth.** Preparation tasks are a transparent per-requirement checklist; days are saved but not automatically scheduled or optimized. Add user progress, richer priority/depth, version comparison/re-adoption, and distinct rubric results after reviewed evaluation. Interview answers are currently immutable once submitted.
7. **Release hardening.** User-friendly portable export/import, backup/restore UI and encryption choice, stronger multi-process maintenance/locking, disk/cache retention, pagination for larger workspaces, durable leases/retries and approval streaming. Current history/views cap recent records and are suited to a small personal workspace. Stop the app **and MCP clients** before CLI restore. Existing external backups and data already sent to agent providers are outside project-removal erasure.
8. **Installed distribution.** Signed installers, upgrade/migration tests, package size/startup optimization, platform integration and other OSes. The Linux directory package is a tested feasibility build; no cross-platform or updater claims. Browser workflow checks do not replace a future full packaged workflow suite.
9. **Product validation.** Self-use across real milestones, question/feedback quality, retention and transfer checks, and measured learning overhead/outcomes. No learning-speed or hiring-suitability claim is established.

Cloud accounts/sync, deployment, billing, voice, automatic watching, arbitrary code execution and a standalone product CLI remain deferred. The later UI reference request is implemented as recorded below.

## Subsequent UI/project revision

The user's eleven supplied interface references are now implemented as the dark visual direction across all primary screens. UI polish for these references is no longer deferred; cloud scope is unchanged. See [DESIGN.md](../DESIGN.md).

New working project features: native desktop/browser folder selection, open local folder, create a new folder/project, persisted cancellable HTTPS clone, search/list/grid, metadata editing, module add/edit/archive/restore, selected file review and activity tabs. Existing folders are refused and original source is retained on Kynetic record removal. The clone engine is checked against a real synthetic Git repository with hostile filter/template-hook fixtures; no hook/filter executes. Interview drafts and current question now persist locally.

The remaining-work list above predates this revision: module metadata editing/unarchive are now implemented. Broader/custom topics, calibrated qualitative grading, richer scheduling, agent coverage, cross-client MCP compatibility, export/import/restore UI and full release distribution remain open. HTTPS clones require native Git authentication to work without an interactive terminal prompt; SSH/local/helper URL cloning remains available through native Git outside Kynetic followed by Open local folder.

## Final UI/project verification — 2026-11-09

`pnpm typecheck`, `pnpm lint`, all 21 service tests, `pnpm build` and all four production-browser E2Es pass. The browser suite now verifies that editing or failing to navigate to a folder clears the selectable directory, and that a delayed older response cannot replace the current canonical root. New error/current-folder captures verify these states. The independent review marked this specific finding resolved; its review covered current captures and sampled source, not a pixel certification against the expired original image files.

The local Linux package is rebuilt with the final UI and public font assets. No real user project, private Git authentication, provider credentials or learner code was used in these checks. See development.md for the desktop picker test's stubbed OS selection boundary and the remaining release gates above.

## First-run onboarding — 2026-11-09

Fresh workspaces automatically enter a two-step setup (workspace name, then coding agent or skip) before the main navigation is available. Back preserves entered values during the flow; only a successful final save marks setup complete. Existing preferences bypass setup, including after restart. The workspace menu now contains Settings only; completed workspaces visiting `/setup` return to Projects. Local data location is displayed in the workspace step; changing it still requires setting `KYNETIC_DATA_DIR` before launch. No cloud accounts were added.

Validation for this change: `pnpm typecheck`, `pnpm lint`, all 21 service tests, `pnpm build`, and all four production-browser E2Es passed. Browser coverage includes first-run/deep-link routing, procedural fields, Back retention, failed-save retry, agent skip, completed-setup redirect, reload/restart persistence, menu removal, and 768px/390px overflow checks. Desktop and phone onboarding captures were visually inspected. The packaged desktop picker smoke script now completes first-run setup, but the desktop package was not rebuilt or retested for this change.
