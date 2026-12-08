# Pages and feature specification

Latest target (2026-11-13): see [production-readiness-plan.md](production-readiness-plan.md) for the source-checked implementation matrix, required discovery/assessment/career backlog, live voice/video/coding/whiteboard interview features, and the per-surface UI simplification plan. That document supersedes conflicting older voice deferrals below. It records planning and checks, not implementation of those additions.

Commercial follow-up: the [commercial-launch plan](commercial-launch-plan.md) adds paid accounts/licenses, revocable tester grants, institutional seats and the small online commercial service plus download/pricing/legal site. Its commercial activation contract supersedes older no-account target wording; the existing app still has no such implemented commercial gate. This session is documentation only.

Implementation update (2026-11-10): the root application now implements the connected expansion flows described in [mvp-status.md](mvp-status.md). That status distinguishes working behavior from remaining calibration/integration gates; the proposal text below retains its historical design context.

Implementation note (2026-11-07): [mvp-status.md](mvp-status.md) records the implemented subset, actual checks and limitations. The design below remains the full target; it is not a claim that every feature or release gate is complete.

The latest 2026-11-09 requirements below define the expanded target; [product-expansion-proposal.md](product-expansion-proposal.md) explains the flows and open implementation choices. Delivery is incremental as defined in roadmap.md. The 2026-11-10 UI overhaul is authorized. Preserve existing project workflows and trust boundaries while redesigning the interface.

## Page inventory

The eight primary tabs and their order are confirmed: **Agent, Today, Projects, Goals, Jobs, Skills, Quiz, Interview**. Routes are proposed contracts; preserve or redirect existing assessment/interview links when changing them.

| Page                         | Proposed route                                     | Responsibilities                                                                                                                          |
| ---------------------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Agent                     | /agent and /agent/{conversationId}                 | Configured installed-agent conversation, planning and validated actions across the app; saved context, results, cancellation and recovery |
| 2. Today                     | /today                                             | Actionable tasks, active roadmaps, goal completion, resume, blockers and chosen scheduling approach                                       |
| 3. Projects/modules          | /projects, /projects/{projectId} and module detail | Existing folder/module/file flows and learning context; links from Documents, Goals and Jobs; no separate project-progress tracker |
| 4. Goals            | /roadmaps and goal/roadmap details                 | User goals and personalized skill/topic plans, exact internet resources, milestones, revisions, pause/resume and progress                 |
| 5. Jobs                      | /jobs and /jobs/{jobId}                            | JD review, skill/evidence comparison, project-to-JD/goal comparison, preparation and public job search                        |
| 6. Skills                    | /skills and /skills/{skill}                        | Searchable skill cards with the latest quiz estimate, linked projects and per-skill quiz history                                         |
| 7. Quiz                      | /quiz and /quiz/{sessionId}                        | Direct setup, dynamically generated questions, scoped adaptation, typed answers, rubric feedback, scores, resume/retry                    |
| 8. Interview                 | /interview and /interview/{sessionId}              | Dynamic skill/project/JD questions and adaptive follow-ups, coaching conditions, answers, feedback and next tasks                         |
| Supporting: Setup            | /setup                                             | Goal, starting point, and optional sources. Finish by reviewing a proposed roadmap. |
| Supporting: Documents | /resources and resource detail | Document uploads, automatic categories and filters, local semantic indexing, included context, source review and learning sections |
| Supporting: Settings         | /settings                                          | Agents, grants, runs, local data and diagnostics; theme switching deferred                                                                |

Module details, resources, results and source reviews are nested/supporting views. Projects is primary under the 2026-11-10 correction. No separate curriculum browser, ready-made roadmap library or assessment hub is required. Each screen must contain actual relevant work and functioning controls, rather than unrelated dashboard sections.

## F01 — Local workspace and setup

On first launch, ask what the learner wants to achieve and how they will know they succeeded using the goal wizard’s shared outcome fields. Next ask what they can already do and where they want help. Both experience fields are optional and self-reported. The final step offers local project open/create, HTTPS clone (including GitHub and GitLab), résumé upload, and LinkedIn profile/export text import. Direct account authorization and sync require separately configured and verified provider integrations. The learner can continue without sources or an agent, and can skip guided setup altogether. Use Back without losing answers. Saving setup, goal, and draft proposal is atomic. Open the revision for review and require adoption before tasks enter Today. Existing preferences count as completed setup. Coding-agent and local data options are available on the final step, and configuration remains available in Settings.

Create/open a local workspace and data store. Let users add a selected project folder and skip unavailable agent setup. Authentication to an agent stays with that tool's supported flow.

Acceptance: setup can recover from an unavailable path/agent; missing tools and sign-in requirements are explicit; existing project files are not modified; restarting preserves workspace configuration. Local-only records remain usable when agents are offline. No cloud signup is required.

## F02 — Projects, modules, and source context

Adding a project from the modal opens its analysis page. Kynetic identifies functional modules such as application layers, services and feature areas from a bounded local source scan. The project page shows module cards and analysis status or recovery controls. It omits manual module setup, file and activity tabs, and edit actions. Existing module data and deep links remain valid.

Acceptance: connecting a folder starts analysis, identified modules persist after reload, inaccessible paths and empty folders show actionable states, and reanalysis preserves prior snapshots and history. Quiz opens a project dialog to start a quiz on one current module or all modules.

Use selected projects as comparison context for reviewed JDs and explicit goal outcomes. Cite observed files/decisions and eligible learner demonstrations separately. Do not add project progress tracking or interpret a working project as verified personal skill.

## F03 — Focused topic plans

Generate personalized roadmaps from goals, skills, module/JD context, necessary prerequisites, target depth, available time and applicable demonstrations. Show the skills/topics the user will learn, their order, concrete tasks and exact resources. Reuse canonical topics across sources/projects; do not recommend a prebuilt curriculum as the personal roadmap.

Acceptance: explain each topic's module relevance; allow edit/reject/adopt; detect prerequisite cycles; retain adopted versions and completed work. Start with a sparse profile. No mandatory generic exam or entire language curriculum before useful building.

## F04 — Resource selections and guidance

Find precise learning material around the internet: documentation sections, articles, paper sections and available video chapters/transcripts. Provide relevance, source/version/locator, format, language, known cost and effort. Chunking/RAG is the proposed retrieval approach: preserve section context and citations, retrieve/rank against the exact outcome and learner's prerequisites, then validate the selection. Public learning-resource discovery and private profile/project retrieval have separate permission boundaries. Reviewed fixtures are a fallback/evaluation aid, not the resource scope limit. Users can replace, save, dismiss, annotate and mark resources read.

Acceptance: no fabricated URLs; distinguish reviewed/reachable references from unchecked links; unavailable resources have a replacement/manual path. Read completion never awards capability. Guidance supports hints, explanation, worked examples, and deeper help while respecting assessment conditions.

## F05 — Conceptual multiple-choice quizzes

Quiz lists claimed skills, projects, and reviewed jobs. Skill and job setup offers level and question count. Projects open the module picker. The launcher keeps searchable History for resuming saved work.

The active quiz shows one question, its choices, Previous, and Next. Submit replaces Next on the last question. Answers remain editable before final submission. The service saves the current position and choices when the learner moves between questions.

The service prepares the full set before play, using the chosen skill, included job requirements, or versioned project module samples. Project samples identify transferable concepts and suitable scenarios. The resulting questions are answerable without reading project source or tracing code. The standard eight-item foundations Python quiz uses reviewed conceptual questions. Other scopes use bounded agent generation with four validated choices and private answer keys.

The submitted page shows correct answers, elapsed time from first issuance to final submission, accuracy, and an estimated skill level out of 100. The estimate uses only this quiz’s graded items. It adjusts for guessing and tempers results from short quizzes.

Acceptance: publish the full set together, validate issued question IDs and choices, recheck pinned sources and reject incomplete submissions, and save the completed result once. Keep prior attempts when opening a replacement for an unfinished earlier quiz. Provisional quiz results with unknown assistance do not establish demonstrated skill. Separate interview practice continues to support adaptive explanations.

## F06 — Evidence and learning history

Preserve claims, source observations, attempts, results, corrections, assistance context, and bounded understanding summaries. Show why a topic is demonstrated, partial, uncertain, stale, or not yet assessed.

Clearly labeled résumé skill lists import directly as unverified, unscored claims with exact source spans. Ambiguous mentions remain available for review. Upload extraction works independently of document embedding and retrieval.

Technology aliases resolve to a shared name and logo in Skills and Quiz. Grouped labels such as `JavaScript/TypeScript` produce separate skills when every part matches a catalog entry. Skills without a logo remain available for practice. Agent can propose an official image for a claimed skill in a selected source. Applying the proposal stores the image locally for that source version.

Combine eligible information from all added resumes/sources, deduplicate overlapping claims and retain disagreements/provenance rather than selecting only the latest resume. Imported skills are unverified and unscored until assessed. Show basic overall/subtopic scores, criterion feedback, tested scope and optional advanced results. A current job position/title cannot award skill, determine a score or replace evidence.

The Skills grid shows each logo, name, and latest available single-skill Quiz estimate, or an unassessed state. Skill detail shows previous quizzes and module checks in the main column, with scores on individual quiz entries. The Projects sidebar links to projects through current captured source languages and adopted module topics. Projects opened here offer a link back to the originating skill. A quiz estimate reflects performance within that quiz’s scope.

Acceptance: unknown is not numerical zero; source removal invalidates dependent summaries; repeated imports do not inflate understanding; practice and assessed demonstrations have distinct labels. Do not infer personal proficiency from dependency detection or agent completion.

## F07 — Job search and job-description comparison

Search public listings from selected employers with a combined role and company field and Location, Skill and Work arrangement filters. Filter changes refresh results automatically. Preview descriptions, open the source posting or save a listing to review its requirements. **Search Jobs** focuses the search field and **Add Job** opens the manual form. Filters replace the preferences and project comparison disclosure on Jobs.

Store pasted and imported JDs, extract requirements with source spans, distinguish required/preferred items, and let users review mappings and priorities. Explain coverage from eligible topic/module results and other relevant evidence.

Compare selected projects against JD requirements or explicit goal outcomes, separating observed artifacts from assessed learner understanding. Evidence-grounded recommendations using skills, goals and explicit constraints remain planned. Display partial board failures and preserve manual entry when boards are unavailable. Current position is not a prerequisite or ability signal.

Acceptance: failed attempts are never marked passed; unknowns are separate from demonstrated gaps; no invented default skills when extraction fails. Do not infer employment duration from projects. Prefer an explained requirement matrix to a universal match percentage.

## F08 — Interview preparation and practice

Generate questions and adaptive follow-ups from selected skills, project decisions and/or reviewed JD requirements. Sessions can start without a JD. Adapt within declared scope, preserve issued questions/criteria and recorded assistance, and connect eligible feedback to skill history and roadmap tasks. Preparation uses available time and learning history. Text comes first; current saved generic review prompts do not satisfy the dynamic/evaluated target.

Acceptance: retain session state and feedback; reveal coaching/hints only in an appropriate mode and mark assistance; link follow-up tasks to specific gaps. Separate technical understanding from answer clarity. Never fabricate personal accomplishments. The 2026-11-13 target additionally requires live voice/video, captions and fallback, interruptible turns, a coding workspace with separately isolated execution, and whiteboarding with version-bound feedback; delivery is staged in the production-readiness plan.

## F09 — Agent invocation and MCP access

Detect installed Codex, Claude Code, OpenCode, and Antigravity. Use a shared typed task/result contract and provider-specific adapters. Expose selected Kynetic learning context and bounded evidence submission through MCP for agents used outside the app.

The Agent tab is also a conversation interface for app-wide reads and validated user-intended actions. Retain conversation/action state privately, show actual execution results, support cancellation/retry, and preserve supported native configuration/permissions. Broad in-app action access does not expand a module-scoped external MCP grant. Generated plan review/adoption can happen conversationally.

Conversation navigation (2026-11-11): show the saved first-prompt title after Agent in the toolbar. Clicking Agent opens a fresh composer. Remove the toolbar Settings shortcut. Show three recent saved chats on the welcome view, newest creation first, and link to searchable history for older chats. New installations show an honest empty-history state.

Acceptance: installed-version checks, meaningful connection errors, cancellation, bounded retries, scoped project context, and visible task status. Respect native permissions. Each advertised adapter and MCP client gets a real synthetic smoke test; unavailable clients remain unverified. MCP evidence writes cannot award grades or adopt plans.

## F10 — Goals, roadmaps and Today

Support multiple goals and editable/versioned roadmaps, pause/resume, milestones, tasks, priorities and flexible scheduling agreed through conversation. Preserve retained task IDs, completed work and assessment history across revisions. Track each goal/roadmap separately; Today shows its completed work and next tasks. Define/display the progress basis against the current adopted scope and explain revision-induced changes. No project completion system is required. Reading/task completion never writes skill scores.

## F11 — Multi-source ingestion and retrieval

Sources include selected local project directories, any number of added resumes and supported GitHub/GitLab/LeetCode/LinkedIn inputs. Use bounded imports/pagination/quotas without a one-source or latest-resume-only product rule. Preserve source versions/locators, extractor provenance, user corrections, conflicts and source eligibility. Retrieve only relevant authorized context per action; every source need not be included in every prompt. Source deletion revokes retrieval and invalidates derived chunks, summaries and pending work. Resume building/improvement is deferred.

## Cross-cutting behavior

### F12 — Commercial accounts and revocable local licenses

Paid local app, managed account login, fresh online authorization at every distributed launch, bounded running-session authority and revocation, device management, founder MFA/audit and protected public release configuration. Enforce through shared local services/jobs/MCP while preserving narrow local recovery/export. Test grants use the same paths with explicit expiry/reason. No public free tier or licensed-content upload is implied. Full contracts and acceptance: commercial-launch plan sections 4, 6 and 11.

### F13 — University/company purchasing and seats

Institutional purchaser, billing contact, seat admin and learner roles; paid pools, named assignments/releases, concurrency-safe caps and independent device limits. No admin access to private learner history/projects by default. Handle reassignment, expiry/renewal/downgrade and independent personal licenses. See commercial-launch plan section 5.

### F14 — Pricing and payment lifecycle

Approved versioned offer, server-owned checkout/order, verified payment events, idempotency/reconciliation, receipt/refund/chargeback/renewal and institutional quote/invoice support. Placeholder prices/currencies/terms are drafts; real sales remain disabled until approved/configured. See commercial-launch plan section 7.

### F15 — Download-led commercial website and release operations

Separate simple landing page, truthful feature/support claims, pricing, account/devices/seats, verified versioned downloads and setup/changelog/support/Terms/Privacy/Refunds/security content. No learner workspace or private API mounted publicly. Real commercial tester packages and public releases pass the applicable launch checklist; unsigned/unsupported/unverified platforms are disclosed. See commercial-launch plan sections 8–14.

Every page has useful loading, empty, error, retry, and offline/unavailable states as applicable. Long work continues durably outside the view and is recoverable after restart. Plan adoption is explicit. The same rules apply through app, jobs, and MCP.

Settings support portable export and tested backup/restore. Deletion clearly distinguishes removing Kynetic's copies from deleting a user's actual project; the latter is outside ordinary source-removal behavior.

## Implemented project/UI revision

The later supplied UI references authorize this interface revision. Projects now supports Open local folder, Clone from Git (HTTPS), Create new project, search and list/grid views. Clone/create always use a new chosen folder and refuse existing destinations. Folder selection has a desktop native dialog and browser directory chooser; connecting a root does not capture all files. Clones show persisted task state, cancellation and retry paths.

Project detail has Modules, Project files and Activity tabs, metadata editing and confirmed Kynetic-record removal. Module add/refresh has a scoped file browser and manual relative-path input. Module metadata editing requires a new plan; archive/restore preserves history. The other primary pages use the same dark navigation, tabs, evidence tables and question/feedback layouts. Interview drafts and their active question persist before final submission.


### Agent context and starter interactions

Context opens a drop-up category menu with project/module, document, goal, roadmap and job selection overlays. Selections are staged until applied; cancellation preserves prior choices. Starter overlays focus on the clicked workflow and Start conversation submits its prompt directly. Documents lists imported sources and saved learning documents, with visible inclusion status and links to existing review/import flows. Custom combobox/listbox menus and authored checkboxes replace browser-default appearance throughout the app.

### Agent and model controls

Agent and Model are selectable in both new and existing conversation composers. Switching keeps the thread and selected context; per-agent model/profile draft choices are remembered while the page is open. Choices lock during sending or a queued/running turn. Installed model catalogs, native Claude aliases, Agent default and custom IDs are distinguished, with loading, unavailable-reason and retry states. The last accepted choice survives reopening. Each response displays its own agent and requested model; Agent default explicitly leaves resolution to native configuration. Retry retains that turn's execution choices and current eligible context. No new provider, model-access or authentication entitlement is implied.

## Today composition update — 2026-11-11

The latest user request replaces the previous Overview-first presentation. Today defaults to List, with Kanban and Eisenhower task views inside one left-hand daily-work panel and active-goal roadmap/milestone completion on the right. Unfinished tasks from active adopted goal roadmaps appear automatically, including tasks without a date; no custom-task or Choose tasks action is shown. Task details can defer work to a future date or clear a date to make it available again. Unfinished past-day tasks carry forward; future-dated, paused and retired work stays out of Today. The empty state leads to goal creation or existing Goals. Dates/priorities persist across reloads without revising roadmap scope or awarding skill.

Eisenhower exposes the four importance/urgency quadrants and a separate unprioritized area. Explicit priority controls move tasks between quadrants. Task completion, prerequisites, status, notes and history work in every task view. List, Kanban and Eisenhower tabs sit at the top of the daily task panel; Activity remains in the page header. The annotated follow-up removes daily headings/counts, the active-goals header, scheduling/add buttons, progress disclaimer, footer and attention panel. Legacy filter parameters do not hide tasks. Activity remains a page action; detailed goal-progress deep links remain valid. On narrow screens, panels and matrix quadrants stack and Kanban scrolls within its panel.


Goals follow-up (2026-11-11): one goal has one personalized pathway. Save goal creates its draft roadmap and opens that detail view. Collection cards use the goal title/outcome and provide Edit goal and Open roadmap; there is no separately named roadmap creation flow. Existing alternate plans remain reachable in a disclosure to preserve learning history.


Latest UI control refinement (2026-11-11): Today rows/cards open details by clicking their surface, with independent completion/context/selector actions. List has completion ticks only; Kanban has status controls; priority controls belong exclusively to Eisenhower. Hidden priority values survive other-view edits. The Goals rail uses clickable title/progress cards, a section heading and a View all goals footer, without descriptions or tasks. Empty-state goal navigation is shown once. Documents contains user-provided uploads/imports only; remove its Find learning material action and discovery dialog while retaining the shared discovery service and saved task-resource links.

Guided goal creation (2026-12-02): Adding a new goal from Roadmaps or Today opens a 4-step guided wizard (`Anchor` -> `Outcome` -> `Scope & pace` -> `Pathway`) while retaining the compact Edit goal modal for existing goals. Anchors connect a goal to fresh unarchived Project modules, reviewed Job descriptions, Skills (including unassessed profile/popular skills with honest unknown/conflict indicators), or a custom starting point. Deep links from modules (`/roadmaps?new=goal&module=...`), jobs (`/roadmaps?new=goal&job=...`), and skills (`/roadmaps?new=goal&skill=...`) pre-populate context and open directly at the Outcome step. Scope & pace sets target depth (`basic`, `applied`, `advanced`), preferred session length, and target horizon while reminding learners that roadmap tasks do not fabricate scores. Pathway lets the learner review and edit an instant offline structured starter proposal, generate a tailored proposal via a configured agent (`roadmap.generate`) with cancellation and offline fallback, or save an empty draft. Generated/starter tasks are saved as explicit `proposed` revisions requiring manual adoption on the roadmap detail view (surfaced directly when no active revision is adopted yet).

Goals waypoint interface (2026-12-02): `/roadmaps` and `/roadmaps/[id]` use a two-column destination layout anchored around the interactive `RailToc` waypoint map (`src/components/rail-toc.tsx`, shown as `Goal map` on the collection view and `Pathway map` on detail views), featuring an animated SVG rail with depth bends, masked milestone dots, damped spring scroll tracking, and click-to-scroll pinning with `prefers-reduced-motion` support. The Goals collection displays status-grouped lanes (`Active pathways`, `Drafts & pending review`, `Paused`, `Completed`, `Archived`), two-zone journey cards with progress and Edit goal / Review plan / Open roadmap actions, and a streamlined right rail with `Goal map` and a **Start another goal** action.
