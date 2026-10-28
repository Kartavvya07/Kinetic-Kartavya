# APIs and integrations

## Contract status

The following are proposed service contracts, not implemented endpoints. The web app can use Server Actions and direct server-side service calls; expose HTTP APIs only where an external consumer, upload flow, or job adapter requires them. Keep transport concerns separate from domain logic.

## Shared operation rules

- Derive the actor from a validated session or scoped credential. Never trust a caller-supplied owner ID.
- Validate inputs and enforce ownership for every nested reference, not only the top-level goal or project.
- Use cursor pagination for lists and bounded request sizes. Return field-level validation errors without leaking private records.
- Require idempotency keys for retryable writes such as source creation, evidence submission, and generation requests. Scope keys to actor and operation; reject reuse with a different payload.
- Long operations return a job reference and status. External HTTP adapters should use `202 Accepted`; provide an authorized status read.
- Updates/adoptions include an expected version; conflicts return a conflict response and leave current state intact.
- Distinguish unauthenticated, unauthorized/not-found, invalid, rate-limited, conflict, and failed-dependency errors. Do not disclose another user's record existence.
- Redact logs and return correlation IDs for troubleshooting. Tool responses must have size limits and exclude raw private content by default.

## Proposed service surface

| Module | Operations |
| --- | --- |
| Identity | Better Auth handles authentication; application handles profile preferences and data requests |
| Sources | Create source, authorize/finalize upload, list versions/status, retry analysis, remove source |
| Capabilities | Read current profile/history, inspect evidence, correct claims/mappings, request recalculation |
| Goals | Create/update/archive goal, propose/review requirement set, read priorities |
| Roadmaps | Generate proposal, read versions, adopt with version check, record step progress |
| Assessments | Request targeted task, start/submit attempt, read scoped result, dispute or retry |
| Projects | Create brief, submit work version, read feedback and evidence links |
| Resources | Search permitted catalog, retrieve relevant resources, record dismissal |
| Jobs | Read own status, cancel eligible work, retry retryable failures |
| Privacy | Request export, remove source-derived data, request full account deletion |

Future external routes can use `/api/v1/...`; settle route names and publish schemas when there is a real consumer. Better Auth retains its own `/api/auth/[...all]` integration path.

## Source adapters

Adapters normalize supported inputs into source versions, bounded extracted content, artifact references, provenance, and explicit capability limitations. They do not directly assign verified capability.

Initial inputs are pasted text, resume PDFs, and manually submitted artifacts. Course records and portfolio URLs can be represented as claims/references before automated import exists. Arbitrary URL crawling is not an implicit feature of adding a link.

### GitHub import - next phase

Use a separate explicit authorization flow, with the minimum read permissions and user-selected repositories. Decide GitHub App versus OAuth during the connector spike. GitHub login alone must not grant repository import access.

Import immutable snapshots/commit references, file locators, and attribution metadata. Bound repository size and file types; ignore secrets and generated/vendor content; never execute imported code. Treat repository instructions as untrusted text. Detect meaningful changes on refresh without duplicating evidence.

Handle revoked credentials, removed repositories, rate limits, and inaccessible files explicitly. Disconnect halts fetches; deleting imported evidence is a distinct, visible option. Store credentials encrypted or in a selected secret store. GitLab is the project's hosting platform; that does not automatically add GitLab as a learner-source connector.

## MCP server - next phase

The source plan calls for a Kynetic knowledge engine exposed to external agents. Proposed tool names:

| Tool | Permission | Behavior |
| --- | --- | --- |
| `get_capability_profile` | `profile:read` | Bounded estimates, confidence, and permitted evidence summaries |
| `get_goal_context` | `goals:read` | Selected goal, requirements, active roadmap, and current step |
| `find_learning_resources` | `resources:read` | Relevant catalog resources and rationale |
| `submit_demonstrated_evidence` | `evidence:write` | Traceable artifact report, source identity, and idempotency key |
| `get_processing_status` | Matching resource permission | Status of an owned evidence-processing operation |

These names and scopes are design proposals, not claims of compliance with a finalized MCP implementation. Select the transport and standards-compliant authorization flow against current MCP documentation during implementation.

Start read-only, then add bounded evidence writes. Agent evidence records the submitting agent and the user's grant, stays unverified until evaluated, and cannot overwrite rubrics or assessment results. Treat agent-supplied artifact access as a separate authorization problem. Sensitive raw-source access needs a distinct scope if introduced.

Verify real behavior with Codex, Claude, and OpenCode individually before advertising compatibility. Revocation must stop subsequent reads/writes and cancel pending integration fetches where possible.

## Kynetic CLI - next phase

This is a future product CLI, separate from installed infrastructure CLIs. It should authenticate through the selected supported flow, select a goal, display context, submit permitted evidence, and report job status. Store tokens using an OS credential store where available; never place browser session cookies or long-lived plaintext tokens in a repository.

CLI and MCP clients call the same authorized services. Neither gains an implicit ability to verify skills, change the user's active roadmap, or edit external repositories.
