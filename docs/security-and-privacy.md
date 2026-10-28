# Security and privacy

## Data and trust boundaries

Kynetic may handle resumes, private source code, learning history, goals, assessment responses, and third-party credentials. Default all learner data to private. Public sharing and organizational access require separate product and authorization designs.

Trust boundaries include browser → server, server → database/storage, worker → model provider, connector → external source, and agent → MCP/API. Imported material and model output remain untrusted regardless of origin.

## Authentication and authorization

Use Better Auth for session and identity lifecycle. Proposed first method is verified email/password with recovery; choose transactional email delivery and test those flows before shared use. Do not implement custom password hashing or session tokens.

Use secure cookie and trusted-origin settings appropriate to each environment. Validate sessions server-side at every protected operation and enforce resource ownership in domain services and repository queries. Treat redirects or cookie-presence checks as navigation aids only. Keep preview callback URLs explicit; avoid broad wildcards that could expose production credentials.

Include owner scoping in reads, writes, nested relationships, storage authorization, background jobs, caches, and retrieval. A worker's broad database access does not authorize arbitrary user data access. Test at least two users and forged parent/resource IDs across each private module. Apply rate limits to authentication, uploads, model requests, and grading.

## Files and external fetching

Authorize upload initiation and completion. Generate private object keys; use expiring access URLs and verify ownership before issuing them. Validate actual file content, file size, type, parser limits, and extraction output size. Select and test malicious-file handling before public uploads; parsing runs with restricted execution and no imported-code execution.

Initial support is text-based PDF and manual text. Unsupported/encrypted/image-only documents receive a clear fallback. OCR and other formats require separate tested adapters. Private objects must not become public just because a user attaches them to a roadmap step.

Fetch external content only through approved connectors. For any later generic URL fetcher, block private/link-local/metadata destinations, revalidate redirects and resolved destinations, restrict protocols and response sizes, and bound timeouts. Do not pass arbitrary URLs to server-side fetch or a model-enabled tool.

## AI and agent controls

Separate instructions from evidence. Models and external agents cannot grant themselves permissions, run repository code, award verification, or change rubric policy. Enforce tool scopes and validate all structured output against server-side rules. Keep assessment grading data out of client payloads.

Minimize data sent to model providers. Select retention/data-use settings before processing real user content; describe that processing in onboarding and privacy copy. Retrieved private context must be filtered before model invocation. See [ai-system.md](ai-system.md).

## Secrets and database access

Keep database URLs, Better Auth secrets, email credentials, model keys, connector secrets, and job callback secrets server-side. Never use a public client environment prefix for secrets. Commit only placeholder variable names. Redact authorization headers, cookies, signed URLs, tokens, and private content in logs and error reports.

Use separate runtime and migration privileges, TLS connections, bounded pools, and parameterized queries. Keep integration credentials encrypted using a separately managed key or external secret store. Scope and revoke future agent credentials; store verifiable hashes for opaque API tokens. Never log token values.

## Retention, export, and deletion

Retention durations, backup recovery windows, and provider deletion behavior must be chosen and disclosed before external users provide personal data. Until then, use synthetic fixtures. Collect only data needed for the declared purpose.

Source deletion should immediately hide the source, prevent further processing, and enqueue deletion of objects, extracted text, excerpts, observations, vectors, and relevant caches. Invalidate derived estimates and regenerate affected context. Historical views may keep content-free IDs/status indicating deleted evidence; they must not preserve hidden copies of removed private content.

Account deletion revokes sessions and integrations, cancels owned jobs, removes private database records and objects, and tracks downstream deletion work. Minimal audit records may remain only under a documented retention basis and must not contain removed content. Restored backups must replay deletion tombstones before serving data, and backups age out according to the disclosed retention policy.

Exports include the user's profile, claims, permitted evidence metadata/content, goals, roadmaps, submissions, and results in a portable format. Exclude internal secrets and protected grading keys. Use authenticated, short-lived export delivery; do not email raw private archives by default.

## Release verification

Before pilot access, verify cross-user isolation, auth recovery/session invalidation, file access controls, secret scanning, source/account deletion, job cancellation, stale-result rejection, prompt injection resistance, and rate limiting. Test model outage and database restore recovery. Record results and unresolved issues; do not claim regulatory compliance or a security certification from these checks.

Operational alerts must avoid leaking sensitive data. A suspected exposure requires containment, credential/session revocation where appropriate, impact review, and a documented response based on the actual incident.
