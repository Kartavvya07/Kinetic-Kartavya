# Decisions, defaults, and open choices

Baseline replaced: 2026-11-07. This register reflects the latest local-app direction. It deliberately distinguishes user requirements from implementation recommendations.

## Confirmed requirements

| ID | Decision | Basis |
| --- | --- | --- |
| C01 | Kynetic helps project builders who are still learning, including people building with AI | User's selected audience |
| C02 | Aim to accelerate learning; the creator uses their own AI-assisted projects as the first validation path | User instruction; effectiveness must be measured |
| C03 | For each app module, identify needed topics/prerequisites, select relevant resources, and test understanding with quizzes | User instruction |
| C04 | Support JD skill comparison and interview preparation, connected to learning history | User instruction |
| C05 | Deliver a local app integrating installed Codex, Claude Code, OpenCode, and Antigravity through supported interfaces | User instruction |
| C06 | Build the app from the ground up; selectively reuse components/code from implementation/ rather than building on that prototype | Explicit correction from the user |
| C07 | Defer UI polish; focus first on functional pages, integrations and correct behavior | User instruction |
| C08 | The baseline rewrite was documentation-only; the subsequent explicit build request authorized the local MVP | User instructions in sequence; see adopted implementation choices below |
| C09 | Retain the established Next.js/React/TypeScript interface direction unless a later explicit decision changes it | Earlier stack instruction, compatible with the local direction |
| C10 | Keep evidence traceable and distinguish claims, artifact observations, estimated understanding and assessed demonstrations; unknown is not zero | Preserved product invariant |
| C11 | Keep underlying capabilities/goals extensible beyond software; initial validation can focus on software modules | Preserved domain-neutral vision with a focused initial audience |

## Superseded initial-delivery assumptions

The earlier hosted web/SaaS-first plan, required cloud accounts/Better Auth, Neon PostgreSQL, Vercel hosting, email delivery, and web-before-agent integration sequence do not govern the initial local build. They are not automatic setup tasks. A future cloud/account/sync product would require a fresh decision; preserve supported auth libraries rather than inventing passwords if that later scope is chosen.

The reference prototype's FastAPI/custom-JWT/SQLite architecture is not adopted. The former choice between keeping its backend or porting the whole application is superseded by C06: build fresh and reuse bounded parts.

## Proposed defaults

These are sufficient working defaults for a new implementation session. Validate them and record adoption/change; do not present them as already tested or as user-mandated dependencies.

| ID | Proposal | Rationale / reconsideration trigger |
| --- | --- | --- |
| P01 | Single-user local workspace, local database/files by default | Fits personal learning; multi-user/cloud collaboration is separate scope |
| P02 | Node.js services shared across pages, jobs, adapters and MCP | Keeps TypeScript business rules in one place |
| P03 | SQLite with reviewed migrations; Drizzle if the chosen driver/runtime fits | Local persistence; validate packaging, concurrency and migrations |
| P04 | Installed desktop shell around the local Next.js app; Electron is the first candidate | One local stack; validate packaged runtime and subprocess/SQLite behavior before committing |
| P05 | One application/source tree and pnpm with a single root lockfile | Avoid inheriting the prototype's mixed package graph |
| P06 | Installed agents as the default AI execution route | Fits existing tools/auth; direct provider APIs are optional later |
| P07 | Native per-agent adapters for invocation; local stdio MCP for external agent access | Different directions need explicit contracts rather than one assumed universal control protocol |
| P08 | Baseline MVP: small reviewed catalog and qualitative feedback; superseded as the expanded target by internet retrieval, dynamic/adaptive questions and scoped skill scores below | Retain current implementation history and grading quality; do not treat its fixture catalog as the full product |
| P09 | Explicit module capture/refresh, app-owned durable jobs, no always-on watcher initially | Lower noise and clear access/process lifecycle |
| P10 | Baseline nine-page inventory superseded by seven confirmed primary tabs and supporting views below; nine shared service boundaries remain extensible | UI navigation is not a count of deployed services; latest requirements govern |
| P11 | Text interviews before voice; contextual guidance rather than a generic chat-only product | Tests the core learning/preparation connection with less infrastructure |

## Open choices and gates

| ID | Resolve | Before / default path |
| --- | --- | --- |
| O01 | Desktop shell, packaged Node/Next runtime, SQLite driver/ORM and exact versions | Foundation spike; start with P02-P04 and validate on the current machine |
| O02 | Initial supported OS and installer/update format | Packaged release; current development machine first, no untested cross-platform claims |
| O03 | Actual installed agent versions, authentication/capabilities and protocol choices | Each adapter implementation; inspect safe local help and current official docs |
| O04 | Local IPC/listener authorization, MCP grants and connection-secret storage | Exposing private local services or MCP |
| O05 | First real project module, topic catalog and exact resource/question selection | Self-use learning loop; use synthetic fixtures until private context is selected |
| O06 | Conceptual-grading calibration, verification eligibility, assistance categories and retry policy | Strong assessed-understanding labels; qualitative/provisional feedback is available earlier |
| O07 | Context/file/parser/job/process size and time limits, cache lifetime and restart policy | Enabling each real processing path; choose bounded explicit limits |
| O08 | Backup format, restore/deletion reconciliation and optional encryption | Normal personal-data use and packaged release |
| O09 | Numeric quality thresholds and learning-speed/retention evaluation baseline | Outcome claims/release; record actual self-use evidence, then test with other learners |

Pricing, subscription structure, cloud sync, hosted services, public profiles, teams and automatic code execution have no committed initial scope.

## Recording implementation decisions

For a material choice, record date, status, context, alternatives, chosen behavior, validation evidence, consequences and affected documents. Update the applicable proposal/open item rather than leaving conflicting rules. Create a separate ADR only when the decision needs more space.

A later request to implement authorizes normal local build work; it does not require another confirmation for every default. Missing sign-in, unavailable tooling, paid services, destructive operations, or a genuine scope change may still require specific user input.

## Adopted for the first MVP — 2026-11-07

The later explicit request to build supersedes C08's documentation-only scope for this session. It authorizes local implementation and checks, not cloud provisioning, publication or remote pushes. Planned requirements remain distinct from the smaller implemented MVP in [mvp-status.md](mvp-status.md).

| ID | Chosen behavior | Evidence and consequence |
| --- | --- | --- |
| I01 | P01/P02/P03/P05: one fresh Next 16.4.5 / React 19.2.6 / strict TypeScript source tree, pnpm 10.33.0, SQLite through built-in `node:sqlite`, reviewed SQL migration; no ORM | Creation/read/write, transactions/FKs, restart and backup/restore pass with Node 25.8.2. Built-in driver also works in Electron's Node 24.22.2, avoiding a native-addon rebuild. Development minimum Node 22.16. Runtime files live outside Git. |
| I02 | P04/O01/O02: Electron 45.2.3 feasibility package for current Linux x64 machine; utility process owns normal Next production custom server | Real packaged launch/SQLite/renderer/shutdown smoke passed. Package includes Node; no standalone Next output assumption. pnpm hoisted production dependencies preserve Node resolution after packaging; frozen root lockfile prevents dependency drift. Directory bundle only; signed installers and other OSes remain open. |
| I03 | O04: loopback plus private OS-owner launch bootstrap, ephemeral HttpOnly/SameSite cookie, Host/Origin/mutation checks; stdio MCP with module/action/expiry grants | HTTP denial and real SDK stdio revocation tests pass. `runtime.json` is private app data, never logged. OS account ownership remains the fundamental local trust boundary; this does not defend against a malicious owner reading SQLite. No passwords/provider-token storage introduced. |
| I04 | P08/O06: small exact-choice catalog and saved ungradable explanations/interviews | No keyword/length grading or universal score. Successful choices are limited task evidence; requirements remain partial rather than fully satisfied by one quiz. Repeated issued questions are practice. Conceptual calibration/human grading remain open. |
| I05 | P09/O07: explicit captures; 20 files, 100 KB/file, 500 KB/capture, 100 MB aggregate stored context; one active agent task, 90s deadline, 256 KB process output; 128 KB HTTP input, 64 KB MCP output | Boundaries tested with synthetic input. Runs persist queued/running/terminal status; restart fails interrupted tasks and resumes queued work. Durable leases, retries and streaming approvals remain release work. Lists/history are bounded for small personal workspaces; scalable pagination is not implemented. |
| I06 | P07/O03: Codex 0.167.x and Claude 2.1.x candidate CLI adapters; OpenCode v2.2.5 discovery-only; Antigravity launcher is not headless support | Codex 0.167.0 real synthetic JSON task passed. Claude 2.1.269 real task failed/unavailable, so task compatibility is unverified. Native tool/config restrictions, direct argv/stdin and isolated scratch cwd are used; no bypass flags. Codex uses restricted standard native defaults with user config ignored (including custom provider profiles/MCP); Claude uses restricted/tool-free execution. Custom provider/profile preservation needs explicit future support and is not silently promised. |
| I07 | F07/F08/P11: transparent line-based JD proposals with spans, human topic review, versioned preparation adoption and ungraded text practice | Production browser test joins module evidence to a reviewed JD and saved interview, then checks persistence across restart. Rich extraction, scheduling and criterion evaluation remain future iterations. |
| I08 | O08: SQLite backup contains associated source snapshots; offline validated restore; deletion tombstones prevent resurrection from older backups | Backup/restore and deletion regressions pass. Restore revokes all grants/cancels unfinished work. Stop app and MCP clients before restore; maintenance coordination, encryption and portable export/import UI remain open. Source removal never claims erasure of external backups/providers. |

Official implementation references checked: [Next custom server](https://nextjs.org/docs/pages/guides/custom-server), [Node SQLite](https://nodejs.org/api/sqlite.html), [Electron utility process](https://www.electronjs.org/docs/latest/api/utility-process), [Codex non-interactive execution](https://learn.chatgpt.com/docs/non-interactive-mode), [Claude programmatic execution](https://code.claude.com/docs/en/headless), [OpenCode CLI](https://opencode.ai/docs/cli/), and [MCP server development](https://modelcontextprotocol.io/docs/develop/build-server). Installed help, runtime checks and tests take precedence over generic compatibility assumptions.

## UI and project workflow revision — 2026-11-07

The user's later request explicitly authorizes implementing the supplied eleven UI references and their project features. It supersedes C07's earlier UI deferral for these screens and authorizes creating a new chosen project folder or cloning into a new chosen destination. It does not authorize editing existing project code, running learner code, pushing repositories, cloud setup or an account system.

- Dark neutral/sage interface, outlined panels, cream actions, self-hosted Inter, consistent SVG icons, five primary destinations and settings in the workspace menu follow the supplied visual references. [DESIGN.md](../DESIGN.md) records the design. Sample people/data and sign-out are not fabricated.
- Open folder, directory browsing, project creation, HTTPS Git cloning, search/list/grid, project metadata editing, selected-file review, module editing/archive/restore and activity are implemented. Existing folders cannot be overwritten. Root/file selection stays explicit; connecting a folder does not ingest the full repository.
- Clone jobs persist before spawn, are cancellable, and use direct Git arguments, deadlines/output limits, a 250 MB/25,000-entry monitored limit and owned-directory cleanup. Shallow single-branch cloning avoids submodule recursion. Hooks/fsmonitor are disabled; checkout ignores global/system filter definitions. Git's native noninteractive authentication is used during HTTPS fetching; URLs with embedded credentials/queries are rejected. SSH/helper/local-file URLs are outside this first app clone flow; use native Git externally and open the resulting local folder if needed.
- Interrupted clones are marked failed on restart and partial folders are retained for inspection. Already queued work can resume. A cancelled/failed clone never becomes a connected project; removing Kynetic records keeps original project folders.
- A narrow main-process folder-selection bridge is used for desktop browsing. Browser mode provides explicit bounded directory metadata browsing without a generic file-read/execute API. Selected module files remain the only captured content.
- Interview question navigation now saves local drafts, including the active question and declared assistance. Final submission remains immutable and ungraded. Topic/requirement/preparation adoption and source eligibility rules are preserved.

Validation is recorded in [mvp-status.md](mvp-status.md). The mechanical design detector reported only the Inter-family warning, intentionally retained to follow the references.

## First-run setup — 2026-11-09

Confirmed user requirement: setup is procedural, appears for a newly installed app/new account with fields relevant to each step, and is absent from the user menu. The current single-user local app uses absent workspace preferences as its first-run signal; saved preferences preserve existing users’ completion. Steps are workspace naming and agent selection/skip, followed by Projects. Final successful save persists completion in SQLite; failed saves remain retryable. Unfinished setup restarts from the workspace step after reload. Settings retains preference editing. Accounts remain outside current scope; reinstalling while retaining app data preserves completion.

## Roadmaps, app agent, and profile direction — 2026-11-09

Scope of this request: analyze the feature/page changes and clarify the idea through questions. It does not request implementation of this expansion. [product-expansion-proposal.md](product-expansion-proposal.md) records the analysis, proposed pages, behavior and delivery slices; [mvp-status.md](mvp-status.md) still describes implemented behavior.

Confirmed by the user:

- Today needs a task list and the roadmaps being followed. Support multiple roadmaps, pause/resume, switching and revisions as goals change; preserve learning history under the existing invariants.
- Scheduling depends on the user's needs and can be worked out with the agent. Dividing time is one choice, not a required global scheduling rule. No mandatory one-active-roadmap constraint is adopted.
- Agent is first in the main navigation. The installed-agent-backed conversation can control app features and help plan actions when needed by the user's conversation. This is broad application control guided by user intent, not unsolicited replanning. Existing source permissions, assessment eligibility and generated-plan review still apply; review/adoption can occur conversationally without redundant confirmation.
- Setup offers optional resume, GitHub, GitLab, LeetCode and LinkedIn inputs, and the app should ingest useful information from them. Users can skip and add them later. This extends the previous setup/connector target without making imports or a placement test mandatory. Connector protocols and compatibility are not yet verified.
- User-added local project directories are a main source alongside those optional imports. No remote Git host/account is required. Reuse the existing approved-root, selected-file and snapshot workflow; source observations inform learning/assessment without independently verifying the learner.
- Jobs supports JD comparison and discovery against goals/skills; the user will provide a job-finding tool later. No replacement discovery service or automatic job applications are authorized by this planning request.
- Selected projects, resume/profile claims and goals guide relevant skill assessment and job interview preparation. Claims/artifacts remain distinct from assessed understanding, and goals determine relevance rather than supplying skill evidence.
- First personal use: deep understanding of the user's projects including advanced concepts, learning AI engineering/AI/ML toward a full-stack AI engineer role, and supporting their neurosymbolic AI research, with approximately 20 learning hours per week. No deadline, named project or fixed allocation is supplied. This requires configurable learning depth beyond introductory module topics; a separate research page is only a proposal if later workflow needs justify it.
- After importing sources, add claimed skills as unverified with no score. The profile remains incomplete until claimed skills are assessed; give skill scores only from eligible assessments. This supersedes P08/I04's qualitative-only target for the expansion, not the current implementation or the requirement for reviewed rubrics, calibration, scoped evidence and explicit unknowns. Skipping imports/assessments remains possible and leaves affected skills unverified/unscored. Resume claims, repository observations, reading completion and processing failures cannot supply a skill score.
- A plain language claim such as Python requires only a basic language assessment for its initial score. After completion, show an overall basic-language score plus subtopic scores and strengths/weaknesses. Do not require frameworks, specialist applications or advanced topics, or treat unassessed advanced topics as failures. Advanced assessments are optional later through assessment/interview mode and have separately labeled scope/results. This resolves the overall-score timing question and replaces the proposed broader-coverage gate.

Proposed, not confirmed: the exact goal/roadmap/task schema, route inventory, scheduling algorithms, setup step order, source refresh policy, and delivery order in the expansion proposal. Scoring scale, exact basic-language subtopics, weighting and eligibility/calibration remain open; basic-versus-advanced scope and the overall-score timing are confirmed above. P10's nine-page inventory and the earlier two-step setup remain historical baseline/current implementation descriptions, not a cap on this newly requested target. Local-only initial product scope and separate authorization for publishing/cloud services are unchanged.

The requested static comparison with `implementation/` is recorded in [reference-feature-gap-audit.md](reference-feature-gap-audit.md). At audit time, its suggestions were candidates, not adopted requirements merely because reference code exists. Subsequent user decisions below reject/defer some and confirm dynamic/adaptive questions. No reference launcher, tests, provider/OAuth calls or learner code were run for this audit, and no implementation code was copied.

## Personalized resources and confirmed navigation — 2026-11-09

The user's subsequent corrections resolve several audit suggestions and supersede conflicting earlier target descriptions. These are feature requirements, not a claim of implemented behavior:

- Primary tabs, exactly in order: **Agent, Today, Goals/Roadmaps, Jobs, Skills, Quiz (assessment), Interview**. Projects, Sources, Settings and Setup remain supporting/contextual views. No separate assessment hub, curriculum browser or ready-made roadmap recommendation flow is wanted. Exact route paths are proposed implementation details.
- Roadmaps are personal skill/topic learning plans grounded in precise internet resource sections. Chunking and RAG are the suggested implementation approach; store/model/chunk/ranking choices remain open. Retrieval relevance and citations require evaluation; no technology automatically guarantees the best resource.
- Quizzes and interviews are dynamic and adaptive, generating questions from skills, selected project context and/or JD requirements and adapting to answers. Basic language assessments remain basic; advanced scope is a separate choice. Issued versions, protected grading configuration, rubric review and assessment eligibility still apply.
- All added resumes/sources contribute eligible information to one skill-centered profile for roadmap/job recommendations and quiz/interview generation. Multiple imports are supported with deduplication, provenance, conflicts and relevant context selection; no latest-resume-only rule. Skills matter; current position/title is not a required input or proxy for capability. Explicit target goals and actual JD requirements remain useful context.
- Projects may be compared against JDs and goals. Each goal/roadmap has its own progress, and Today shows goal completion. The user explicitly withdrew their immediately preceding project-progress-tracking request. Projects remain sources/comparison context; do not add a project completion tracker. Exact goal-progress weighting/denominator policy is proposed, not settled.
- Resume building/improvement and theme switching are deferred. The current UI is unsatisfactory to the user, who describes unrelated content and an overly simple generated appearance, except for the Projects flow. Feature implementation comes first, visual redesign later; preserve that working Projects flow. No replacement visual direction or new palette is selected by this conversation.

The proposal, features, product and relevant domain docs describe the latest target. The reference audit remains historical inventory; its rejected/deferred suggestions are not implementation requirements. This conversation began as product analysis: specification changes here do not claim app implementation or new test passes. Continue the existing local implementation authorization when a build is requested; do not gate feature work on a future visual-design interview.
