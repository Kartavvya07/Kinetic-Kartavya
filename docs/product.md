# Product definition

Commercial target update (2026-11-13): Kynetic will launch as a paid local app for individuals and university/company seat purchasers, with real account-controlled, revocable licensing and separate tester grants. A small online commercial service and a download/pricing/legal website are required; hosted learning SaaS remains later scope. See [commercial-launch-plan.md](commercial-launch-plan.md) and the [new-session implementation prompt](implementation-prompt.md). This supersedes older blanket account/billing deferrals in this document. Current-session work is documentation only.

## Purpose

Kynetic is a local, skill-centered learning and career workspace. It combines information from user-selected projects and other sources, generates personal goal roadmaps with precise internet resources, and uses dynamic adaptive quizzes/interviews to assess and develop understanding. Project modules remain an important learning context. People may build with Codex, Claude Code, OpenCode, Antigravity, or other tools; AI assistance is expected.

The creator will use Kynetic while building projects with AI. Faster learning is an objective to measure, not an established result.

## Audience

Primary users are people who are still learning while building applications, including learners choosing their first practical project and builders preparing for technical roles. Initial self-use focuses on software projects. Keep underlying topics, evidence, and goals extensible to other domains; comprehensive domain coverage is not a first-release gate.

Job-description comparison and interview preparation are part of the core product, connected to the same learning history.

Skills, goals and eligible evidence drive personalization. A current position/title is not a proxy for ability or a required profile field. Multiple resumes and sources contribute together, with provenance, conflicts and duplicates retained appropriately. Sources may be added later; importing documents or completing an assessment is not required to start planning. Imported skill claims remain unverified and unscored until assessed.

## Learning workflow

1. Add a local project folder and describe the intended outcome.
2. Kynetic analyzes the selected folder locally and presents functional modules such as authentication, search, a frontend, or a service.
3. Review topics needed for that module, necessary prerequisites, and optional deeper material. Existing demonstrated understanding can reduce redundant learning.
4. Adopt/revise a personalized roadmap of needed skills/topics and precise documentation sections, articles, papers or video chapters from around the internet. Chunking and RAG are proposed retrieval mechanisms; no ready-made curriculum browser is required.
5. Take a dynamic quiz or interview generated from selected skills, project/module context or a JD. Adapt questions to answers within the declared basic/advanced scope; explain decisions, debug scenarios or describe changes where appropriate.
6. Review criterion-level feedback and uncertain areas, then continue building or revisit a focused topic.
7. Keep the module's code/context version, learning plan, attempts, assistance conditions, and resulting learning history.

Only relevant topics means relevant topics plus necessary prerequisites and requested advanced depth. It does not mean omitting foundations needed to understand the module. A plain Python claim receives a basic language assessment with overall/subtopic scores; advanced assessment is optional and separate.

Users can maintain multiple goals, each with one revisable personalized roadmap, pause/resume and switch scheduling approaches with the agent. Track completion per goal/roadmap and show it on Today alongside actionable tasks. Project progress tracking was explicitly withdrawn: projects provide context and comparisons, without a separate project-completion system. Task completion and assessed skill remain different measures.

## Interview workflow

1. Paste a job description and optionally specify role, company, timeline, and interview focus.
2. Review extracted requirements with original text spans and required/preferred labels.
3. Compare each requirement with demonstrated, partial, conflicting, or missing evidence, including relevant selected projects. Projects can also be compared against explicit goal outcomes. Artifact coverage and the learner's understanding are distinct; unknown ability stays unknown.
4. Adopt a focused preparation plan using existing project modules, resources, and practice.
5. Practise dynamically generated technical questions, project walkthroughs, design tradeoffs and relevant behavioural answers. Adapt follow-ups to answers within the session's scope.
6. Review feedback, retain useful evidence, and choose follow-up learning.

Do not infer years of professional experience, credentials, or hiring suitability from project quizzes. Generated interview answers must not invent achievements.

## Local application

The product runs on the user's machine, connects to selected local projects, and keeps application data locally by default. Proposed packaging is an installed desktop app backed by a local service and database. Agent discovery and interaction use supported interfaces of the installed tools.

User-added local project directories are a main source, alongside the optional resume, GitHub, GitLab, LeetCode and LinkedIn inputs confirmed in the [product expansion](product-expansion-proposal.md). Projects do not need Git or a hosted repository. Use approved roots and selected files for source observations, module planning, contextual learning and assessments; detecting code or dependencies does not verify the learner's skill. Adding a root through the Projects modal authorizes a bounded source scan inside that folder.

Kynetic invokes agents for bounded learning tasks. Existing agents can also access Kynetic through a local MCP interface. These directions share services and rules but use different integration protocols.

Agent/model calls and resource retrieval may need internet access. Show selected context and relevant provider behavior; local storage is not a promise of offline inference.

## Experience principles

- Start with the current project/module, not a mandatory resume or placement test.
- Guidance and resources explain why they matter for the current module.
- Users control the depth of help and adoption of generated plans.
- Practice, assistance, artifact completion, and assessed understanding are distinct.
- Suggestions and grades explain their source, criteria, and limitations.
- Resource completion records effort; tests provide bounded evidence of understanding.
- The next useful action is visible without interpreting a capability chart.
- Avoid a generic chat screen as the only route to structured learning.

## Example

A builder adds their app's job-processing module and selects its worker and retry files. Kynetic proposes retries, idempotency, failure handling, and concurrency as relevant topics, then recommends exact resource sections. A quiz asks why a job can run twice; a follow-up asks how the design prevents duplicate side effects.

Later, a JD requires reliable asynchronous processing. Kynetic links that requirement to the module and quiz results, flags remaining uncertainty, and practises an interview question about the builder's actual design.

## Success measures

Measure time to a useful module plan, relevance of topics/resources, completed learning loops, recurring use while building, quiz corrections, later application of concepts, and review/import overhead.

Compare active learning/building time on comparable tasks under recorded assistance conditions before making learning-speed claims. Faster artifact completion and subjective confidence are insufficient alone. Self-use guides iteration; broader claims require other learners and reviewed outcomes.

## Scope boundaries

Primary tabs, in confirmed order: **Agent, Today, Projects, Goals, Jobs, Skills, Quiz, Interview**. Module details, Documents, Settings and Setup are supporting views. Optional onboarding resume/document upload and the Documents library replace the separate Profile sources page. Projects is a primary destination. Quiz is a direct assessment surface; do not add a separate assessment hub or curriculum browser. Sources support multiple resumes, local project roots and verified GitHub/GitLab/LeetCode/LinkedIn imports.

A native code editor replacement, automatic background surveillance, arbitrary host code execution, mandatory resume-first onboarding, hiring decisions, credential issuance, shared learning workspaces, marketplace, learning-data cloud sync and public profiles are outside the initial build. Commercial accounts, billing and institutional seat administration are required under the latest launch target; they do not include shared access to learner content. Ready-made roadmap recommendations, curriculum browsing, a separate assessment hub, resume building/improvement, theme switching and project progress tracking are outside the current feature scope. The 2026-11-10 request authorizes a complete Linear-inspired interface redesign while preserving project workflows; Projects is a primary destination. A standalone product CLI may follow when it adds value beyond MCP and the app.

The 2026-11-13 target adds automatic module discovery, broader source/claim extraction, supported account connections, evidence-grounded job recommendations and live voice/video agent interviews with a focused coding/whiteboarding workspace. This supersedes voice interviews' earlier exclusion; arbitrary host execution remains prohibited. The [production-readiness plan](production-readiness-plan.md) distinguishes current functionality from required work, proposes staged delivery and specifies the crucial information/actions for each UI surface. Avatar requirements, realtime providers, isolated coding execution and release platforms remain implementation choices. This planning request does not claim feature implementation or authorize cloud/paid service setup or publishing.

This is a fresh implementation. Reuse reviewed components and data from implementation/ without inheriting its application structure or scoring assumptions.


## Current interface simplification

The 2026-11-10 feedback removes user-facing workspaces: no workspace naming, switcher or global top bar. Kynetic presents one local app with direct sidebar Settings access. Existing data and internal source-isolation identifiers remain intact.


Documents is the library for user-uploaded/imported documents. App-discovered internet learning resources belong to roadmap/Agent planning rather than a separate finder window or collection in Documents.
