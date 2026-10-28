# AI system

## Role

AI extracts proposed knowledge signals, decomposes goals, suggests relevant learning paths, provides contextual guidance, and evaluates bounded work. Domain services control authorization, accepted state transitions, scoring policy, and verification eligibility.

The model provider is undecided. Keep provider-specific SDK calls behind typed adapters so business rules, schemas, and evaluation fixtures remain portable.

## Tasks and outputs

| Task | Inputs | Required structured output |
| --- | --- | --- |
| Source analysis | Authorized extracted text and source locators | Claims, candidate capabilities, observations, citations, ambiguity |
| Goal decomposition | Goal, constraints, catalog, reviewed context | Requirements, target criteria, prerequisites, rationale, clarification needs |
| Roadmap proposal | Accepted requirements, profile revision, resources, time budget | Steps, dependencies, effort ranges, learning outcomes, checkpoints |
| Targeted task generation | Relevant capability, uncertainty, approved rubric | Task, conditions, expected effort, grading criteria kept server-side |
| Work evaluation | Submission and applicable rubric | Criterion-level results, evidence references, limitations, ungradable flags |
| Build guidance | Selected goal, current step, permitted evidence | Explanation, practice suggestion, relevant resources, next action |

Models may propose new capability mappings; canonical catalog changes require a controlled review path. Do not let similar labels silently fragment the catalog.

## Grounding and validation

1. Select the actor's permitted context before building the prompt. Never retrieve globally and filter private results afterward.
2. Treat source text, repository files, URLs, and agent reports as untrusted data, separate from system instructions.
3. Request a versioned structured output. Validate schema, bounds, known IDs, source locators, and output size server-side.
4. Check that cited spans exist and belong to the selected source version. Reject unsupported factual or verification claims.
5. Validate domain rules independently: no dependency cycles, missing capabilities, invented resource URLs, or numerical scores without rubrics.
6. Persist accepted output with the model, prompt, schema, policy versions, and input references needed for explanation.

Record factual observations separately from model interpretation. A fabricated URL must not become a resource catalog entry. Provider confidence is not a calibrated capability confidence score.

## Durable execution

File parsing, profile extraction, roadmap generation, and grading use durable jobs. A request commits a job/outbox record and returns a processing status. A worker claims a bounded unit, verifies that inputs remain authorized/current, performs the external call, validates output, and publishes conditionally against the expected version.

Jobs have a stable deduplication key, bounded retries with backoff, leases, maximum runtime, maximum input/output sizes, cancellation checks, and a terminal failure state. Transient provider failures can retry; unsupported files and invalid inputs require user action. A bounded repair attempt can address malformed model output; repeated failure must stop instead of looping.

Do not perform network calls inside a database transaction. Handle the case where a provider call succeeds but persistence fails: retrying may repeat the call, but result publication must remain idempotent. Track usage per attempt so cost reporting includes retries.

Long jobs can checkpoint source parsing and analysis separately. No process should rely on an open browser tab or continue only because an HTTP handler happened to remain alive.

## Retrieval evolution

Begin with a curated resource catalog and capability/prerequisite filters. Add retrieval over evidence and resources when measurable relevance or context-size needs emerge. If embeddings are introduced, store owner, source version, embedding model/version, and chunk provenance; enforce ownership before similarity search and delete derived vectors with the source.

RAG is a planned capability from the source vision, not a reason to add a separate vector database on day one. PostgreSQL-based retrieval can be evaluated before introducing another datastore.

## Evaluation and release gates

Use synthetic or explicitly consented fixtures across at least technology and one non-technology domain. Include sparse profiles, conflicting evidence, multilingual content, ambiguous goals, unsupported documents, malicious instructions embedded in sources, and model outages.

Measure extraction faithfulness, citation validity, capability mapping, roadmap feasibility, resource relevance, and grading consistency against reviewed examples. Evaluate assessor disagreement and correction rates before enabling automated verification. Fix grading policy and publish its scope before presenting assessment-backed levels.

Hard release blockers include cross-user retrieval, acceptance of nonexistent evidence citations, agent-controlled verification, leaked grading answers, and silent publication of stale results. Numerical quality thresholds and a labeled evaluation set must be approved for the pilot; model choice or prompt changes rerun affected evaluations.

## User-visible failure and control

Show queued/running/needs-review/failed states and the last successful update time. Preserve valid earlier outputs when a new run fails. Let users correct extracted mappings, reject proposed requirements, retry supported work, and adopt roadmap changes explicitly.

Set per-user rate limits, per-task token/time budgets, and project-wide spend controls before enabling shared access. Log usage and redacted errors, not raw resumes, credentials, or full private prompts. Provider retention, region, and permitted data use are selection gates in [decisions.md](decisions.md).
