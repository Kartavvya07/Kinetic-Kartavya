# Delivery roadmap

Sequence proposal; no dates, estimates, or remote setup are committed. Each phase has a usable outcome and explicit dependencies. Do not treat every feature in the source vision as a requirement for the first deployment.

## Phase 0 - Planning baseline · Current

Deliver product, feature, architecture, capability, data, AI, security, integration, and development documents plus root AGENTS.md.

Exit: the source vision is traceable, confirmed stack decisions are recorded, proposed scope is visible, and no application or cloud infrastructure is assumed to exist. This task covers this phase only.

## Phase 1 - Foundation · Later setup task

Scaffold Next.js with TypeScript, pin compatible dependencies, establish Better Auth and Drizzle, create the Neon environment, and connect GitLab/Vercel using the installed CLIs. Set up migration and preview isolation policies, CI, secret handling, and synthetic seed data.

Decide email delivery before enabling verified-account flows; storage and job runner before implementing uploads/AI; model provider before sending non-synthetic data.

Exit: reproducible local setup, authenticated private workspace, reviewed migration path, successful preview build, tested two-user isolation, and documented environment management. Production release is a separate operational step after product and security gates are met.

## Phase 2 - Know: evidence-backed profile

Implement manual claims, pasted evidence, bounded PDF uploads, source lifecycle, durable extraction, review/correction, and the versioned capability profile. Seed a small domain-neutral catalog and rubrics with technology and non-technology examples.

Exit: a synthetic resume and project artifact produce traceable observations; unknowns stay unknown; duplicate processing is safe; unsupported files have a fallback; source removal recalculates affected profile data.

## Phase 3 - Plan: goals and targeted verification

Implement career/project goals, reviewed requirements, gap explanations, targeted assessments, and versioned roadmaps using curated resources. Choose and evaluate aggregation and verification policy before showing scored results.

Exit: a goal can produce and adopt a feasible plan with prerequisite ordering; relevant uncertainty creates focused verification; grading has scoped explanations; replanning preserves prior versions and completed work.

## Phase 4 - Build: close the learning loop · First usable web release

Implement project/step workspace, contextual guidance, work submissions, assessment feedback, profile updates, and proposed plan changes. Add export/deletion workflows, observable recovery, and usage controls.

Exit: demonstrate the complete Know → Plan → Build → Prove → Grow loop for both a technology and a non-technology example. Pass AI evaluation, privacy deletion, isolation, recovery, and accessibility checks. Present real processing states and measured limitations. Define pilot metrics and quality thresholds before inviting external users.

## Phase 5 - Agent ecosystem and richer evidence

Add GitHub selected-repository ingestion, read-only MCP context, scoped agent evidence submission, and the Kynetic CLI. These can be developed independently after shared authorization and provenance are stable.

Exit: selected sources refresh safely; disconnect and revocation work; named agent clients are individually tested; an external agent can read permitted context and return evidence without self-verifying capability or changing an adopted plan.

## Phase 6 - Coverage and quality expansion

Expand source types, domains, rubric calibration, resource discovery, retrieval/embeddings, and adaptive learning based on measured needs. Consider additional runtimes only when actual job or parsing constraints require them. Billing, teams, public sharing, and new platforms need separate product decisions.

## Dependency summary

Authentication and ownership precede private persistence. Storage and durable jobs precede uploads and asynchronous analysis. Capability policy precedes scoring. Reviewed goal requirements precede roadmap adoption. Assessment policy precedes verified labels. Shared service authorization precedes MCP/CLI writes. Privacy lifecycle and evaluation precede external-user release.
