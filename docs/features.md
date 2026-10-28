# Feature specification

All features below are planned. **Core** means required for the proposed first usable web release; **Next** follows that release; **Later** extends the long-term vision. This sequence is a proposal, not a feature promise or schedule.

## F01 - Accounts and private workspace · Core

Better Auth manages sign-up, sign-in, sign-out, sessions, and account recovery. Proposed launch method: verified email and password. Delivery provider must be selected before enabling that flow in a shared environment. Social login is optional later and separate from source-import authorization.

Acceptance: unauthenticated requests cannot access private data; a user cannot read or modify another user's records by changing an identifier; logout invalidates the relevant session; recovery does not reveal account existence. Users can request export and account deletion.

## F02 - Onboarding and sources · Core

Collect interests, optional prior experience, available time, and an initial career or project goal. Support manual claims, pasted evidence, resume PDF uploads, and manually submitted project artifacts or references. Store source type, provenance, and processing state.

Acceptance: users can skip imports; see pending, failed, unsupported, and completed states; retry safely; inspect and correct extracted suggestions; and remove a source. Duplicate retries do not duplicate evidence. Unsupported or image-only PDFs get a clear explanation and a text-entry fallback until OCR is selected. External URLs are references until an explicitly supported connector fetches them.

## F03 - Knowledge and capability profile · Core

Organize capabilities by domain with strengths, growth areas, evidence, estimates, and assessment-backed results. Present confidence and source dates next to any level.

Acceptance: every estimate has evidence links or is explicitly unknown; claims and verified results have distinct labels; corrections are retained with provenance; source removal triggers recalculation. The profile supports at least one non-technology example without schema changes. See [capability-model.md](capability-model.md).

## F04 - Goals and capability requirements · Core

Support free-text career and project goals, desired outcomes, optional time horizon, time budget, and constraints. AI proposes required capabilities, target levels, rationale, and prerequisites; users review them before adopting a plan.

Acceptance: a user can edit or reject proposed requirements; ambiguous goals produce a clarification step; unknown current levels remain unknown; target levels are recommendations with a versioned rationale, not universal facts about a career.

## F05 - Gap analysis and roadmap · Core

Compare the adopted goal requirements with the profile. Produce ordered milestones containing resources, practice, projects, dependencies, and evidence or assessment checkpoints.

Acceptance: each step explains which capability and goal outcome it serves; missing prerequisites precede dependent work; workload reflects the user's time budget; uncertain high-impact areas can produce verification steps. Replanning creates a reviewable version and preserves completed work and prior versions.

## F06 - Targeted assessment · Core

Assess the capabilities most relevant to the goal or most uncertain in the profile. Use bounded tasks, short explanations, artifact reviews, or practical exercises with a declared rubric.

Acceptance: users see purpose and expected effort before starting; each result includes criterion-level feedback, provenance, rubric version, and limitations. An incomplete or ungradable attempt does not award verification. Users can dispute a result and retry under a recorded policy. Assessment scope is disclosed when displaying verification.

## F07 - Guided learning and projects · Core

Provide a focused workspace for roadmap steps, resources, contextual AI guidance, notes, and work submissions. Guidance explains relevant concepts and suggests next actions while the user builds.

Acceptance: a user can start, pause, and complete steps; guidance uses the selected goal and authorized context; a work submission can create evidence and trigger profile recalculation. Marking a step complete never independently raises a verified level. At least one project path closes the full loop in a release demonstration.

## F08 - Resource recommendations · Core, expand Next

Begin with a small reviewed catalog of learning resources, practice tasks, and project suggestions tagged by capability, prerequisites, format, cost, language, and estimated effort where known.

Acceptance: recommendations explain relevance; displayed links come from stored or fetched sources rather than invented citations; unknown price or availability is labeled; users can dismiss unsuitable resources. Completion records effort, not proof of mastery. Broader retrieval and embeddings are later enhancements.

## F09 - Continuous profile and plan updates · Core

New evidence, assessment results, corrections, and removals trigger profile updates and may suggest roadmap changes.

Acceptance: show what changed and why; stale jobs cannot overwrite newer decisions; plan adoption is explicit; the previous plan remains inspectable; duplicate events do not inflate capability. Failed processing preserves the last valid state with a visible freshness warning.

## F10 - GitHub and richer sources · Next

Add explicit repository selection, least-privilege read access, snapshot-based imports, refresh, and disconnect. Extend later to portfolios, courses, and other sources through adapters.

Acceptance: login does not imply repository access; private content stays private; ownership and attribution are checked; stars, languages, and commit counts alone do not verify capability. Revocation stops future fetches and users can separately delete imported data. Repository content is never executed by the ingestion pipeline.

## F11 - MCP server and Kynetic CLI · Next

Let authorized external agents read a bounded capability/goal context, retrieve relevant Kynetic resources, and submit demonstrated-work evidence. Target interoperability with Codex, Claude, and OpenCode; verify each client before claiming support.

Acceptance: credentials are scoped and revocable; read access and evidence writes are separate permissions; duplicate submissions are safe; agent submissions remain evidence pending evaluation. The same service and authorization rules apply as in the web app. See [api-and-integrations.md](api-and-integrations.md).

## F12 - Expanded domains and personalization · Later

Expand curated catalogs, domain-specific rubrics, adaptive assessment, resource retrieval, and cross-goal insights using measured user outcomes. Add additional source connectors only with clear provenance and consent. Collaboration, billing, public sharing, and mobile-native apps require separate scope decisions.

## Cross-cutting acceptance

All private workflows require authorization, accessible interactions, clear empty/loading/error states, bounded AI work, and observable recovery. Profile views must be usable without interpreting a chart. Security, evaluation, and delivery gates are defined in [security-and-privacy.md](security-and-privacy.md), [ai-system.md](ai-system.md), and [roadmap.md](roadmap.md).
