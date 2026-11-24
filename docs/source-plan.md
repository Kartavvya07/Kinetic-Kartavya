# Requirement traceability and selective reuse

## Implementation checkpoint — 2026-11-14

The topic contracts, source-owned definition projection, validation, UI, GitLab configuration and regression tests are fresh root-app code, reusing the existing plan JSON, services, controls and fixtures. No new code/assets were copied from `implementation/` or Trove, and neither reference checkout was modified/launched. Trove's read-only review reconfirmed HEAD `ef17062f8454f34c02aa641d7de725f0a23dc2d4` with pre-existing working-tree edits. Its licensing/release patterns remain reference material, not Kynetic functionality or security certification; its optional sharing pipeline is not adopted.

Inspected Trove source hashes (SHA-256; exact bytes, including working-tree state):

| Path relative to Trove | SHA-256 |
| --- | --- |
| `docs/sales-readiness-plan.md` | `a4cfb1c8cd8d30a600edc0f90e18dfc10ebc03bf1a892f08fe2d0067ca020fde` |
| `commercial/contracts.ts` | `fe8dfc548e08c833506b7c4d510982c21482bd861ff475a42d59b9314ba57f06` |
| `commercial/release-config.mjs` | `dca74dcef643f873f738416213b8bd0d2a9b47e386e0f7a75926dc25a63ddaf3` |
| `lib/licensing.ts` | `da453253cd60434b5ff842856bd129194e6cbb007e7c32c921d540b75c45f315` |
| `desktop/licensing.cjs` | `93c4a92ed2ea894792d744482940d6dee56d92e566d39153002b12124e5313d1` |

## Current source of truth

The latest user instructions replace the previous broad cloud-first plan with a fresh local learning and interview-preparation app. The current docs are self-contained; no prior chat, downloaded PDF, or running prototype is needed to understand the target.

| Requirement                                                                                                            | Primary documents                                                                 |
| ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Project builders learning while building with AI; self-use first                                                       | product.md, features.md, roadmap.md                                               |
| Per-module topics, necessary prerequisites, exact resource sections and quizzes                                        | features.md, capability-model.md, data-model.md                                   |
| Personalized internet-section resources and proposed chunking/RAG, without a curriculum/template browser               | product-expansion-proposal.md, features.md, ai-system.md, security-and-privacy.md |
| All eligible sources combined into a skill-centered profile; dynamic/adaptive skill/project/JD Quiz and Interview      | product.md, features.md, capability-model.md, data-model.md                       |
| Multiple goals/roadmaps, Today tasks and goal completion; project progress tracking explicitly withdrawn               | product-expansion-proposal.md, features.md, decisions.md                          |
| JD comparison and interviews grounded in learning history                                                              | product.md, features.md, ai-system.md                                             |
| Local data/runtime and installed-agent integration                                                                     | architecture.md, api-and-integrations.md, security-and-privacy.md                 |
| Fresh build with selective code reuse                                                                                  | AGENTS.md, development.md, implementation-review.md                               |
| Eight primary tabs, Library sources/resources and contextual details; Linear-inspired learning UI | features.md, architecture.md, DESIGN.md                                           |
| Documentation baseline followed by explicit local MVP implementation                                                   | AGENTS.md, decisions.md, development.md                                           |

The earlier five-page source PDF remains historical background for the broad learn/build/prove/grow vision. It is not a dependency or an authority over later explicit user decisions.

## Reference checkout

Source: [kaushalkumar-e01/Kynetic](https://github.com/kaushalkumar-e01/Kynetic).
Reviewed commit: b0d913987842ee0b3e6a6862275daa5b63eb0f2e.
Location: [implementation/](../implementation/), a nested Git checkout with its own history.

Its FastAPI app is not the new product foundation. Do not move it to the repository root, merge its package graph, preserve its scoring just because tests exist, or treat its historical completion reports as current acceptance evidence.

## Reuse candidates

| Candidate                                                         | Inspect before copying                                           | Intended use                                                                              |
| ----------------------------------------------------------------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| frontend/data/roadmaps/                                           | Accuracy, exact links, topic granularity, attribution            | Reviewed topic/resource seed material, not mandatory whole-language curricula             |
| backend/app/services/catalog/                                     | Question semantics, answer keys, difficulty/source claims        | Small reviewed question fixtures, adapted to new topic/rubric/assignment models           |
| frontend/components/views/AssessmentsView.tsx                     | Large embedded state machine, grading assumptions, accessibility | Extract bounded question/feedback rendering where useful; do not copy the entire view     |
| frontend/components/views/AssistantMarkdown.tsx                   | Link handling, sanitization, dependency fit                      | Rendering contextual explanations                                                         |
| frontend/components/ui/                                           | Existing behavior, keyboard states and new data contracts        | Selected controls                                                                         |
| backend/app/services/resume_parser.py and bounded parsing helpers | Resource limits and error handling                               | Optional later import helpers when the core workflow needs them                           |
| backend/tests/ and synthetic E2E fixtures                         | Which real invariant each test verifies                          | Adapt useful examples; replace assertions that bless flawed scoring or old infrastructure |

Preserve legitimate attribution and verify source metadata before presenting reused content as reviewed or validated. The historical catalog's own labels are not evidence of review.

## Do not carry forward

The process sandbox, length/keyword grading, empty-answer comparison fallback, assessment-presence JD matching, code-detection-as-verification, global private repository cache, local-source substitution, custom JWT/token handling, OAuth mistakes, request-time schema repair, and stale source/evidence lifecycle are documented defects.

Existing visual styling is optional reference. No design-system migration or full redesign is needed before the new functional flows work.

## Reuse ledger

The app structure and services were written fresh. Bounded content reuse from reference commit b0d913987842ee0b3e6a6862275daa5b63eb0f2e:

| Original                                                                                            | Destination                          | Changes and verification                                                                                                                                                                                                                                                                                                                    |
| --------------------------------------------------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `backend/app/services/catalog/web_catalog.py`, `mcq_specs`, TypeScript discriminated-union question | `resources/catalog.ts`, `ts-union-1` | Reworded a single conceptual choice question, reduced to three choices, added stable question/topic/version/criterion. No catalog generators, grading code or dependencies copied. Checked against the official TypeScript Narrowing handbook and assigned-answer regression tests. Attribution: Kynetic reference repository/commit above. |
| `frontend/data/roadmaps/fullstack-roadmap.ts`, HTTP resource entry                                  | `resources/catalog.ts`, HTTP topic   | Reused the MDN HTTP Overview public URL as a candidate, independently opened the current official page, selected the HTTP-flow section and wrote new relevance/criteria. No whole curriculum, duration claims, UI or state copied.                                                                                                          |

Other questions, service code and controls are new. All six resource URLs were opened during the build; catalog reachability is dated rather than an ongoing validation guarantee. Official references are linked in the catalog. `implementation/` HEAD and its existing untracked `.impeccable/` status were unchanged at final inspection.

For each actual reuse, add: original commit/path, new path, purpose, dependencies removed/retained, trust/behavior changes, preserved attribution, and verification run. Keep this factual rather than a list of hypothetical imports.

## UI reference revision

The new screen components and SVG icon system were authored in `src/components/` to follow the user's eleven UI references. No prototype UI code or reference screenshots were copied. Inter is self-hosted from the [Google Fonts Inter source](https://github.com/google/fonts/tree/main/ofl/inter) in `public/fonts/inter.ttf`, with its original SIL Open Font License retained as `public/fonts/OFL.txt`. `scripts/package.ts` includes these public assets in the desktop bundle.

## Expansion implementation provenance — 2026-11-10

All new planner, source synthesis, safe resource retrieval, symbolic Python generator, adaptive sessions, conversation bridge, comparison services and UI forms are fresh root-app code. The reference `backend/app/services/resume_parser.py` was inspected as a bounded candidate; it was not copied (no PDF parser introduced). No new reference UI, execution, auth, scoring or catalog code was copied. `implementation/` remains a separate checkout; its pre-existing untracked `.impeccable/` is preserved.

Cheerio is a normal production dependency for nonexecuting HTML parsing. Installed Codex CLI help and the official [CLI reference](https://learn.chatgpt.com/docs/cli/reference) were consulted for `--profile`, native configuration, JSON output, ephemeral execution and live `--search`. Actual synthetic provider smoke tests, rather than documentation alone, establish the recorded local compatibility. Python symbolic questions are newly authored from ordinary basic-language semantics; live resource retrieval checked the official Python tutorial's exact `#defining-functions` locator.


## UI overhaul provenance — 2026-11-10

The shell, task/progress views, learning cards and Library presentation are authored in the fresh root app. Existing project/module/service interactions are retained. `tracking-views.tsx` renders the existing planner's tasks, versions and events; it adds no second progress store. No code or assets were copied from `implementation/`. Existing self-hosted Inter and authored SVG icon conventions remain. Dialog transition CSS uses the globally installed transitions-dev skill's modal recipe, with the existing native-dialog focus/portal lifecycle and shared motion tokens. The user's four supplied images guide visual composition; they are not embedded as app content. Synthetic screenshot data stays in temporary test directories.


## Antigravity adapter provenance — 2026-11-10

Fresh root-app changes in `src/agents/configured.ts` and `gateway.ts` follow installed `agy` 1.5.4 help and the official [headless protocol](https://antigravity.google/docs/cli/headless/). No code, tokens, native configuration or transcripts were copied. The existing conversation schema and validated action bridge are reused. `scripts/conversation-smoke.ts --antigravity` uses synthetic context and deletes its temporary Kynetic database. Native provider-managed synthetic session history may remain under that provider's retention policy.


Agent context UI follow-up (2026-11-10): shared custom select, checkbox CSS, category/context picker, starter overlays and combined Documents library are fresh root-app code. No assets, controls or execution code were copied from `implementation/`, and no new UI dependency was installed.

## Today composition and daily planning — 2026-11-11

The supplied two dashboard images guide the task-panel/right-rail composition; neither image is embedded or copied into app assets. The daily selector, picker, matrix, goal rail, shared-service metadata patch and additive SQLite migration are authored in the fresh root app. Existing TaskRow, progress, task history and custom-select controls are reused locally; no reference implementation code, dependency or source data is copied. Synthetic browser/service fixtures stay in temporary directories.


## Unified document provenance — 2026-11-11

The document library, upload control, additive schema, worker parsers, category detection and shared retrieval service are fresh root-app code; no reference implementation code/assets were copied. Production dependencies are [Transformers.js](https://huggingface.co/docs/transformers.js/v3.8.1/en/index), [PDF.js](https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib.html) and [fflate](https://github.com/101arrowz/fflate). The fixed [MiniLM model revision](https://huggingface.co/Xenova/all-MiniLM-L6-v2/tree/751bff37182d3f1213fa05d7196b954e230abad9) is fetched as a local inference asset; its model name/revision is stored with every completed index. Existing source/version/claim services and public-resource discovery are reused within the fresh app. Synthetic parser/browser files stay under temporary test data, never in the normal workspace.


Single-goal pathway refinement (2026-11-11): fresh root-app edits reuse the existing planner, learning card, task controls and tabs. The additive insert guard retains legacy alternate plans/history. Today removes the separate task picker and includes undated active-goal work through the existing daily selector. No new dependency, external asset or prototype code is used.


Today/Documents annotation refinement (2026-11-11): reused the fresh app's task modal, completion/status/priority operations, progress component, links and document uploader. Removed the standalone discovery UI while preserving its shared service and saved section renderer. Native buttons/links provide whole-surface task/goal activation without wrapping interactive controls in another button. No dependency, asset, prototype code, database migration or learner data change was introduced.

## Jobs discovery reference — 2026-11-24

`~/projects/jobs` at `9cdf4ac` supplied public ATS endpoint patterns from `ingestion_service/app/autonomous_engine.py` and employer/board identifiers from `shared/data/master_company_catalog.json`. Kynetic implements the adapters, normalization, filters, pagination and save flow in TypeScript. Wealthfront was added after checking its public Lever board and Notion uses its current Ashby board. The Python services, cloud pipeline and paid provider integrations remain reference material. Provider contracts were checked against [Greenhouse](https://docs.greenhouse.io/job-board.html), [Lever](https://github.com/lever/postings-api) and [Ashby](https://developers.ashbyhq.com/docs/public-job-posting-api).

## Technology branding assets

`resources/devicon-technologies.json` contains IDs, aliases, colors and local asset mappings derived from Devicon v2.18.0. The service serves SVG images from the pinned Iconify Devicon package. The existing Devicon v2.17.0 assets and selected v2.18.0 compatibility assets in `public/technology/` use the bundled MIT license. The JavaFX wordmark comes from the OpenJFX maintainers at Gluon. Brand marks identify their respective technologies. [Devicon v2.18.0](https://github.com/devicons/devicon/tree/v2.18.0) · [Iconify Devicon package](https://www.npmjs.com/package/@iconify-json/devicon/v/1.2.84) · [Gluon](https://gluonhq.com/news/starting-up-a-new-java-client-desktop-app/)
