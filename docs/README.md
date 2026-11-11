# Documentation index

Baseline: 2026-11-07; expanded implementation: 2026-11-10. These documents define the local product. A first fresh MVP now exists; [mvp-status.md](mvp-status.md) distinguishes implemented behavior from the full planned product and lists remaining work.

## Read order for a new build session

1. Root [AGENTS.md](../AGENTS.md) and [product.md](product.md).
2. [features.md](features.md): eight primary tabs, supporting views, workflows and acceptance criteria.
3. [architecture.md](architecture.md): nine meta-modules and local runtime boundaries.
4. [decisions.md](decisions.md): confirmed requirements, defaults, and open choices.
5. [implementation-review.md](implementation-review.md) and [source-plan.md](source-plan.md): selective reuse and unsafe legacy behavior.
6. Relevant domain documents below.
7. [development.md](development.md) and [roadmap.md](roadmap.md), then begin the first unfinished build phase.

## Documents

| File                                                             | Purpose                                                                                                                                                                   |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [mvp-status.md](mvp-status.md)                                   | Implemented MVP, actual checks, limitations and next iterations                                                                                                           |
| [product-expansion-proposal.md](product-expansion-proposal.md)   | 2026-11-09 direction: multiple roadmaps, task-based Today, app agent, optional profile sources, assessment and career extensions; confirmed requirements versus proposals |
| [product.md](product.md)                                         | Audience, module learning, JD/interview workflows, scope, success measures                                                                                                |
| [features.md](features.md)                                       | Page inventory, nested views, feature behavior and acceptance                                                                                                             |
| [architecture.md](architecture.md)                               | Meta-modules, local service, storage, desktop boundary, process lifecycle                                                                                                 |
| [capability-model.md](capability-model.md)                       | Evidence, understanding, rubrics, assessments, uncertainty, JD coverage                                                                                                   |
| [data-model.md](data-model.md)                                   | Proposed local entities, relationships, scoping, versions, lifecycle                                                                                                      |
| [ai-system.md](ai-system.md)                                     | Agent-backed tasks, validation, grading, resource grounding, evaluation                                                                                                   |
| [api-and-integrations.md](api-and-integrations.md)               | Installed agent adapters, MCP tools, service contracts, compatibility                                                                                                     |
| [security-and-privacy.md](security-and-privacy.md)               | Local trust boundaries, project access, processes, provider data flow, deletion                                                                                           |
| [development.md](development.md)                                 | Implementation entry point, foundation spike, local setup, checks                                                                                                         |
| [roadmap.md](roadmap.md)                                         | Build phases, concrete deliverables, release gates                                                                                                                        |
| [decisions.md](decisions.md)                                     | Confirmed choices, superseded assumptions, proposed defaults, decisions to resolve                                                                                        |
| [source-plan.md](source-plan.md)                                 | Current requirement traceability and code-reuse ledger                                                                                                                    |
| [implementation-review.md](implementation-review.md)             | Reference prototype findings, usable parts, regression cases                                                                                                              |
| [reference-feature-gap-audit.md](reference-feature-gap-audit.md) | 2026-11-09 source comparison: reference features versus fresh app and expanded plan, genuine omissions, placeholders and exclusions                                       |

## Authority and current state

The user's latest direction is a fresh local app with precise internet-grounded personal roadmaps, combined skill information from all added sources, dynamic/adaptive Quiz and Interview, and goal completion on Today. The latest 2026-11-11 feedback confirms one personalized roadmap per goal and automatic Today tasks from active adopted pathways, with no daily task picker. Documents is restricted to user-provided uploads/imports; public resource discovery belongs to app/Agent planning. The eight primary tabs are Agent, Today, Projects, Goals, Jobs, Skills, Quiz, Interview. Selected local projects are a primary destination and remain main sources and can be compared against goals/JDs; separate project progress tracking was withdrawn. No curriculum browser, ready-made roadmap recommendations, separate assessment hub or resume builder is wanted. The 2026-11-10 request authorizes a Linear-inspired UI overhaul; theme switching remains deferred. [DESIGN.md](../DESIGN.md) records the implemented design and interaction contracts. Preserve `implementation/` as reference.

Next.js/React/TypeScript remain the application interface direction. Local Node.js, SQLite, desktop packaging, and a simple single-user workspace are proposed implementation defaults, not claims of tested compatibility. The foundation phase resolves them with a runnable spike and records the result. Open technical choices do not require a new product interview when a documented default works.

Integrations must cover Codex, Claude Code, OpenCode, and Antigravity as supported installations become available. Missing tools, sign-in requirements, and unsupported versions must be visible; never fake successful integration.

The subsequent explicit build request authorized the fresh local MVP under AGENTS.md. Cloud deployment, account systems, pricing, and sync are outside the initial build.
