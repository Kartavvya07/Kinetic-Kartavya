# Kynetic production-readiness and product plan

Implementation checkpoint (2026-11-14): local build work is now authorized by the request to execute `implementation-prompt.md`. Reproducible application checks/GitLab configuration and the extensible-topic contract slice are implemented; see [release-validation.md](release-validation.md). This removes the six-topic contract restriction without enabling new scoring policies. Remote CI, expert evaluation, complete S1–S12 behavior and commercial release qualification remain unfinished. The original audit below is historical evidence about its dated checkout.

Date: 2026-11-13. Scope: the fresh application in the repository root. `implementation/` remains historical reference.

Kynetic should help a builder answer four questions: **What have I worked with? What can I explain and apply? What should I learn next? Which roles should I prepare for?** The product should turn selected personal sources into a reviewable picture of skills and project modules, assess understanding, and connect the results to learning and realistic interview practice.

The foundations exist, but the complete product described here is not production ready. The largest gaps are automatic module discovery, broad claim extraction, account synchronization, evaluated assessments beyond the narrow existing policies, actionable job recommendations, and a live interview room with voice/video, coding and whiteboarding. Release engineering and operational validation also remain.

This document is a plan and an implementation audit. It specifies the UI changes to make alongside each feature; it does not claim those changes have been implemented.

Latest commercial direction: launch a **paid local app** for individuals, universities and companies, using installed agents, with account-controlled licenses and revocable tester grants. The [commercial-launch plan](commercial-launch-plan.md) is part of this production plan and adds accounts, institutional seats, payment/licensing infrastructure, downloads, a simple landing page and legal/operational gates. Use the separate [implementation prompt](implementation-prompt.md) to begin coding in a new session. Current work is documentation only; seller/domain/contact/pricing fillers must be replaced before launch.

## 1. Scope, decisions and release boundaries

### Confirmed by the latest request

- Accept multiple sources: resumes, projects, linked accounts and other relevant documents.
- Extract skills and claims across those sources, and discover meaningful modules inside projects.
- Test understanding of the modules' topics and prerequisites.
- Recommend subsequent learning and jobs using the resulting evidence.
- Support live interviews with an agent through voice/video and a coding/whiteboarding interface.
- Simplify every feature's UI around the information needed to act. Remove dashboard clutter and implementation details from ordinary learning flows.
- Deliver the plan as Markdown.
- Sell individual and institution-purchased licenses; grant testers distinct revocable licenses for the same app, without a public free tier or license bypass.
- Keep learning content/execution local initially, with a small central account/payment/license service and a download/pricing/legal site. Defer a hosted learning SaaS until a separately funded phase.
- Use filler commercial details only in clearly marked drafts, and maintain a mandatory pre-launch replacement/review checklist.

Voice/video and interview workspaces are now part of the target product. Commercial accounts, paid licenses, institutional seats and minimal online licensing/payment infrastructure also supersede their former blanket deferral. This does not make them implemented. The latest instruction limits this session to documentation; provisioning, code, public sales and payments are not current-session actions.

### Proposed delivery defaults

- Continue the existing single-user local app, Next.js/React/TypeScript interface, shared Node services and SQLite storage. Extend working flows rather than rebuild them.
- Preserve the eight destinations: **Agent, Today, Projects, Goals, Jobs, Skills, Quiz, Interview**. Keep Documents and Settings as supporting destinations; place account connections in Settings and contextual source actions. Do not introduce an admin dashboard, a separate assessment hub or another profile page.
- Sources remain optional: a user can start with one project, one skill or one goal. “All sources” means combining everything the user deliberately adds, with task-relevant retrieval; it does not mean reading every file or sending every document on each request.
- Implement reliable text/learning workflows first, then live voice with optional camera, then richer video and isolated coding execution. These are engineering milestones; the full requested paid product is complete only after the applicable product and commercial release gates pass. Tester distributions use the same licensed app.
- For initial video, propose a voice interviewer plus optional user camera and visual understanding of deliberately shared coding/board content. A preview-only camera must be described as preview-only. Whether an animated interviewer/avatar is required remains open; it is not a prerequisite for useful interviewing.
- Begin with an explicitly supported set of languages, frameworks and interview types. Expand after evaluation. “All topics” is an extensible coverage target, not a promise that arbitrary imported topics can already be reliably graded.

### Product invariants

1. A resume assertion is a **claim**; a file is **artifact context**; an eligible assessment is a **demonstration**. Preserve these distinctions.
2. Missing evidence is **not assessed**, never zero ability. Scores describe a declared assessment scope; no universal mastery, job-match or hiring-probability percentage.
3. Generated modules, topic maps and roadmap revisions remain proposals until reviewed. Batch acceptance is useful; silent adoption is not.
4. Keep completed work, versions and history when plans change. On source deletion, erase dependent private content and invalidate derived evidence; preserve unrelated work and content-free history where appropriate.
5. Read approved roots/files, bound processing, and treat documents, repositories, job descriptions and model output as untrusted input.
6. Never execute learner code in the application service, renderer, agent host or a local shell. Coding execution requires its own tested isolation boundary.

## 2. What is actually implemented

Status meanings: **Working** = functional implementation supported by source and relevant tests, within stated limits; **Partial** = useful flow exists but cannot fulfill the requested feature end to end; **Missing** = no corresponding fresh-app workflow found; **Unverified** = historical or provisional integration, not certified by this review. Working does not imply production approval.

| Capability | Current status | What works / what still needs work | Evidence |
| --- | --- | --- | --- |
| Local persistence and first run | Working | Local database, skippable agent setup and optional document upload; no cloud account required. Distribution/upgrade readiness remains separate. | A, H |
| Resume/document uploads | Working, bounded | PDF, DOCX, TXT and Markdown, one file at a time; category correction, search and retry. Current bounds include 5 MB/file and 100 documents. Scanned/encrypted PDFs and older binary Word formats are unsupported. | A |
| Multi-file import | Missing | Add a bounded batch queue with per-file results, cancel/retry and duplicate handling. Do not simply remove existing quotas. | A |
| Private document search | Working, bounded | Versioned text, exact-span chunks and local MiniLM embeddings; included passages feed app AI work. First model download requires internet. Tests inject vectors; prior docs separately report real inference checks. | A |
| Multiple resumes/source synthesis | Working foundation | Source versions, reviewed claim spans, overlap/conflict display and inclusion controls exist; no latest-resume-only rule. Semantic normalization and comprehensive extraction remain incomplete. | B |
| Automatic skill/claim extraction | Partial, narrow | Suggestions use literal matches from 16 fixed names. User-reviewed arbitrary claims are supported. No broad semantic resume/project claim extractor is established. | B |
| Skill taxonomy and aliases | Partial | Basic lowercase/whitespace normalization exists; robust alias resolution, skill relationships and stable extensible module topics are needed. | B, C |
| Linked GitHub/GitLab/LinkedIn/LeetCode accounts | Missing | Source kinds and manual text/export imports exist. A pasted account label or URL is not a live connection; no direct synchronization is implemented. | B, F |
| Local project sources | Working | Open folder, create project, safe HTTPS clone, bounded file browsing, selected snapshots, refresh and removal. No implicit full-repository ingestion. | C |
| Manual module management | Working | Add/edit/archive/restore, select files and retain snapshot/history. User currently supplies module boundaries. | C |
| Automatic module discovery | Missing | No implemented project-wide discovery/proposal workflow. Existing agent tasks are topics/guidance for an already-created module. | C |
| Module topics/prerequisites | Partial, narrow | Reviewed module plans and prerequisite validation work, but topic contracts/gateway restrict suggestions to six catalog topics. This cannot cover arbitrary projects. | C |
| Goal roadmaps and Today | Working foundation | One pathway per new goal, reviewed revisions, task identity/history, pause/resume, prerequisites, dates and automatic Today tasks. Legacy alternative plans are retained. Recommendation quality still needs evaluation. | D |
| Personal next-learning recommendations | Partial | Existing planning/actions/resources can produce useful plans. Systematic evidence-based prioritization, topic coverage, retention checks and recommendation evaluation need work. | C, D, E |
| Public learning resources | Working foundation | Codex-backed discovery, independent bounded HTTPS fetch, exact sections and review exist. Retrieval quality, refresh/replacement and provider availability need production evaluation. Public lookup uses lexical retrieval; private documents have embeddings. | E |
| Quiz/session integrity | Working foundation | Issued immutable questions, typed answers, private grading data, assistance declarations, idempotency, stale-output rejection and resumable state. | G |
| General adaptive questions | Partial | Configured-agent conceptual questions and answer-conditioned follow-ups exist. Schema validity does not establish question correctness, coverage or difficulty. | G |
| Assessment scoring across skills | Partial, narrow | Six-topic exact-choice module catalog plus a generated eight-item basic Python policy. General conceptual answers explicitly abstain from scoring. No reliable universal skill grader. | C, G |
| Skills/history view | Working foundation | Claims, module context, scoped results and history are retained separately. Better unified criterion summaries, freshness and correction UX are needed. | B, G |
| Pasted JD review/preparation | Working foundation | Requirement proposals with original spans, reviewed mappings, evidence links and a preparation roadmap. Initial extraction and preparation are relatively mechanical; richer semantic criteria and prioritization remain. | F |
| Project-to-job/goal comparison | Partial | Returns module/file/topic context and eligible attempts. It does not establish criterion-level artifact satisfaction; each criterion currently receives broadly available module context. | F |
| Job preferences | Working foundation | Location/work arrangement/constraints persist. Discovery, deduplication, freshness and preference-based recommendation ranking are missing. | F |
| Job discovery and candidate recommendations | Missing | Service explicitly reports discovery unavailable until the supplied job tool is configured. Pasted-JD preparation works; there is no live job recommendation feed. | F |
| Text interviews | Partial | Skill/module/JD scopes, adaptive questions, drafts, retry/cancel and stored answers exist. Broad evaluated feedback and structured interview formats need completion. | F, G |
| Live voice/video interviewing | Missing | No live media transport, device checks, speech pipeline, interruption, captions, recording lifecycle or video interview room found. | F, G, I |
| Interview coding editor/runner | Missing | No interview editor/workspace or isolated runner. Current no-host-execution boundary must remain. | F, G |
| Interview whiteboard | Missing | No board model, interaction tools, snapshots or diagram-to-feedback flow. | F, G |
| Agent conversation/actions | Working foundation | Persistent chats, selected context, per-turn agent/model choices, cancellation/retry and validated action receipts. Live provider readiness differs by installation/task. | I |
| Four-agent interoperability | Partial / unverified | Codex and Antigravity have dated successful smoke records; Claude has a recorded failure; OpenCode remains discovery-only. This review did not recheck installed providers. Agent conversations, quiz generation, resource search and external MCP are separate capability claims. | I |
| External MCP | Working, limited | Scoped stdio SDK tests, grants/revocation and pending evidence submission. Installed-client certification and richer explicitly scoped career access remain. | H, I |
| Backup, restore and deletion | Working foundation | Consistent backups, integrity checks, deletion-intent restrictions and source invalidation exist. Cross-process maintenance coordination, broader upgrades and new media/connector retention need work. | H |
| Desktop distribution | Partial | Linux x64 directory packaging and historical startup/isolation/picker smokes exist. Signed installers, updater/recovery and other platforms are not established. | H |
| Minimal UI | Partial | Today and Documents already incorporate substantial simplification. Other screens expose raw claim offsets, repeated evidence/policy copy, large setup forms and secondary cards that should move to contextual details. | J |
| Production delivery automation | Missing in inspected tracked config | No tracked GitHub Actions/GitLab CI definition found. Add clean-checkout checks, reproducible release packaging and an explicit support matrix. Both `bun.lock` and `pnpm-lock.yaml` are tracked despite the documented pnpm direction. | H |
| Customer accounts, paid/test licensing and revocation | Missing | Add managed identity, online launch checks, signed short-lived authority, shared-service/MCP enforcement, audited founder controls and recovery. No implementation was retained from this planning task. | H; commercial plan |
| University/company purchases and seat administration | Missing | Named seats, purchaser/admin/learner roles, concurrency-safe caps, assignment/reassignment and term/order lifecycle, without centralizing learner content. | Commercial plan |
| Pricing, payments, landing/download/legal site | Missing | Separate sales/account site, server-verified payment lifecycle, verified artifacts, draft policies and launch-configuration blocks. Filler prices/details are not live offers. | Commercial plan |

### Evidence map

These links identify the source inspected; tests substantiate particular boundaries, not every possible input or production environment.

- **A — Documents:** [documents service](../src/modules/documents.ts), [document worker](../src/server/document-worker.mjs), [uploads/library UI](../src/components/document-views.tsx), [document tests](../tests/documents.test.ts).
- **B — Sources/skills:** [source extraction and synthesis](../src/modules/sources.ts), [skill inventory composition](../src/modules/service.ts), [Skills UI](../src/components/practice-agent-views.tsx), [source synthesis tests](../tests/expansion.test.ts).
- **C — Projects/modules/topics:** [project operations](../src/server/projects.ts), [learning service](../src/modules/service.ts), [six-topic contracts](../src/modules/contracts.ts), [agent topic prompt](../src/agents/gateway.ts), [catalog](../resources/catalog.ts), [project tests](../tests/projects.test.ts), [learning tests](../tests/learning.test.ts).
- **D — Goals/Today:** [planner](../src/modules/planner.ts), [daily projection](../src/modules/daily-planning.ts), [task views](../src/components/tracking-views.tsx), [daily-planning tests](../tests/daily-planning.test.ts), [expansion tests](../tests/expansion.test.ts).
- **E — Resources:** [resource service](../src/modules/resources.ts), [public fetch boundary](../src/server/public-resources.ts), [resource smoke](../scripts/resource-smoke.ts).
- **F — Career:** [comparison service](../src/modules/comparison.ts), [JD/preparation operations](../src/modules/service.ts), [career UI](../src/components/career-views.tsx).
- **G — Assessments:** [adaptive engine](../src/modules/adaptive.ts), [Python policy](../resources/assessment-policy.ts), [practice UI](../src/components/practice-agent-views.tsx), [learning tests](../tests/learning.test.ts), [expansion tests](../tests/expansion.test.ts).
- **H — Runtime/release:** [runtime](../src/server/runtime.ts), [restore](../src/server/restore.ts), [desktop](../desktop/main.cjs), [packager](../scripts/package.ts), [operations tests](../tests/operations.test.ts), [runtime tests](../tests/runtime.test.ts), [package scripts](../package.json).
- **I — Agents/MCP:** [configured adapters](../src/agents/configured.ts), [conversations](../src/agents/conversations.ts), [MCP](../src/mcp/main.ts), [model/agent tests](../tests/conversation-models.test.ts), [dated integration results](mvp-status.md).
- **J — UI:** [source review](../src/components/source-resource-views.tsx), [career views](../src/components/career-views.tsx), [practice views](../src/components/practice-agent-views.tsx), [current design](../DESIGN.md), [browser workflows](../tests/browser/workflows.spec.ts).

### Verification actually run for this plan

On 2026-11-13, against this checkout:

- `node_modules/.bin/tsx --test tests/*.test.ts`: **53 passed, 0 failed**. Includes service/database, document parsing/index lifecycle, source isolation, assessment eligibility, process, HTTP and MCP boundaries.
- `node_modules/.bin/tsc --noEmit`: **passed**.
- `node_modules/.bin/eslint src tests scripts desktop`: **passed**.
- Git status/diff and the fresh application's source, tests and documentation were inspected. The pre-existing `next-env.d.ts` change was preserved.

No production build, browser suite, rendered visual review, packaged app, real account connector, paid inference, live agent or media session was run for this documentation task. Historical results in `mvp-status.md` remain dated evidence, not fresh passes. UI findings here are based on source inspection and existing design/test contracts.

## 3. The intended end-to-end experience

1. **Add context.** Drop a resume, choose a local project or connect a supported account. Skip anything unnecessary. Explain access only when it matters.
2. **Review what was found.** Show proposed modules and skill claims with short source excerpts. Let the user accept a sensible group, correct ambiguities and exclude private material.
3. **Choose the outcome.** Understand this project, improve a skill, or prepare for a role. Offer the smallest relevant understanding check; do not impose an enormous placement exam.
4. **Find the next gap.** Ask contextual questions about actual design choices, prerequisites and changed scenarios. Distinguish untested topics from demonstrated gaps.
5. **Learn and apply.** Suggest one useful next task with a precise resource and a check. Adopting a plan populates Today automatically.
6. **Explore roles.** Explain which reviewed job requirements have evidence, which need practice and which require facts the app cannot establish.
7. **Practise the interview.** Start a text or live session; use code or a board when the question needs it. Get concise feedback connected to specific answers/artifacts.
8. **Continue.** Offer one next practice action or a small proposed roadmap update. Preserve the session and allow later review.

The repeat loop is **project module → focused check → useful feedback → next task**. Source management supports that loop; it should not become the product's main chore.

## 4. Required implementation backlog

Priority: **P0** blocks any dependable release; **P1** completes the requested core learning/career product; **P2** completes the requested live interview experience. These are delivery groups, not optionality labels. An earlier learning release may ship before P2, but must not advertise the full interview product.

### S1 — Source ingestion and account connections · P1

- Add a batch uploader with per-file progress/results, duplicate fingerprints, independent retries and resumable import records. Keep parsing in bounded workers and retain supported manual imports.
- Build a connector lifecycle: connect, select repositories/data, import, inspect changes, refresh, reconnect, disconnect and remove imported copies. Persist cursors and last successful sync; handle pagination, rate limits, expired access and revoked repositories.
- Read only selected repositories and approved data. Account ownership or a commit does not establish sole authorship or understanding. Capture the user's contribution and assistance as separate declarations when relevant.
- Use provider-supported authorization with minimum scopes, validated callbacks/state and appropriate PKCE where supported. A distributed desktop app must not embed a confidential app secret/private key. Store necessary connection secrets in OS credential storage; keep them out of SQLite backups, logs and renderer state.
- Keep source refresh reviewable: display new/changed claims and module proposals without silently rewriting accepted interpretations.

| Source | Planned implementation | Constraint / fallback |
| --- | --- | --- |
| Resumes, notes, certificates | Existing formats plus batch import, better extraction and source deduplication | OCR is an optional later addition; show readable-file guidance now. A certificate is a sourced credential claim, not automatic skill verification. |
| Local projects | Keep folder picker and bounded snapshots; add discovery over explicitly approved files/subtrees | Do not make ZIP upload a release dependency. If added later, validate traversal, symlinks and archive expansion separately. |
| GitHub | Read selected repositories and useful user-authorized contribution metadata; choose the supported desktop authorization/app arrangement in a spike | GitHub Apps support granular permissions; use the smallest read access. A hosted credential component, if needed, is a separate deployment decision. [GitHub permissions](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/choosing-permissions-for-a-github-app). |
| GitLab | Read selected projects through a verified API/auth flow, with explicitly supported host variants | Prefer endpoint-appropriate read scopes; handle instance differences and throttling. [GitLab authentication](https://docs.gitlab.com/api/rest/authentication/), [OAuth scopes](https://docs.gitlab.com/integration/oauth_provider/). |
| LinkedIn | Support user-provided export/documents; add direct structured import only after relevant access is verified | Standard OIDC provides a lite profile, not a comprehensive resume/skills import. Do not label a sign-in button “Sync experience.” [LinkedIn OIDC scope](https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/sign-in-with-linkedin-v2). |
| LeetCode | Keep user-provided supported exports/manual records; investigate a documented authorized integration | Direct sync is unverified in this review. Do not promise scraping or unofficial endpoints as a production connection. A solved-count import is activity context. |

**Acceptance:** ingest multiple resumes and a selected repository, deduplicate reimports, interrupt/restart synchronization, revoke access and delete a source. No duplicated evidence, secret disclosure, unselected-file reads or stale publication. Unsupported accounts offer a clear import path.

### S2 — Broad claim extraction and a shared skill model · P1

- Replace the fixed-name matcher as the primary extractor with bounded structured extraction of skills, achievements, contribution claims, experience and credential assertions. Keep exact source spans and extraction versions.
- Distinguish “used React,” “learning React,” “worked on a team using React” and a claim about proficiency. Do not invent proficiency, tenure or ownership from wording alone.
- Introduce stable extensible skill/topic IDs, aliases and relationships: language, framework, concept, domain and prerequisites. Preserve raw wording; make ambiguous merges reviewable.
- Combine sources without multiplying evidence. Track shared origins, quoted/copied material, disagreement, missing provenance and user corrections.
- Keep facts such as work authorization or availability as explicit user-provided constraints, separate from assessed skills.

**Acceptance:** a reviewed corpus contains synonyms, negation, aspirational skills, conflicting resumes, copied claims, unfamiliar skills and multilingual wording within advertised support. Every displayed claim has a valid source/version/span; no import awards assessed status.

### S3 — Automatic project/module discovery · P1

- Add a discovery operation/job and proposal schema. Begin with a bounded file inventory, manifests and static parsing/import relationships within the approved scope. Never install dependencies, run build scripts or execute project code to discover modules.
- Propose feature/domain modules such as authentication, search and background jobs. Folder boundaries are clues, not necessarily modules. Handle shared libraries and modules spanning frontend/backend files.
- For each proposal, retain name, purpose, selected file references, boundaries, dependencies, rationale, uncertain areas and source version. Validate every file reference against the allowed root.
- Let users accept, rename, merge, split, omit or manually add a module. Do not require one-by-one approval of obviously related files.
- Refresh incrementally using content identity; mark changed modules, preserve stable module IDs/history and invalidate only affected interpretations. Deleted or moved files need explicit reconciliation.

**Acceptance:** synthetic single-service, monorepo, frontend/backend, non-Git and unfamiliar-stack fixtures produce reviewable proposals. Partial/oversized projects show analyzed scope and exclusions; no claim of exhaustive discovery outside that scope.

### S4 — Topics, prerequisites and coverage · P1

- Replace six-topic enum coupling with versioned topic records across module planning, assessments, jobs, history and MCP contracts. Migrate existing IDs and keep historical sessions readable.
- Generate topic maps from accepted module purpose, approved files, claims and known foundations; explain each topic's connection to the module.
- Identify prerequisite relationships, shared topics and target depth. Validate cycles and distinguish necessary foundations from optional depth.
- Create a coverage record per relevant criterion: needs check, some evidence, demonstrated in assessed scope, or needs refresh. Explain sampling; do not imply every topic was tested because one quiz ended.

**Acceptance:** unrelated modules in different supported stacks receive different plans; shared concepts reuse IDs; prerequisites are valid; unfamiliar topics can be proposed without forcing them into the six-topic catalog.

### S5 — Assessments that support useful decisions · P0/P1

- Preserve existing immutable issuance, typed answer validation, private keys, idempotency, assistance and freshness checks. Add reviewed policies for the advertised topics and depths.
- Add contextual explanations, debugging/output interpretation, tradeoff reasoning and project-change scenarios. Multiple choice remains useful where its criteria fit.
- Create an assessment blueprint: target criteria, available evidence, difficulty, effort limit and stopping rule. Sample uncertainty and relevant prerequisites; prevent repeats, off-topic escalation and endless sessions.
- Evaluate generated question answerability, correctness, source faithfulness, difficulty and rubric suitability before enabling assessment claims for that policy. Generation and grading need independent checks; merely asking a second model to agree is insufficient.
- Implement criterion-level conceptual feedback with answer quotations/locators, partial outcomes and an abstention path. Scoring/stronger labels require evaluated policy eligibility. Unsupported topics remain explicitly ungraded practice.
- Preserve raw attempts and append corrections/regrades; support “This feedback is wrong” with reason and review status. Do not overwrite the original result or silently substitute the best retry.
- Evaluate transfer with changed scenarios and later checks. Observed assistance and user declarations must retain their basis; this local tool does not certify proctored independence.

**Acceptance:** held-out reviewed answers include correct, partial, contradictory, irrelevant, keyword-stuffed, ambiguous and assisted responses. Failures never create ability scores. A changed question mix cannot silently change score meaning. Cross-surface eligibility is identical for Quiz, Interview and Jobs.

### S6 — Personal next-learning recommendations · P1

- Rank next tasks by chosen goal/JD relevance, prerequisite gaps, uncertain or stale demonstrations, available time and learner preferences. Distinguish learning a demonstrated gap from checking an unknown.
- Produce a short ordered sequence: outcome, task, exact resource section, estimated effort range and completion/check condition. Unknown effort stays unknown.
- Reuse existing resources and eligible evidence before asking the learner to repeat work. Avoid a full generic curriculum when a module-specific task is enough.
- Detect inaccessible/outdated sources and offer replacements. Explain why the resource fits; relevance search alone does not establish teaching quality.
- Suggest revisions after assessments, changed sources or goals; show additions/removals and require adoption. Preserve existing completed tasks and history.
- Make each result actionable through Today or a contextual “Practise this” action. Keep automatic Today inclusion; do not restore a daily task picker.

**Acceptance:** two learners with different assessed needs receive different next tasks for the same module; sparse profiles still get a useful starting point; plan changes preserve completed work and cannot award skill for reading.

### S7 — Job discovery, evidence alignment and preparation · P1

- Define the supplied job-tool contract first: provider ID, URL, company/title, full JD, location/work arrangement, freshness and access constraints. Until supplied, keep pasted-JD comparison and label discovery unavailable.
- Add bounded import/search, cursors, deduplication, expired-listing handling, refresh and saved/dismissed roles. Never replace missing tool output with fabricated jobs.
- Improve JD extraction into reviewable requirements with source spans, required/preferred status and explicit non-skill constraints. Avoid treating every line as one sufficient assessment criterion.
- Map requirements to applicable criteria, recent eligible demonstrations and actual project observations. Separate “repository contains this” from “you demonstrated this.” Avoid attaching all module files as if they individually prove each requirement.
- Rank roles using transparent preferences and evidence alignment. Suggested language: “Worth exploring,” “Focused stretch” and “More evidence needed,” each with specific reasons and missing facts. These are preparation recommendations, not hiring predictions.
- Let the user explore a role despite gaps. Prioritize high-impact preparation and start an interview against the same reviewed requirements.

**Acceptance:** failed attempts never satisfy a requirement; unknown tenure/credentials remain explicit; expired jobs are identified; preference filters work; recommendations cite actual requirements and evidence. Lack of evidence alone is not grounds to declare a person unqualified.

### S8 — Structured interview engine and report · P1

- Add clear formats: project deep dive, technical concepts, coding, system design and behavioral practice. A JD is optional.
- Plan timed rounds around selected criteria; support difficulty/depth, duration, practice/coaching conditions, pause/end and adaptive follow-ups.
- Ground project questions in selected snapshots and behavioral examples in user-provided facts. Do not invent achievements or require the user to claim sole authorship.
- Use the same issued-question/evidence policy for typed, spoken, code and board responses. Keep communication feedback separate from technical correctness.
- Produce a compact report: strengths supported by moments in the session, the most useful improvements and one next action. Detailed transcript, rubric, citations and artifact history are available on demand.
- Convert appropriate gaps into proposed tasks, not automatic plan changes. Record which interview feedback is provisional versus eligible assessed evidence.

**Acceptance:** sessions resume safely, question changes retain versions, rounds stay in scope, feedback links to real answer moments, and coaching/hints cannot produce independent demonstration labels.

### S9 — Live voice and video · P2

- Add a media/provider capability spike separate from installed text-agent adapters. Their current CLI request/response contracts do not establish streaming audio/video support. Keep the selected interview engine/provider visible; no silent fallback.
- Validate microphone/speaker selection, optional camera, OS/Electron permissions, user gestures, device changes, echo handling and denied-permission recovery.
- Choose a measured speech path: streaming transcription → interview controller → speech output, or a native realtime provider if it meets contracts. Compare accuracy, turn latency, interruption, privacy and cost before choosing. Do not assume an existing coding-agent subscription covers media.
- Support speech activity detection, push-to-talk, “I'm done,” barge-in, cancellation of stale speech, final/partial transcripts and editable transcript corrections. Silence and transcription failure are not wrong answers.
- Keep typed answers and readable captions available. Handle accents, background noise and supported languages explicitly; do not grade pronunciation or speaking speed as technical competence.
- Recover from disconnect, sleep/wake, device loss and provider failure. Preserve accepted transcript segments and drafts; ask before submitting a reconstructed answer after interruption.
- If video is sent for visual context, disclose the exact shared surface. Prefer the selected board/code snapshots over continuous camera frames when that is sufficient. Optional self-view and optional avatar are distinct features.
- Make raw recording opt-in with clear retention, export and deletion. Separate transmitting live media from storing a recording. Do not score facial expression, apparent emotion, attractiveness or inferred personality as interview ability.

**Acceptance:** complete a live session on real supported hardware; interrupt the interviewer; recover from a denied mic and mid-answer disconnect; finish by text when necessary. Captions and keyboard controls remain usable. No recording continues after End or camera/mic permission revocation.

### S10 — Coding interview workspace · P2

- Add an editor with supported language selection, prompt, draft autosave, accessible navigation, undo/reset and a bounded file model. Hide solution/completion assistance according to the declared session mode.
- Let the interviewer inspect deliberately shared code snapshots and ask about reasoning. Record submitted code revision and execution IDs with each answer; avoid sending every keystroke to a model by default.
- First deliver code writing/explanation with Run visibly unavailable. Add execution only after a separate isolated-runner gate passes; editor-only is not completion of executable coding interviews.
- Define a narrow runner contract with allowed languages/runtime versions, input files, test cases, time/memory/process/output/disk limits, cancellation and structured results.
- Evaluate an isolated local VM or separately authorized remote runner. No host mounts, app database, provider credentials, package installation or default network access. A worker thread, iframe, timeout or generic container label alone does not establish the required boundary.
- Use deterministic tests for execution outcomes, plus reviewed reasoning/complexity criteria. Passing tests does not independently verify understanding. Distinguish runner failure from code failure.

**Acceptance:** attempts to access host files/secrets/network or exhaust resources fail within the tested boundary; cancellation destroys the owned execution environment; crash recovery cannot relabel another code revision's result. A normal algorithm task runs correctly and is explained in the same session.

### S11 — Whiteboarding and system-design workspace · P2

- Add shapes, connectors, text, select/move, erase, undo/redo, zoom/pan and keyboard alternatives. Start with a focused diagram tool rather than an unrestricted design application.
- Persist structured board state, explicit snapshots and relevant events. Associate submissions with question/session/criterion versions; handle large boards and bounded image attachments.
- Share user-submitted structured diagrams or snapshots with the interviewer; ground follow-ups in actual nodes, connections and assumptions. Let the learner correct visual misinterpretations.
- Evaluate architecture reasoning, tradeoffs and explanation under reviewed criteria, not visual prettiness or drawing speed. Provide a text outline alternative.

**Acceptance:** draw a system, reconnect/reload without losing it, submit a version, answer a diagram-specific follow-up and inspect the exact snapshot referenced by feedback.

### S12 — Shared state, privacy and operational reliability · P0

- Add durable records for connector state/imports, extraction proposals, discovery proposals, extensible topics, assessment policies, interview rounds/events, artifacts and media references. Keep these inside existing service boundaries.
- Use expected revisions, deduplication keys and source/grant revalidation at execution and publication. Never hold a database transaction across a model/media call.
- Add storage/retention budgets for sessions, transcripts, boards and recordings; paginate history instead of loading it all into the shared UI state.
- Extend deletion dependency tracking to connector copies, imported code, interview artifacts, media, queues and caches. Disconnect stops future access; deleting imported data is a distinct explicit choice.
- Add a maintenance lock/coordinator across app and MCP before restore/migrations. Backups must be consistent across SQLite and any new media files; test crash-safe restore and deletion-intent behavior.
- Use redacted structured diagnostics with correlation IDs. Operational counters belong in diagnostics; do not log private answers, resumes, code, tokens or media. Telemetry/remote error reporting needs a separate explicit opt-in.

**Acceptance:** kill/restart during import, discovery, grading, interview save and restore. No corrupted state, duplicate publication, stale evidence, leaked private content or orphaned owned process. Unrelated work survives deletion and plan revision.

## 5. UI plan: only the information needed to act

Keep the existing dark visual system and established controls. The redesign here concerns hierarchy, flow and progressive disclosure. Avoid adding new visual frameworks or a wall of status cards.

### Rules for every surface

- One clear primary action per state. Secondary actions stay contextual; do not repeat the same CTA in a page header, empty state and side rail.
- Default information must help the user choose, act, continue, or understand an outcome. Everything else belongs in detail/history/settings.
- Keep material facts visible at the decision: what is shared, whether something is assessed or provisional, whether recording is active, and what failed. Simplification must not hide these facts.
- Prefer a compact row/list to a card for every metric. Use a card when it contains an actionable unit such as a goal; never for database/version/run counters.
- Replace technical status copy with user actions: “Review 3 changes,” “Reconnect GitHub,” “Could not read this PDF — choose a text-based file.” Retain exact diagnostics behind Details.
- Show progress for long work inline with cancel/retry. A processing error is not a learner result. Preserve drafts and the last valid result.
- Empty states have one sentence and the relevant action. Loading, partial, offline, stale and failure states must have a working next step.
- Full keyboard flow, visible focus, labelled icon controls, reduced motion and accessible dialogs are required. Preserve focus after save/error and announce meaningful state changes without narrating every event.

### Screen-by-screen implementation

| Surface | Show by default | Primary action | Move to detail, replace or remove |
| --- | --- | --- | --- |
| First run | Add a project/document or start with a goal; choose an agent when AI is first needed | Add first source / create goal | Storage introduction can be brief; no required resume, position, workspace naming or giant configuration form. |
| Source entry | A shared “Add source” dialog with Document, Project and Supported account choices | Continue selected import | Reuse existing Documents/Projects destinations; do not add another Sources dashboard or mandatory all-source checklist. |
| Documents | Filename, type, actionable processing/review state, search when useful | Add document | Embedding/model details, byte counts, hash, chunks and successful-index telemetry belong in detail/diagnostics. Keep unsupported-file errors next to the file. |
| Connections | Account/provider, selected data scope, connection state and necessary refresh/reconnect action | Connect / reconnect | Endpoint/scopes/sync cursor and run logs in connection details. No fake “connected” state based on a URL. |
| Claim review | Skill/claim, highlighted source excerpt, Accept/Edit/Exclude; batch accept sensible suggestions | Save review | Replace Start/End character inputs with text selection/highlighting. Preserve exact offsets internally; show ambiguous duplicates only when resolution matters. |
| Projects collection | Project name, purpose if helpful, meaningful changed/review state | Add project | Keep existing search/list/grid choices. Counts, root paths and timestamps are secondary metadata; no separate project-completion metric. |
| Project detail | Module list with purpose, pending discoveries/changes and a contextual next action | Review found modules / add module | File tree, snapshot hashes and activity belong in Files/History. Do not put import pipeline diagnostics beside modules. |
| Module detail | Purpose, relevant topics, current understanding gaps and next useful check/task | Check understanding / continue task | Source files and “Why these topics?” in details. Replace simultaneous planning/assessment/resource panels with a focused next-action area and topical list. |
| Skills | Searchable skill rows: name, concise evidence state, next relevant check | Assess selected skill | Replace a card per skill containing every session with a list and skill detail. Counts of claims/duplicates, full provenance and rubric history are drill-down content. |
| Quiz setup | Focus, depth and practice/assessment conditions; contextual defaults from the launch point | Start quiz | Select skills by searchable chips rather than comma-separated text. Optional project/JD context in one disclosure; saved sessions in History plus a compact Resume link. |
| Quiz session | One question, answer interaction, scope/progress and help appropriate to mode | Submit answer / next | Hide session IDs, run states and rubrics' hidden keys. Show retry when generation fails, not an empty result page. |
| Quiz feedback | Criterion outcome, short explanation and one next learning/check action | Practise next gap / return to module | Put item-by-item detail, full rubric, scoring policy and history behind Review answers. Keep “ungraded practice” visible when applicable. |
| Goals | One entry per goal: outcome, status, required-work progress and next task | Open goal / create goal | No independent roadmap naming, competing totals or curriculum recommendations. Keep old alternative pathways in the existing disclosure. |
| Roadmap detail | Ordered tasks with outcomes and exact learning links; current next step | Continue task / review proposed revision | Revisions, old task events and dependency details are secondary views. Show adoption changes when a decision is needed. |
| Today | Automatic next tasks and compact goal progress | Continue / complete task | Preserve the current simplified List/Kanban/Eisenhower controls. Do not restore task pickers, readiness charts, activity cards, storage summaries or scheduling banners. |
| Jobs collection | Saved/discovered roles with title/company/location and one useful alignment/gap sentence | Open role / add JD | Filters behind a compact control; preferences edited once. A disconnected provider yields a concise empty state, not a permanent warning panel over unrelated work. |
| Job detail | Brief evidence-based fit explanation, priority gaps, Prepare and Practise interview | Prepare for role | Full requirements, source JD, project evidence and unknown non-skill facts remain available in detail. Remove duplicate JD-quote and preparation cards repeating the same content. |
| Interview setup | Focus/format, duration, text/voice, optional camera; prefilled job/module | Start interview | Advanced provider/device choices in settings or preflight. Keep coaching condition and media-sharing/recording choices clear before start. |
| Live interview | Current prompt, relevant workspace, captions, mic/camera, time and End | Answer / submit workspace | Collapse global navigation; avoid sidebars full of grades, history, model tokens or connection internals. Surface connection trouble only when action is needed. |
| Interview report | Evidence-backed strengths, up to three priority improvements, one next action | Practise improvement / propose learning tasks | Timeline replay, transcript, code/board versions and rubric details are secondary. No overall employability gauge. |
| Agent | Conversation/composer, selected context and agent/model choices | Send / approve concrete proposal | Keep starters and searchable history. Tool receipts, context details and errors expand inline; do not permanently occupy a second inspector column. |
| Settings | Agents, Connections, Data/privacy, Accessibility and expandable Diagnostics | Relevant save/connect/backup | UUIDs, grants, process/version metadata and logs stay in their dedicated detail views; never add them to Today or learning reports. |

### Focused layout examples

Module:

```text
Background jobs                                      [Check understanding]
Retries and reliable processing in this project

Next: Explain how this worker avoids duplicate side effects.

Topics
Retries          Some evidence       Practise
Idempotency      Needs check          Check
Concurrency      Needs check          Check

Source files ▸     Why these topics? ▸     History ▸
```

Interview:

```text
Project deep dive               12:40                  [End interview]

How would this design handle a worker crash after committing a payment?

[ Code | Whiteboard ]                  Interviewer / optional camera
Focused editor or board                Captions and typed-answer fallback

[Mic] [Camera] [I'm done / Submit]      Connection warning only if needed
```

These are proposed structures, not screenshot claims. On small screens, use one active work surface at a time with accessible tabs; desktop retains resizable panes. Full coding/design interviews should declare their supported desktop experience rather than silently degrade on a phone.

### UI implementation and review gates

1. Update `DESIGN.md` and any surface contracts when implementing these changes; retain the user's prior Today/Documents/Agent simplifications and route continuity.
2. First simplify existing source review, Skills, Quiz setup and Jobs; do not redesign the already-working project picker unnecessarily.
3. Add new discovery, connection and interview surfaces as their services become real. No inert controls or placeholder-success states.
4. Review rendered screens at desktop/tablet/phone sizes with synthetic sparse, typical and extreme data. Include long module/skill names, many jobs, conflicting claims and unavailable providers.
5. Verify keyboard-only onboarding, claim editing, assessment, media controls and board alternatives; test screen reader announcements, focus restoration, zoom, contrast and reduced motion.
6. Keep a visual regression set for first run, import review, module, quiz, job, live session and feedback. Treat source-level UI review as insufficient for final UI approval.

## 6. Architecture changes needed

Keep a modular application, not a fleet of services. Expand existing Source, Planner, Assessment, Career, Agent, Runtime and MCP boundaries. The following are proposed records/contracts, not existing tables or endpoints:

| Area | Add/extend | Required constraint |
| --- | --- | --- |
| Sources | Connection, import run/cursor, normalized source identity, extraction proposal, contribution declaration | Secrets outside normal records; exact versions/spans; revocation and deletion dependencies. |
| Project discovery | Approved analysis scope, discovery run, module proposal, file/module relations | No execution; bounded inventory; review before changing module boundaries. |
| Topics | Stable topic/alias/prerequisite records, criterion versions, module-topic links | Migrate six-topic enum consumers; retain historical IDs/policies. |
| Assessment | Blueprint, coverage, policy eligibility, criterion feedback, correction/regrade records | Immutable issuance/answers; feedback is not automatically eligible evidence. |
| Jobs | Provider listing identity, freshness, constraints, requirement/evidence mappings and recommendation explanation | Reviewed JD versions; no universal match percentage; provider failures stay failures. |
| Interviews | Session/round/question state, ordered events, transcript segments, artifact snapshots and media manifests | Explicit mode, assistance, source versions and consent; resumable drafts and bounded retention. |
| Runner | Submitted revision, execution request/result, owned isolated-environment reference | No host resources; exact revision matching; hard resource limits and cleanup. |
| Operations | Maintenance coordination, retention jobs and content-free diagnostic records | Crash-safe migrations/restore and consistent DB/file backup. |

### Live interview control boundary

```text
Microphone / typed answer / code / board
                  ↓
         ordered session controller
                  ↓
   shared interview + assessment services
                  ↓
       media-capable provider adapter
                  ↓
speech / captions / question / proposed feedback

Code Run → separate isolated runner → version-bound execution result
```

Use one controller as the authority for turn order and session state. Proposed lifecycle: `created → preflight → active ↔ paused/reconnecting → finishing → completed`, with `failed/cancelled` terminal paths. Persist accepted transcript/artifact events with sequence IDs. Partial speech is not a submitted answer; a user interruption cancels obsolete speech and associated turn output. Grade the submitted artifact version rather than the latest editor contents.

Choose media transport during the spike. WebRTC defines realtime media/data APIs; it does not supply transcription, an interviewer or grading. Capture also requires appropriate permission/security handling. [W3C WebRTC](https://www.w3.org/TR/webrtc/), [media-device requirements](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia).

For Electron, explicitly validate media permission requests against the trusted requesting origin/frame and chosen device purpose; retain renderer isolation, IPC validation and navigation restrictions. Check the current security guidance when implementing. [Electron security](https://www.electronjs.org/docs/latest/tutorial/security).

Do not add voice, document imports, grade writes or broad career access to external MCP implicitly. New MCP capabilities require separately scoped contracts and tests. Installed-agent native authentication remains separate from account connectors and any future media-provider credentials.

## 7. Delivery sequence and exit gates

Start with a narrow vertical slice and expand the evaluated surface. Scope boundaries below permit honest releases while keeping the complete requested target visible.

| Phase | Work | Dependencies | Exit gate |
| --- | --- | --- | --- |
| 0 — Make the baseline reproducible | Clean install/build/test CI, dependency/lockfile reconciliation, supported platform matrix, migration/backup fixtures, grading evaluation harness; early media/runner/connector feasibility probes | Existing root app | A clean checkout reproduces checks and package smoke on the initial supported platform. Current defects/unsupported capabilities are documented. No paid/remote setup is assumed. |
| 1 — Sources become useful context | S1 batch ingestion and first verified connector; S2 extraction/taxonomy; simplified import/claim review | Source identity, permissions and evaluation fixtures | Add two resumes plus selected project context; review real claims; deduplicate refreshes; revoke/delete without stale context. LinkedIn/LeetCode stay explicit imports where direct access is unverified. |
| 2 — Project understanding loop | S3 module discovery, S4 extensible topic/prerequisite mapping; module UI | Approved analysis scope and stable topic IDs | Project → proposed modules → adopted topics → relevant check. Works on declared supported stacks with bounded partial-analysis behavior. |
| 3 — Trustworthy assessment and next learning | S5 eligible policies/feedback, S6 recommendations/resources, Skills/Quiz UI | Topic model and held-out assessment evaluation | Module → issued check → grounded feedback → adopted next tasks → Today; assessed/unknown/practice states remain distinct across restart and refresh. This can form the first dependable learning release. |
| 4 — Career and structured interviews | S7 supplied discovery adapter, reviewed evidence alignment; S8 interview formats/report; Jobs UI | Eligible evidence, explicit preferences and job-tool access | Real returned or user-pasted JD → reviewed requirements → explained alignment → preparation → grounded text interview → proposed next steps. No discovery claim before a real tool passes. |
| 5 — Live interview room | S9 voice/camera/captions, S10 editor, S11 board, event persistence and media privacy | Early feasibility results, shared interview controller and selected provider decision | A live session uses actual speech plus code/board, interruption, reconnect, accessible fallback and grounded feedback. Avatar remains conditional on the open product decision. |
| 6 — Isolated execution and full release qualification | S10 runner, S12 full retention/backup/recovery, installers/update path, UI/hardware/performance QA | Tested isolation boundary and all advertised feature gates | Complete requested experience passes end to end on every advertised platform/provider configuration. No host execution, unresolved release-blocking privacy issue or unsupported feature advertised as working. |

Run packaging, security and upgrade work throughout these phases. Do not defer feasibility or assessment calibration until all screens are complete. Connector and media prototypes should use synthetic inputs; provisioning services is a separately scoped action.

### First implementation batches

Each batch should leave a working flow with focused tests and updated contracts/docs:

1. **Reproducible baseline:** decide the canonical root package manager/lockfile; add CI using actual root scripts and isolated app data; capture a current production/browser/package baseline. Inspect dependency updates before changing versions.
2. **Topic foundation:** migrate `topicId` enum consumers to extensible records in contracts/service/gateway/history; retain old sessions and MCP semantics. Add migration and cross-surface compatibility checks.
3. **Claim extraction/review:** extend `sources.ts` with versioned extraction proposals; replace raw offset controls in `source-resource-views.tsx` with highlighted span editing and batch review. Keep current import fallback.
4. **Discovery vertical slice:** add bounded project inventory/proposal jobs and review UI in `project-views.tsx`; accept proposals through existing module services with expected revisions.
5. **One assessed module slice:** choose a supported stack/topic set, build reviewed policies and evaluation fixtures, connect feedback to proposed tasks and simplified Skills/Quiz views.
6. **First connector:** verify selected-repository GitHub or GitLab access with supported desktop authorization; implement refresh/revoke/delete tests before adding more account buttons.
7. **Career slice:** define the supplied job-tool adapter, improve requirement/evidence mapping in career services, then simplify Jobs around alignment and preparation.
8. **Live room slice:** implement the session event/controller contract, actual voice/captions, editor and board snapshots. Add the isolated runner only after its independent boundary tests pass.

No calendar estimate is asserted here. Provider access, grading review and cross-platform media/runner feasibility are the largest uncertainty drivers; timebox those spikes before estimating the larger batches.

## 8. Production release checklist

All items below are proposed acceptance requirements. Passing the current unit/service suite alone does not satisfy them.

### Correctness and evidence

- [ ] Both complete journeys pass: sources → modules → assessment → next learning, and JD → evidence alignment → live interview/code/board → feedback → proposed tasks.
- [ ] Empty, forged, foreign, wrong-type, duplicate, assisted and stale answers cannot bypass policy; unknown/processing failure never becomes a grade.
- [ ] Claim/module/topic/JD outputs have valid source locators and remain proposals at the required review boundaries.
- [ ] Changes preserve appropriate history; deletions cancel/erase dependent private context and block late output.
- [ ] Feedback appeals/corrections and policy upgrades retain their original attempt/policy versions.

### Evaluation quality

- [ ] Build held-out reviewed datasets for supported stacks, claim wording, modules, topic relevance, resources, job requirements, questions and grading.
- [ ] Measure unsupported-claim rate, source faithfulness, module relevance/omissions, topic coverage, rubric agreement, abstention and recommendation usefulness separately.
- [ ] Before enabling a scored policy, publish its review protocol, sample size and pass thresholds. Zero observed critical false passes on the reviewed adversarial suite is a required gate, not proof of zero error in the wild.
- [ ] Report criterion-level disagreement and false-positive/negative behavior; compare across supported language/input modes and assistance conditions. Do not claim statistical certainty from a small self-use sample.
- [ ] Provider/model/prompt/rubric changes rerun affected held-out evaluations. Unsupported topics remain useful practice without stronger claims.

### Privacy and security

- [ ] Test traversal, symlinks, excluded files, inaccessible roots, malicious documents, injected source instructions, SSRF/redirects and malformed outputs.
- [ ] Test authenticated loopback/IPC access, origins/hosts, secret redaction, grant expiry/revocation and narrower external MCP access.
- [ ] Reassess installed-agent native configuration/tool behavior for each advertised version/task; schema validation cannot compensate for an unexpectedly broad execution capability.
- [ ] Connector secrets and media-provider credentials never enter ordinary backups, renderer state or diagnostics. Recording/sharing choices and retention behavior are clear.
- [ ] Isolated coding tests cover host files, credentials, network, resource exhaustion, cancellation, escape attempts and cleanup. No Run feature before that gate.
- [ ] Review shipping dependency vulnerabilities, licenses and media/third-party data handling for the actual chosen distribution; resolve relevant release blockers before shipping.

### Durability and operations

- [ ] Clean upgrade from historical schemas with real SQLite, foreign keys, WAL/restart behavior and consistent backup/restore under maintenance coordination.
- [ ] Crash during each long operation; interrupted work becomes recoverable or explicitly failed without duplicate effects.
- [ ] Data budgets, history pagination, bounded queues and retention cover documents, snapshots, conversations, media and boards.
- [ ] Uninstall/data-removal behavior is explicit. Normal source removal leaves the learner's original project directory intact.
- [ ] Diagnostics are useful without private bodies; provide a manually reviewable redacted support export and a documented recovery procedure.

### User experience and performance

- [ ] Render and inspect all critical screens with sparse/typical/extreme data; no dead controls, misleading success, clipped essential actions or page overflow.
- [ ] Keyboard/screen reader, contrast, zoom, reduced motion, captions, typed fallback and board text alternatives pass on supported targets.
- [ ] Measure local navigation, import/indexing responsiveness, cancellation, memory/disk growth and interview turn latency on a declared minimum machine.
- [ ] Initial voice targets for the spike: p95 final-answer-to-audible-response ≤ 2 seconds and p95 interruption-to-speech-stop ≤ 300 ms under a declared test network. These are proposed product targets, not current performance claims; revise scope/implementation if measurement fails.
- [ ] Run real microphone/camera/speaker and permission tests, including device removal, denied access, sleep/wake and slow/offline recovery. Synthetic browser media tests complement real hardware tests.

### Delivery and advertised support

- [ ] CI runs typecheck, lint, service tests, production build and synthetic production-browser journeys from a clean lockfile install. No paid model calls in routine CI.
- [ ] Installed-agent, connector, media and isolated-runner contract suites are distinct; real synthetic smokes record exact versions and results for each advertised capability.
- [ ] Choose the first supported OS explicitly. Package/install/launch/update/recover/uninstall it on a clean machine without a global Node dependency.
- [ ] Use platform-appropriate installer/signature/notarization and release-integrity procedures for each advertised OS; test update authenticity, failed update and incompatible-data recovery. Do not promise arbitrary database downgrades.
- [ ] Product help accurately describes supported formats, topics, assessment limits, providers, source access, offline behavior and media retention.

## 9. Features that would make the product better

These are suggestions, not newly confirmed requirements. Prioritize features that improve retention or make feedback actionable before adding more dashboards.

| Addition | Why it helps | Suggested priority / effort | Minimal UI |
| --- | --- | --- | --- |
| Spaced review and transfer checks | Tests whether a concept can be recalled/applied later rather than merely completed once | High after S5/S6; medium | An occasional relevant Today task with a short “Why now?” disclosure. |
| “Explain my own change” practice | Turns an actual diff into questions about intent, failure modes and tradeoffs; particularly useful after AI-assisted building | High; medium | Contextual action on a selected module/change, followed by one focused question. |
| Evidence-based project story rehearsal | Helps users explain contribution, decision and outcome without invented achievements | High; medium | Interview format using user-confirmed examples and a short story outline. |
| Feedback challenge and targeted retry | Builds trust when generated feedback is wrong or uncertain | High; small/medium; correction foundation belongs in S5 | “Challenge feedback” on the relevant result; one changed-scenario retry. |
| Goal-aware retention and plan load | Keeps multiple goals from creating an unrealistic daily queue | High after task estimates improve; medium | A compact focus/time control in Goals; proposed deferrals rather than silent plan edits. |
| Interview timeline replay | Makes feedback verifiable by linking to the moment in a transcript/code/board snapshot | High after live sessions; medium | Click a feedback point to open its moment; no permanent analytics panel. |
| Focused artifact task suggestions | Suggests a small change or debugging exercise to apply an identified gap | High after runner safety; medium/large | One optional task attached to the gap; no host execution or automatic edits. |
| Resource format/access preferences | Adapts to reading/video, language, available time and cost constraints | Medium; small/medium | Preferences in Goals/Settings; matching resource shown on the task. |
| OCR for selected scanned documents | Expands ingestion beyond text-based PDFs | Medium; medium | Offer only after a scan is detected; preserve low-confidence spans for review. |
| Multi-round interview sequences | Rehearses transitions across technical, coding, design and behavioral rounds | Medium after S8–S11; medium | A preset sequence inside Interview, with round progress during the session. |
| Local-only inference option | Can reduce disclosure for sensitive project context when hardware/models permit | Conditional; large | An explicitly supported provider choice with measured capability limits. |
| Optional reminders/calendar export | Helps users return to time-bound preparation without building a calendar product | Later; small/medium | Opt-in reminder controls; no notification center required. |

Keep lower priority: lifelike avatars, gamification/streak dashboards, public skill rankings, automatic applications, resume builders, shared learning workspaces/marketplace and broad cloud sync. Institutional purchasing and seat administration are required commercial work, distinct from shared learning workspaces. An avatar may improve the desired interview feel, but should be validated after the voice conversation works.

## 10. Decisions still to resolve during implementation

1. **Video meaning:** optional camera/self-view, visual sharing to the agent, and/or a visible animated interviewer. Voice/video remains required; the first release composition is proposed above.
2. **Realtime provider:** supported audio/visual transport, privacy, subscription/API access, budget and acceptable latency. Do not assume text-agent adapters supply it.
3. **Job tool:** the user-supplied discovery interface/access is still needed. Pasted JDs remain the concrete fallback.
4. **Connector access:** supported authorization/distribution strategy, GitLab host variants, and actual LinkedIn/LeetCode permissions. Import-only is an honest supported mode.
5. **Initial evaluated coverage:** choose supported stacks, assessment criteria and languages; establish reviewer ownership and policy-enablement thresholds.
6. **Coding execution:** choose a tested isolation technology and local/remote deployment boundary before enabling Run. Remote/paid infrastructure needs separate implementation scope.
7. **Release platforms and media retention:** choose the first supported OS, distribution/update mechanism, default transcript retention and optional raw-media policy. Default proposal: retain useful session text/artifacts locally, raw recording off.
8. **Commercial offer and setup:** replace filler seller/domain/contact/prices, select license/renewal terms and institutional rules, approve actual hosting/payment accounts and finish the [mandatory pre-launch checklist](commercial-launch-plan.md#14-mandatory-pre-launch-reminder). Paid-only access and separate revocable test grants are confirmed; exact prices and providers are not.

The immediate priority is a dependable **source → module → understanding → next task** loop. Job preparation and the live interview room should consume that same evidence and service logic, so the product becomes more useful without requiring the user to interpret an admin panel.

## 11. Required commercial launch track

Implement the [commercial-launch plan](commercial-launch-plan.md) alongside phases 0–6, with its full contracts, UI briefs, acceptance matrix and checklist. It is required launch work, not an optional feature suggestion:

1. Prove account/native-login, license authority, device/seat, payment and free-host feasibility early; keep seller facts/offer drafts visibly unconfigured.
2. Enforce fresh online launch authorization and bounded running-session revocation across shared local services, asynchronous publication and MCP. Preserve local recovery/export without a licensed mutation bypass.
3. Support paid individual purchases and named university/company seat pools, with separate audited test grants, founder MFA, organization isolation and no institutional access to private learner data.
4. Implement server-verified billing events and quote/invoice support, idempotency/reconciliation, refund/expiry/revoke/restore, role/device management and transparent policy/retention.
5. Deliver the separate simple landing/account/pricing/legal/support site, real verified downloads, installable packages and current support/agent/platform claims.
6. Distribute the same licensed release candidate to testers; do not use an unlicensed development build. Complete paid-release gates and replace/approve all commercial placeholders before public sale.

The initial cloud footprint is commercial control data, not hosted learning storage/inference. Paid infrastructure, live charges and future browser-hosted SaaS require their own adopted budget/scope. No code, website or infrastructure implementation is claimed by these documents.
