# Services, installed agents, and MCP

Implementation update (2026-11-14): `plan.propose` accepts 1–24 stable topic IDs with optional version-1 definitions; unfamiliar IDs require definitions. Shared validation enforces identity, bounds, prerequisites/cycles and definition immutability; `plan.adopt` rechecks inside its transaction. New definitions remain proposals until adoption. `assessment.submit` accepts up to 25 issued answers to support larger maps; new topic explanations remain ungradable. `job.review` accepts only known adopted/catalog topic mappings. `resource.save` can save notes for new topics but cannot mark a nonexistent resource read. MCP permissions are unchanged: learning context includes adopted definitions, and module-resource reads contain actual linked references only. Existing issued sessions/IDs remain compatible. See [release-validation.md](release-validation.md).

Implementation note (2026-11-07): [mvp-status.md](mvp-status.md) records the implemented subset, actual checks and limitations. The design below remains the full target; it is not a claim that every feature or release gate is complete.

These are planned contracts, not implemented endpoints. Native adapters use the installed tools' supported interfaces, checked against their current help and official documentation before implementation.

## Two directions

- App → agent: Kynetic requests bounded topic/resource/quiz/JD/interview work from an installed agent.
- External agent → Kynetic: an agent used in its normal terminal/editor session calls Kynetic MCP tools to read permitted learning context or submit selected module evidence.

Do not try to control every agent using MCP. Do not treat an installed agent as blanket permission to read its private history, credential files, other projects, or run arbitrary commands.

## Adapter contract

Each adapter provides discovery, version/capability inspection, connection/authentication status, task start, optional resume, streamed/bounded result collection, cancellation, and health/error normalization. Expose unsupported capabilities explicitly.

Task requests carry workspace plus the applicable skill/project/module/JD/goal/conversation scope, authorized versioned context references, task/schema version, selected agent/configuration, output schema, deadline and resource limits. A skill quiz or app conversation must not require a fake module. Results carry run ID, lifecycle state, structured payload/provenance, observed usage where available and redacted error/approval state. These are expanded contracts; current runtime runs/grants remain narrower until implemented.

Launch via direct argv and stdin or a supported local API; never interpolate project text into a shell command. Prefer agent-managed authentication over copying tokens. Use OS credential storage only for Kynetic's own necessary local connection secrets. Opening an interactive sign-in is a user handoff, not a request to scrape credentials.

Status examples: not_installed, unsupported_version, sign_in_required, ready, busy, needs_approval, unavailable, failed, disabled.

## Agent-specific routes

The following documentation was consulted on 2026-11-07. These are integration candidates, not tested installed-version compatibility guarantees.

| Agent       | Proposed route                                                                                     | Constraints                                                                                                                                                                          |
| ----------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Codex       | Bounded programmatic CLI execution first; SDK/app-server for richer session lifecycle if justified | Use the actual installed executable and supported auth. App-server protocols are distinct from MCP; avoid relying on experimental transports without recording that choice           |
| Claude Code | Programmatic CLI execution with structured output and scoped tools; SDK only if needed             | Check output/session/approval support for the installed version. Do not choose an execution mode that silently changes authentication requirements                                   |
| OpenCode    | Local server API and a compatible client, or bounded CLI execution when sufficient                 | Verify server identity/version, local authentication, existing-vs-owned server lifecycle, and its advertised API                                                                     |
| Antigravity | Headless CLI or ACP where the actual installation supports it                                      | Detect the CLI separately from the IDE. An IDE launcher alone does not prove programmatic agent control; show unverified/unsupported instead of automating an undocumented interface |

Official references:

- [Codex app-server](https://learn.chatgpt.com/docs/app-server).
- [Codex SDK](https://learn.chatgpt.com/docs/codex-sdk).
- [Claude Code programmatic execution](https://code.claude.com/docs/en/headless).
- [OpenCode server](https://docs.opencode.ai/docs/server/).
- [Antigravity headless CLI](https://antigravity.google/docs/cli/headless/).
- [Antigravity ACP](https://antigravity.google/docs/cli/acp/).

A supported-adapter claim requires a smoke test using synthetic context: discovery/version, bounded task, result validation, unavailable/auth-needed path, cancellation, and applicable permission behavior. Target all four adapters; absent installations must not prevent the rest of the app from functioning.

## Shared application services

| Service                  | Operations                                                                                                                                                                                           |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workspace/settings       | Create/open workspace, preferences, grants, export/backup/restore/deletion                                                                                                                           |
| Project context          | Add approved folder, manage modules, select files, capture/inspect snapshots, detect changed context                                                                                                 |
| Source profile           | Add multiple resumes/imports, extract/review skill claims, deduplicate/conflicts, include/exclude, refresh and remove; no required current position or resume builder                                |
| Learning                 | Goals and personalized roadmaps, milestones/tasks, review/adoption, pause/resume, scheduling, goal-completion basis and Today                                                                        |
| Resources/retrieval      | Discover/fetch permitted public sources, chunk/index versions, scoped retrieval/ranking, validate exact source sections, replace resources and notes/read progress                                   |
| Assessment               | Dynamic scoped question/rubric generation and validation, issue immutable assignments, adaptive next-question transition, typed answers, eligible grading/results and retry                          |
| Capability history       | Read criterion summaries and provenance, correct claims/mappings, invalidate/recalculate                                                                                                             |
| Career                   | Public job search and listing import, JD review, skill/goal-based recommendations, project-to-JD/goal comparison, preparation, dynamic/adaptive interview sessions, answers and feedback                                                   |
| App conversation/actions | Persist conversation/context and execute validated user-intended operations against shared services with expected revisions/idempotency; distinguish requested changes, proposals and actual results |
| Runs                     | Agent discovery/status, enqueue task, approve through supported policy, observe/retry/cancel owned work                                                                                              |

Every mutation validates application/workspace access and nested resource ownership. Use expected versions for adoption/update, bounded/paginated reads, and operation-scoped idempotency keys. Long work returns a persisted job/run reference.

Whether the app exposes these through Server Actions, narrow desktop IPC, or loopback routes is an implementation choice. Never expose arbitrary filesystem paths, shell execution, SQL, or general process control as an application/MCP operation.

## Proposed Kynetic MCP surface

Local stdio is the default transport proposal; start it on demand under the client with an explicit workspace grant. A separate transport can be added only with appropriate local authentication and origin/access policy.

| Tool                        | Grant                   | Behavior                                                                                                            |
| --------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------- |
| get_learning_context        | learning:read           | Selected project/module purpose, active topics, bounded understanding and next actions                              |
| get_module_resources        | resources:read          | Relevant stored resource sections and explanations                                                                  |
| get_skill_evidence          | skills:read             | Scoped criterion results and permitted evidence summaries                                                           |
| get_job_preparation_context | career:read             | Selected reviewed JD requirements, preparation priorities, permitted project examples                               |
| submit_module_context       | context:write           | Selected artifact/file references or bounded text, attribution, source identity and idempotency key; pending review |
| submit_learning_evidence    | evidence:write          | Bounded demonstration report with assistance context; pending evaluation                                            |
| get_processing_status       | Matching resource grant | State/freshness of an owned operation                                                                               |

Question keys, hidden grading inputs, provider credentials, full private transcripts, and unrestricted raw-source retrieval are not default tool outputs. A source path supplied by an agent is untrusted and must resolve inside an approved root.

No tool grants self-verification, changes rubrics, expands access, or automatically adopts a plan. Validate/revoke grants at reads and before publishing writes. Disconnecting a client stops future access and cancels affected pending work where possible.

## Standalone CLI and remote connectors

First-launch setup can import a selected GitHub or GitLab repository with its HTTPS clone URL and can import user-provided LinkedIn export text. Git authentication, when needed, is handled by native Git. These local import actions do not register provider apps, authorize accounts, or synchronize sources.

A product CLI is optional later convenience around the same services. It is not required for installed agents or MCP. GitHub/GitLab/LeetCode/LinkedIn ingestion is a confirmed expanded product requirement, with supported access methods and scopes still to verify and manual import paths when direct access is unavailable. Multiple resumes and selected local roots contribute to the same skill profile. Do not treat a pasted profile URL or reference mock OAuth as a successful connector. Internet learning-resource discovery is required; indiscriminate repository crawling, cloud MCP hosting and always-on project watching remain separate scope. Public job search uses selected employer boards from the supplied discovery reference. Automatic applications are outside the app's scope.

## Implemented project operations

The authenticated loopback service adds `directory.browse`, desktop-only `directory.pick`, `project.files`, `project.create`, `project.clone`, `project.cancel`, `project.update` and `module.edit`, plus archive/restore through `module.archive` with an explicit boolean. These operations are not exposed as MCP permission-expansion tools. `project.clone` returns a persisted task reference; the UI reads its status and can cancel it. HTTPS URL/folder/parent validation, creation limits, Git subprocess policy and publication checks live in the local service, not in the renderer.

`interview.draft` saves a bounded answer array, active question and assistance declaration against an issued interview. It cannot grade or rewrite a submitted interview. `interview.submit` retains its existing immutable final-answer/source-version checks.

## Expanded shared operations — 2026-11-10

`goal.save`, `roadmap.create/propose/adopt/status`, `task.update`, `schedule.save`, `source.import/review/remove`, `resource.discover/cancel/fetch/manual/select/annotate/remove`, `practice.start/answer/next/draft/cancel`, `project.compare`, `job.preferences`, and `conversation.create/send/cancel/retry/apply/remove` use the same authenticated operation boundary and domain services. Source detail and resource retrieval queries are authenticated bounded reads. They do not expand external MCP grants.

Conversation actions are an allowlisted subset of existing services, not arbitrary filesystem/SQL/process access. Native configuration profiles are selected at conversation creation. Source context references are explicit; freshness is checked before invocation/publication. Raw grading inputs never enter normal context or resource retrieval. Validated action receipts contain actual results and prevent repeat application; a reserved interrupted action must be inspected before issuing a fresh action.


## Antigravity conversation adapter — 2026-11-10

The installed **Antigravity CLI `agy` 1.5.4** supports documented headless and ACP use. It is distinct from the `antigravity` desktop launcher. Discovery now probes `agy --version` and labels the 1.5.x conversation candidate separately; finding only the IDE still reports an unsupported interface. OpenCode 2.2.5 remains discovery-only.

The Agent page can select Antigravity. Kynetic starts `agy` with direct arguments, sends one `user` event through stdin, closes stdin and validates one successful terminal `result` event from stream-json output. Existing conversation output/action schemas, authorization, freshness checks, cancellation and idempotent receipts still apply. The native agent name is optional. Kynetic uses native sign-in, the terminal sandbox, disabled slash expansion and session-only strict settings that deny file, command, web and MCP tools. In `agy` 1.5.16, disabling slash expansion makes `--mode plan` ineffective. Kynetic enforces the 120-second deadline and 256 KB combined output limit itself because the native print deadline can emit `SUCCESS` with a partial response. These settings use native agent controls. [Headless protocol](https://antigravity.google/docs/cli/headless/), [CLI permissions](https://antigravity.google/docs/permissions/#antigravity-cli).

This adapter currently supports **Agent conversations and validated app actions**. Legacy module tasks, quiz/interview provider selection and resource search still use their existing providers; external Antigravity-to-Kynetic MCP and ACP sessions have not been tested. Discovery checks version, not authentication, so it never claims a live connection solely from an executable.


Conversation context additions (2026-11-10): `conversation.create` accepts optional bounded `documentIds` (10 saved learning documents), `goalIds` (10) and `roadmapIds` (10), alongside existing module/source/job IDs. IDs are resolved through local services before creating/sending/applying. Missing references fail; old context JSON defaults these lists to empty. Selected document versions/excerpts and selected planning records participate in stale-output checks. Document removal aborts and erases dependent conversations; unselected learning-resource excerpts are excluded from prompts. App-control goal/roadmap/task state remains explicitly disclosed in Agent. No external-MCP grant is expanded.

## Conversation agent/model selection — 2026-11-10

`conversation.create` accepts an optional bounded model ID. `conversation.send` accepts optional provider, native profile and model overrides; absent values use the conversation's last accepted choice. Switching providers without overrides resets the profile/model to native defaults. Each accepted message atomically records its execution choices and updates the conversation defaults. Existing context references, bounded successful-turn history, freshness, action validation and native authentication remain shared across switches. A busy turn must finish or be cancelled before another send. Retries retain the failed turn's agent/profile/model. Reusing an operation key with changed message or execution choices is rejected.

An optional `revisesTurnId` on `conversation.send` links a new message to an existing turn in the same conversation. It defaults to that turn's agent, profile and model and uses the successful transcript preceding the original message. App state and eligible sources are retrieved as usual. The edited turn preserves thread defaults and previous records, and any resulting app actions require review. Retrying an edited turn keeps its original history boundary.

`conversation.models` is an authenticated bounded read through the operation endpoint. Codex uses its documented app-server initialization and `model/list`, without starting threads or inference. Antigravity uses `agy models` and reads tab-separated or space-aligned model IDs and labels. Claude exposes documented Sonnet/Opus/Haiku aliases after checking the executable; aliases resolve through native configuration and do not certify account access. Discovery never reads credentials or private chat histories. An explicit model is sent as the Codex thread model or as a separate `--model` argument for Claude and Antigravity. An empty selection uses native defaults. Custom model IDs are supported, and failures show a sanitized installation, timeout or native-configuration explanation with retry. No automatic provider fallback occurs.

Discovery uses a separate scratch directory, at most two processes, a 10-second deadline (5 seconds for Claude version inspection), bounded output, cancellation on shutdown, and at most 20 cached provider/profile catalogs for five minutes. The Codex catalog includes at most 100 visible models. These choices and the response labels come from the installed CLI, not a frozen list of OpenAI model names. Official contracts: [Codex model discovery](https://learn.chatgpt.com/docs/app-server#list-models-modellist), [Claude model aliases](https://code.claude.com/docs/en/model-config), [Antigravity model listing and flags](https://antigravity.google/docs/cli/headless/#select-a-model-effort-or-agent).

## Live conversation replies — 2026-11-24

The authenticated, turn-scoped `GET /api/conversation-progress?turn=<id>` server-sent event stream carries a bounded reply preview, progress stage and any provider-supplied reasoning summary. Codex uses an ephemeral stdio app-server thread with shell tools disabled and read-only sandboxing. Claude Code uses stream-json partial messages and Antigravity uses `agent_response` step deltas when emitted. The preview reads the first `response` string in the JSON envelope. The complete result must pass schema, action and source-freshness checks before the service saves it or applies actions. [Codex app server](https://learn.chatgpt.com/docs/app-server), [Claude Code streaming](https://code.claude.com/docs/en/headless#stream-responses), [Antigravity streaming JSON](https://antigravity.google/docs/cli/headless/#streaming-json).

## Daily task planning — 2026-11-11

Authenticated `task.plan` accepts `taskIds` (1–100 unique current adopted tasks), optional nullable `date` (`YYYY-MM-DD`), and optional nullable `priority` (`do`, `schedule`, `delegate`, `eliminate`). At least one patch field is required. Omitted fields retain saved values; null clears them. All selected IDs and dates validate before committing a batch. Ordinary state includes `taskPlanning`. `task.update` optionally includes `planning: { date, priority }` to save task details atomically with status/notes. This does not expand external MCP grants or add `task.plan` to the Agent action allowlist. The existing allowlisted `task.update` accepts its optional planning fields under the same validated user-intent boundary.


## Document upload and retrieval — 2026-11-11

Authenticated same-origin `POST /api/documents/upload` accepts a raw binary file body (up to 5 MB) and a URI-encoded `X-Document-Name`; it validates extension, parser output and quotas, creates the ordinary versioned source/document, and returns its ID. The MIME stored in the database comes from the validated format. No general filesystem path or shell operation is accepted. `document.retry` takes `sourceId`/expected `revision`; `document.update` takes those plus category and context inclusion. Ordinary state exposes category/indexing metadata, never original BLOBs or embedding vectors. Existing authenticated `/api/source?id=...` reads extracted text for document detail.

Included document passages are automatically retrieved for configured conversations, module topic/guidance runs and adaptive quiz/interview generation, with bounded exact-span citations and source/version checks. Document changes invalidate dependent outputs; deletion cancels active conversations/module runs and erases dependent private sessions/transcripts. Document operations do not join the agent action allowlist or expand external MCP grants. Public-resource discovery remains a separate bounded public query.


Goal pathway contract (2026-11-11): `goal.save` returns `{ id, roadmapId }` and atomically initializes the single draft pathway. `roadmap.create` returns `{ id }` for that goal's existing pathway, or initializes one for a legacy goal without one; the historical title field remains accepted for compatibility. Further planning uses `roadmap.propose`/`roadmap.adopt` on the same ID. Goal edits retain optimistic revision checks and invalidate pending roadmap proposals. Agent instructions describe this flow and automatic Today tasks.


## Public job search — 2026-11-24

`job.search` accepts bounded keyword, company, location and arrangement filters, an optional skill term or phrase and a page number. The Jobs field uses keywords to match role and company together. The separate skill filter matches text in the title or description. Search returns normalized postings, the matching total and the count of unavailable boards. `job.import` accepts the listing ID and displayed revision, resolves the listing through a fixed board, then saves it once with its source URL in the existing JD workflow. Both actions use the authenticated, same-origin local JSON operation boundary.

## Automatic project analysis and project quiz operations

`project.add` and `project.create` accept `analyze: true` to queue local discovery. A successful `project.clone` queues analysis after checkout. `project.analyze` and `project.analysis.cancel` take the project ID. State exposes queued, running, ready, failed and cancelled analysis records with a notice when applicable.

`practice.start` accepts `projectId` for project quizzes. A `moduleId` selects one module in that project and a null value selects all current modules. The service validates ownership and freshness, pins each snapshot and revision, and requires enough questions to cover the selected modules. Existing skill, job and legacy module scopes keep their operation shape.

## Full-set Quiz

The app and Agent start current quizzes with `practice.start` and `quizFormat: "choice"`. Generation runs in bounded batches and publishes the full validated set together. `quiz.progress` saves the current position and draft choices by issued question ID. With `submit: true`, it validates a complete set and records all answers transactionally. Replaying the same submitted choices is idempotent. Keys remain internal and unknown assistance makes the result ineligible as assessed evidence. `quiz.upgrade` creates one linked replacement for an older unfinished session. Existing legacy operations continue to serve older integrations and interview practice.

## Technology logos

`source.logo` accepts a source ID, current version ID, claimed skill name and direct HTTPS SVG or PNG URL. Agents can propose it for an explicitly selected source. Applying the reviewed action fetches and validates the image before binding it to the current claim. The authenticated local service serves catalog logos and active approved images. Search availability depends on the configured agent.
