# Fresh local app delivery roadmap

2026-11-14 implementation checkpoint: [release-validation.md](release-validation.md) records reproducible-baseline work and extensible reviewed module topics. The next product dependencies are claim extraction/review and module discovery; complete production/commercial exit gates remain open. Earlier documentation-only restrictions describe their planning session and are superseded by the current explicit build request.

Latest delivery plan (2026-11-13): [production-readiness-plan.md](production-readiness-plan.md) provides the current audit and ordered exit gates for source ingestion, automatic modules, broader assessed understanding, recommendations and live voice/video interviews with coding/whiteboarding. It supersedes conflicting deferrals below. The earlier phases/results remain implementation history, not completion of the expanded target.

The [commercial-launch plan](commercial-launch-plan.md) is a required parallel launch track: paid local distribution, managed accounts, revocable individual/test/institution licenses, seats, billing and the download/pricing/legal site. Its delivery order and launch checklist govern commercial release readiness. Use [implementation-prompt.md](implementation-prompt.md) in a new session to implement both plans; this planning session makes no code/provisioning/release claim.

The earlier explicit build request activated the baseline phases below. A fresh local MVP exists; [mvp-status.md](mvp-status.md) records actual checks. The latest 2026-11-09 feature specification expands the target; baseline phases do not imply the new features are implemented.

Current state: phase 0 complete; phase 1 has a runnable/persisted browser app and tested Linux desktop feasibility package; phase 2 has the reviewed-catalog learning slice; phase 3 has Codex/Claude candidate invocation and tested SDK MCP, with agent/client compatibility work remaining; phase 4 has manual reviewed JD/preparation/text practice; phase 5 has initial security/deletion/backup checks but is not release-complete.

Work in complete functional slices with simple accessible views. Reuse selected parts of implementation/ after review. Do not migrate or fix that prototype as the main project.

## Latest feature-first delivery target — 2026-11-09

Primary navigation is Agent, Today, Projects, Roadmaps, Jobs, Skills, Quiz, Interview, in that order. Projects is primary; keep Profile sources and Documents in Library. The 2026-11-10 request authorizes the UI overhaul; do not create a new theme system, curriculum browser, template recommendation flow, assessment hub, resume builder or project progress tracker.

1. **Goal/roadmap/task continuity:** multiple goals with one personalized roadmap each, versioned edits, scheduling choices, pause/resume, retained history and Today with tasks plus goal completion. Publish a declared progress basis; an unplanned goal is not automatically zero ability.
2. **Skill-centered sources and agent actions:** combine multiple resumes, selected local projects and verified connector inputs with provenance/conflicts; preserve unverified/unscored claims. Add durable configured-agent conversations and validated app-wide actions, retaining native permissions and narrower external MCP grants. No required position/title.
3. **Precise internet learning resources:** discover permitted sources, safe bounded fetch/parse, section-located chunk/index/retrieval, per-outcome matching and validated citations. Evaluate relevant prerequisites and teaching usefulness, unavailable sources, private-scope isolation and deletion; choose retrieval tools without assuming a hosted service.
4. **Dynamic adaptive Quiz and Interview:** skill/project/JD context selection, validated generated questions/rubrics, immutable issuance, scoped adaptive transitions, basic overall/subtopic scores, optional separate advanced results and grounded feedback/tasks. Test generation failure, invalid keys, stale context, retries/restarts, scope containment and grading calibration. Reviewed fixtures remain evaluation/fallback inputs rather than the only possible sessions.
5. **Career comparison and recommendations:** compare projects against reviewed JD/goal criteria with artifact observations distinct from demonstrated skill; use all eligible sources for skill/goal-based recommendations. Public job search now covers selected employer boards from the supplied tool. Retain pasted-JD preparation and expand discovery when additional sources are in scope.

Validate complete connected workflows, rather than counting populated pages as feature completion. Exact migration, evaluation and packaged-runtime gates still apply. This specification update itself makes no new runtime/test-pass claim.

## Phase 0 — Local product baseline

Current deliverable: root instructions/README and rewritten docs covering module learning, interviews, local runtime, agent adapters, MCP, trust, selective reuse, and build instructions.

Exit: a new session can understand the target and begin without prior conversation or the original PDF.

## Phase 1 — Fresh foundation and runtime spike

Choose/pin compatible tools, create the fresh app, validate local database/migrations, minimal desktop startup and package feasibility, local-service/renderer boundaries, and a durable run contract. Add Setup and Agents/settings behavior with honest detection/status.

Probe one installed agent with bounded synthetic input, or expose its actual unavailability while testing the adapter contract. Record packaging/runtime/database choices in decisions.md.

Exit: runnable fresh local app; persisted synthetic workspace across restart; useful missing-agent state; verified minimal packaged launch/cleanup on the current platform or a documented concrete packaging issue being resolved. Real scripts and initial checks exist. No cloud account is needed.

## Phase 2 — One complete module-learning loop

Add Today, Projects, Module workspace, Quizzes/feedback, and Skills/history with selected local context, reviewed topic plan, exact resource selections, questions/rubrics, answers and bounded feedback.

Begin with a small reviewed catalog and synthetic example module, then use the creator's chosen module under explicit context grants. Keep reading and artifact progress separate from demonstrated understanding.

Exit: add module → inspect source snapshot → review/adopt topics → open relevant resource sections → take quiz → review criteria → see history → repeat after restart. Wrong/empty/type-mismatched answers cannot pass; duplicate submissions are safe; missing evidence stays unknown; source changes/removal invalidate dependent results.

## Phase 3 — Installed-agent coverage and local MCP

Implement/verify provider adapters for Codex, Claude Code, OpenCode, and Antigravity through their supported interfaces. Add task streaming where available, permission handling, cancellation, bounded retries, durable recovery and stale-output rejection.

Expose bounded local MCP context/resource/evidence tools, with explicit grants and shared services. Start with deliberate module capture; no background surveillance is required.

Exit: supported installations pass synthetic discovery/task/result/cancellation/error cases; tested external clients can retrieve relevant module context and submit pending evidence without self-verifying or changing plans. Absent/unsupported tools are clearly labeled; do not mark their compatibility passed. Complete missing compatibility tests before claiming all four supported.

## Phase 4 — JD comparison and interviews

Add Jobs/gaps and Interview practice. Support reviewed JD requirements with source spans, criterion-based evidence coverage, versioned preparation plans, text technical/project/behavioural sessions, feedback and focused follow-up learning.

Exit: a user's module learning can inform a saved JD comparison and a grounded mock interview. A failed assessment never marks a requirement passed. Unknowns, non-skill requirements and ambiguous mappings are explicit. No invented achievements or generic fabricated default requirements.

## Phase 5 — Local release hardening

Complete export/backup/restore/deletion, safe migrations, process and job recovery, renderer/local-service access, resource status, scoped caches, provider-data disclosure, accessibility, packaged startup and diagnostics.

Measure useful self-use across project milestones, later application of concepts, and workflow overhead. Validate grading and generated content against reviewed cases. Record exact platform/agent versions and real limitations.

Exit: packaged app installs/runs/restarts on the tested platform; the two main workflows pass meaningful checks; owned processes stop cleanly; no host execution of learner code; private sources stay within grants and are removed/inactivated correctly; all advertised adapters have evidence.

## Later, separate scope

Optional automatic project watching, standalone product CLI, cloud sync/accounts, additional domains, teams, billing and public sharing require separate scope. Voice/video interviews with coding/whiteboarding joined the planned target on 2026-11-13; see the production-readiness plan for implementation and release gates. The 2026-11-10 request supersedes visual-redesign deferral; theme switching remains deferred; current connector, retrieval and adaptive-question requirements above are not deferred merely because the earlier baseline was narrower. The 2026-11-11 single-pathway decision supersedes older multiple-roadmaps-per-goal proposals.

## Dependency principles

Selected-context permissions precede indexing and agent calls. Rubrics and answer eligibility precede assessment claims. Reviewed requirements precede gap plans. Durable runs precede long background work. Shared services precede MCP writes. Packaged feasibility is checked early, not discovered after every page is built.

Technical unknowns have default paths in decisions.md. Resolve them with focused spikes, record the choice, and continue; do not treat ordinary reversible implementation choices as a request to pause the project.

## Implementation handoff — 2026-11-10

The expansion now has connected goal/task/Today, multi-source claim review, configured conversation actions, live public resource discovery/retrieval, skill-only dynamic/adaptive assessments and career-comparison flows. See the leading section of mvp-status.md for actual behavior and limits; older phase descriptions above are historical.

Remaining gates are quality/integration work, not permission to replace working features with static pages: expert evaluation of broad question semantics and calibrated conceptual scoring; verified OpenCode conversations and broader Antigravity integration; direct source-account sync where supported; broader job-discovery coverage; richer criterion-level reviewed artifact matching; full upgrade/retention/cross-platform release hardening. Text/manual source/resource paths and explicit unavailable states remain functional meanwhile. No cloud services or remote publishing were introduced.


Antigravity follow-up (2026-11-10): `agy` 1.5.4 now passes the real bounded conversation/action smoke and is available in Agent. External MCP/ACP, legacy module tasks, adaptive generation and remote in-flight cancellation remain separate verification gates; OpenCode is still discovery-only.
