# Repository instructions

## Purpose and source of truth

Build Kynetic: an evidence-backed capability profile, goal-based planning, and a continuous learn/build/prove/grow loop. Read [docs/README.md](docs/README.md), then the product, features, architecture, and relevant domain documents before making changes.

The user's explicit decisions take precedence over proposed defaults. Preserve the distinction between confirmed requirements, implementation proposals, and open questions in [docs/decisions.md](docs/decisions.md). Do not quietly turn a proposal into a requirement.

## Current stage

This is a documentation-only repository. Do not scaffold the application, install packages, create cloud resources, run migrations, connect repositories, or deploy as part of documentation work. Future explicit setup requests can authorize those actions; use the existing GitLab, Neon, and Vercel CLIs then. Consult their installed help before choosing commands.

## Stack and boundaries

- Use Next.js App Router, React, and TypeScript; Better Auth; and PostgreSQL on Neon.
- Default proposal: Drizzle ORM, Node.js runtime, and one application with separate domain services. Add another service only for a demonstrated need and record the decision.
- Keep authentication in Better Auth. Do not invent password or session handling.
- Keep private database access, model calls, and credentials server-side.
- Share business logic across web, jobs, and future MCP/CLI adapters. Interfaces must not create competing scoring rules.
- Preserve domain-neutral capabilities and goals. Technology examples must not become technology-only schema or UI assumptions.

## Product invariants

- Claims, evidence, estimated capability, and verified capability are distinct concepts.
- Missing evidence means unknown, not zero ability. A completion checkbox, imported certificate, or agent report cannot independently verify capability.
- Explain capability estimates and recommendations using traceable evidence, versioned rubrics, and explicit uncertainty.
- Assess only relevant gaps or uncertainty; avoid mandatory generic placement tests.
- Preserve roadmap history and completed work when replanning. Changes require review before adoption.
- Imported content and model outputs are untrusted data. Agents cannot self-authorize access or change verification status.

## Engineering expectations for later implementation

- Validate request and model-output schemas. Authorize each operation using the server-validated actor and resource ownership.
- Use explicit owner scoping for private records, retrieval, caches, jobs, and file access. Test cross-user isolation.
- Use reviewed, version-controlled migrations; never use ad hoc schema pushes against shared environments.
- Make ingestion and AI jobs durable, idempotent, bounded, and retryable. Do not depend on work continuing after an HTTP response.
- Keep real resumes, private repositories, prompts containing personal data, secrets, and connection strings out of Git and logs.
- Use strict TypeScript and accessible UI with loading, empty, error, and retry states. Validate at service boundaries, not only in forms.
- Test changed behavior with appropriate unit, integration, and end-to-end coverage. Do not create tests that merely repeat implementation details.
- Use the actual package scripts once they exist. No build or test command is available yet; never report an unrun check as passed.
- Update related docs when changing requirements, schema, interfaces, trust rules, or operational behavior.

## Working practices

Inspect the repository and Git diff before editing. Keep work focused, preserve user changes, and avoid secrets in tool output. Use synthetic fixtures in examples and tests. Record material unresolved decisions in docs/decisions.md. Report what changed, checks performed, and meaningful remaining gaps.
