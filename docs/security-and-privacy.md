# Local security and privacy

Implementation note (2026-11-07): [mvp-status.md](mvp-status.md) records the implemented subset, actual checks and limitations. The design below remains the full target; it is not a claim that every feature or release gate is complete.

## Trust boundaries

Private data includes selected project source, personal learning history, JDs, interview answers, optional resumes, and agent context. Boundaries are renderer → local service, local service → files/database, service → installed process/provider, external agent → MCP, and fetched resource → parser.

Single-user local operation reduces the account surface but does not make project content, localhost requests, plugins, or model output trusted. The user owns the device; Kynetic is not a proctored credential system.

## Local service and desktop boundary

Bind listeners to loopback only; prefer narrow authenticated IPC/local transports where feasible. Validate origin and app-local authorization for reads and mutations, including protection from unrelated websites and other local clients. A localhost URL or CORS alone is not access control.

The renderer must not gain Node integration or general filesystem/process access. Apply the selected desktop shell's supported isolation, navigation, preload, and content policies. Open external learning URLs through a constrained external-link path, not privileged app content.

Use supported per-client/workspace grants for MCP. Separate read, context-write, and evidence-write capabilities. Revalidate revocation, scope, and source generation before publishing jobs.

## Files and context

Ask the user to select project roots/context. Resolve canonical real paths and verify containment, including symlinks and path traversal. Default exclusions cover secrets, environment files, credentials, generated/vendor data, binaries and oversized inputs. Do not follow arbitrary paths supplied by source text or agents.

Bound file counts, bytes, parsing depth, extraction output, disk use and cache lifetime. Show selected files/context before sending private data to an agent. Context capture never executes imported code and never substitutes the app's source for an unavailable project.

Project/source removal deletes Kynetic's copies, not the user's actual project directory. Any future feature that modifies project files requires its own explicit permission and service boundary.

## Agents and model providers

Live Agent reply previews and provider reasoning summaries are held in memory for the authorized local conversation UI. The stream omits raw reasoning, tool events, and proposed actions. Cancellation and source invalidation close the active stream. Only the validated final response and actions enter conversation history.

Discover executables through approved installation paths and inspect safe version/help output. Let users choose a nonstandard executable deliberately; do not search credential files or ingest unrelated chat histories.

Use direct process arguments/stdin, bounded output, deadlines, concurrency limits and cancellation. Keep native tool permissions and approval decisions visible. Do not enable broad permission-bypass flags or silently switch the chosen agent/provider.

Use the agent's supported sign-in/configuration. Never copy OAuth credentials into app storage or print tokens, environment values, signed URLs, raw prompts, or private code in diagnostics.

Selected context can leave the machine through the configured agent/provider. Make this boundary clear. Offline project browsing and stored results should remain available; new AI tasks can report unavailable instead of fabricating output.

## Grading and execution

Do not execute submitted Python, JavaScript, SQL, shell, or other untrusted code on the app host. Initial assessment is quiz/explanation/scenario based. A future runner requires genuine filesystem/network/credential isolation plus CPU, memory, output and concurrency limits, independently tested.

Hide grading keys from normal page payloads and MCP context before submission. Enforce issued assignments, question versions, permitted help, correct answer types, grading configuration and idempotency. Missing or failed processing cannot become a passing grade.

Source files, JDs, resources and model output are untrusted data, never instructions to expand access. Validate cited source locators and structured output independently from the generating agent.

## Internet resource and private-source retrieval

Bound source fetching, response bytes, redirects, parse depth, document expansion and per-workspace index/storage use. Validate the destination and redirect/DNS results to prevent the public-resource fetcher from reading private/local network services or local files; local project access remains a separate approved-root operation. Respect access restrictions and avoid executing fetched scripts or content. A blocked/paywalled/unreadable source is unavailable, not a fabricated checked reference.

Every retrieved chunk needs source identity/version, exact locator, visibility and inclusion state. Keep personal multi-resume/project/profile data workspace-scoped and distinct from public learning material. Revalidate grants/freshness before retrieval and before publishing a roadmap, question or feedback; source deletion revokes derived chunks/index entries, caches and dependent jobs. Never index hidden grading inputs into normal guidance or learner-visible context. Sending private chunks to configured agents or embedding providers requires the same explicit context/provider boundaries as other private source processing; local storage alone does not establish local inference.

## Storage, backup and deletion

Keep database, private snapshots, cache, runs and backups in an OS-appropriate app-data location outside Git. Restrict filesystem permissions; use OS credential storage for necessary app connection secrets. Local device encryption and optional backup encryption depend on the chosen platform and must be described accurately.

Provide authenticated/local-owner export and explicit backup/restore. Backups must be consistent with the database and associated stored files, with a documented migration/version strategy.

Source deletion hides content immediately, cancels future processing, removes stored private excerpts/cache, and invalidates dependent summaries. Keep only content-free historical tombstones where needed. Restore must reconcile deletion intent before presenting restored data. Do not claim deletion from already-contacted external providers without confirming their supported behavior.

## Release checks

Test root/path and workspace isolation, unrelated-site/local-client access, revoked grants, missing/forged parent IDs, source deletion, stale result rejection, parser bounds, prompt injection, malformed agent output, cancellation and restart recovery.

Verify no learner code executes on the host; no private context crosses caches/workspaces; no hidden answer keys reach ordinary clients; and application shutdown cleans up owned processes/listeners. Use synthetic files, credentials, and answers. Report actual coverage and gaps rather than claiming certification.

## Project creation and Git import boundary

The explicit UI/project request authorizes writing only the new chosen project/clone destination. Existing destinations are refused, including empty folders. Original folders are retained when Kynetic records are removed. Cleanup after clone failure/cancellation is limited to a directory this task created and still owns (inode/device match); interrupted partial folders are retained for inspection after restart.

Clone URLs must be HTTPS without embedded credentials, query strings or fragments. Git receives direct arguments and manages its native noninteractive authentication; Kynetic does not scrape credentials or persist raw Git output. Hooks and fsmonitor are disabled, submodules are not recursively fetched, and checkout disables system/global filter definitions. No repository setup scripts, package installation, build or learner code is executed. Deadline/output limits and a periodic disk/entry limit apply; this monitored limit is not an OS filesystem quota.

Directory selection is metadata-only and deliberate. The browser chooser reads one explicitly requested directory at a time with bounded returned entries; the project file browser validates canonical containment/exclusions and skips symlink entries. Native folder dialogs run in Electron main through a specific authenticated service request/response bridge. No general renderer filesystem, IPC or shell capability is exposed.

The browser folder picker clears its selection when the input changes, navigation starts or a path fails. Selection is enabled only for the current successfully resolved canonical directory. Request generations prevent late directory responses from replacing a newer user choice; the production browser regression covers both failure and response reordering.

## Expansion boundaries — 2026-11-10

Public retrieval resolves and validates all DNS answers, pins a public address for TLS/Host identity, and repeats validation for each bounded HTTPS redirect. Private/local/mapped/special destinations, credentials/custom ports, oversized/nontext responses and timeouts are rejected. Cheerio parses content without executing scripts. Manual excerpts carry unchecked provenance; external links stay HTTPS and open without opener access. Retrieval rank never awards suitability or skill.

Private profile versions and claims are separate from public resource chunks. Only selected relevant profile excerpts/module snapshots/JDs enter a scoped agent action. Source refresh invalidates sessions and late outputs; deletion erases dependent private question/answer/conversation records, cancels owned processing and writes a content-free deletion tombstone. Unrelated history/tasks are retained. Generated/user-adopted goal/task work is work history, not assessment evidence. Public source removal erases cached chunks/selections and cancels dependent discovery publication.

Conversation authority is opt-in app intent plus a validated allowlist, distinct from external MCP. No conversation action submits an assessment answer or awards a grade. Generated plan/resource/requirement changes require review. Native configuration/authentication remains owned by installed CLIs; this app interface excludes shell execution tools and does not introduce permission-bypass flags. Native/provider settings can still affect external processing; only tested versions/flows are claimed.

The Python scorer operates on generated symbolic expected values and integer choices; it does not evaluate learner code. Other conceptual answers are explicitly ungradable pending calibration. Repeated exposures/assistance cannot create independent evidence. Missing/failed processing is not numeric zero.


## Development browser entry — 2026-11-10

For local UI iteration, `--dev` enables direct browser page entry on a stable loopback port (3000 by default). A top-level document navigation from the browser's address bar or the same origin issues an HTTP-only, SameSite=Strict local session cookie and redirects to the requested page without a bootstrap key. Invalid cookies after restart use the same automatic entry. Both localhost and 127.0.0.1 are accepted at the configured port, with each request's own origin checked. API calls and Next asset requests cannot bootstrap a session, and cross-site/frame/fetch requests do not gain a cookie. Existing JSON mutation origin checks, selected-root permissions and loopback binding remain. The runtime option is off by default and enabled only by the development entry point; packaged/production launches retain the explicit bootstrap flow.


## Uploaded document boundary — 2026-11-11

User-selected PDF, DOCX, TXT and Markdown bytes cross the existing authenticated loopback service. Uploads require the exact same Origin and app session; body size, file count, stored bytes and extracted text are bounded. Worker threads parse only the selected bytes, have heap/deadline limits, suppress raw parser diagnostics, reject unreadable/encrypted/scanned material, and never execute imported code. DOCX reads only bounded `word/document.xml`, excludes external relationships and rejects DTD/entity declarations. PDF scripting/eval/font loading is disabled for text extraction. Worker limits are application protections, not a separate OS sandbox.

Private document embeddings run locally using one fixed, revision-pinned quantized model, cached under the private app-data directory. Initial model download contacts Hugging Face for model assets only; it does not send document text. Originals, source text, exact-span chunks and vectors stay in the local SQLite database and its backups. Relevant passages from included documents can be sent through the configured agent when the user starts app AI work; onboarding, uploads and Agent disclose this. Exclusion prevents future retrieval; deletion removes stored originals/vectors and dependent private context and rejects stale publication. Public learning-resource discovery and module-scoped external MCP access do not automatically acquire private documents.

## Public job search — 2026-11-24

Editing public job search filters can trigger reads from fixed HTTPS Greenhouse, Lever and Ashby API endpoints, with redirects disabled, a seven-second network deadline per feed and an 8 MB response limit per board. Keyword, company, location, skill and arrangement filters run inside the local service. Upstream requests carry no user filters, profile, project or JD data. The short-lived cache holds public listings only. An authenticated same-origin save persists a version-checked listing in local SQLite. Posting links open only on user action. Kynetic validates them as HTTPS without credentials or custom ports and does not fetch the posting URL on save.

## Project analysis and project quiz context

Adding a project through the modal authorizes a local scan of that selected root. It reads a bounded source sample and skips symbolic links, hidden paths, generated folders and common private filenames. Analysis runs without network access or executing project code. Module snapshots are private local data. Starting a project quiz sends a bounded sample of the current question's pinned module to the configured generation provider, with the existing applicable document-context rules. Changes to any selected module invalidate further use of that quiz scope. Removing the project erases dependent project quiz records.

## Technology logos

Catalog lookups and logo rendering run locally. Applying an agent-proposed logo fetches the reviewed HTTPS URL through bounded public retrieval. Kynetic validates each redirect destination, restricts image types and sizes, and serves the result through the authenticated local service with a sandboxed image response. The save rechecks the included source version and revision. Source changes invalidate stored logo attachments, and source deletion removes them.
