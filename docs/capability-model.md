# Capability and evidence model

## Concepts

| Concept | Meaning | Example |
| --- | --- | --- |
| Claim | A person's or source's assertion; no automatic proof | "I understand fault tolerance" |
| Evidence | A traceable artifact or observation supporting a bounded inference | A design document discussing retry behavior |
| Estimated capability | A policy-derived judgment with uncertainty and provenance | System design estimate based on reviewed artifacts |
| Verified capability | Performance demonstrated against recorded assessment criteria | Successful fault-tolerance exercise under rubric v1 |

These are related concepts, not four mandatory stages through which every source progresses. A source can support several capabilities, and a capability can have many sources, conflicting observations, and assessment attempts.

"Verified" means verified within the recorded task, rubric, assessor type, and conditions. It does not imply independent certification or universal proficiency. Display whether an assessor was automated or human. Automated results need evaluation and an approved verification policy before receiving this label; otherwise show assessed evidence.

## Proposed representation

Capabilities have stable IDs, domain tags, descriptions, aliases, rubric references, and prerequisite relationships. Names are not identifiers. Avoid a technology-specific enum of skills.

The PDF illustrates a 0-10 level scale. Proposed UI scale: optional 0-10 levels backed by capability-specific rubrics, accompanied by confidence and provenance. Unknown is `null`. Zero can only represent an observed result under a rubric, not absence of evidence. Scores across unrelated capabilities are not directly comparable.

Initial anchor descriptions are drafts for authoring rubrics, not a calibrated universal measurement:

| Range | Proposed interpretation |
| --- | --- |
| 0-2 | Early familiarity or limited demonstration under the stated conditions |
| 3-4 | Can perform bounded tasks with guidance |
| 5-6 | Can complete typical tasks independently |
| 7-8 | Can handle complex work and explain tradeoffs |
| 9-10 | Repeated advanced performance across substantial contexts |

Do not ship numerical inference for a capability without an applicable rubric. Prefer criterion-level feedback or qualitative evidence when calibration is insufficient.

## Observation and aggregation policy

Every observation records capability, source version, source locator, extractor/assessor, timestamp, rubric/policy version, supported inference, and review state. Resume assertions remain claims until corroborated. Team repository membership does not prove authorship; commit counts and course badges do not establish mastery.

Proposed aggregation rules:

1. Exclude deleted, rejected, unauthorized, superseded, or untraceable evidence.
2. Deduplicate the same artifact across imports so repeated uploads do not increase confidence.
3. Consider relevance, attribution, recency, task complexity, independence, and assessment quality under an explicit versioned policy.
4. Keep estimate, confidence, and verification status separate. Store a reason for confidence rather than accepting an unexplained model probability.
5. Expose conflicting evidence and stale results; do not silently replace them with the highest score.
6. Retain profile revisions with causal references, subject to privacy deletion rules. Recalculate when sources or accepted results change.

User corrections amend claims, mappings, and inclusion decisions with an audit trail. Users cannot award themselves verification by editing a level. Model extraction cannot promote itself into verified assessment evidence.

The exact aggregation formula, freshness windows, verification thresholds, and assessor calibration are open decisions. Before a public scored release, choose and version them, evaluate against labeled synthetic/consented examples, and document uncertainty. Do not invent a formula in UI code.

## Goal requirements and priorities

A goal requirement records capability, target criteria/level, importance, prerequisite context, rationale, and who approved it. Requirements are goal-specific, editable proposals.

For known rubric-compatible levels, a simple displayed gap may be `max(target - current, 0)`. For unknown or incompatible levels, show "needs evidence" rather than a fabricated numeric gap. A numeric gap alone is insufficient to order learning.

Priority should consider goal relevance, unmet prerequisites, capability gap, uncertainty worth assessing, available time, and learning cost. Proposed behavior: assess an important uncertain capability before assigning a long remedial path; trust strong relevant evidence enough to avoid redundant tests. Record the reasons for each priority.

## Verification and reassessment

Targeted assessments declare criteria, scope, conditions, grading version, and reassessment policy. Store attempts separately from results. A generation/grade failure is not a learner failure. Feedback distinguishes unsupported, partially demonstrated, demonstrated, and ungradable criteria.

Assessment answers must not be exposed before submission through the UI or client payload. New evidence can challenge an earlier result; preserve its scope and date while flagging the conflict for review. Verification freshness must be domain-sensitive rather than automatically expiring all capabilities on the same date.
