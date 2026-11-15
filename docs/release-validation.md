# Implementation and release validation

Started 2026-11-14 under the explicit request to execute `implementation-prompt.md`. This is an engineering checkpoint, not completion of the product or commercial-launch plans. The [mandatory pre-launch checklist](commercial-launch-plan.md#14-mandatory-pre-launch-reminder) still applies in full.

## Connected work implemented

- Canonical pnpm 10.33.0 lockfile; removed the competing root Bun lockfile without changing dependency versions.
- `.gitlab-ci.yml` for this repository's GitLab remote: frozen installation, Chromium installation, production build, generated-type checking, lint, synthetic service/database/MCP tests and production browser journeys. `pnpm verify` runs those application checks locally after installation. Playwright rejects committed `.only` in CI, retains failure traces and has a ten-minute suite deadline.
- A separate manual `desktop-smoke` job requires a non-root Linux x64 shell runner tagged `kynetic-linux-desktop`, Node 24, pnpm 10.33.0, Xvfb and a working Chromium sandbox. It builds and checks an engineering package; it does not upload a customer binary. Runner registration and a remote pipeline pass remain unverified. Do not disable the sandbox to make this job pass.
- Desktop picker smoke now follows the actual three-step onboarding. Package runtime versions are reported, and the packager reads Electron's version from the root manifest.
- Extensible topic definitions across module proposals/adoption, agent output, issued checks, history, JD mappings and MCP. The six reviewed catalog topics retain their original IDs, resources and grading policies. New topics have stable IDs and immutable version-1 definitions, descriptions, domains, aliases, prerequisites and explanation criteria.
- Manual Add a topic and agent proposals both use the shared validation boundary. Proposals cannot silently change the active plan. Cycles, missing prerequisites, unknown IDs and conflicting definitions fail; adoption rechecks conflicts transactionally. Up to 24 topics per map and 500 adopted/historical topic identities are allowed.
- New definitions are embedded in existing versioned, source-owned plan JSON. No destructive schema migration or global private-topic cache is needed. Legacy plans and issued questions remain readable. Deleting the owning project removes its definitions; a definition deliberately adopted into another project's plan remains with that independent plan.
- Unknown topics issue ungraded explanations against their saved criteria. Larger maps issue all their unfamiliar topics. Assessment submission is bounded at 25 answers; existing six-topic checks retain their question identities. A custom criterion, model schema or successful answer submission does not enable scoring. No resource URL/read completion is fabricated for a custom topic. Notes remain available. Missing-resource views start a practice check against the saved module criteria; Skills displays the topic name and links back to that module rather than presenting an internal ID or discarding its criteria.
- Module-agent prompts receive the public catalog plus that module's current adopted topic definitions, rather than private topic text from unrelated modules. MCP permissions remain unchanged; resource reads return actual linked resources only.
- `pnpm test:assessment` runs 16 independently calculated normal/remedial Python semantic regression cases. This is a regression harness, **not** an expert-reviewed held-out calibration dataset or approval for new scored policies.

## Reproduce

Use a clean checkout or temporary source copy when another Next development process is running. Builds regenerate Next's type files; checks here preserved the user's pre-existing `next-env.d.ts` change by building outside the active checkout.

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install --with-deps chromium
pnpm verify
pnpm test:assessment
pnpm package
pnpm desktop:smoke
pnpm desktop:picker-smoke
```

The last two commands require a graphical Linux session, or `xvfb-run -a` on a host with a working sandbox. Database, browser and desktop fixtures use temporary data outside the repository, never the normal learner library. No paid inference belongs in these commands. Installation downloads dependencies/browsers; it is distinct from provider usage.

Pipeline setup follows the [Playwright CI guidance](https://playwright.dev/docs/ci) and [pnpm CI guidance](https://pnpm.io/continuous-integration). Remote execution is not established by a locally parsed YAML file.

## Current platform and provider boundaries

Actual final application checks on 2026-11-14: frozen pnpm installation, production build/bundling, TypeScript, ESLint, **58 service/database/process/MCP tests** and **14 production-browser journeys** passed. The final UI follow-up reran build/type/lint/all 14 browser journeys; service code was unchanged after its 58-test pass. Fresh temporary-data `pnpm db:migrate`, Linux packaging, `desktop:smoke` and `desktop:picker-smoke` passed. The native chooser selection is stubbed; the authenticated IPC, renderer isolation, SQLite and shutdown paths are real. GitLab YAML parsed locally; no remote pipeline result is claimed.

Earlier browser iterations caught duplicated prerequisite labels and an ambiguous test heading selector; both were fixed before the final full pass. Impeccable's mechanical detector reported no findings for the changed learning/Skills files. Screenshot review caught the misleading catalog review banner on custom-only resources and it was removed. Source lint retains two pre-existing warnings in unchanged module/legacy-Today markup (sequence numbering and a section label), outside this focused UI addition. The existing palette/font remain the committed design.

Review captures are under ignored `test-results/implementation-start/`. The isolated final engineering package is `/tmp/kynetic-baseline-gs7fnxsc/release/Kynetic-linux-x64/`; its checks used only temporary synthetic data. This temporary artifact is not a download or licensed tester release.

The rendered synthetic module inspection at 1440/768/390px returned **0 failures and 0 warnings**; report/captures are under ignored `.taste-skill/topic-checkpoint/`. Screenshots of the actual module, form, resources, feedback and Skills states were reviewed. They retain the existing Inter/violet charcoal identity, readable topic names, independent actions and folded phone navigation. The isolated review server was stopped afterward. These captures are functional UI evidence, not a broad accessibility or release certification.

| Surface | Evidence / boundary |
| --- | --- |
| Development validation | Linux x64, kernel `7.2.11-arch1-1`, Node 25.8.2, pnpm 10.33.0, Next 16.4.5, React 19.2.6. Node 24 is the CI target; a remote Node-24 pipeline pass is still required. |
| Browser | Playwright 1.65.0 / Chromium 158.0.8127.18, synthetic production journeys; desktop/tablet/phone captures at 1440/768/390px. |
| Engineering desktop | Electron 45.2.3 / bundled Node 24.22.2, Linux x64 directory bundle. Renderer isolation, SQLite, shutdown and stubbed native-picker IPC checks; no signed installer, clean-machine install/update or OS-native manual picker certification. |
| Installed agents | Version-only inventory: Codex 0.167.2, Claude Code 2.1.269, OpenCode 2.2.5, `agy` 1.5.8. These are not new connection/task/cancellation passes. The changed topic prompt has deterministic validation checks; its generated-topic quality and live compatibility remain unverified. |
| Other platforms/providers | Windows/macOS packages, connected-account authorization, realtime media, isolated runner, managed commercial identity and sandbox payment remain unverified/unavailable. |

## Remaining dependency and launch gates

Next product batches remain claim extraction/review, automatic module discovery, evaluated assessment/recommendations and supported connectors. This checkpoint removes the six-topic contract restriction; it does not certify broad topic relevance, complete S4 coverage/freshness summaries, or a new conceptual grader. Version-1 definitions cannot be silently redefined; future definition-version upgrades need their own reviewed migration contract. Source aliases are retained as metadata and do not automatically merge claims or evidence.

The commercial track still needs the managed identity/control-service schema and real database tests, native login/secure storage, shared-service/job/MCP entitlement enforcement, institutions, operator MFA/audit and verified sandbox billing. No customer artifact may be distributed from the current engineering packager: it has no commercial entitlement gate. No tester bypass was added. Account/provider/offer configuration, seller facts, actual support contacts and approvals must be supplied/configured before dependent staging or sales actions. No Kynetic deployment, checkout, license activation or paid launch is claimed.

The supplied job-discovery integration is still missing. Media-provider authorization/cost and real microphone/camera testing, isolated execution, expert assessment evaluation, signed installers, update/recovery qualification and every advertised platform/provider combination remain separate release gates. No public sales or paid infrastructure was enabled.
