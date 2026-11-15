# Kynetic: paid local-app launch plan

Implementation session update (2026-11-14): the user has now requested execution of `implementation-prompt.md`. Its local implementation authorization supersedes the earlier planning-session-only instruction below. [release-validation.md](release-validation.md) records the current engineering checkpoint; commercial identity/licensing/payments remain unimplemented and all mandatory pre-launch requirements remain in force. No account was provisioned, no checkout enabled and no tester/customer artifact distributed.

Updated: 2026-11-13. Companion to the [product and production-readiness plan](production-readiness-plan.md). Implementation handoff: [implementation-prompt.md](implementation-prompt.md).

**Current instruction: documentation only. Do not implement, provision, publish, distribute or charge from this planning session.** The temporary implementation/dependency edits made earlier in this turn were removed. Existing application behavior is not a licensed commercial release.

**Before launch: replace all filler seller details, domains, support contacts, prices, billing terms and payment credentials, complete the launch checklist in section 14, and explicitly enable the intended release environment.** Placeholder acceptance is permission to design a draft, not permission to represent those details as real or accept money.

## 1. Confirmed offer and delivery model

- Kynetic is a **paid product** for individuals, universities purchasing for students, and companies purchasing for employees. There is no public free tier.
- Testers receive separately identifiable, expiring, revocable **testing licenses** for the same product. A test build must not bypass accounts, entitlements or security.
- Initially distribute an installed local application. Projects, resumes, documents, learning records and normal application processing stay local by default.
- Use the customer's installed and authenticated agents through tested adapters. Their provider terms, model availability and usage charges still apply. Kynetic does not fund inference or collect their agent credentials.
- Operate only the small online service needed for accounts, payment confirmation, licenses, device/seat administration, revocation and release information. This is separate from hosting the learning product as SaaS.
- Provide a simple download-led landing page with pricing, account access, useful product/setup information and legal/support pages.
- A later browser-hosted product is a separate phase funded and designed after revenue. A local license does not silently include future cloud hosting, storage or inference.
- Follow Trove's commercial-local model and inspect its implementation selectively. Do not modify Trove, reuse its customer data or services, or assume its contracts/provider approvals apply to Kynetic.
- Filler commercial information is allowed in draft materials, with a clear reminder and a technical launch block until replaced.

The local software remains one learner's private app. An institution purchasing seats introduces billing/seat administration, not shared learning workspaces, employer surveillance or permission to access learners' content.

## 2. Trove reference and current Kynetic gaps

Reviewed read-only: `~/projects/trove/docs/sales-readiness-plan.md`, `commercial/contracts.ts`, `commercial/service.ts`, `commercial/migrations/001_service.sql`, `commercial/release-config.mjs`, `desktop/licensing.cjs`, `lib/licensing.ts`, `app/api/license/route.ts` and `sales/config.json`. Trove's inspected HEAD was `ef17062f8454f34c02aa641d7de725f0a23dc2d4`; working-tree files can contain newer changes, so that commit alone does not identify every inspected byte. A future implementation must re-inspect its exact source/diff and record actual copied provenance.

Useful Trove patterns: managed browser sign-in, short-lived signed authority, local enforcement, license-loss callbacks, OS-protected refresh credentials, separate service-role database operations, payment-webhook verification, independent staging/production configuration, and sales disabled until configured.

Do not bulk-copy the service. Trove's reference includes optional content sharing that Kynetic has not requested, product-specific permissions, a single-buyer license model, and assumptions that require separate assessment for institutional seats, payment ordering and concurrent access. Source existence is not proof of live deployment, security approval or real checkout success.

| Commercial capability | Kynetic now | Required work |
| --- | --- | --- |
| Local learning app and agent adapters | Existing foundations; see the main audit | Preserve and complete their product/integration gates. |
| Customer identity and account recovery | Missing | Managed sign-in, verified identity, session/device management and recovery. |
| Paid/test entitlements and revocation | Missing | Central license authority and enforcement across every licensed path. |
| Institutional billing and seats | Missing | Purchaser/admin/learner separation, seat caps, assignment/reassignment and contract-linked entitlement. |
| Checkout, receipt and refund handling | Missing | Approved provider, verified server-side lifecycle and idempotent ledger. |
| Founder administration | Missing | MFA-protected test grants, revoke/restore, organization management and audit. |
| Download sales/legal site | Missing | Separate public site, account portal, policies, real artifact manifest and truthful support information. |
| Packaged commercial distribution | Partial local feasibility only | Embedded release configuration, installable signed releases, no development bypass, clean-machine and upgrade checks. |
| Online control-service deployment | Not provisioned by this task | Connect owner-selected hosting/auth/payment accounts and deploy reviewed configuration in a future implementation session. |

No commercial code, cloud database, payment product, website or release was completed by this document. Previous app checks remain dated evidence in [mvp-status.md](mvp-status.md).

## 3. Smallest infrastructure that supports the business

```text
Public website ── account sign-in ── account / billing / seat portal
       │                                   │
       └── versioned app downloads          └── small commercial API
                                                    │
                              managed identity + commercial database
                                                    │
Payment provider ── verified events ── licenses / seats / audit

Installed app ── online authorization ───────────────┘
       │
       ├── local SQLite / selected source files / learning history
       └── installed agent ── customer's configured model provider
```

Keep source-content ingestion, document embeddings, learning history and ordinary agent execution out of the commercial service. New live voice/video and isolated code execution must separately satisfy the main product plan; neither may silently introduce Kynetic-funded cloud compute.

### Proposed components, not accounts already created

| Component | Proposed initial route | Why / boundary |
| --- | --- | --- |
| Sales/help site | Static site on a commercially permitted free host, with Netlify as the first candidate | Small, cacheable pages; no customer source content. Netlify has explicitly permitted commercial projects on Free; verify the current account's plan/limits before deployment. [Free-plan announcement](https://www.netlify.com/blog/introducing-netlify-free-plan/), [current pricing](https://www.netlify.com/pricing/). |
| Identity, commercial records and API | Separate Supabase project using managed Auth, Postgres and narrow Edge Functions | Matches Trove's candidate model. Verify commercial terms, region, quotas and native authentication before adoption. [Plans](https://supabase.com/pricing), [GitHub sign-in](https://supabase.com/docs/guides/auth/social-sign-in/auth-github). |
| Payment | Paddle merchant-of-record candidate; sandbox first | Seller/product/domain/payout approval is separate work. Verify that both individual sales and institutional procurement/invoicing fit the approved offer. [Account verification](https://www.paddle.com/help/start/account-verification/what-is-account-verification), [domain review](https://www.paddle.com/help/start/account-verification/what-is-domain-verification). |
| App binaries | Versioned release storage permitting commercial downloads, with a binary-only release repository as a candidate | Check actual archive size, transfer allowance, source visibility, delivery and re-download requirements before selecting. Do not host large binaries in the static-site bundle by default. |
| Domain and email | Seller-owned domain, monitored support/billing/security addresses | Use obvious placeholders during drafting. Do not imply that a domain, email service or sender reputation has been configured. |
| Monitoring and recovery | Minimal service health/error counters, backup/runbook and owner alerts | No source text or raw tokens. Publish incident/support information; avoid a costly observability stack initially. |

Avoid choosing a host merely because a CLI is authenticated. Verify commercial eligibility and actual quotas; an existing personal project is not automatically a suitable commercial service. Keep all Kynetic projects, secrets and databases separate from Trove.

### Capacity and availability decisions

Free hosting is a low-spend starting point, not a perpetual availability guarantee. Supabase Free currently documents inactivity pausing and limited active projects; this directly matters to mandatory online licensing. [Free-project pausing](https://supabase.com/docs/guides/platform/free-project-pausing), [production checklist](https://supabase.com/docs/guides/deployment/going-into-prod).

Before provisioning, calculate launch checks, scheduled refreshes, active users, device count, database size, audit retention, authentication traffic and download transfer. At a proposed five-minute refresh, one continuously active device uses 12 authorization checks per hour before launches/retries. Use bounded backoff and share one backend license session across renderer windows and MCP calls; do not make each action call the cloud.

Set hard limits and owner alerts, keep paid overages disabled unless explicitly approved, and document what happens when auth/functions/storage pause or exhaust quota. Do not simulate activity to evade a free-provider policy. Reserve capacity for identity/licensing before optional metrics. Reassess paid service reliability from actual revenue rather than promising an institutional SLA on untested free services.

## 4. Licensing and the meaning of a sealed app

“Sealed” means an ordinary distributed build enforces real accounts and server-controlled entitlements, validates signed configuration/updates, exposes narrow interfaces and contains no privileged service credentials. It cannot mean impossible to inspect, reverse-engineer, copy or patch on a customer's own machine.

### Authorization contract

- Following the referenced Trove model, require a **fresh online entitlement check at every application/backend launch**, including previously activated installations. A cached license file or remembered account session alone is insufficient.
- Proposed running-session policy: refresh every **five minutes**, with signed authority valid for **at most fifteen minutes**, capped by actual license/seat expiry. These intervals are implementation defaults, not measured promises.
- Check after sleep/wake/unlock, process restart and account/device changes. Local timers must respect elapsed time and wall-clock expiry; clock rollback cannot renew authority.
- Received revocation denies new licensed work immediately. An unreachable server permits already-issued authority only until its bounded expiry. Denial/authentication failures must invalidate authority rather than be treated as an ordinary retryable network outage.
- On expiry/revocation, stop admitting licensed mutations and model/runner work; cancel or safely suspend owned jobs and reject their late outputs. Preserve committed answers, drafts and local data. Never remotely wipe user files or destroy recovery keys.
- Keep a narrowly defined local recovery mode for reading/exporting/backing up existing work, signing in again, support, cancellation and privacy/deletion controls. Recovery must not generate new assessments, plans, agent work or a general mutation bypass.
- Publish the online requirement, revocation bounds, outage behavior, appeal/refund route and eventual service-sunset policy before purchase. Avoid unconditional “forever,” “fully offline” or instantaneous offline-revocation claims.

### Authority and device security

1. Authenticate through a managed provider using the system browser and supported native-app flow. Use PKCE, nonce/state, strict callback targets, one-time code exchange and bounded login timeouts. Do not collect account passwords in Electron. [Native-app OAuth baseline](https://www.rfc-editor.org/rfc/rfc8252).
2. Keep user authentication, paid entitlement, device activation, institutional seat and Kynetic MCP grants separate. Signing in is not a purchase; paying is not a filesystem grant.
3. Issue short-lived, cryptographically signed authority bound to account, license, seat if applicable, device, launch/session nonce, release environment, permissions, policy/version, issue/expiry and key ID. Reject malformed, replayed, wrong-issuer/audience/device/environment and regressing versions.
4. Keep signing keys, service-role credentials, payment secrets and founder privileges server-side. Package only public verification keys and public auth identifiers. Plan rotation, public-key distribution and old-key retirement without a remote-code mechanism.
5. Use a random installation identifier rather than invasive hardware fingerprinting. Proposed default: two activated devices per named learner, with self-service deactivate/reinstall recovery. Seat count and device count are different limits.
6. Protect refresh/session credentials with real OS-backed secret storage. Detect Electron/Linux plaintext fallbacks and require reauthentication if secure persistence is unavailable; do not include these credentials in backups/support exports. [Electron safeStorage behavior](https://www.electronjs.org/docs/latest/api/safe-storage).
7. On account switching, invalidate previous authority, stop its jobs and obtain a new check. Local data does not automatically transfer between accounts or upload to the service. Do not create cloud multi-user learning storage as a side effect.

GitHub sign-in is a candidate for a developer beta, not a requirement that every student/employee maintain a GitHub account. Choose managed Google/Microsoft or supported verified-email access where the target buyers need it; test identity linking/recovery without creating duplicate paid accounts. Institutional SSO federation can remain later scope. Commercial sign-in, source-account ingestion and installed-agent authentication are three different integrations; linking one must not implicitly authorize the others.

### Enforce at every entry point

The shared local services, not a hidden UI button, are authoritative. Cover desktop, direct loopback browser, API mutations, document uploads, project clone/discovery, planning, Quiz/Interview submission and generation, Agent actions, resources, background workers, runner/media operations and external MCP.

Standalone MCP/headless launches must either use the licensed app's authenticated local service with the existing scoped MCP grant, or establish their own fresh valid online authority. They cannot use “no desktop window” as a fallback to unlicensed mode. Enforce before starting work and before publishing an asynchronous result. Existing origin, path, answer-eligibility and grant checks remain independently required.

Customer artifacts must have the commercial enforcement mode embedded in their build, with validated public release configuration. Missing/invalid configuration fails closed with a helpful setup/recovery error. A command-line option, writable database flag, environment variable, alternate URL or restoring an old backup must not switch an ordinary customer build into personal/development mode. Development remains separate and must not be the tester distribution path.

ASAR archives, minification, disabling production devtools and reducing source-map exposure are defense-in-depth and packaging choices; they are not encryption or proof of license enforcement. Do not put proprietary secrets or a confidential OAuth client secret into a desktop executable. Remote controls may only set narrowly validated declarative license/feature/minimum-version policy, never run shell commands or silently collect content.

## 5. License types and institutional seats

| License | Purchaser and beneficiary | Lifecycle |
| --- | --- | --- |
| Individual | One account purchases a named-user license | Verified payment → active entitlement → expiry/renewal, refund/revocation or restore. Devices are bounded separately. |
| University | Institution buys a contracted seat pool; named students receive assigned seats | Verified order/contract → pool with term/cap → authorized assignment → student activation. Removing a seat stops future authority without deleting student work. |
| Company | Employer buys a contracted seat pool; named employees receive assigned seats | Same isolation and assignment model; administrator controls access, not the employee's private learning contents. |
| Testing | Founder deliberately grants an existing account temporary testing access | No purchase required; explicit expiry/reason, optional institution association, same authorization path and controllable revoke/extend/restore. Not a public free plan. |

### Minimum roles

- **Learner:** view own licenses/devices, activate eligible seats, use the app and recover/export local work.
- **Purchaser/billing contact:** see organization orders, quotes/invoices, renewal dates and payment state. Purchasing does not inherently authorize reading student/employee records.
- **Seat administrator:** assign/release named seats and inspect activation/license state only for their organization. May be the billing contact, but grant that role explicitly.
- **Founder/operator:** MFA-protected global license/support operations with audit and least privilege. No default access to learner source content.

Initial institution delivery needs organization identity, billing contacts, an administrator and seat allocation. It does not require course management, grading dashboards, shared projects, teacher monitoring, organization-wide skill reporting, SCIM or SAML. Add those only through separately designed contracts/privacy and real demand.

### Seat rules and edge cases

- Keep a transactional paid seat cap and named assignment records. Reserve/assign/release atomically under concurrent requests; count pending reservations and bound expiry if invitations are used.
- Use existing verified accounts initially. If invitations are added, use expiring, single-use, recipient-bound tokens; store hashes and rate-limit issuance/acceptance. Email delivery is a real dependency, not a claimed implemented action. No public reusable university master key.
- Verify organization role on every operation and prevent ID swapping across organizations. Email suffix alone cannot claim an institution or grant bulk administrative access.
- Make seat reassignment explicit with audit and an anti-sharing policy. Releasing a seat revokes its activations/authority eligibility; never transfer one person's sessions or learning history to the next assignee.
- Let a learner retain an independent paid license when an institutional seat ends. Clearly select the entitlement being used; do not let a refunded or revoked grant regain access through an ambiguous lookup.
- Contract renewals/downgrades preserve access only for the paid/contracted term. If a pool is reduced below assignments, require explicit resolution; do not delete arbitrary learners or silently oversubscribe.
- Support graduation, employee departure, purchaser/admin replacement, lost account, identity-provider change, institution nonpayment and disputed invoices. Establish a supported ownership-transfer process rather than accepting email-only requests.
- Test grants use the same limits/paths. A staging channel may isolate test services and keys; it must not accept production tokens or unlock production purchases.

## 6. Commercial data and service contracts

Proposed minimum records, owned by the commercial service:

| Record | Essential fields / constraints |
| --- | --- |
| Account | Managed subject ID, verified contact reference, status, terms/privacy versions and acceptance timestamps where required; no app passwords. |
| Organization and roles | Organization type/name, purchaser/billing contact, authorized administrators, role history and ownership-change audit. |
| Product/offer version | Audience, supported release/features, currency, unit price, billing/term/update policy, device cap, seat constraints, tax treatment and refund policy version. |
| Order/checkout | Server-generated ID, purchaser, offer/version, seat quantity, provider transaction/invoice identifiers, environment, state and reconciliation metadata. |
| Payment event | Provider event ID, type, occurred/received times, processing state, payload digest/minimized fields and deduplication key. |
| License/seat pool | Owner/purchaser or organization, kind, state, start/expiry, cap, feature permissions, source order/grant, entitlement version and reason. |
| Seat assignment | Pool, named learner, invitation/reservation if used, status, assignment/release times and revocation version. |
| Device activation | Learner plus license/seat identity, random device ID, label, activation/last-check/revocation timestamps; no private file inventory. |
| Operator audit | Actor, action, target, reason, time, correlation/reference; bounded and protected. Do not include learning answers or raw credentials. |
| Release manifest | Version/channel/OS/architecture, runtime requirements, URLs, sizes, hashes, signatures, release notes and verified availability. |

Keep central commercial data tenant-scoped, with no public table writes. RLS/permissions and server-side authorization must prevent customers editing grants, prices, quantities, roles or audit. Administrative operations require current identity, server-controlled role and recent MFA; a client-supplied `admin=true` or unverified JWT field is not authority.

Required API capabilities: account/session/recovery and deletion; own license/order/device reads; explicit device activation/deactivation/check; organization seat reads/assignment/release; checkout creation and billing-portal links; verified payment intake/reconciliation; operator test-grant/revoke/suspend/restore/extend/device reset; release information. Validate schemas, request size, pagination, rate limits, expected versions and idempotency. Keep privileged writes in shared transactional service operations.

Account deletion should revoke licenses/devices, remove unnecessary identity data, and explain any minimum transaction/security records retained under applicable obligations. Do not delete a learner's local files remotely. Institutional ownership/admin succession and active billing commitments need a defined closure path.

## 7. Pricing and payments

### Filler offer for drafts only

The owner has authorized filler details, not a real price or currency. Use visible wording such as **“Illustrative pricing — final offer pending.”** Keep the values in one versioned configuration so site, checkout and entitlements cannot drift.

| Draft offer | Illustrative price | Proposed inclusion |
| --- | --- | --- |
| Individual | US$49 per person/year | Local app license, proposed two devices, updates/support for that term; user's own agent usage. |
| University | US$29 per student/year, volume quote | Named seats, institution billing and seat administration; learner data remains local. Minimum seats/discounts pending. |
| Company | US$49 per employee/year, volume quote | Named seats, organization billing and seat administration; learner data remains local. Minimum seats/support commitments pending. |
| Testing | Founder-issued grant, not publicly purchasable | Time-limited testing access with explicit reason/expiry/revocation. No free-tier marketing. |

These numbers are examples, not validated willingness to pay or a recommendation to create live payment products. Decide annual term versus one-time purchase, renewals, update/support duration, regional prices, taxes and institutional discounts before publishing an offer. An annual license does not require automatic recurring billing initially: a non-recurring paid term with manual renewal is a reasonable proposed starting point. Do not accidentally create auto-renewal from an ambiguous “per year” label.

### Payment implementation requirements

1. Choose an approved seller/provider route. Merchant-of-record and normal gateway responsibilities differ; document who sells to the buyer, handles customer taxes, invoices, refunds and payouts. Seller obligations still need review.
2. Start in sandbox with purchases disabled by default. Separate sandbox/live API keys, price/product IDs, webhook secrets, environment, domains and signing keys.
3. Create checkout server-side from an approved offer and validated quantity. Bind order, authenticated purchaser, organization where applicable, environment and offer version. Never trust browser-reported amount, paid status or return URL.
4. Verify webhooks over the exact bounded raw body with provider-defined signature/timestamp checks and secret rotation. Do not grant on a checkout success page. [Paddle signature verification](https://developer.paddle.com/webhooks/signature-verification), [completed transaction](https://developer.paddle.com/webhooks/transactions/transaction-completed/).
5. Confirm product/price, quantity, currency, base amount, permitted taxes/discounts and billing type against server policy. The signed event alone does not mean it is the correct Kynetic purchase.
6. Apply events transactionally and idempotently, with explicit handling for duplicates, retries, out-of-order payment/refund events, partial refunds, chargebacks/reversals, cancellation, failed payments and renewals. Preserve operator revocation: a later billing event must not inadvertently reverse an unrelated founder suspension.
7. Provide a reconciliation/replay process against the provider's authoritative state for lost events or ambiguous delivery. Record actual entitlement changes and version them.
8. For institutions, support approved quote/invoice/procurement workflows and receipt/PO references. A verified manual invoice grant must be an audited operator action linked to a real paid/contracted order, not a hidden SQL edit or a claimed completed online purchase.
9. Supply receipts/invoices, secure billing-portal or provider-supported refund/cancel links, re-download and a clear renewal-expiry experience. Explain when institutional access activates if payment is asynchronous.
10. Test sandbox checkout, quantity/seat allocation, renewal/expiry, failed delivery, refund/revoke and restored access. Any real-money test needs explicit approval of the charge/fees.

## 8. Simple public site and account experience

Build the website separately from the local learning UI and service. A public website request must never mount `/api/state`, private sources, local files or a learner's normal workspace. Retain the established Kynetic identity; use restrained typography and a focused page, not a complex marketing redesign.

### Landing page brief and draft content

Audience: builders learning with AI, plus people evaluating licenses for students/employees. Primary action: **Download Kynetic**, leading to the verified platform/download section and account/license instructions.

- Headline: **Understand what you build.**
- Supporting sentence: “Learn from your projects, check your understanding, and prepare for interviews using the agents installed on your computer.”
- Short factual workflow: add selected sources → review modules/topics → practise → choose the next learning step.
- One owned product screenshot or concise real workflow preview when available. Mark future voice/video or unverified integrations as planned; do not advertise them as released.
- One concise explanation of local storage, mandatory online license checks and separate agent/provider usage. Avoid claiming that local storage makes all inference offline or private from providers.
- A compact pricing section for Individual, University and Company, with Contact sales for institutional quantities. Show draft pricing clearly during preview and block checkout until configured.
- A short FAQ covering account/license requirements, supported systems/agents, source privacy, offline/recovery behavior, device/seat limits, tester licenses and refunds.
- Footer: Terms/software license, Privacy, Refunds/cancellation, Downloads/system requirements, Support/contact, Security, Changelog and Account. No invented customer logos, testimonials, performance promises or hiring outcomes.

The first draft may use seller `Kynetic operator — identity pending`, domain `kynetic.example.invalid` and support `support@example.invalid`. These are nonfunctional placeholders. Do not make a pretend successful contact form, mail delivery, checkout or download; show “Not configured”/“Available after release verification” and an internal preview notice.

### Required website routes or equivalent sections

| Surface | Crucial information/action | Keep out of ordinary view |
| --- | --- | --- |
| Landing/downloads | Product purpose, real platforms/builds, Download, install/license requirements | Admin telemetry, operational quota charts and unsupported platform buttons. |
| Pricing | Price/currency, license term, billing/renewal, tax treatment, devices/seats, included updates/support and own-agent requirement | Complex comparison grids and invented feature restrictions. |
| Account | Sign-in/recovery, current access/expiry, own devices, receipts/billing, downloads, sign-out/delete | Raw token values, database IDs and full audit dumps. |
| Institution seats | Purchased/assigned/available seats, named assignments, term, assign/release and billing contact | Learner resumes, private quiz answers, projects or inferred capability analytics. |
| Sign-in/activation | Real managed sign-in; eligible license and explicit device activation; retry/support when denied | Password collection in desktop, technical claims/JWT fields and silent activation of another device. |
| Legal/support | Current policies, actual seller/contact, setup steps, supported limits, status and known issues | False compliance badges or boilerplate promises not matched by implementation. |
| Founder/operator | Search exact account/organization, test grant/revoke/restore, seat/order support, reason/history and MFA | End-user navigation and private learning content. This operational view is necessary for the seller; the learner's app remains simple. |

No public signup must imply free access. A user may create an account to purchase, claim an assigned seat or use a test grant; an account without entitlement gets a clear purchase/assignment/support path. The account portal should remain usable for billing/recovery after product access ends.

## 9. Legal, privacy and procurement deliverables

Write actual draft policy pages in the implementation session, derived from tested behavior. Before launch, replace seller placeholders and obtain appropriate review for the chosen seller jurisdiction, customer territories and contract. This plan is not a legal determination, approved tax setup or a compliance certification.

| Deliverable | Must cover before release |
| --- | --- |
| Terms of Service/software license | Seller/customer identity; named users/devices/seats; license term and permitted use; account security; online checks; suspension/revocation grounds and notice/appeal; updates/minimum versions; third-party agents; output/evidence limitations; IP/acceptable use; termination, recovery/export, liability and applicable mandatory rights. |
| Privacy notice | Separate local content from central account/device/order/security data and provider-bound selected context; actual processors/regions; purpose/retention, rights/contact/deletion and cross-border handling where applicable; institutional roles; website cookies/logs. No claim that everything stays on-device. |
| Refund/cancellation policy | Actual payment route, supported refund process, timing, renewals/non-renewals, failed installation/incompatible platforms, test-license treatment and mandatory consumer rights. Do not use an unconditional no-refunds label. |
| Institution order/license schedule | Entity, signatory/administrator authority, seat count/term, assignments/reassignments, pricing/PO/payment, support commitments, exit/export and data access. No SLA or employer/student reporting promise the system does not support. |
| Data-processing/security information | Actual role of Kynetic versus institution and agent providers; security controls, subprocessors, incident contacts and retention; determine whether a DPA is needed for the actual data flows. Do not assume local storage removes all obligations. |
| Support and status | Monitored contact, supported OS/agent versions, setup/recovery instructions, expected response terms, known issues, outage communication and sunset process. |
| Third-party notices and rights inventory | Code/dependency/runtime/font licenses, screenshot/demo rights and separate agent/provider trademarks/terms. No bundling another product's assets without rights. |

Before receiving payments, confirm seller identity, payout/bank route, tax/invoice obligations and any export/remittance requirements relevant to that seller. For a seller in India, get a focused CA/bank review of the actual software/MoR arrangement; do not import Trove's jurisdiction, turnover assumptions or registrations automatically. Payment-provider acceptance is not tax/legal clearance.

Institution use may involve minors or regulated employment/education contexts. Define supported ages and purchasing/consent roles before targeting those deployments; do not imply parental consent or institutional authority merely from an email address. No face/emotion/employability profiling, academic grading or employer monitoring is part of this commercial-license scope.

Optional analytics, feedback submissions or example sharing need their own explicit controls, payload minimization, deletion and retention. They are not required for paid licensing; Trove's improvement-sharing features are not automatically adopted for Kynetic. Default to no raw source, resume, transcript, recording or agent-history upload to the commercial service.

## 10. Packaging, distribution and updates

- Use a single release identity across desktop metadata, bundled server/MCP, website manifest and release notes. Retain the tested Electron/Node/SQLite direction until evidence justifies changing it.
- Produce real OS/architecture packages only after their clean-machine gates pass. Current Kynetic Linux feasibility is not Windows/macOS certification. Keep unsupported downloads visibly unavailable.
- Include the runtime and supported recovery/MCP entry points; a buyer/tester should not need the source checkout, a global Node installation or package-manager commands. Separately disclose required installed-agent prerequisites.
- Compile license enforcement into server/MCP/desktop release artifacts; validate public config and allowed service origins. Scan packaged content for private source data, `.env`, keys, development helpers, sourcemaps and accidental owner databases.
- Version release artifacts, compute checksums and authenticate update metadata. Choose signing/notarization appropriate to each supported OS; verify origin and hashes before update. [Electron code signing](https://www.electronjs.org/docs/latest/tutorial/code-signing).
- A manual update flow is acceptable initially if it is authenticated, versioned and recoverable. Automatic updating is optional; safe migrations and pre-upgrade backup are required either way.
- Test install, activation, restart, wake, update, interrupted update, uninstall/reinstall, local data retention and restore. Explain when a schema cannot be downgraded; recover from a validated backup instead of suggesting an unsafe binary rollback.
- Testers receive a release-candidate channel of the same app and real test entitlements. Separate staging/prod endpoints and signing keys; no universal test key, special unlicensed binary or source-tree launcher as customer distribution.
- A public download is not entitlement. A download can be public if the app enforces activation; protected delivery links, if used, need expiry and a legitimate re-download path. Never claim DRM because a URL is obscure.

Signing, platform hardware, domains, professional review, payment fees and operational reliability may require money even when hosting begins on free plans. Do not promise a fully signed three-platform paid launch for zero cost. Fund or narrow the supported release deliberately; do not ask users to disable OS security globally.

## 11. Verification and acceptance matrix

Use synthetic customers/projects, a disposable commercial database and sandbox payments. Record actual release/config, platform, provider versions, scenario, result and limitations. Do not run tests against Trove or real buyer/learner data.

| Boundary | Required checks |
| --- | --- |
| Identity | Browser sign-in, PKCE/state/nonce, wrong callback/device, replay/timeout, session expiry, logout, recovery, account switch and deleted/disabled identity. |
| Entitlement | Missing/active/test/paid/expired/suspended/revoked/restored, fresh launch offline denial, running expiry, sleep/wake, changed clock, malformed/wrong audience/device/environment/key signatures and rotation. |
| Device control | Concurrent activations, cap enforcement, deactivate, reinstall, cloned local state and a revoked device attempting fresh checks. Local cloning/patch resistance limitations remain documented. |
| Institutional isolation | Buyer/admin/learner permissions; forged role/organization/seat IDs; exact seat caps under concurrency; assignment/release/reassign; pool expiry/downgrade; learner's independent license; admin replacement. |
| Payments | Forged/replayed/signed wrong-product webhook, mismatched quantity/currency/amount, discount/tax rules, duplicate/out-of-order events, loss/reconciliation, refund/chargeback/reversal and no accidental override of founder revocation. |
| Local enforcement | Desktop/browser/API/upload/Agent/Quiz/Interview/MCP and background/runner/media paths before activation and after revoke/expiry. No environment/development/alternate-entry fallback in a distributed artifact. |
| Durability and privacy | License loss during a long task; no late publish/duplicate effects; preserved committed work and recovery/export; backup excludes auth secrets; source scope and local-service access still hold. |
| Admin | Recent MFA plus server role, no self-elevation, mandatory reasons/audit, revoke/restore/test grants/order linkage and no ordinary access to learner content. |
| Site and delivery | Real routes/legal links, keyboard/mobile/zoom, draft-mode blocks, accurate prices/limits, checkout/receipt/re-download, verified artifact/version/hash and unsupported-platform states. |
| Operations | Service pause/outage/quota, bounded backoff, trusted secrets/config, backup/restore, signing-key rotation, incident contact and recovery/sunset drills. |

Preserve and rerun the main product's existing service, database, assessment, permission, process and browser checks when implementation affects them. Unit/API tests do not certify a clean-machine package, live provider, native permission flow, sandbox purchase or institutional procurement.

## 12. Delivery order

Commercial work is a required launch track alongside the product plan, not a replacement for finishing its learning and interview flows.

1. **Freeze contracts and draft offer:** adopt/record license policy, first release OS, price/term hypotheses, institutional seat semantics, source privacy and service/outage model. Keep unresolved seller facts as placeholders.
2. **Prepare the online control service:** reviewed schema/migrations, managed auth, tenant/role enforcement, transactional grants/seats/audit, rate limits and staging config. Run real database tests locally before provisioning.
3. **Integrate the local authority boundary:** native sign-in, secure token storage, fresh launch/refresh, shared-service/async/MCP enforcement, recovery and cancellation. Validate the actual packaged process path, not just library helpers.
4. **Finish the founder and institutional account paths:** issue/revoke/restore real tester grants, manage devices, organization/seat roles and assignment. Do not needlessly add an LMS.
5. **Integrate sandbox payments:** approved offer mapping, individual checkout and institutional order route, signed events, ledger/reconciliation, receipt/refund/revoke tests. No real charges yet.
6. **Build the small sales/account/legal site:** truthful copy and feature status, verified downloads only, pricing, setup/support and draft policies. Review desktop/mobile and all main actions.
7. **Qualify product and releases:** complete the agreed initial product scope; test each advertised agent/feature/OS, package installation, migrations/recovery, licensing revocation and institutional isolation.
8. **Distribute to testers:** release candidates of the same app with real testing licenses. Test support/feedback, expiration, withdrawal and revocation. Do not label reduced or unlicensed developer builds as completed product tests.
9. **Open sales deliberately:** replace every launch placeholder, obtain provider/seller/legal approvals, enable live keys/offers only after exact price/term review, verify fulfillment/support and publish accurate availability.

Future implementation may prepare/provision owner-selected free-tier resources when access and explicit implementation scope permit, without repeated permission for routine reversible steps. No spending, live charges, migration of Trove/personal data or public sales with placeholders. If an external account/approval is missing, complete independent implementation and provide the exact blocked integration step; do not simulate success.

## 13. Useful additions after the launch foundations

Suggested, not confirmed requirements:

- **License handover to a learner's personal account:** a clear paid continuation path after graduation/employment ends, preserving local learning history.
- **Institution procurement pack:** one short PDF/web page with system/agent prerequisites, seat rules, security/data flows, support and order process. Easier initial sales than building an extensive organization console.
- **Cohort license scheduling:** date-bound pools and controlled reassignment for semesters/onboarding cohorts, without collecting learning records.
- **Self-service support bundle:** customer-reviewed redacted version/config/error categories and license request IDs; no source text or tokens.
- **Lightweight license recovery:** self-service deactivate/lost-device process plus audited founder override, reducing support costs.
- **Service status and end-of-service plan:** reduces uncertainty about online-required desktop software and gives buyers a defined export/recovery route.
- **Permissioned feedback:** a manual helpful/not-helpful report with an optional previewed attachment; do not build automatic content collection just to imitate Trove.

Defer organization-wide skill dashboards, LMS/SCIM/SAML integrations, hosted learner libraries, team collaboration and centralized employer/student reporting until contracts, privacy, demand and operating budget justify them. Institutional purchase is in scope now; shared learning surveillance is not.

## 14. Mandatory pre-launch reminder

**Do not publish draft facts as real or enable paid sales before the paid-launch checklist is complete.** Internal previews can retain an obvious draft notice and inactive purchase/download controls. Licensed engineering testers may receive the same app before live merchant approval/final pricing, with clear test terms, functioning licensing and sandbox-only payments; they do not need a charge or a public free plan.

### Before sharing licensed tester builds

- [ ] Identify the actual test operator and a working support/privacy contact; publish accurate test terms/data handling, expiry/revocation and recovery behavior.
- [ ] Configure real test hosting/auth services, HTTPS, exact callbacks/origins, account recovery, protected signing keys and public verification sets. No production keys/data or bypass mode.
- [ ] Configure role/MFA-protected founder access, real test-grant issue/expire/revoke/restore and device/seat boundaries. Test applicable institutional isolation before an institution pilot.
- [ ] Pass local-service/MCP/background licensing, source privacy, backup/recovery and migration gates, plus the agreed app-feature gates for the represented test scope.
- [ ] Verify the exact tester artifacts/platforms, update/recovery path, hashes/notices and agent prerequisites. Give out the same licensed app with testing grants, not a developer launcher.
- [ ] Keep real payment collection disabled; mark any filler pricing/seller-offer details as drafts. Clearly disclose platform/signing or experimental-feature limitations without calling them production verified.

### Additional requirements before accepting paid customers

- [ ] Replace final legal seller name, jurisdiction/address, domain and monitored support/billing/security contacts throughout site/config/policies.
- [ ] Approve actual prices/currencies, tax wording, billing/renewal model, license/update/support term, devices, seats and institutional ordering rules. Remove illustrative-price labels only after that approval.
- [ ] Complete payment-provider seller/product/domain/payout approval; configure separate sandbox/live products, secrets and webhook endpoints. Test reconciliation and refund handling.
- [ ] Finalize Terms/license, Privacy, Refunds/cancellation and institution terms for the actual offer; verify required legal/tax/bank/data-processing obligations.
- [ ] Pass the full advertised product/commercial gates, each supported OS/architecture/agent combination, signing/notarization/update path and authentic re-download flow.
- [ ] Monitor auth/licensing/database/download capacity, backup/restore and outage behavior; publish realistic support/status/sunset information.
- [ ] Search all draft site/config/policy content for `.invalid`, `example`, `REPLACE`, `TODO`, illustrative prices and disabled integrations. Explicitly approve each intentional exception before changing the launch mode.
- [ ] Approve the exact live offer and any real-money verification charges before enabling purchases. Confirm that all public product claims reflect actual supported functionality.

This checklist is an enduring reminder in the plan. It is not a scheduled notification or a claim that any item has been completed.
