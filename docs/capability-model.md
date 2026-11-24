# Understanding and evidence model

Implementation note (2026-11-07): [mvp-status.md](mvp-status.md) records the implemented subset, actual checks and limitations. The design below remains the full target; it is not a claim that every feature or release gate is complete.

## Distinct concepts

| Concept                 | Meaning                                                         |
| ----------------------- | --------------------------------------------------------------- |
| Claim                   | User/source assertion about experience or understanding         |
| Artifact observation    | Traceable fact about a selected project snapshot                |
| Estimated understanding | Policy-derived interpretation with uncertainty and provenance   |
| Assessed demonstration  | Performance against recorded criteria under declared conditions |

A module can work without its builder understanding every concept. A repository dependency or agent report supplies context, not automatic learner verification. Missing evidence remains unknown.

Combine eligible skill information from all added resumes, profile sources and selected local projects, keeping duplicates, conflicts and source provenance explicit. No latest-resume-only policy or required current position defines capability. Project-to-JD/goal comparisons distinguish observed artifact coverage from assessed understanding; source assertions remain claims. Goal/roadmap completion on Today measures tracked work and is not a skill score. Separate project progress tracking is outside the requested scope.

## Topic and module relationships

Use stable topic IDs with descriptions, aliases, domain tags, prerequisite relationships, and criterion/rubric references. Names are not identifiers. A topic can appear in many modules and JDs; a module can cover many topics.

Store module-context and adopted topic-plan versions behind each assessment. Prior results can reduce redundant learning only when their criteria, scope, assistance conditions, and freshness are applicable. Do not assume all questions tagged Python measure the same capability.

## Assessment policy

Before issuing questions, store session mode, topic scope, question versions, rubric versions, permitted help, effort estimate, and retry policy. Learners can see assessment criteria without seeing answer keys.

Validate that answers belong to an issued assignment, use the correct answer schema, and target the expected version. Reject missing grading configuration. Distinguish a repeated request from a new learner attempt.

Recommended criterion outcomes: demonstrated, partially demonstrated, not demonstrated on this task, and ungradable. A parser/model/agent failure is ungradable or failed processing, not lack of ability. Automatic conceptual grading remains assessed feedback until evaluated against reviewed examples and approved for stronger labels.

The current MVP shows qualitative criterion-level feedback. The confirmed 2026-11-09 product extension adds assessment-based skill scores, as recorded in [decisions.md](decisions.md) and [product-expansion-proposal.md](product-expansion-proposal.md); the basic Python policy is now implemented as recorded in the leading 2026-11-10 mvp-status.md section; broader conceptual scoring remains unavailable. Numeric policies need versioned rubrics, reviewed aggregation and calibration. A score represents assessed scope rather than universal mastery, confidence or job-match probability.

## Basic claimed-skill and advanced assessments

Imported or manually claimed skills start unverified with no score. For a plain language claim such as Python, issue a basic language assessment; frameworks, specialist applications and advanced topics are outside its initial scope. Completing the basic assessment yields an overall basic-language score, scored subtopics, and explanations of strengths and areas to improve. Exact basic subtopics, numeric scale and weighting require reviewed rubrics. Unknown or failed processing cannot become a numeric zero.

Do not withhold the basic overall score until advanced or broader professional coverage is assessed. Show the assessment's basic scope clearly. Unassessed advanced topics do not count as failures or lower the basic score. Users can take optional advanced assessments later through assessment or interview mode; retain separately scoped results and the original basic history. Interview answers contribute scores only under eligible issued criteria and recorded assistance conditions; coaching alone cannot award assessed skill.

Both Quiz and Interview dynamically generate and adapt questions from selected skills, project context and/or reviewed JD requirements. Persist and validate each question/rubric assignment before accepting its answer, then adapt within the declared basic/advanced scope. Reviewed generation/evaluation policies and calibration precede scored publication. Do not require learners to see hidden answer keys to approve generation. Invalid or unavailable generation yields a retryable/ungradable path, never zero ability. A different difficulty mix must not silently make scores incomparable or impose an expert-question ceiling on a basic-language score.

## Assistance and practice

Record permitted tools/help, user-declared or observed assistance, the basis of those observations, and unknowns. AI-assisted performance is useful evidence under suitable criteria but does not silently imply independent performance.

Hints, worked examples, retries after feedback, and practice sessions remain visible in history. Do not merge a best retry into the original result or treat absence of a help declaration as proof of independence. The local app is a learning tool, not a proctored credential system; the device owner can inspect local data.

## Evidence lifecycle

Each eligible observation/result needs an owned source or attempt reference, immutable version, locator, timestamps, extractor/assessor, policy/rubric version, and review state.

Exclude deleted, rejected, superseded, inaccessible, untraceable, or ineligible evidence from current summaries. Deduplicate the same source/version/question result. Retain conflicts and stale results with explanations; never silently select only the highest score.

Removing a source deletes Kynetic's stored content/excerpts as requested, invalidates dependent estimates, clears affected caches, and cancels dependent jobs. Historical displays may retain content-free tombstones without hidden copies of removed content. Preserve unaffected completed work and attempts.

## JD coverage and interview feedback

A requirement has original JD text spans, required/preferred status, reviewed topic mapping, expected criteria, and rationale. Report evidence-supported coverage, partial demonstration, uncertainty, and demonstrated gaps separately.

A failed or merely attempted assessment never satisfies a requirement. If extraction finds no usable requirements, request clarification/review rather than inserting defaults. Do not infer work tenure, degrees, or job suitability from quiz performance.

Interview feedback separates conceptual correctness, reasoning/tradeoffs, project evidence, answer structure, and clarity. Personal examples must be grounded in user-provided facts. Interview practice may supply evidence only when its conditions and rubric permit it.

## Learning progression

Prioritise current-module relevance, necessary prerequisites, high-impact uncertainty, available time, and assessed understanding. Avoid mandatory generic tests. Adopted plan changes require review and preserve completed work.

Track retained or transferred understanding with a later/changed task where useful. Reading progress and project progress remain separate from this measure.

## Current exact basic policy

`resources/assessment-policy.ts` and `src/modules/adaptive.ts` implement versioned Python basic-language symbolic generation and exact-choice scoring, separate from the old module catalog. Each of four basic subtopics has two items; each subtopic contributes one quarter of the 0–100 overall performance. Only complete issued samples produce an overall result; advanced scope is never in that denominator. Declared assistance, practice and prior identical-question exposure prevent independent-evidence eligibility. This is bounded task performance, not calibrated universal mastery. Other generated conceptual rubrics remain private/ungradable pending evaluation. Profile Skills combines claims, reviewed project-learning contexts and session history while retaining their distinct evidentiary meaning.

## Quiz result estimate

A completed, fully scored multiple-choice Quiz shows a practice estimate within its tested scope. For N issued questions, C correct answers, and G equal to the sum of the reciprocal option counts, estimate the skill level as `round(100 × clamp((C − G + 1) / (N − G + 2), 0, 1))`. G adjusts for chance success. The two neutral units of evidence temper estimates from short quizzes. Accuracy is the percentage of issued questions answered correctly, shown to one decimal place when needed. Elapsed time measures from question issuance to final submission and is displayed independently. Older ungraded quizzes show unavailable scores. The estimate does not grant eligibility or update verified skill evidence.
