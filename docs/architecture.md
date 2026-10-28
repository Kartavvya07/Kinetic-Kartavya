# Architecture

## Status and decisions

Planning design, not an implemented system. Confirmed stack: Next.js, Better Auth, PostgreSQL on Neon. Proposed defaults: TypeScript throughout, Drizzle ORM, Node.js runtime, a modular application, and Vercel hosting. Exact versions will be pinned together when the application is scaffolded.

The source plan allows Node.js or FastAPI. Start with Next.js server-side TypeScript to keep the initial deployment and shared types simple. Add a dedicated Python or other service only if parsing, model workloads, or runtime constraints justify it.

## System shape

```mermaid
flowchart TD
    User[Web user] --> Web[Next.js App Router]
    Web --> Auth[Better Auth]
    Web --> Services[Domain services and authorization]
    Auth --> DB[(Neon PostgreSQL)]
    Services --> DB
    Services --> Files[Private object storage - provider TBD]
    Services --> Jobs[Durable job runner - provider TBD]
    Jobs --> Workers[Ingestion and AI workers]
    Workers --> Services
    Workers --> Models[Model provider adapter - provider TBD]
    Workers --> Sources[Approved source connectors]
    Agents[External agents and Kynetic CLI - later] --> MCP[MCP and API adapters - later]
    MCP --> Services
```

The job runner and private storage are required capabilities for the upload/AI release. Their providers are open; they are not assumed to be bundled with Vercel or Neon. A worker may be a bounded hosted function or a separate runtime depending on measured workload and the selected runner.

## Runtime and module boundaries

| Layer | Responsibilities |
| --- | --- |
| UI | Server-rendered private views, accessible forms, client interactions, explicit status and review screens |
| Entry points | Server Actions for web mutations; Route Handlers for auth, uploads, job callbacks, and future external interfaces |
| Domain services | Capability rules, source lifecycle, goal requirements, roadmap versions, assessment policy, ownership enforcement |
| Persistence | Drizzle repositories, SQL constraints, migrations, transactional updates and event/outbox records |
| AI adapters | Prompt/output schemas, provider calls, grounding, run metadata, cost and timeout limits |
| Jobs | Durable dispatch, retries, leases, cancellation checks, parsing, evaluation, and downstream recalculation |
| Integrations | Source adapters and future MCP/CLI transport; no duplicated domain logic |

Server Components should call authorized services directly rather than make HTTP calls back into the same application. Use Client Components only where interaction requires them. Validate a real Better Auth session at each protected entry point and check ownership inside services. Navigation redirects alone are insufficient authorization.

Auth mounts at `/api/auth/[...all]` following Better Auth's Next.js integration. Use the supported Drizzle adapter and generate its auth schema for the selected library version; avoid hand-maintaining guessed auth columns. Keep application profile data outside auth-owned tables.

## Proposed repository layout

```text
src/
  app/
    (marketing)/
    (auth)/
    (workspace)/
    api/auth/[...all]/route.ts
  components/
  modules/
    sources/ capabilities/ goals/ roadmaps/
    assessments/ projects/ resources/
  server/
    auth/ db/ ai/ jobs/ integrations/ observability/
  lib/                 # Small shared utilities and schemas
drizzle/               # Generated, reviewed SQL migrations
tests/                 # Integration and end-to-end tests
docs/
```

Colocate domain services, schemas, and focused unit tests within modules. This is a proposed single-application layout; create workspaces only when an independently shipped MCP server or CLI needs them.

## Main flows

### Evidence to profile

1. Validate the actor and source metadata; issue a bounded upload authorization when needed.
2. Store a private object and source version; commit a processing request and an outbox event together.
3. A durable dispatcher enqueues the job. A worker loads only the owner's authorized source version, validates file content, and extracts bounded text.
4. AI proposes structured observations with source spans. Schema and provenance checks reject unsupported output; users can review and correct accepted suggestions.
5. Deterministic policy aggregates eligible observations and assessment results into a versioned profile. A freshness token prevents old work from replacing newer state.
6. Goal analysis may propose a new roadmap version. The user reviews and adopts it.

The dispatcher must recover undispatched outbox records. Jobs must re-check source deletion, ownership, and generation/version before reading or publishing results.

### Goal to roadmap

Normalize the goal → propose capability requirements → user review → compare with current profile → prioritize gaps and verification needs → generate milestones → validate dependencies/resources → user adoption. Store the goal requirements, profile version, and generation-policy versions used for every roadmap.

### Work to demonstrated capability

Submit an artifact → create evidence → evaluate against applicable criteria → retain feedback and limitations → update estimates or scoped verification → propose plan changes. Step completion and work evaluation remain separate operations.

## Persistence and connections

Neon PostgreSQL holds auth and application records. Use its pooled connection endpoint for application traffic. Proposed driver: `pg` with Drizzle in the Node.js runtime; validate adapter transaction behavior in the implementation spike. Use a controlled migration connection and migration role, with a direct endpoint where the selected tool requires it. Keep TLS enabled and credentials server-only.

Do not depend on connection-local session state persisting across pooled requests. Bound pool sizes per runtime instance, reuse pools according to the hosting runtime's guidance, and keep transactions short; do not hold a transaction during an LLM or network call.

Raw uploads belong in private object storage. PostgreSQL stores object references, extraction metadata, and application data. Start resource discovery with curated records and metadata filtering. Add embeddings/pgvector only after retrieval quality needs justify them and isolation/deletion behavior is tested.

## Hosting and environments

GitLab is the planned repository/CI host; Vercel hosts the web app. Neon holds separate development, preview/staging, and production data. Preview deployments must use synthetic data and isolated database/storage credentials, not production secrets or raw copies of private production evidence.

Migrations run in a controlled CI/release step before compatible application rollout, never during every serverless cold start or automatically on each untrusted preview. Use additive migrations for normal releases and a documented recovery plan for destructive changes.

Long-running ingestion cannot rely on a browser connection or fire-and-forget work after a response. Keep the UI responsive with job polling initially; streaming is optional for guidance and is not the source of job durability.

## Reliability and observability

Use request/job/run correlation IDs; structured redacted logs; job failure and latency metrics; model usage/cost tracking; and explicit retry/cancel states. The last valid profile remains available when processing fails. Audit source deletion, assessment decisions, credential use, and roadmap adoption without logging private content.

Operational readiness includes database restore testing, deletion across derived data, queue recovery, rate limiting, and a model-provider outage test. Numeric SLOs follow the first measured pilot; no latency or uptime guarantee is implied by this design.

## Official implementation references

- [Next.js App Router](https://nextjs.org/docs/app): component, routing, and server-entry conventions.
- [Better Auth Next.js integration](https://better-auth.com/docs/integrations/next): handler mounting, session checks, and cookie handling.
- [Better Auth Drizzle adapter](https://better-auth.com/docs/adapters/drizzle): adapter and generated auth schema.
- [Neon connection pooling](https://neon.com/docs/connect/connection-pooling): pooled endpoint behavior and restrictions.

These references were consulted on 2026-10-28. Recheck compatibility and current guidance during scaffolding.
