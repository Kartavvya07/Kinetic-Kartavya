# Decisions and open questions

Baseline date: 2026-10-28. This register distinguishes explicit requirements from defaults proposed in the documentation. Record changes here when implementation resolves an open question.

## Confirmed

| ID | Decision | Basis |
| --- | --- | --- |
| C01 | Product is Kynetic: evidence-backed knowledge profile, goal planning, and guided building in a continuous loop | Source plan, pages 1-5 |
| C02 | Support multiple domains; do not constrain the model to computer science | Source plan, pages 1 and 5 |
| C03 | Distinguish claims, evidence, estimated capability, and verified capability | Source plan, page 2 |
| C04 | Assess important uncertainties relative to a goal instead of imposing a generic test | Source plan, page 3 |
| C05 | External agents can use the knowledge engine through an MCP server; product CLI is part of the vision | Source plan, pages 4-5 |
| C06 | Next.js frontend/application, Better Auth, PostgreSQL hosted on Neon | User instruction; supersedes unspecified auth and hosting choices in the source |
| C07 | Use installed GitLab, Neon, and Vercel CLIs during later setup | User instruction |
| C08 | Current work is documentation only; root agent guidance uses `AGENTS.md` | User instruction and filename correction |

## Proposed defaults

| ID | Proposal | Reason and reconsideration trigger |
| --- | --- | --- |
| P01 | Single Next.js TypeScript app on Node.js; no separate FastAPI backend initially | Share types and deployment; revisit for measured workload needs |
| P02 | Drizzle ORM with a supported Better Auth adapter and reviewed SQL migrations | Typed relational access and explicit migrations; validate transactions before adoption |
| P03 | Vercel web hosting, GitLab repository/CI | Align with user's available tooling; exact projects and deployment path remain open |
| P04 | Verified email/password first | Low connector coupling; requires email provider and recovery testing |
| P05 | Curated catalog before broad retrieval and embeddings | Make resource provenance and quality inspectable; add retrieval when measured needs justify it |
| P06 | Web learning loop before GitHub synchronization and MCP/CLI | Establish provenance and permissions first; preserve integration seams from the start |
| P07 | Private object storage and durable job runner selected separately | Uploaded evidence and async work need explicit lifecycles outside transient web handlers |
| P08 | Optional 0-10 levels only with rubrics; unknown stays null | Reflect PDF examples while avoiding false precision |
| P09 | pnpm and a single application repository layout | Simple initial workflow; confirm during scaffold |

## Open decisions and gates

| ID | Question | Resolve before |
| --- | --- | --- |
| O01 | Which initial users/domains and example paths should anchor pilot validation? | Catalog and assessment authoring |
| O02 | Which Node.js, Next.js, Better Auth, Drizzle, and database-driver versions work together? | Scaffold lockfile and auth integration |
| O03 | Which GitLab namespace, Neon/Vercel projects, regions, and resource budgets? | Remote provisioning |
| O04 | Which email provider, sender identity, and initial sign-in methods? | Shared auth environment |
| O05 | Which model provider/models, retention settings, region, and per-user budgets? | Real-data AI processing |
| O06 | Which storage provider, file limits, malicious-file handling, and retention? | Shared upload workflow |
| O07 | Which durable runner/worker runtime and retry/timeout limits? | Async ingestion and AI release |
| O08 | Which rubric calibration, aggregation policy, verification eligibility, and reassessment rules? | Numerical profiles and verified labels |
| O09 | Which retention windows, export format, deletion timelines, and backup recovery policy? | External personal data collection |
| O10 | GitHub App or OAuth, exact repository scopes, refresh strategy, and attribution policy? | GitHub connector |
| O11 | MCP transport/authorization, supported client versions, credential storage, and published CLI scope? | Agent integration release |
| O12 | Evaluation thresholds, pilot success targets, operational SLOs, and support workflow? | External pilot |
| O13 | GitLab-to-Vercel integration versus explicit CI-driven deployments, and preview cleanup policy? | Deployment automation |

Billing, public sharing, organizations, comprehensive domain coverage, and formal credentials have no committed scope. Create separate product decisions before implementing them.

## Change format

For a material decision, record date, status, context, chosen behavior, alternatives considered, consequences, and affected documents. Create a dedicated ADR only when the tradeoff needs more space than this register. Do not generate empty ADR files for undecided choices.
