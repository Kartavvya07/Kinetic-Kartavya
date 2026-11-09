# Reference prototype: reuse and defects

Historical review: 2026-11-07, [kaushalkumar-e01/Kynetic](https://github.com/kaushalkumar-e01/Kynetic), commit b0d913987842ee0b3e6a6862275daa5b63eb0f2e, cloned into [implementation/](../implementation/).

The user subsequently required a ground-up local app. This review therefore defines reusable parts and regression cases, not a plan to extend or repair the prototype. Its application code was not changed during review.

The later [2026-11-09 feature comparison](reference-feature-gap-audit.md) audits reference capabilities against the fresh app and expanded product plan. It is a static source review, not a rerun of the historical checks below.

## What exists and may be useful

The prototype contains a Next.js/React interface, FastAPI services, custom JWT auth, SQLAlchemy/SQLite models, an assessment catalog, project analysis, JD matching, goals/roadmaps, an assistant, and tests.

Reuse candidates are reviewed catalog/resource data, bounded UI controls and question renderers, Markdown rendering, appropriate parsing helpers and synthetic fixtures. Inspect each candidate independently and record actual reuse in source-plan.md.

The fresh product still needs module/context-bound learning plans, exact resource selection, valid module quizzes and feedback, shared understanding history, structured interviews, installed-agent adapters, MCP and the local desktop/runtime boundary.

## Reproduced defects to exclude

| Priority | Observed behavior | Regression requirement for the fresh app |
| --- | --- | --- |
| Critical | Submitted Python reached host builtins and read a temporary marker file while sandbox metadata claimed filesystem access was disabled | No host execution of untrusted learner code; any future runner needs genuine tested isolation |
| High | Global repository cache keyed only by owner/repo returned a synthetic private summary to a caller with no credentials | Authorize before private cache reads; scope to grants/workspace/source version and invalidate on revocation |
| High | A failed Python quiz scored 0%, yet a Python-only JD matched at 100% with a Passed skill assessment explanation | Requirement coverage uses eligible criterion results, never mere assessment presence |
| High | Empty answer submitted through the quiz endpoint passed a coding question at 100% | Enforce issued assignment, question type/version, answer schema and valid grading data |
| High | Unrelated conceptual text longer than 30 characters received 80%; keyword presence also drove grading | No length/substring mastery scoring; evaluated rubrics and abstention for explanations |
| High | An inaccessible unrelated repository used Kynetic's local source and reported accessible | No source substitution; distinguish inaccessible, partial and absent observations |
| High | Deleting a synthetic project left its two evidence records in place | Source removal invalidates observations, summaries, caches and pending work |
| High | A bearer token still authenticated after logout; GitHub OAuth state was not validated and a field named encrypted_token held plaintext | Do not copy auth/connectors; local access uses scoped supported mechanisms, with revocation and proper secret handling |

Additional concerns: repository dependency detection was treated as personal capability; unknown ability was a numerical zero; resource URLs could be invented from skill names; AI output was accepted without sufficient task/source validation; schema repair and long model retries ran in request paths; progress had split localStorage/database sources of truth.

## Historical check results

These results describe the old checkout only. They are not new-app verification.

| Check | Result |
| --- | --- |
| Frontend npm dependency install | Succeeded using the existing npm lockfile with install scripts disabled |
| Production build and TypeScript check | Failed: RoadmapsView imported UserProgressStore from a module that did not export it |
| Frontend lint | Completed with two React Hook warnings |
| Backend suite, Python 3.12.13 | 100 passed, 1 failed in 22.03 seconds |
| Failed backend test | Routing-introspection test assumed a matching route had endpoint; installed FastAPI returned an _IncludedRouter object. This did not alone establish broken HTTP routing |
| Additional synthetic probes | Eight defect probes reproduced the behaviors above; no real private credentials/repositories were used |
| Browser pass | Landing plus four authenticated views rendered in development; projects/assessments examined at 1440, 768 and 390px |

Live model calls, real GitHub OAuth, PostgreSQL, production deployment and external E2E scripts were not exercised. Temporary local review servers were stopped.

## Interface observations

The single-reviewer UI pass found a coherent shell, but twelve destinations, broad technology exams and an implementation-architecture panel obscured the desired learning task. Search/notifications included inert affordances, and a 768px layout retained the sidebar and overflowed to 781px. Small text and compact actions also need attention if reused.

Use these as lessons for functional task design. Do not import the old shell/navigation as the fresh app's information architecture or launch a visual-polish project before the core flows work.

## Build consequence

Create the fresh application outside implementation/. Reuse narrow, checked parts and add regression cases at the new service/adapter boundaries. Do not spend the initial build fixing the old app, migrating its private records, or adopting its backend/auth/scoring architecture.
