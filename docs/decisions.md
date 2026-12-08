# Decisions, defaults, and open choices

## Implementation resumed — 2026-11-14

The user's explicit request to execute `implementation-prompt.md` activates local implementation of both plans and supersedes the preceding planning-session-only restriction. Existing documentation edits and `implementation/` remain preserved. No spending, live charges, public sales, remote pushes or deployment is implied by this checkpoint.

Adopted reversible choices: pnpm 10.33.0 is the sole root package manager; GitLab CI matches the repository remote; Linux x64 remains the first engineering packaging target, without claiming a commercial release. Extensible topic definitions stay as immutable version-1 records embedded in the existing source-owned plan JSON. This preserves legacy IDs/history/backups and erases private definitions with their owning project instead of creating an unscoped global cache. Shared IDs cannot be redefined silently. New criteria remain ungraded; reviewed catalog resources/scoring retain their separate eligibility. Topic maps are bounded at 24 topics, submitted module checks at 25 answers and the local topic inventory at 500 identities. See [release-validation.md](release-validation.md) for implemented scope, checks and remaining gates.

Baseline replaced: 2026-11-07. This register reflects the latest local-app direction. It deliberately distinguishes user requirements from implementation recommendations.

## Confirmed requirements

Agent feedback, 2026-11-11: conversation names derive from the first prompt and appear after Agent in the toolbar; clicking Agent returns to a fresh chat. Remove the toolbar Settings shortcut and show a few recent chats on the welcome view. Implementation default: three saved chats in descending creation order, matching the existing history service, with View all for older entries. No extra model call or database migration is required for naming.

| ID  | Decision                                                                                                                                        | Basis                                                                   |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| C01 | Kynetic helps project builders who are still learning, including people building with AI                                                        | User's selected audience                                                |
| C02 | Aim to accelerate learning; the creator uses their own AI-assisted projects as the first validation path                                        | User instruction; effectiveness must be measured                        |
| C03 | For each app module, identify needed topics/prerequisites, select relevant resources, and test understanding with quizzes                       | User instruction                                                        |
| C04 | Support JD skill comparison and interview preparation, connected to learning history                                                            | User instruction                                                        |
| C05 | Deliver a local app integrating installed Codex, Claude Code, OpenCode, and Antigravity through supported interfaces                            | User instruction                                                        |
| C06 | Build the app from the ground up; selectively reuse components/code from implementation/ rather than building on that prototype                 | Explicit correction from the user                                       |
| C07 | Defer UI polish; focus first on functional pages, integrations and correct behavior                                                             | User instruction                                                        |
| C08 | The baseline rewrite was documentation-only; the subsequent explicit build request authorized the local MVP                                     | User instructions in sequence; see adopted implementation choices below |
| C09 | Retain the established Next.js/React/TypeScript interface direction unless a later explicit decision changes it                                 | Earlier stack instruction, compatible with the local direction          |
| C10 | Keep evidence traceable and distinguish claims, artifact observations, estimated understanding and assessed demonstrations; unknown is not zero | Preserved product invariant                                             |
| C11 | Keep underlying capabilities/goals extensible beyond software; initial validation can focus on software modules                                 | Preserved domain-neutral vision with a focused initial audience         |

## Superseded initial-delivery assumptions

The earlier hosted web/SaaS-first plan, required cloud accounts/Better Auth, Neon PostgreSQL, Vercel hosting, email delivery, and web-before-agent integration sequence do not govern the initial local build. They are not automatic setup tasks. A future cloud/account/sync product would require a fresh decision; preserve supported auth libraries rather than inventing passwords if that later scope is chosen.

The reference prototype's FastAPI/custom-JWT/SQLite architecture is not adopted. The former choice between keeping its backend or porting the whole application is superseded by C06: build fresh and reuse bounded parts.

## Proposed defaults

These are sufficient working defaults for a new implementation session. Validate them and record adoption/change; do not present them as already tested or as user-mandated dependencies.

| ID  | Proposal                                                                                                                                                                         | Rationale / reconsideration trigger                                                                             |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| P01 | Single-user local workspace, local database/files by default                                                                                                                     | Fits personal learning; multi-user/cloud collaboration is separate scope                                        |
| P02 | Node.js services shared across pages, jobs, adapters and MCP                                                                                                                     | Keeps TypeScript business rules in one place                                                                    |
| P03 | SQLite with reviewed migrations; Drizzle if the chosen driver/runtime fits                                                                                                       | Local persistence; validate packaging, concurrency and migrations                                               |
| P04 | Installed desktop shell around the local Next.js app; Electron is the first candidate                                                                                            | One local stack; validate packaged runtime and subprocess/SQLite behavior before committing                     |
| P05 | One application/source tree and pnpm with a single root lockfile                                                                                                                 | Avoid inheriting the prototype's mixed package graph                                                            |
| P06 | Installed agents as the default AI execution route                                                                                                                               | Fits existing tools/auth; direct provider APIs are optional later                                               |
| P07 | Native per-agent adapters for invocation; local stdio MCP for external agent access                                                                                              | Different directions need explicit contracts rather than one assumed universal control protocol                 |
| P08 | Baseline MVP: small reviewed catalog and qualitative feedback; superseded as the expanded target by internet retrieval, dynamic/adaptive questions and scoped skill scores below | Retain current implementation history and grading quality; do not treat its fixture catalog as the full product |
| P09 | Explicit module capture/refresh, app-owned durable jobs, no always-on watcher initially                                                                                          | Lower noise and clear access/process lifecycle                                                                  |
| P10 | Baseline nine-page inventory superseded by seven confirmed primary tabs and supporting views below; nine shared service boundaries remain extensible                             | UI navigation is not a count of deployed services; latest requirements govern                                   |
| P11 | Text interviews before voice; contextual guidance rather than a generic chat-only product                                                                                        | Tests the core learning/preparation connection with less infrastructure                                         |

## Open choices and gates

| ID  | Resolve                                                                                          | Before / default path                                                                       |
| --- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| O01 | Desktop shell, packaged Node/Next runtime, SQLite driver/ORM and exact versions                  | Foundation spike; start with P02-P04 and validate on the current machine                    |
| O02 | Initial supported OS and installer/update format                                                 | Packaged release; current development machine first, no untested cross-platform claims      |
| O03 | Actual installed agent versions, authentication/capabilities and protocol choices                | Each adapter implementation; inspect safe local help and current official docs              |
| O04 | Local IPC/listener authorization, MCP grants and connection-secret storage                       | Exposing private local services or MCP                                                      |
| O05 | First real project module, topic catalog and exact resource/question selection                   | Self-use learning loop; use synthetic fixtures until private context is selected            |
| O06 | Conceptual-grading calibration, verification eligibility, assistance categories and retry policy | Strong assessed-understanding labels; qualitative/provisional feedback is available earlier |
| O07 | Context/file/parser/job/process size and time limits, cache lifetime and restart policy          | Enabling each real processing path; choose bounded explicit limits                          |
| O08 | Backup format, restore/deletion reconciliation and optional encryption                           | Normal personal-data use and packaged release                                               |
| O09 | Numeric quality thresholds and learning-speed/retention evaluation baseline                      | Outcome claims/release; record actual self-use evidence, then test with other learners      |

Pricing, subscription structure, cloud sync, hosted services, public profiles, teams and automatic code execution have no committed initial scope.

## Recording implementation decisions

For a material choice, record date, status, context, alternatives, chosen behavior, validation evidence, consequences and affected documents. Update the applicable proposal/open item rather than leaving conflicting rules. Create a separate ADR only when the decision needs more space.

A later request to implement authorizes normal local build work; it does not require another confirmation for every default. Missing sign-in, unavailable tooling, paid services, destructive operations, or a genuine scope change may still require specific user input.

## Adopted for the first MVP — 2026-11-07

The later explicit request to build supersedes C08's documentation-only scope for this session. It authorizes local implementation and checks, not cloud provisioning, publication or remote pushes. Planned requirements remain distinct from the smaller implemented MVP in [mvp-status.md](mvp-status.md).

| ID  | Chosen behavior                                                                                                                                                                                     | Evidence and consequence                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| I01 | P01/P02/P03/P05: one fresh Next 16.4.5 / React 19.2.6 / strict TypeScript source tree, pnpm 10.33.0, SQLite through built-in `node:sqlite`, reviewed SQL migration; no ORM                          | Creation/read/write, transactions/FKs, restart and backup/restore pass with Node 25.8.2. Built-in driver also works in Electron's Node 24.22.2, avoiding a native-addon rebuild. Development minimum Node 22.16. Runtime files live outside Git.                                                                                                                                                                                                                                                       |
| I02 | P04/O01/O02: Electron 45.2.3 feasibility package for current Linux x64 machine; utility process owns normal Next production custom server                                                           | Real packaged launch/SQLite/renderer/shutdown smoke passed. Package includes Node; no standalone Next output assumption. pnpm hoisted production dependencies preserve Node resolution after packaging; frozen root lockfile prevents dependency drift. Directory bundle only; signed installers and other OSes remain open.                                                                                                                                                                           |
| I03 | O04: loopback plus private OS-owner launch bootstrap, ephemeral HttpOnly/SameSite cookie, Host/Origin/mutation checks; stdio MCP with module/action/expiry grants                                   | HTTP denial and real SDK stdio revocation tests pass. `runtime.json` is private app data, never logged. OS account ownership remains the fundamental local trust boundary; this does not defend against a malicious owner reading SQLite. No passwords/provider-token storage introduced.                                                                                                                                                                                                              |
| I04 | P08/O06: small exact-choice catalog and saved ungradable explanations/interviews                                                                                                                    | No keyword/length grading or universal score. Successful choices are limited task evidence; requirements remain partial rather than fully satisfied by one quiz. Repeated issued questions are practice. Conceptual calibration/human grading remain open.                                                                                                                                                                                                                                             |
| I05 | P09/O07: explicit captures; 20 files, 100 KB/file, 500 KB/capture, 100 MB aggregate stored context; one active agent task, 90s deadline, 256 KB process output; 128 KB HTTP input, 64 KB MCP output | Boundaries tested with synthetic input. Runs persist queued/running/terminal status; restart fails interrupted tasks and resumes queued work. Durable leases, retries and streaming approvals remain release work. Lists/history are bounded for small personal workspaces; scalable pagination is not implemented.                                                                                                                                                                                    |
| I06 | P07/O03: Codex 0.167.x and Claude 2.1.x candidate CLI adapters; OpenCode v2.2.5 discovery-only; Antigravity launcher is not headless support                                                        | Codex 0.167.0 real synthetic JSON task passed. Claude 2.1.269 real task failed/unavailable, so task compatibility is unverified. Native tool/config restrictions, direct argv/stdin and isolated scratch cwd are used; no bypass flags. Codex uses restricted standard native defaults with user config ignored (including custom provider profiles/MCP); Claude uses restricted/tool-free execution. Custom provider/profile preservation needs explicit future support and is not silently promised. |
| I07 | F07/F08/P11: transparent line-based JD proposals with spans, human topic review, versioned preparation adoption and ungraded text practice                                                          | Production browser test joins module evidence to a reviewed JD and saved interview, then checks persistence across restart. Rich extraction, scheduling and criterion evaluation remain future iterations.                                                                                                                                                                                                                                                                                             |
| I08 | O08: SQLite backup contains associated source snapshots; offline validated restore; deletion tombstones prevent resurrection from older backups                                                     | Backup/restore and deletion regressions pass. Restore revokes all grants/cancels unfinished work. Stop app and MCP clients before restore; maintenance coordination, encryption and portable export/import UI remain open. Source removal never claims erasure of external backups/providers.                                                                                                                                                                                                          |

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

## Expansion implementation defaults adopted — 2026-11-10

The latest explicit implementation request activates the expanded target. Defaults resolved in this build:

- SQLite additive `002_expansion.sql` stores goals, roadmap versions/tasks/events, multiple profile source versions/claims, public resource chunks/selections/discovery jobs, adaptive sessions/issued questions/answers, and conversations/action receipts. Existing schema-1 backups remain supported and receive additive tables on open. No legacy data/table is repurposed as a fake skill-only module.
- Required-task counting is the initial progress policy. A followed goal aggregates active/paused/completed adopted roadmaps; drafts/archives are excluded. Alternative followed roadmaps contribute separately. Revisions disclose scope changes and preserve old versions. Work progress never changes assessed skill.
- Scheduling supports manual ordered priorities, a preferred focus, hours/week splits and explicit per-roadmap deadline order; it is not an automatic calendar optimizer.
- Use local heading chunks and lexical retrieval instead of introducing embeddings/vector infrastructure. Public discovery uses installed Codex native web search; fetched content and exact locators are independently validated and manually reviewed for learning suitability. Manual permitted excerpts retain unchecked status. Cheerio parses HTML without executing it. Unknown cost/effort/language stay unknown.
- Manual text/export import is the supported initial path for multiple resumes and GitHub/GitLab/LeetCode/LinkedIn. Literal mentions require claim review. Exact span corrections and explicit disputed claims are supported; no heuristic title/tenure inference or source-count score is introduced. PDF/OAuth/account synchronization is not advertised.
- Basic Python policy `python-basic-v1`: generated symbolic choice questions; values/types, control flow, collections and functions; two questions per subtopic; 0–100 exact performance; equal subtopic weights; next basic item becomes remedial after a wrong answer. No learner Python runs. A complete eight-item result has an overall score regardless of unassessed advanced material. Assistance/practice/repeated exposure remains visible and cannot assert independent demonstration. Scores compare this bounded generated sample, not universal mastery or professional qualification.
- Other scopes use generated-criterion practice with protected issued rubrics and answer-conditioned follow-ups. Conceptual answers abstain from scoring until an evaluated/calibrated policy is available. No model-generated answer key is silently treated as reviewed scoring authority.
- App conversation is a separate configured CLI adapter and action bridge. It does not use the old `--ignore-user-config` topic path. Native model/provider/auth/profile and policy remain configured in the installed agent; app actions are schema validated shared-service operations. Native shell tools are excluded from this interface; no broad approval-bypass flags are added. Generated plans/resources/requirements remain reviewable. Only bounded requested goal/task/scheduling/start actions can execute automatically under the conversation checkbox. Action receipts reserve before execution to prevent blind duplicate replay after crashes; interrupted execution requires inspecting the target.
- Conversation/assessment/discovery state persists before invocation; process deadlines, cancellation, restart failure recovery and source/version rechecks precede publication. Module-scoped external MCP permissions remain unchanged.

Remaining release choices: calibrated broad/advanced conceptual scoring, verified OpenCode/Antigravity conversational protocols, account connector synchronization, expert evaluation of generated question quality, and signed/cross-platform release packaging. These limitations are exposed rather than supplied with synthetic success.


## UI overhaul and Projects correction — 2026-11-10

Confirmed in the latest UI request, superseding the 2026-11-09 navigation and visual deferral above:

- Projects is a primary destination: learning from selected project code is the main USP. Current order: Agent, Today, Projects, Goals/Roadmaps, Jobs, Skills, Quiz, Interview. Quiz remains the assessment surface; no extra assessment hub is added.
- Use Linear's dark aesthetic with LMS learning cards, complete empty states, fluid state transitions and one shared design language. The user chose Overview with learning cards as the default Today view and authorized reshaping pages/tabs as needed.
- Implementation placement: Library contains Saved resources and Profile sources. Selected local project roots/modules remain in Projects. This placement uses the user's delegated choice to decide where sources/resources fit.
- Today has Overview, Board, List, Progress and Activity. Scheduling is edited in a dialog; task status/notes/history remain durable shared-service data. Work progress remains separate from assessed understanding; no project-completion system or new grading policy is introduced.
- Keep existing local runtime, schema, agent permissions and selected-source boundaries. No cloud setup, publishing, dependency addition or prototype reuse is needed for this UI overhaul.


## Direct web development access — 2026-11-10

The user rejected browser-specific launcher authentication and asked for the same plain URL to work in any browser at any time. Development therefore uses a fixed loopback port (3000; `PORT` override), automatic top-level page sessions and restart renewal. `pnpm dev:browser` opens Orca, as explicitly requested, while `pnpm dev` requires no browser CLI at all. No key is needed in the development URL. This replaces the preceding default-system-browser launcher choice. Production/desktop access and data separation remain unchanged.


## Remove workspace chrome — 2026-11-10

The user explicitly does not need workspaces at this point and requested removal of the top bar. Remove the global breadcrumb/Ask agent header and workspace naming/switcher controls throughout the UI. Expose Settings directly in the sidebar; Agent remains primary. Setup no longer asks for a name, and General's workspace-name-only settings tab is removed. This is a single local app UI; existing stored preferences and internal ownership/isolation identifiers remain compatible and are not deleted or migrated.


## Antigravity connection test — 2026-11-10

The user requested a real Antigravity connection test, with OpenCode as fallback. Official Antigravity documentation explicitly provides headless application integration and ACP. The separately installed `agy` 1.5.4 passed a synthetic JSON response and Kynetic conversation → validated goal action → persisted temporary-database goal. This supersedes the earlier launcher-only finding for this machine.

Use the documented stream-json CLI for the bounded conversation adapter, retaining native authentication and adding plan/sandbox controls. The alternative ACP transport is unnecessary for this one-turn contract. Enable Antigravity on the Agent page; keep module/adaptive/search and external-MCP compatibility claims separate. Do not install packages, change native auth/configuration or substitute the IDE launcher. OpenCode remains untested for real tasks in this revision because Antigravity succeeded.

## Agent tab remake — 2026-11-10

The user supplied Notion AI and Linear Agent references and authorized remaking Agent. Adopt a centered first-message composer with compact agent selection, optional context/profile controls, prompt starters and searchable saved history. Conversation titles derive from the first message instead of requiring a separate setup form. Preserve selected context, native authentication, action review/receipts, cancellation, retry and deletion. Retry a failed initial send against the already-created conversation with the same operation key. Keep the same shared services and database; no new provider integration or remote publishing is part of this visual/interaction change. See DESIGN.md for the implemented surface and mvp-status.md for validation.

## Roadmaps naming and supporting copy — 2026-11-10

Confirmed: the user wants one name for the goals/roadmaps section and its navigation tab, and removal of the sidebar device-storage note and Agent welcome storage/provider note. Implementation choice: use **Roadmaps** throughout navigation, heading, browser title and return links. Retain the existing goal-to-many-roadmaps relationship: a goal describes the outcome; roadmaps contain the steps. Explain that distinction in the empty state instead of presenting two collection totals. The single roadmap count follows the selected status filter.

The user questioned Saved resources and the need for a finder, without explicitly requesting removal. Retain the supporting library and discovery flow for now; clarify that it stores selected learning sections, notes and read status for roadmap tasks. Moving access entirely into roadmaps/modules remains an optional navigation choice awaiting the user's preference. No service, schema, permissions or learning-evidence rules change.


## Agent context controls and Documents — 2026-11-10

Confirmed by design feedback: replace browser dropdown menus and checkbox appearance with custom controls; starter cards open selection overlays and send their request when started; Context becomes a drop-up with category overlays; rename Saved resources to Documents and show imported documents used by the app. This supersedes the earlier populate-only starter and Saved resources naming decisions.

Implemented defaults: use staged selections for fresh module files grouped by project, included imported sources, saved document excerpts, goals, roadmaps and jobs. No automatic whole-project read. Goal/roadmap selections mark focus and retain disclosed app-control state. New conversation context supports optional document/goal/roadmap IDs without changing old context records. Document excerpts are bounded to eight sections of up to 3,000 characters each, and the existing total prompt byte limit still applies. Unselected learning documents no longer contribute searched excerpts to conversation prompts. Removing a selected learning document aborts and deletes dependent conversations/turns, matching private-source deletion behavior. Native profile/auth, reviewable plan changes and service-level action validation remain authoritative.

Documents combines imported source records and saved learning documents at the existing `/resources` route. Existing import/review and resource-discovery/section-note flows remain available. No new binary document parser or provider integration is implied.

## Change agent and model within a conversation — 2026-11-10

Confirmed: the user can switch the coding agent mid-conversation and select its model. The conversation remains one saved thread. Adopted implementation: provider/profile/model are per-message snapshots; conversation defaults update only when a send is accepted. No in-flight switch or silent provider fallback. Empty model means native default; historical default runs are not assigned a guessed resolved model. Retry uses the original turn's choices. Additive side tables preserve existing conversations and turns, rather than rewriting their schemas or transcripts. The picker uses native Codex/Antigravity discovery and documented Claude aliases, supports custom IDs, and explains discovery failures. The existing source/action permissions, native authentication and bounded history remain authoritative.


## Goals navigation label — 2026-11-11

Confirmed by design feedback: rename the Roadmaps sidebar tab to **Goals** and update its icon. Use an authored target glyph in the existing outline system. Follow-up feedback confirms **Goals** for the page heading, browser title and links to the section throughout the app. This supersedes the 2026-11-10 section naming decision. Keep the existing `/roadmaps` route and the goal-to-many-roadmaps model; individual learning plans, task filters and agent roadmap context still use the domain term roadmap.

## Today daily plan and task views — 2026-11-11

Confirmed by the user's two dashboard references: Today places today's tasks on the left and roadmap completion for active goals on the right. Tasks have List, Kanban and Eisenhower matrix views. The existing dark theme remains; the references guide composition rather than adding theme switching.

Implementation defaults: List opens first. Users select adopted active-roadmap tasks through the empty-state Choose tasks action, or set a planned calendar date in roadmap task details. Unfinished past-day work carries forward; past-day tasks finished today remain until the next day. Future and unscheduled tasks, paused/completed/archived roadmaps and retired tasks stay out of the daily list. Legacy work is preserved without inventing planned dates. The view selector preserves local URL navigation; old Board/Overview URLs resolve to Kanban/List. Legacy filters are ignored. Activity and saved full-goal-progress links remain supported.

Eisenhower priorities are explicit user choices: Do first (important/urgent), Schedule (important/not urgent), Delegate (less important/urgent), Eliminate (less important/not urgent). New tasks remain unprioritized. Selecting Delegate sends nothing and selecting Eliminate does not skip/delete work. Daily dates and priorities are independent local metadata, not generated plan revisions or assessment evidence. The rail shows goals with at least one active roadmap, aggregates required work across their active/paused/completed adopted roadmaps, and shows each roadmap and milestone separately. Alternative followed plans continue to count separately; empty required scope has no percentage.


Annotated Today simplification (same day): remove all marked daily-plan headings/counters, task tabs/search/filter toolbar, active-goals header/count/expand, progress disclaimer, schedule summary/buttons, page Add tasks action, task footer and attention panel. Retain task/goal content and the unmarked empty-state Choose tasks action. Implementation choice: one compact Task view selector beside Activity preserves the original List/Kanban/Eisenhower requirement. The shared scheduling service and saved preferences remain intact.


Today task tabs follow-up (2026-11-11): the user's annotated screenshot moves view switching from the page header into the task panel and explicitly requests a tabbed interface. Replace the compact dropdown with List/Kanban/Eisenhower tabs at the top of that panel. Activity remains a page action; the other removed headers, filters, counters and scheduling controls remain absent. Reuse the shared keyboard-accessible tab control and native URL updates.


## Unified uploads and local document retrieval — 2026-11-11

Confirmed by the latest design feedback: remove Profile sources as a separate page, ask for optional resume/documents during onboarding, and manage all documents through Documents. Add a drag/drop and file-picker upload dialog; replace collection tabs with category filtering; infer Resume, Job description, Learning material or Other on import and allow corrections. Use **Add a document** for the primary/empty-state actions, remove the context-introduction strip and render the empty state on the page background.

Adopted implementation: preserve profile/source records and versions under Documents; old `/profile` links redirect to `/resources` or nested document review. Uploaded PDF, DOCX, UTF-8 TXT and Markdown files are parsed locally in a bounded worker and the original bytes are stored in SQLite. A single local CPU worker uses Transformers.js 3.8.1 with quantized `Xenova/all-MiniLM-L6-v2` at revision `751bff37182d3f1213fa05d7196b954e230abad9`, producing normalized 384-dimensional embeddings. Download only these fixed model assets on first use; private content is embedded locally. Persist overlapping exact-span chunks and vectors with source/version identity. Index failure is explicit and retryable; interrupted jobs requeue on startup.

Automatic relevant retrieval supersedes the earlier manual-selection-only rule for included uploaded/imported documents in app AI work. Conversations, module topic/guidance requests and adaptive practice use at most six passages, at most two per source; source inclusion and versions are checked before publication. Context remains untrusted and imported claims stay unverified. Project access, public learning-resource discovery and external MCP permissions keep their existing boundaries. Learning material discovery remains a secondary dialog; public cached sources retain the existing retrieval/section-review service.

Bounds/defaults: one file per upload, 5 MB/file, 100 PDF pages, 60,000 extracted characters, 100 documents, 100 MB original uploads and the existing 20 MB versioned-text limit. DOCX extraction reads bounded document XML without external relationships or HTML execution. Parsing has a 20-second deadline; embeddings allow eight queued requests and a 180-second first-model/inference deadline per batch. Scanned/encrypted PDFs and unsupported file formats show an actionable error; no OCR is claimed. Source removal erases originals/chunks/vectors and dependent private contexts, and rejects late outputs.


## One goal, one pathway — 2026-11-11

Confirmed by the latest design feedback: each goal is an end destination with one personalized roadmap. Goals and roadmaps are one user flow, without a separate roadmap title or an Add a roadmap action. Creating a goal atomically creates its draft pathway; generated revisions still require review/adoption. The Goals collection shows one card and status per goal. Existing alternate pathways remain accessible under Previously saved pathways, preserving all task/version/history records; no automatic merge or deletion is performed.

Today no longer offers custom tasks or a Choose tasks step. Unfinished tasks from active adopted goal roadmaps appear automatically, including tasks without a planned date. Explicit future dates defer work; past unfinished work carries forward and work finished today remains until the next day. Draft, paused, completed, archived and retired work stays out. With no goals, the empty state links directly to Create a goal; with existing goals it links to planning/resuming in Goals. Task-tab padding is reduced. These decisions supersede the earlier goal-to-many-roadmaps and Choose tasks defaults.


## Today controls and uploaded-only Documents — 2026-11-11

Confirmed by the latest annotated feedback: remove the standalone Find learning material action/dialog and manual discovery window. Documents lists user-provided uploads/imports only, excluding the public learning-resource cache; resource discovery remains an app/Agent planning capability. Keep saved resource sections/deep links and notes intact for task context. Remove the roadmap-detail link to the retired discovery window. Legacy `?view=discover` no longer opens a dialog.

Today List has completion ticks and no column heading, status selector, redundant status mark, priority menu or overflow/details button. Kanban uses status controls, without a duplicate completion tick. Eisenhower uses completion ticks and priority menus; priority controls, including the detail-dialog field, appear only in this view. Saving another view's details preserves its saved priority. Click anywhere on the task surface to open the existing details dialog; completion, context links and comboboxes retain independent actions and keyboard access. Row/card padding is uniform.

The right panel has a Goals section heading, clickable goal cards containing only title and required-task progress, and View all goals beneath populated cards. Remove descriptions, task/milestone lists, per-card Goal labels, status rows and View roadmap links. Empty panels have no duplicate goal CTA: retain the main empty-state action when no active goals are shown; when active cards are available, navigation lives in the cards and View all goals. The same action should share styling across appearances, but duplicate CTAs are unnecessary.

## Production-readiness target and minimal UI — 2026-11-13

Confirmed by the latest planning request: combine user-added resumes, projects and supported linked-account sources; extract skills/claims; automatically propose project modules and relevant topics; test understanding; recommend next learning and suitable opportunities from the resulting evidence. Add live agent interviews through voice/video with coding and whiteboarding. Keep every UI focused on crucial information/actions rather than operational cards or admin details. The requested deliverable is a Markdown plan, including an audit of implemented/partial/missing features and suggested additions.

This supersedes the previous exclusion/deferral of voice interviews from the target. It does not authorize paid/cloud service setup, publishing, arbitrary host code execution or claims that these additions are implemented. Local operation, source scoping, reviewed plan adoption, unknown-not-zero evidence rules and the existing eight-tab navigation remain in force.

The [production-readiness plan](production-readiness-plan.md) records the source-checked inventory, fresh check results, backlog, UI behavior and release gates. Proposed defaults: staged delivery, optional user camera with a voice interviewer before any avatar, a focused editor/board, and isolated execution only after boundary verification. Realtime provider, avatar/video composition, connector access, supplied job tool, evaluated topic coverage and release platforms remain open choices. Suggested extra features are proposals, not adopted requirements. No application UI or runtime changes were made by this planning update.

## Paid local distribution, institution seats and documentation handoff — 2026-11-13

Confirmed: launch Kynetic as a paid local app using customer-installed agents; sell to individuals, universities for students and companies for employees. Provide account-controlled revocable access, a proper pricing/payment path and a simple landing page with real downloads, useful product/support information and legal pages. Testers receive separate revocable test licenses through the same product/license model, not a public free tier. Follow Trove's commercial-local model; hosted learning SaaS comes later when revenue supports it. This supersedes older blanket deferrals of commercial identity, licensing, billing and institutional purchase administration.

The owner permits filler seller/domain/contact/pricing details in drafts and explicitly requests a reminder to finalize them before launch. Exact prices/currency, legal seller identity, billing/renewal terms, domains, payment account/provider approval, supported release platforms and institutional contract terms remain unresolved. Filler is not an approved live offer. Suggested defaults are a fresh online launch check, five-minute rechecks/fifteen-minute maximum authority, two learner devices, named institutional seats, managed identity, a small commercial API/database and separate static site; the exact intervals/providers/prices are proposals except the adopted launch-time-check interpretation of the referenced Trove model.

Latest instruction: **no code now**; complete the plans and provide a separate prompt for a new implementation session. Code/dependency edits started earlier in this turn were removed; package/lockfile and existing source changes from this turn were restored. No infrastructure, sales site or paid integration was provisioned or deployed. [commercial-launch-plan.md](commercial-launch-plan.md) supplies the detailed target and mandatory launch checklist; [implementation-prompt.md](implementation-prompt.md) is the copyable future-session request. Privacy, local content ownership, source/assessment boundaries and recovery remain requirements. Institutional licensing does not grant access to learner content or authorize a shared LMS.

## Jobs discovery and search — 2026-11-24

The user confirmed `~/projects/jobs` as the discovery reference and asked for integration using Kynetic's stack. **Search Jobs** is primary and **Add Job** is secondary. Inline search and filters replace the discovery placeholder and the preferences/project comparison disclosure.

The Jobs search feedback combines role and company in one underlined field and places Location, Skill and Work arrangement in pill controls. Searches run as filters change. Text changes wait 350 ms, while arrangement changes and Clear refresh immediately. The skill filter matches a term or phrase in listing titles and descriptions.

The local Node service reads a curated catalog of public ATS boards on demand and searches their normalized listings locally. It caches successful feeds in memory for five minutes and continues with available boards when some fail. A deliberate save copies the displayed listing text (up to 20,000 characters) to the existing review workflow and retains its posting URL. The first 40 non-empty lines are proposed for review. Longer saved descriptions remain readable in the Job description tab. Broader aggregation, account-backed providers and evidence-ranked recommendations are open choices.

## Automatic project modules and résumé skills — 2026-11-24

Confirmed: adding a project opens its analysis page. The page presents the detected modules as cards and drops manual setup, project files, activity and project actions. In Quiz, a project opens a dialog to choose one module or all modules. Skills explicitly listed in a résumé appear as unverified claims.

Implementation: scan the selected root locally using source layout, feature/service boundaries and common entrypoint signatures. Store representative files as versioned module snapshots. Imported projects already in the database can be analyzed from their project page. Project quizzes pin module versions and cycle through the selected scope. Generated explanations use the existing configured question provider and criterion feedback policy.

## Quiz format and player — 2026-11-25

Confirmed: Quiz uses general conceptual or scenario-based multiple choice, with project implementation used to identify relevant concepts. The player shows the question, choices, Previous and Next, with Submit on the final question. History stays on the launcher. The destination is called Quiz.

Implementation: prepare the full question set before play and persist draft choices on navigation. Use an untimed flow and unknown assistance, with practice-only feedback. Opening an unfinished earlier quiz prepares a linked replacement and retains the original issued questions and attempts.

Confirmed follow-up: the submission page shows correct answers, time taken, accuracy, and an estimated skill level out of 100, with a button back to Quiz. Adopted scoring uses saved correctness, option counts, and a two-unit neutral prior for short quizzes. Timing uses persisted issuance and submission timestamps.

## Technology identity and logos — 2026-11-25

Confirmed by the user: match skill keywords to the technologies they refer to and use the correct logos. Support agent-discovered logos as new skills appear.

Implementation choice: resolve exact labels and catalog aliases locally and split recognized compound labels while preserving the underlying source spans. Use the catalog logo when available. A reviewed Agent action can attach a direct public logo to an existing claim outside the catalog. Claims and assessment eligibility follow the existing evidence rules.

## Skills grid and detail pages — 2026-11-25

Confirmed: remove the Skills subtabs. Each card shows the logo, skill name, and quiz-based score. Selecting a card opens a detail page with a back link at the top left, projects using the skill, and previous quizzes for that skill.

Implementation choice: use the most recently completed single-skill Quiz with an existing level estimate. Link projects through fresh module snapshots with recognized source extensions or adopted topics. Include linked module checks in quiz history.

Confirmed follow-up: skill detail shows scores within Previous quizzes and leaves source claims in Documents. Previous quizzes occupy the main column, with Projects in a right sidebar and a named return link on projects opened there. Project rows and empty messages use flat styling.
## 2026-12-07 — Goal-first local setup

The first-launch flow collects a goal, a success criterion, and optional self-reported experience and gaps. It then offers optional project and profile sources and opens a draft learning roadmap for review. Existing workspaces remain set up. The first draft uses the goal wizard’s offline starter logic and asks for manual adoption. The supported first-launch imports are selected local folders, HTTPS repositories, résumés and LinkedIn profile/export text. Direct provider account connections remain open pending app registration, verified scopes and a tested authorization flow.
