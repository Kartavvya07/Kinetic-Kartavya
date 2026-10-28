# Development and infrastructure plan

## Current repository state

Documentation only. No package manifest, scripts, application source, database migration, CI configuration, infrastructure resource, or deployment was created as part of this planning task. No local development or test command exists yet.

The user reports GitLab CLI, Neon CLI, and Vercel CLI are installed. Use them in a later setup task; do not replace this with instructions to install another hosting platform. Their authentication, account/project selection, exact binary names, and versions have not been inspected in this task.

## Proposed local conventions

- One Next.js application, TypeScript strict mode, App Router, and Node.js runtime.
- Proposed package manager: pnpm. Confirm the project's convention when scaffolding and commit exactly one lockfile.
- Pin a supported Node.js version and mutually compatible package versions during setup; do not infer versions from this planning document.
- Local development uses synthetic fixtures and a dedicated Neon development database/branch. Never point a local test suite at production.
- Add a placeholder-only `.env.example` and ignore local secret files before introducing credentials.

## Environment variable contract - proposed

| Variable/purpose | Use |
| --- | --- |
| `DATABASE_URL` | Server-only pooled application database URL |
| `DATABASE_MIGRATION_URL` | Restricted migration connection; application naming proposal |
| `BETTER_AUTH_SECRET` | Better Auth secret; unique by environment |
| `BETTER_AUTH_URL` | Environment-specific canonical authentication origin |
| Email configuration | Provider credentials and sender domain; names depend on provider |
| Model configuration | Provider key, selected models, usage limits; names depend on provider |
| Storage configuration | Private bucket/container credentials and signing configuration |
| Job configuration | Runner credentials, callback validation, and dispatch configuration |
| Connector configuration | GitHub app/OAuth secrets only when that phase is implemented |

Confirm Better Auth's required configuration against the pinned version. Do not expose secrets with `NEXT_PUBLIC_` or store real values in documentation, example files, CI logs, or issues.

## Later CLI setup sequence

This is a runbook outline, not a set of commands already executed. Consult installed `--help` output before mutations, especially for Neon where the executable may be `neonctl` or an installed alias.

1. **Inspect:** read the repository and instructions, inspect existing Git remotes, check installed CLI help/versions and authenticated identities without printing tokens, and establish which existing accounts/projects to use. Reuse suitable resources instead of creating duplicates.
2. **Scaffold:** initialize the app, select compatible versions, add package scripts and lockfile, configure auth/Drizzle, create environment validation, and make a local build reviewable.
3. **GitLab CLI:** inspect or create the authorized repository in the intended namespace, set the remote, configure protected/masked CI variables, and add a pipeline using actual package scripts. Avoid changing unrelated repository settings.
4. **Neon CLI:** inspect or create the intended project/region, define development and production boundaries, select roles, and obtain connection details through secret-safe channels. Use isolated synthetic-data branches/databases for previews. Do not automatically branch private production data into preview environments.
5. **Migrations:** generate/review SQL and the version-appropriate Better Auth schema, apply to development, test transactions and session flows, then establish a controlled migration job. Do not run schema pushes against shared databases.
6. **Vercel CLI:** inspect/link the intended project and team, set environment-specific configuration, and create a preview deployment. Choose the GitLab integration or explicit CI deployment as the primary deployment path to prevent duplicate deploys.
7. **Production readiness:** verify release gates, region compatibility, callback origins, migrations, secrets, backups, spending controls, and rollback/recovery. Deploy when that later task authorizes the release scope.

If project/namespace/region selection is ambiguous and cannot be inferred from connected account state, resolve that specific choice during setup. No such input is needed for the current documentation work.

## CI and verification - to add with implementation

Define scripts for lint, typecheck, focused tests, production build, and migration generation/application. Document their real names after the scaffold exists; do not claim placeholder commands pass.

Use unit tests for aggregation, priority rules, state transitions, and stale-output protection. Use PostgreSQL integration tests for Better Auth/Drizzle, ownership, constraints, transactions, and idempotency. Use a focused end-to-end flow for sign-in → evidence → goal → roadmap → submission → profile update. Use synthetic fixtures for extraction and deterministic model stubs in routine CI; run provider evaluations separately with controlled access and cost.

Merge-request pipelines should run independent static checks and appropriate tests. Trusted release jobs handle migrations and deployment. Untrusted branches must not receive production credentials. Clean up preview database/storage/job resources with a documented lifecycle.

## Deployment and recovery

Separate development, preview/staging, and production credentials and data. Prefer additive schema changes that remain compatible with the previous deployment. Application rollback does not undo a database migration; document forward fixes and restore procedures for the actual schema change.

Select and test backup/restore policies for the actual Neon plan and storage provider. Verify outbox/job recovery after interruption and deletion handling after restoration. Record environment IDs and non-secret ownership information in an operations document when resources exist; never prefill invented identifiers here.
