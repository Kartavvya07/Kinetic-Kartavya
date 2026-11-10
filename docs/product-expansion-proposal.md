# Roadmaps, Today, profile sources, and the app agent

Current override (2026-11-10): the UI request promotes Projects to primary and authorizes visual redesign. Current navigation is Agent, Today, Projects, Goals/Roadmaps, Jobs, Skills, Quiz, Interview; Library contains Profile sources and Saved resources. See decisions.md and DESIGN.md. Navigation/visual deferral statements in the dated proposal below are historical.


Implementation update (2026-11-10): the root application now implements the connected expansion flows described in [mvp-status.md](mvp-status.md). That status distinguishes working behavior from remaining calibration/integration gates; the proposal text below retains its historical design context.

Date: 2026-11-09. Status: product analysis and proposed design, not implemented behavior. Read with [decisions.md](decisions.md) and [mvp-status.md](mvp-status.md). This document extends the existing module-learning product; it does not replace its evidence or local-access rules. No application code is changed by this planning request.

## Confirmed direction

- Today shows actionable tasks and the roadmaps currently being followed.
- Users can keep multiple roadmaps, switch between them, pause/resume, and revise them as needs and goals change.
- Scheduling is a user choice, which the agent can help establish through conversation. Time allocation, one current focus, deadline priority, and manual selection are possible approaches; no single approach is mandatory.
- An Agent destination is first in the main navigation. Conversation can control application features and help decide what to do. Actions follow what is needed in the user's conversation, rather than unsolicited changes to their goals.
- Use configured installed agents, such as Codex CLI, through supported adapters.
- Setup offers optional resume, GitHub, GitLab, LeetCode, and LinkedIn sources. Sources should contribute information, not merely be stored as links. Users can skip them and add them later.
- User-selected local project directories are also a main source. Users can add projects without Git hosting or an account; inspect only approved roots/files and keep project observations distinct from assessed skill.
- Jobs supports pasted JD comparison and eventual job discovery against goals and skills. The user will supply a job-finding tool later; its integration contract is not yet known.
- Skills assessment uses selected project work and imported claims to identify relevant checks against the user's goals. Job-specific interview practice connects to the same evidence and plans.
- Imported/claimed skills start unverified and have no score. The user considers the skill profile incomplete until the claimed skills are assessed; scores become available only after assessment. The scale and coverage policy remain to be defined.
- A broad language claim such as Python receives a basic language assessment. Completing it produces an overall basic-language score plus subtopic scores and strengths/weaknesses. Frameworks, specialist applications and advanced topics are not prerequisites for this score. Optional advanced assessments can be taken later through assessment or interview mode.
- Primary tabs are exactly **Agent, Today, Goals/Roadmaps, Jobs, Skills, Quiz (assessment), Interview**, in that order. Projects remain accessible as sources and comparison context without a separate primary tab. There is no separate assessment hub or curriculum browser.
- Roadmaps are personalized to the needed skills/topics and point to precise sections of internet resources. Ready-made roadmap recommendations and curriculum browsing are rejected. Chunking and retrieval-augmented generation are the user's suggested implementation approach; concrete retrieval tools remain undecided.
- Both quizzes and interviews dynamically generate questions from selected skills, project context and/or a JD and adapt to answers within the declared assessment scope.
- All user-added resumes/sources contribute eligible information to one skill-centered profile. Multiple sources are supported; current job title/position is not the basis for capability judgments or personalized learning.
- Projects can be compared against JDs and goals. Each goal/roadmap has its own progress, and Today shows goal completion as well as tasks. The user withdrew project progress tracking; projects remain sources/comparison context. Completed roadmap work and assessed skill remain separate.
- Resume building/improvement and theme switching are deferred. The user is dissatisfied with the current UI, which feels generated, overly simple and populated with unrelated content, except for the existing Projects flow. Implement features first and preserve that working flow; visual redesign comes later, with no replacement direction chosen yet.

The recommendations below are proposed defaults unless explicitly confirmed above. Initial assessment follows source import; imports and checks remain skippable, with affected skills remaining unverified. The basic-versus-advanced scoring boundary is confirmed; exact scales and rubrics remain to be defined.

## Product model

Kynetic becomes a local learning and career workspace where the user and an agent turn goals into revisable roadmaps and daily actions, using project evidence and targeted assessments to guide decisions.

Keep five concepts distinct:

| Concept     | Responsibility                                                             | Example                                                                 |
| ----------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Goal        | Desired outcome and constraints                                            | Prepare for backend roles; build a reliable task queue                  |
| Roadmap     | A versioned route toward one primary goal, with milestones and linked work | Backend foundations, project evidence, and interview preparation        |
| Module plan | Topics and resources for a particular project module/context               | Retries and idempotency for the queue worker                            |
| Task        | An actionable unit with its own progress and completion rule               | Read a section, explain retry behaviour, practise a question            |
| Evidence    | A sourced claim, observation, or assessed result                           | Resume claim; selected source snapshot; criterion-level answer feedback |

A goal can have alternative roadmaps. A roadmap can use several projects/modules, and a module can support several roadmaps. Existing module plans and JD preparation plans become linked work inside a roadmap; they should retain their existing identity, history, and assessment context.

## First personal-use example

The user wants deep understanding of the projects they are building, including advanced concepts; to learn AI engineering and AI/ML while aiming at a full-stack AI engineer role; and to support current neurosymbolic AI research. Available learning time is approximately 20 hours per week. A deadline, named project and exact research deliverable have not been specified.

Proposed starting roadmaps are project understanding, AI engineering, and neurosymbolic AI research. These are suggestions, not adopted plans or a fixed time split. They can share prerequisites and eligible demonstrations without counting the same work repeatedly. Interview preparation can become a stronger scheduling priority when an actual job target/deadline exists.

This example adds a depth requirement beyond the initial module-relevance flow. Let the user choose practical familiarity, independent explanation/application, or advanced depth per goal/module. Advanced depth can include design alternatives, failure modes, underlying foundations, and transfer to a changed scenario. Necessary prerequisites and explicitly requested advanced material belong in the reviewed scope; they must not be hidden just because a basic module already works. Conversely, “complete understanding” must be represented as a revisable topic/criterion scope rather than an unbounded promise of knowing everything.

For research, initially support linked paper sections, reading notes, research questions, comparisons of approaches, and experiment-planning/result-review tasks within the existing roadmap/resource model. Imported citations must be traceable and claims grounded in the selected source. Do not require a separate Research destination before there is a workflow that needs one, or introduce host execution of experiments. Research provenance and advanced/custom topic support need explicit domain contracts when implemented.

## Feature changes and additions

| Area               | Current repository behavior                                                      | Needed change                                                                                                                                        |
| ------------------ | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Today              | Chooses a recent/first module and derives a few next actions                     | Persistent task agenda, active roadmaps, per-goal completion, chosen scheduling approach and resume                                                  |
| Roadmaps and goals | Versioned module topic plans and JD preparation exist; no general roadmap system | Personalized skill/topic plans, precise internet resources, per-goal tracking, milestones, pause/resume and revisions                                |
| App agent          | Module-scoped topic proposals and explanations; discovery/settings               | Persistent conversations, application actions, plan previews, context selection, visible execution/results                                           |
| Setup              | Workspace naming and agent selection/skip                                        | Optional goals/constraints and source steps; reviewed starting profile and next action                                                               |
| Profile sources    | Local projects and HTTPS repository cloning                                      | Multiple resumes and other sources combined into a skill-centered profile, deduplication, provenance and review                                      |
| Skills             | Qualitative learning history from a small reviewed topic catalog                 | Unified sourced profile, unverified claims without scores, assessment-based skill scores, broader criteria, depth targets and diagnostic suggestions |
| Jobs               | Paste JD, review line-based requirements, inspect evidence, adopt preparation    | Skill/goal-based discovery; project-to-JD and project-to-goal comparison; preparation linked to roadmaps                                             |
| Quiz               | Module-scoped reviewed choice questions and saved explanations                   | Primary Quiz tab, dynamic skill/project/JD questions, adaptive follow-ups, basic/advanced scope and scored feedback                                  |
| Interview          | Saved text practice/coaching and ungraded review prompts                         | Primary Interview tab, dynamic skill/project/JD questions and adaptive probing, criterion feedback and follow-up tasks                               |
| Settings           | Agents, access, runs, local data                                                 | Per-agent configuration/capability checks, source controls, conversation retention, scheduling preferences                                           |

### Today and task behavior

The main content is a real task list. Each row has an action, linked roadmap/goal, status, context, estimated effort if known, and a useful start/resume destination. Show the reason for suggested priority. A task can be manually created, linked from a module/preparation plan, or proposed by the agent.

Recommended task states: ready, in progress, blocked, done, and skipped. Scheduling/defer-until is separate from progress. Completion rules depend on task type: marking a reading done records reading; an assessment task links to its issued session and saved result. Neither task completion nor the roadmap progress indicator awards understanding.

Show active roadmaps with their next milestone, last position, pause/resume, and scheduling role. Keep pending plan reviews, failed processing, and source-refresh blockers visible without burying the task list. An interrupted assessment/interview resumes its actual session rather than creating a duplicate.

Each goal/roadmap has its own scope, milestones/tasks, status, blockers, history and next action. Today shows completion for followed goals, with the numerator/denominator or milestone basis visible. Proposed default: count required completed tasks in the current adopted scope; use weights only when deliberately defined. An empty/unplanned goal has no completion percentage. Revisions can change the denominator, so explain changes and preserve old snapshots. A percentage of work done is not a skill score or a claim that the user understands that percentage of a subject. Separate project progress tracking was explicitly withdrawn. Project-linked learning tasks may contribute to a goal's roadmap without creating a project completion measure.

Store a simple, user-chosen scheduling policy: focus, time split, deadline priority, or manual. Time splits can be hours or proportions. Do not require every user to configure a weekly planner. If constraints are missing or incompatible, explain and help revise them. Changing the policy updates the agenda without rewriting completed work. Defer reminders from paused roadmaps; explicitly pinned tasks can remain visible with their status explained.

Example: “For two weeks, put interview preparation first and fit the queue project around it.” The agent identifies the intended roadmaps, proposes a workable distribution if needed, and updates priorities according to the conversation. “Resume the queue roadmap” restores its place and shows changed prerequisites/context before further checks.

### Roadmap editing and continuity

Recommended roadmap lifecycle: draft, active, paused, completed, archived. Focus is a scheduling preference, separate from lifecycle. Revisions have proposed/adopted/superseded state; adopting a revision does not create a different roadmap identity.

Allow add/reorder/remove future milestones, adjust pace, replace resources, attach projects, change priorities, and propose a new route when the goal changes. Show added/removed/moved work and the consequences before adopting generated revisions. Adoption can happen in the conversation after the user reviews the proposal; an extra confirmation dialog is unnecessary when their instruction already approves it.

Preserve task IDs for retained work and link completed tasks/attempts to their original revisions. Removed work is retired from the current agenda, not silently erased from history. Reuse shared work only where the actual criterion and context match. If a project source changes, completion remains recorded while dependent evidence can become stale. Never rewrite historical answers or assessments to match the new roadmap.

### Precise internet resources and retrieval

Generate a roadmap from needed skills, prerequisites, target depth, selected project/JD/goal context, eligible prior results, available time and user preferences. Its main contents are the skills/topics to learn, their order, concrete tasks, exact resources and progress. Do not turn this into a browsable library of prebuilt curricula.

Proposed retrieval flow: discover relevant internet sources → fetch permitted content → split by meaningful sections while retaining headings/locators → index versioned chunks → retrieve/rank against the particular learning outcome and learner context → check relevance, accuracy and access → attach the exact source section to a roadmap task. Use articles, documentation, papers and available video chapters/transcripts as appropriate. A general course homepage is insufficient when a specific section is available. Include why it fits, needed prerequisites, source/version/date, language/format/cost and effort if known; unknown metadata stays unknown.

Chunking/RAG is a proposed mechanism for retrieving candidate evidence, not proof that a result is the best teaching resource. Evaluate retrieved-section relevance, prerequisite coverage, learner usefulness and citation validity. The embedding model, chunk sizes, store, ranking and refresh strategy are implementation choices, not confirmed products or paid-service dependencies. See the original [RAG paper](https://arxiv.org/abs/2005.11401) for retrieval-conditioned generation; no specific infrastructure is adopted here.

Keep personal source retrieval workspace-scoped and distinct from public resource discovery. Check permissions, freshness/deletion and source locators before sending chunks to an agent. A missing/unreadable source remains unavailable; a search snippet or generated URL is not a checked resource. Bounded fetching must reject private/local network targets, respect access conditions and avoid executing fetched content. Resource replacement is deliberate and preserves completed work/history.

### Agent as an application interface

Place **Agent** first in the sidebar. It is an alternative interface to the same operations as the structured pages: explain the current state, establish goals, draft/revise roadmaps, organize Today, manage selected sources and project records, compare jobs, initiate checks, run interview practice, and inspect results.

Persist conversations and associated action records in private workspace storage with retention/deletion controls. Show selected agent, included sources/context, tool activity, waiting state, cancellation and retry. Link action results to the changed page/record. Model output is a proposed action until the application validates and executes it; “done” requires an actual successful result.

Carry out clear user requests without repeatedly asking for approval. Ask only for material missing information. Generated topic maps and roadmap revisions remain reviewable before adoption; approval can be conversational. App control remains within approved sources and native agent permissions. The agent cannot self-award assessed skill or treat a source document as permission to act.

This requires adapter work as well as chat UI. The current Codex path is an ephemeral, read-only JSON task with user configuration ignored and tools disabled; the current Claude candidate is also tool-restricted. Those existing paths do not supply an app-control conversation or preserve arbitrary configured provider profiles. Introduce a tested application-action path and explicit configuration selection using supported installed-agent capabilities. Keep external MCP grants distinct from in-app conversational authority; module-scoped external clients do not automatically gain workspace control.

### Optional setup and imported profile

Proposed sequence: workspace → agent or skip → goals/time constraints/depth or skip → optional sources (including adding local project directories) → review starting profile/first action. Every optional step supports skip; importing a source is not required to create a roadmap. Keep setup procedural and absent from the workspace menu. Existing users access new source/goal options through the app, without being forced through setup again. Local-folder selection reuses Projects and its access rules rather than creating a second copy/import pipeline.

| Source                    | Useful intended inputs                                                                                | Interpretation                                                                                                                                    |
| ------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Local project directories | User-selected roots/files, manifests, documentation, modules, source snapshots and deliberate changes | Primary artifact source, available without Git/remote hosting; traceable observations and assessment context, not proof of personal understanding |
| Resume                    | Employment/education claims, named projects, technologies, achievements                               | User/source claims with editable extracted spans                                                                                                  |
| GitHub and GitLab         | User-selected repositories, metadata and relevant contributions/files                                 | Artifact observations with authorship/assistance uncertainty                                                                                      |
| LeetCode                  | Available topic/activity/submission information                                                       | Practice signals; statistics alone do not establish independent skill                                                                             |
| LinkedIn                  | User-supplied/exported professional profile information where accessible                              | Professional claims, deduplicated against the resume                                                                                              |

Use supported access where available. Direct synchronization for these services is unverified; determine supported interfaces, scopes, auth, and limits before promising it. A profile URL is not a successful import. Provide manual text/file/export paths where direct access is unavailable. Never collect account passwords or silently claim a connector succeeded.

Each import needs a bounded snapshot, source identity, timestamp, extraction provenance, review/correction, and refresh/error state. Deduplicate the same resume/profile claims rather than counting them as independent evidence. Source selection and provider context-sharing controls remain explicit. Disconnect/revoke and removing stored imported content are distinct choices with explained effects; content removal invalidates derived summaries and queued work while preserving unrelated history.

Support multiple resumes, projects and connected/imported sources without a one-resume/latest-source-only policy. Combine their eligible skill information while retaining attribution, conflicts, dates and corrections. A new resume does not replace unrelated older source records. Retrieve the relevant context for each roadmap, job recommendation, quiz or interview rather than sending every document in every prompt. Source storage and individual processing remain bounded/paginated; the number of added sources is not a product gate. Resume writing, ATS feedback and role-specific resume-building workflows are outside current scope. A person's current position/title is not a proficiency signal or a required setup field; voluntary target goals and actual JD requirements can still guide relevance.

### Skill assessment and job preparation

Build an initial inventory of claimed skills after import. Mark each unverified and leave its score absent. Project observations and duplicate claims can supply context but cannot change that verification state on their own. Keep the profile visibly incomplete until relevant assessments have been completed, while allowing useful planning to start. Goals determine relevance and expected depth; goals themselves supply no evidence of ability.

After import, offer assessments for claimed skills, prioritized with the user according to goals and available time. A claim is not permanently unassessable if no source was imported: users can add a skill manually and take its assessment. For a plain Python claim, assess basic Python language skills only; do not require frameworks, AI/ML, algorithm interview performance or advanced language topics. Completing that basic assessment yields an overall basic-language score and subtopic scores, explaining strengths and areas to improve. Exact subtopics are defined by the reviewed basic-language rubric. Keep each check attached to criteria and assistance conditions. Allow users to correct wrong interpretations. Progression is unverified skill inventory → basic claimed-skill assessments → overall and subtopic feedback → roadmap suggestions and optional deeper assessment. Broader/custom topics are necessary beyond the current six-topic fixture catalog.

The confirmed numeric-score requirement supersedes the earlier qualitative-only target for this extension, not the currently implemented grading behavior. Scores must use versioned rubrics and reviewed aggregation rules, with topic/criterion scope, depth, tested coverage, date, provenance and assistance alongside the number. Score eligible assessment performance; do not translate resume claims or repository statistics into a score. No score is different from a valid low/zero assessment result. Failed processing remains ungradable, not zero. Source changes can make an old result stale without silently re-grading the historical answer.

The overall score is explicitly scoped to the completed basic language assessment, with a scored subtopic breakdown and explanations of what the user did well or needs to improve. Advanced material that is outside this assessment is unassessed, not failed, and cannot lower or block the basic score. This replaces the earlier suggestion to wait for broader skill coverage before displaying an overall score. Open scoring decisions are the numeric scale, exact basic subtopics, criteria weighting and eligibility/calibration.

Offer optional advanced assessment later through assessment or interview mode. Label advanced results separately by their depth/scope and preserve earlier basic results. An interview produces skill scores only where its issued criteria and assessment conditions make the answers eligible; ordinary coaching remains practice. A basic score does not assert advanced mastery or establish a job-match probability. Advanced learning goals can suggest deeper checks without making those checks a prerequisite for the initial language score.

Quiz and Interview are primary work surfaces with dynamic, adaptive sessions. Select a skill, project/module, JD or combination; generate and validate questions against the declared scope and source versions. Record the rubric/expected criteria and issue each question before accepting an answer. Adapt subsequent questions to observed answers, weak subtopics and uncertainty, within that scope: a basic Python session stays basic Python. Advanced scope is a separate user choice. Follow-up questions, source context, assistance and outcomes remain traceable; regenerate invalid questions or show a recoverable failure without lowering the user's score. Keep hidden grading inputs out of normal guidance and all user-visible retrieval. Reviewed fixtures support evaluation and unavailable/manual paths, not a static-catalog-only target.

Jobs has two entry paths: add a JD now, or find opportunities when the user's tool is integrated. Recommend from skills, evidence, goals, interests and explicit constraints such as location/remote. Do not require a current job title, rank the user by position or infer proficiency from a title. A requested opportunity/target can still be specified. Explain supported skills, unknowns, gaps and non-skill constraints instead of an unsupported match percentage.

Compare a selected project's actual scoped features, decisions and assessed learning against reviewed JD requirements or goal outcomes. Separate artifact coverage from the learner's demonstrated understanding; a project containing a library does not prove the user can explain it. Link findings to exact files/observations/attempts and proposed tasks or questions. Compare against explicit goal criteria; ask/review them when the goal is too vague.

Until the job tool exists, show its unavailability and preserve working JD comparison. Later adapter results need source URL, fetched date, available listing metadata, deduplication and expired-listing handling. A discovered job can be saved for the same reviewed requirement comparison as a pasted JD. Do not build a replacement crawler or automatic application flow under this request.

Preparation for a job can create a roadmap or add work to an existing one. Interview sessions should work for a saved JD or a general target role, with text first. Feedback separates technical correctness, reasoning, project evidence and answer clarity, then proposes concrete follow-ups for Today. Current saved review prompts are not evaluated grades; stronger feedback needs a reviewed assessment policy and calibration.

## Page inventory

Confirmed primary navigation, in order: **Agent, Today, Goals/Roadmaps, Jobs, Skills, Quiz (assessment), Interview**. Sources and Settings are supporting views. Proposed placement: manage projects through Sources, with contextual links from Goals/Roadmaps and Jobs and retained project/module details. The user has rejected a separate assessment hub and curriculum browsing. Quiz is the direct session-setup/answer/result work surface, not an additional catalog destination. Agent is first; the default landing page remains an implementation choice.

| Page or detail surface     | Proposed route                             | Change and contents                                                                                                                      |
| -------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| First-run setup            | `/setup`                                   | Extend existing sequential optional setup                                                                                                |
| Agent                      | `/agent`                                   | New conversation entry, context/agent selection and saved conversation list                                                              |
| Agent conversation         | `/agent/{conversationId}`                  | New resumable messages, proposed changes and action results                                                                              |
| Today                      | `/today`                                   | Task agenda, active roadmaps, goal completion and chosen scheduling policy                                                               |
| Goals/Roadmaps             | `/roadmaps`                                | Goals and their personalized roadmaps, linked project context, active/paused/completed views                                             |
| Goal detail                | `/roadmaps/goals/{goalId}`                 | New outcome, constraints/depth target, linked roadmaps/jobs and editable priorities                                                      |
| Roadmap detail             | `/roadmaps/{roadmapId}`                    | New milestones/tasks, pause/resume, linked learning/projects, history and revision review                                                |
| Projects (supporting view) | `/projects`                                | Retain management, reached through Goals/Roadmaps or Sources; no primary Projects tab                                                    |
| Project detail             | `/projects/{projectId}`                    | Modules/files/source activity, goal/JD comparisons and learning context; no project progress tracking                                    |
| Module workspace           | `/projects/{projectId}/modules/{moduleId}` | Retain topics/resources/history; expose related roadmap tasks                                                                            |
| Quiz (assessment)          | `/quiz` and `/quiz/{sessionId}`            | Direct setup, dynamic/adaptive questions, saved sessions and basic/advanced feedback; no separate assessment hub                         |
| Skills                     | `/skills`                                  | Extend history into skill inventory, unverified labels, eligible scores, coverage and goal filters                                       |
| Skill detail               | `/skills/{topicId}`                        | Claims/evidence, basic overall/subtopic scores with strengths/weaknesses, untested advanced areas and optional advanced assessment entry |
| Jobs                       | `/jobs`                                    | Extend into Saved and Discover tabs; keep Add JD available                                                                               |
| Job detail                 | `/jobs/{jobId}`                            | Extend existing requirements/preparation/JD views with roadmap and interview links                                                       |
| Interview                  | `/interview` and `/interview/{sessionId}`  | Skill/project/JD setup, dynamic/adaptive questions, saved answers and criterion feedback                                                 |
| Sources                    | `/profile`                                 | Multiple resumes, local projects, connected/imported sources and reviewed skill information; no resume builder                           |
| Settings                   | `/settings`                                | Retain configuration, permissions, diagnostics and local data controls                                                                   |

Roadmap creation/editing, task details, source review, and session setup can use tabs/dialogs/drawers on these pages. They need complete states and deep links where useful. Goal detail must be resolved before the dynamic roadmap route. Route paths are proposed, while the seven primary tab labels/order are confirmed. Retain or redirect existing assessment/interview deep links when implementing route changes. Replacement visual direction is open; theme switching is deferred.

## Implementation implications

Add shared goal/roadmap/task tracking and scheduling, multi-source ingestion and retrieval boundaries, scoped resource chunking/search, dynamic/adaptive question orchestration, and an application-action layer for conversations. Expand existing capability/career services rather than creating parallel scoring logic for Agent, pages, and MCP. Keep context selection across sources skill-centered; goals/projects/JDs are scopes, not replacement personal profiles. Do not add a separate project progress tracker.

Likely new records: goals and constraints; roadmaps/revisions/milestones; goal progress revisions; tasks and links; scheduling preferences; multiple source connections/import snapshots/claims; retrievable chunk/locator/index versions and retrieval provenance; adaptive session state, issued generated question/rubric versions; conversations and validated action records. Existing source snapshot, module plan, attempt and preparation records retain their roles. Some relations may initially use validated versioned JSON; this is not a mandate for a table per noun.

Scope agent runs by their actual target: a conversation or roadmap task must not need a fake module. General diagnostics remain redacted; private conversation history is application data. Shared services enforce ownership, expected revisions, idempotency, bounded reads/writes, source invalidation, and late-result rejection.

## Suggested delivery order and proof

1. **Roadmaps and Today:** manual goals, multiple roadmaps, versioned edits, persistent tasks, scheduling choices, pause/resume. Prove restart continuity, agenda behavior, shared work without duplication, and preservation of completed attempts across revisions.
2. **Agent control:** durable conversations and a small complete action surface over those services, expanding to all app features. Prove a real configured-agent round trip, cancellation, permission denial, action validation, and no unrequested plan adoption. Retain normal page controls when an agent is unavailable.
3. **Sources and retrieval:** multi-resume/manual source review and verified connectors; precise internet-section discovery/chunking/retrieval linked to personalized tasks. Prove multiple-source merge/conflicts, skip/add-later, scoped retrieval, exact locators, relevant selection, stale/deleted-source rejection and bounded safe fetch/parse.
4. **Dynamic assessment and career depth:** generated/adaptive Quiz and Interview, broader topics, reviewed scoring, and project-to-goal/JD comparison. Prove issued question/rubric eligibility, basic scope bounds, adaptive persistence, unverified claims without scores and grounded follow-ups. Goal progress and assessment results remain distinct.
5. **Job discovery:** integrate the user's supplied tool when available. Prove filter handling, listing provenance/deduplication, unavailable/expired results, and the same comparison flow as pasted JDs.

These are functional slices, not a requirement to complete every page before a useful workflow exists. Packaged behavior, real adapter compatibility and data migrations require actual checks when implemented; this analysis adds no test-pass or connector-compatibility claims.

The related product, feature, domain and design documents record this target separately from current MVP behavior. Feature implementation comes first; visual redesign must later follow the confirmed navigation and real learning/task flows. No new visual direction is required before implementing features. A packaged build and real adapter/retrieval compatibility still need actual checks.

The historical [reference feature comparison](reference-feature-gap-audit.md) remains an inventory. Its proposed template library, curriculum browsing, separate assessment hub and resume improvement were subsequently rejected; theme switching was deferred. Adaptive generation is now confirmed, rather than a later optional suggestion. The latest requirements here supersede those audit recommendations.
