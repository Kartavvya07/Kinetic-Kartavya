# New-session implementation prompt

Copy the prompt below into a new session opened at `/home/kadenstack/projects/kynetic`. The prompt authorizes implementation in that new session; this document's creation does not authorize work in the current documentation-only session.

---

Implement Kynetic's complete planned local learning/interview product and its commercial-launch foundations. Work in `/home/kadenstack/projects/kynetic`.

Read the repository instructions before doing anything. Inspect Git status/diff, preserve unrelated edits and existing documentation changes, and read `~/.agents/AGENTS.md` plus applicable skills. Do not delegate unless applicable instructions or I explicitly authorize it. Do not modify or launch `implementation/` as the new app. Inspect Trove read-only where noted below; do not alter its code, deployments, database, credentials or customer information.

Read, in order:

1. `docs/README.md`.
2. `docs/product.md`, `docs/features.md`, `docs/architecture.md`, `docs/decisions.md`.
3. `docs/production-readiness-plan.md`, which includes the source-checked implementation audit, full feature backlog, UI specifications and release gates.
4. `docs/commercial-launch-plan.md`, which defines the paid local offer, accounts/licensing/seats, minimal online infrastructure, pricing/payment/site/legal requirements, testing model and mandatory pre-launch checklist.
5. `docs/mvp-status.md`, `docs/development.md`, `docs/roadmap.md`, `docs/implementation-review.md`, `docs/source-plan.md`, `DESIGN.md` and relevant domain documents.

The latest user decisions and these two plans supersede older statements that all accounts, commercial billing or voice/video are out of scope. Historical verification is evidence about its dated revision, not proof that the current checkout passes.

## Outcome and authorization

Build the planned product in complete, tested vertical slices. This is an implementation request, not another planning task. Use the existing working app and shared service boundaries; do not replace them with static pages or rebuild the repository. Do not stop after a scaffold or deliver disconnected feature placeholders as completion.

This prompt authorizes necessary local source changes, dependencies, reviewed migrations, synthetic fixtures, checks and isolated test packaging. Prepare the small online control service and website for deployment. If the chosen owner-controlled free-tier accounts are connected and scope is confirmed, necessary isolated staging provisioning/deployment is in scope. Do not provision paid services, enable paid overages, make live charges, migrate owner/Trove data or open public sales without the specific required account/offer approval. Current filler business details must not be represented as real.

Proceed with documented reversible defaults without repeatedly asking permission. Resolve technical choices with focused spikes and record material decisions. When an actual external account, provider approval, hardware or missing supplied tool blocks a dependent step, complete independent work, keep the feature honestly unavailable, and report the exact blocker. Do not invent credentials, payment success, licenses, jobs, compatibility, deployment or passed tests.

## Product to build

The app helps builders learning with AI:

1. Add optional resumes/documents, selected local projects and supported connected-account data.
2. Extract reviewable skills/claims with source provenance, duplicates/conflicts and meaningful contribution context.
3. Discover proposed functional modules in approved project scope and allow accept/edit/merge/split/exclude.
4. Build extensible topic/prerequisite maps grounded in modules, sources, goals and reviewed JDs.
5. Test understanding through contextual, adaptive questions and eligible reviewed assessment policies.
6. Recommend precise resources and next learning tasks, with reviewed roadmap revisions and automatic Today tasks.
7. Compare evidence against reviewed jobs and use the supplied discovery integration when actually available.
8. Practise grounded interviews through text and live voice/video with captions, a focused coding workspace and whiteboard.
9. Receive useful criterion-level feedback connected to actual answers/artifact versions and proposed next learning.

Use the full workstreams, acceptance criteria and dependency sequence in `docs/production-readiness-plan.md`; the list above is not a replacement for that detail. The source audit found a working base, but fixed-name claim extraction, six-topic module contracts, narrow scoring, absent module/account/job discovery and missing live interview surfaces need real completion. Re-inspect the current implementation before changing it.

Claims, artifact observations, estimates and assessed demonstrations remain separate. Unknown is not zero. Completing a task or producing working code cannot independently verify understanding. Preserve attempts, assistance, versions and unrelated completed work. Generated plans/module/topic interpretations need the prescribed review. General conceptual grading must abstain until its policy passes evaluation; schema-valid model output is insufficient.

## Paid local business model

Kynetic is always a paid commercial product for:

- Individuals buying a named-user license.
- Universities purchasing named student seats.
- Companies purchasing named employee seats.

Testers get separately identifiable, expiring and revocable **testing grants** for the same product. Do not create a public free tier, an unlicensed tester build or a reduced license-bypass code path. A release-candidate environment can use separate services/keys without weakening entitlement/security controls.

Projects, resumes, documents, assessments, learning history and ordinary execution remain local by default. Installed-agent/native provider authentication stays with that agent; never scrape or copy its credentials. Their subscriptions/terms/charges remain separate. No Kynetic-funded inference, secret paid fallback or SaaS learning backend as a side effect. Validate the separate live-media/runner provider route and any cost before enabling it.

The small online control service owns managed identity, orders, licenses/test grants, device activation, institutions/seats, operator audit and release metadata. It does not host learner libraries, transcripts or raw project content. Institutional billing/seat administration must not become shared learning workspaces or employer/student surveillance.

## Licensing requirements

Inspect the current Trove patterns at `~/projects/trove/docs/sales-readiness-plan.md`, `commercial/`, `lib/licensing.ts`, `desktop/licensing.cjs` and its sales/release implementation. Reuse only bounded reviewed code/patterns with actual provenance recorded in `docs/source-plan.md`. Trove is a reference, not security certification or deployed Kynetic infrastructure. Its content-sharing pipeline is not requested here.

- Require a fresh successful online entitlement check at every distributed app/backend launch, including a previously activated device. A cached token alone cannot authorize a new launch.
- Proposed defaults: refresh every five minutes, maximum signed authority lifetime fifteen minutes, two devices per named learner. Cap authority by license/seat expiry. Keep these centrally versioned and consistent with published terms.
- Check after wake/restart/account switch. Denial/revocation invalidates authority; temporary network failure can retain only remaining valid authority. Publish the real revocation bound and outage policy.
- Bind signed authority to account, license/seat, random device identity, launch/session, environment, permission set, version, issue/expiry and signing key. Reject replay, wrong audience/environment/device/issuer and regressing versions; test rotation and clock changes.
- Enforce in shared services across desktop, browser/local API, uploads, Agent, Quiz/Interview, plans/resources, project/discovery, background jobs, media/runner and MCP, both before execution and publication. Cancelling/expiring access must reject late writes without losing committed work.
- Make distributed release configuration/enforcement immutable through ordinary environment/CLI/database settings; missing/invalid config fails closed. Do not package a development bypass. Development builds remain separate.
- Use managed system-browser native login with PKCE/state/nonce and strict callback/replay handling. Keep signing/service/payment secrets server-side. Use actual OS-backed secret storage; detect plaintext Linux fallbacks and reauthenticate instead of persisting unprotected refresh secrets.
- Keep local-service origin/Host/CSRF, file scopes, answer integrity and MCP grants independent of license checks. A license is not an expanded source or agent permission.
- Preserve read/export/backup/recovery, cancellation and necessary account/privacy controls after license loss. Define a narrow recovery allowlist; it must not unlock generation or arbitrary mutations. No remote data wipe.
- Describe the boundary honestly: ordinary builds enforce access; software running on a customer's hardware cannot be made uninspectable or universally unpatchable. ASAR/minification and public-key signatures are not an absolute anti-piracy guarantee.

## Institutions, accounts and founder operations

Implement explicit purchaser/billing contact, organization seat admin, learner and founder/operator roles. Recheck server-controlled role and organization ownership on every privileged action. Protect founder actions with MFA and audit; no client role flags or unaudited license SQL.

Support transactional seat caps, named assignment/release/reassignment, expiry/renewal, device limits separate from seat quantity, admin succession and independent personal licenses. Use existing verified accounts initially if that is the smallest complete assignment path. If invitations are implemented, make them hashed/expiring/recipient-bound with real delivery and concurrency limits. Email domain alone must not grant organization ownership.

Organization admins can manage access and orders. They cannot view private resumes, code, quiz answers, transcripts or learning history by default. Reassignment never transfers learner data. Test forged organization/seat IDs, concurrent assignments, downgrade/expiry, device reset and losing one grant while retaining another.

Provide a minimal founder interface for account/org lookup, issuing/expiring/extending/revoking/restoring test grants, audited support/device actions, orders and institution licensing. Give learners a simple account page with access/expiry, devices, receipts/billing, download and recovery. Keep operational details out of the learning UI.

Do not require all students/employees to have GitHub accounts solely to access a paid seat. Choose appropriate managed sign-in/recovery options and verify identity linking. Commercial identity, source-account imports and installed-agent authentication remain separate permissions and integrations.

## Infrastructure, pricing and payment

Use `docs/commercial-launch-plan.md` as the detailed contract. Proposed low-cost route: separate static sales site on a commercially permitted host such as Netlify; managed Supabase Auth/Postgres/Edge Functions for the commercial service; approved Paddle sandbox/merchant-of-record integration; separately verified binary storage. Recheck current official limits, commercial eligibility, region and identity/callback support before selecting. Do not use an existing authenticated personal deployment simply because it is accessible.

Keep staging/live databases, keys, offer IDs, origins, payment events and release channels separate. Preserve the existing local SQLite learning app. Capacity-test launch/refresh traffic and free-plan pause/quota/outage behavior; no paid overages or SLA promises without approval.

The owner explicitly permits filler seller/domain/contact/pricing information during drafting. Use conspicuous placeholders and one versioned offer configuration. The example prices in the commercial plan are illustrative only. Keep live sales disabled while identity, domain, monitored contact, prices/currency, license/update/support term, taxes, renewal behavior and payment approvals remain unresolved. Do not invent an approved price or auto-renewal contract.

Implement server-owned checkout/order mapping, raw-body signature verification, exact product/quantity/price/currency policy, transactional/idempotent event processing, out-of-order/duplicate/refund/chargeback/renewal behavior and provider reconciliation. A redirect or browser event is never proof of payment. Keep operator revocation reasons distinct from payment state so a later payment event cannot restore a separately revoked license.

For institutions, provide the approved quote/invoice/procurement route and audited verified manual order/grant path if online checkout does not fit. Include receipts, re-download, expiry/renewal and support/refund flows. No real-money test without explicit approval of its charge/fees.

## Simple website and minimal product UI

Build a separate, straightforward download-led landing page. Use the existing Kynetic visual identity and truthful product content. Suggested headline: “Understand what you build.” Include one short workflow explanation/owned product preview, real download choices, compact Individual/University/Company pricing, institutional contact, a short FAQ, sign-in/account and footer links.

Required content: Terms/software license, Privacy, Refunds/cancellation, Support/contact, system requirements/setup, changelog/security and institution purchasing information. State online licensing, local storage versus provider transmission, own-agent requirements, devices/seats and supported features clearly. Draft legal text must match actual behavior and retain the pre-launch review reminder; do not claim legal/compliance approval.

Only show functioning downloads for verified artifacts/OS/architectures. Unsupported builds are unavailable; an empty `href`, fake success or unlicensed developer download is not acceptable. Public website routes must not mount a learner's workspace or expose local APIs/data. A preview may show clear draft/inactive purchase/download states while configuration is unresolved.

Apply the main plan's per-screen UI specification across implemented features. Preserve the prior simplifications of Today, Documents, Agent, Goals and Projects. One clear action, crucial context and useful errors; source provenance/history/diagnostics through detail where needed. No admin cards or nice-to-know telemetry in learning flows. Keep necessary entitlement/recording/sharing/assessment limitations visible when a user decides.

## Media and code-execution boundaries

Text-agent CLI support does not establish realtime audio/video support. Implement a measured media adapter/controller, actual microphone/camera permissions, interruption, captions, typed fallback, reconnect and durable session/artifact state. Clarify optional self-view, selected visual sharing and any proposed avatar separately; do not call a camera preview a video-capable agent.

Deliver a real coding editor and whiteboard linked to immutable submitted versions. Do not execute learner code in the app/renderer/agent host or shell. Enable Run only after a separately tested isolated environment passes host-file/credential/network/resource/cancellation/cleanup tests. Passing code tests alone does not establish personal understanding. Keep raw recording opt-in and retained/deleted according to the published policy.

## Verification, documentation and completion

Use focused meaningful tests plus the existing root commands in `docs/development.md`. Tests and synthetic fixtures stay outside real user/customer data. Routine CI must not call paid providers. Run current service/database/migration/type/lint/build/browser checks appropriate to changes; inspect actual rendered desktop/tablet/phone UI and keyboard/accessibility states. Never report an unrun check as passed.

Add real commercial database, identity/entitlement, signature/expiry/clock, cross-org seat concurrency, payment-event, shared-service/MCP and packaged-app tests from the commercial plan. Test a real packaged app on every advertised OS, with missing agents/offline startup/revocation/recovery and the actual native login/storage flow. Real sandbox payment and provider/hardware gates remain separate from mocked unit tests.

Keep the plans, decisions, contracts, status, setup/deployment instructions and reuse ledger current. Provide an operational runbook for free-service pause/quota, signing-key rotation, account/seat recovery, reconciliation/refunds, release/update failure, backup/restore, support and service sunset. Do not add automatic raw-content collection as part of licensing.

The commercial plan's **mandatory pre-launch checklist** must remain prominent. Do not remove placeholders or enable public sales just to call the task complete. Prepare all reviewable work before requesting any truly necessary approval; name the missing account/configuration or exact live action when blocked.

Final report: implemented flows, concrete files and run commands; actual checks/results; tested platform/provider versions; preview/artifact paths; exact remaining launch blockers and unverified capabilities. Distinguish a working local implementation, deployed staging service, configured sandbox billing, verified package and approved public paid launch. Do not claim one from evidence of another.

Start by inspecting the checkout and determining the first unfinished dependency in the two plans. Then implement and verify the connected flow, continuing through the agreed scope rather than stopping at a plan.
