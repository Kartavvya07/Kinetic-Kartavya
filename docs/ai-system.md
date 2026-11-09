# Agent-backed learning system

Implementation note (2026-11-07): [mvp-status.md](mvp-status.md) records the implemented subset, actual checks and limitations. The design below remains the full target; it is not a claim that every feature or release gate is complete.

## Role

Kynetic owns learning state, source selection, criteria, authorization, and publication. Installed agents provide bounded analysis/generation/evaluation tasks through adapters. Models and agents never decide their own access or award final verification status.

The default plan uses the user's installed agents and supported authentication. A direct model-API provider is optional future scope, not a required cloud dependency.

## Tasks and structured results

| Task | Inputs | Required result |
| --- | --- | --- |
| Module discovery | Approved project metadata and bounded file index | Proposed module boundaries, file references, purpose, ambiguity |
| Topic/roadmap planning | Goal, skills, selected project/JD/source versions, time/depth constraints and prior demonstrations | Personalized topic IDs, prerequisites, relevance, tasks, target criteria and proposed revision; no ready-made curriculum recommendation |
| Resource discovery/retrieval | Exact learning outcome, prerequisites, learner context and permitted internet sources | Checked section/chunk references with locators, versions, relevance, language/cost/effort unknowns and retrieval provenance |
| Contextual guidance | Current module/topic/blocker, permitted context, requested depth | Relevant explanation/help, source references, next action; optional practice |
| Dynamic quiz generation | Selected skills, project/module and/or JD, approved basic/advanced rubric policy, relevant source chunks and session state | Validated question/options, protected grading configuration, criteria, scope and source/version references; issue before accepting answers |
| Answer evaluation | Issued question/rubric, answer, declared conditions | Criterion outcomes, response evidence, limitations, disagreement/abstention flags |
| JD extraction | Pasted JD and topic catalog | Requirements with exact text spans, required/preferred labels, proposed topic mapping, ambiguity |
| Dynamic interview | Selected skills, project decisions and/or reviewed JD, prior answers and mode | Grounded issued questions, adaptive probes within scope, criterion feedback and follow-up tasks |
| Source synthesis/comparison | Eligible information across all added sources, selected project and reviewed goal/JD criteria | Deduplicated skill claims/observations with conflicts and provenance; artifact coverage separate from assessed understanding; no title-based skill inference |

Use deterministic code for structural validation, exact-answer formats, eligibility, state transitions, and publication. Use an agent for interpretation only where a reviewed policy supports it. A long paragraph or matching keywords is not proof of comprehension.

## Grounding and validation

1. Select authorized workspace/project context before invocation; bound bytes, files, and excerpts.
2. Distinguish application instructions from untrusted source files, JD text, resources, and agent reports.
3. Require a versioned schema appropriate to the adapter's output capabilities. Invalid/unstructured responses cannot silently become accepted structured records.
4. Validate known IDs, source ownership/version, existing cited locators, dependency ordering, result bounds, and resource provenance.
5. Store proposed interpretations separately from accepted observations and user-adopted plans.
6. Preserve agent/executable, model where reported, prompt/schema/rubric/policy versions, and source references. Unknown usage/model metadata remains unknown.
7. Publish only after access and expected generation/revision checks. Deleted or stale context cannot be reintroduced by a late response.

Do not fabricate resource links or silently substitute a demo result when generation fails. Manual input and reviewed fixtures can keep the app useful, with their provenance visible.

## Guidance and assessments

Users choose hints, explanation, worked examples, or deeper help. Checks remain relevant to their selected skill/project/JD scope and depth. Guidance must respect assessment assistance conditions and must not expose protected grading keys through MCP, user-visible retrieval or normal guidance context.

Separate practice/coaching from assessed attempts. The expanded target requires dynamic questions and adaptive sequencing; reviewed fixtures support evaluation, manual/offline paths and regression checks rather than defining all possible sessions. Validate generated question semantics, relevance, answerability and rubric eligibility under a reviewed generation/evaluation policy before issuance. Learners must not have to inspect hidden answers to approve their own questions. Invalid/ambiguous items are rejected/regenerated or reported unavailable. Conceptual assessment can abstain or provide provisional feedback until policy calibration permits stronger labels.

Persist each issued question and rubric version, source references, answer, outcome and adaptive decision. Choose the next prompt after evaluating the prior answer, targeting uncertain subtopics and appropriate challenge within the declared scope. A basic Python assessment never silently escalates to advanced internals, frameworks or DSA. Optional advanced assessments/interviews have separate scope. Prevent retries/reloads from issuing duplicate next questions or overwriting submitted answers; bounded generation failure is not learner failure. Stop/sampling and numeric aggregation policies must be versioned and tested against the assessment's required criteria.

## Resource and personal-context retrieval

Proposed architecture: discover/fetch permitted internet material → structure-aware chunks retaining headings and exact locators → versioned local index → bounded retrieval/ranking for an explicit learning outcome → source/relevance validation → exact section on the roadmap. Documentation, papers, articles and available video chapters/transcripts can contribute. An index match alone does not establish teaching quality or best fit. Evaluate retrieval coverage, prerequisite relevance, source validity and later user usefulness. Chunk size, embedding/reranker models, store and refresh strategy remain unchosen; no hosted vector service is a prerequisite. See the primary [RAG paper](https://arxiv.org/abs/2005.11401) for retrieval-conditioned generation, not a guarantee of resource quality.

Personal retrieval combines eligible information across all added resumes, profiles and selected local projects, preserving provenance/conflicts and avoiding duplicate evidence. Use task-relevant authorized chunks rather than concatenating every source into each prompt. Public learning-resource discovery and private skill/project context have distinct visibility and network rules. Every chunk needs a source/version/locator and inclusion state. Recheck access, source freshness, deleted state and expected task revision before publishing; deleting a source removes/inactivates derived chunks, indexes, caches and queued inputs. Never index protected grading keys into general guidance/context retrieval.

Validate conceptual grading against relevant correct, partially correct, contradictory, irrelevant, keyword-stuffed, and AI-assisted answers. Evaluate assessor disagreement and correction rates. Changing a provider, prompt, rubric, or question policy reruns affected evaluations.

## Execution and failures

Persist work before spawning agent tasks. Use owned processes with per-task deadlines, bounded stdout/stderr, bounded retries, cancellation, and a terminal state. Stream progress when supported, but persist task lifecycle independently of the page or renderer.

Distinguish not installed, unsupported version, sign-in needed, permission denied, provider unavailable, malformed output, ungradable answer, and source changed. Do not switch providers or broaden permissions without the user's applicable choice. Native agent retries/usage must be reflected where observable.

Keep the last valid plan/results, visible freshness, and safe retry. A crash or parser failure does not lower the learner's capability.

## Evaluation and release gates

Use synthetic fixtures for modules, resources, JDs, questions, answers, and injected instructions. Include sparse/conflicting evidence, renamed/deleted files, missing agents, denied approvals, invalid output, cancellation, restart recovery, and multilingual/ambiguous input where supported.

Hard blockers include host execution of learner code, scope leakage, inaccessible-source substitution, failed attempts counted as passed, empty answer bypasses, fabricated evidence citations, agent-controlled verification, lost history, and stale-result publication.

Measure topic/resource relevance, source faithfulness, quiz correctness, grading consistency, interview relevance, workflow overhead, and later application of learning. Initial self-use does not establish general learning-speed gains.

## Data flow and cost

Local data persistence does not prevent installed agents from sending selected inputs to their providers. Show which agent is used and which project context is included. Respect that tool's supported sign-in, data-use, permission, and billing behavior. Do not assume all subscriptions, models, or usage reports are interchangeable or free.

Store bounded redacted diagnostic metadata, not raw private prompts, provider credentials, or full agent transcripts in logs. Any optional transcript persistence belongs in explicit private workspace storage with deletion/export behavior.
