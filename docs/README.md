# Documentation index

Status: planning baseline, 2026-10-28. These documents specify intended behavior; they do not describe an implemented application.

| Document | Purpose |
| --- | --- |
| [product.md](product.md) | Vision, audience, experience, boundaries, and success measures |
| [features.md](features.md) | Feature scope, priorities, and acceptance criteria |
| [architecture.md](architecture.md) | Components, runtime boundaries, data flow, and deployment shape |
| [capability-model.md](capability-model.md) | Claims, evidence, estimates, verification, and gap prioritization |
| [data-model.md](data-model.md) | Proposed entities, ownership, relationships, and lifecycle |
| [ai-system.md](ai-system.md) | AI tasks, grounding, jobs, evaluation, and failure behavior |
| [api-and-integrations.md](api-and-integrations.md) | Service contracts, GitHub, and future MCP/CLI interfaces |
| [security-and-privacy.md](security-and-privacy.md) | Authentication, authorization, privacy, and abuse controls |
| [roadmap.md](roadmap.md) | Delivery phases, dependencies, and release gates |
| [development.md](development.md) | Future local setup, CLI provisioning, environments, and checks |
| [decisions.md](decisions.md) | Confirmed choices, proposed defaults, and unresolved decisions |
| [source-plan.md](source-plan.md) | Source-plan summary and page-to-document traceability |

## How to read the baseline

The supplied PDF defines the product vision. The user's stack and documentation-only scope are confirmed requirements. The MVP cut, schema, folder layout, and delivery sequence are proposals to make the vision implementable. They can change without changing the underlying product purpose.

Read product and features first; consult capability-model before implementing scoring or assessments. Use architecture, data-model, and security together when implementing persistence. Use roadmap and development when setup is requested.

No pricing model, AI vendor, storage vendor, delivery date, or production resource has been selected. Open decisions have explicit implementation gates in [decisions.md](decisions.md).
