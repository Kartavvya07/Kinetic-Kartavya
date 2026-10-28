# Source plan and traceability

## Source

Title: **Turn Ambition Into Capability**. Brand: **Kynetic · Knowledge in motion.** Source supplied by the user: `/home/kadenstack/downloads/Turn-Ambition-Into-Capability.pdf`, five pages. Reviewed through text extraction and rendered page images on 2026-10-28.

The source PDF remains outside the repository. This document captures the product requirements for portability; the local path is provenance, not a dependency of the future app or a link expected to work on another machine.

## Page summary

| Page | Source content | Documentation |
| --- | --- | --- |
| 1 | Understand current knowledge, desired achievement, required capabilities, personalized path, and continuous learning; multiple domains | [product.md](product.md), [features.md](features.md) |
| 2 | Resume, GitHub, projects, courses, portfolio, and other sources; AI analysis into a living capability profile; distinguish claims/evidence/estimates/verification; example 0-10 chart | [capability-model.md](capability-model.md), [data-model.md](data-model.md), [ai-system.md](ai-system.md) |
| 3 | Career and project goals; compare current and target capabilities; prioritize gaps; targeted assessment for important uncertainty | [features.md](features.md), [capability-model.md](capability-model.md) |
| 4 | Goal → capability map → priorities → resources/practice/projects → assessment → demonstrated skill; MCP bridge to Codex, Claude, OpenCode; project evidence updates profile | [architecture.md](architecture.md), [api-and-integrations.md](api-and-integrations.md), [roadmap.md](roadmap.md) |
| 5 | Continuous growth across many domains; Next.js/React/TypeScript, Node.js or FastAPI, PostgreSQL, LLMs/embeddings/RAG, MCP/CLI, source integrations | [architecture.md](architecture.md), [ai-system.md](ai-system.md), [development.md](development.md) |

The slide charts and target levels are illustrative examples, not a calibrated scoring formula or fixed skill catalog. Named agent products indicate intended interoperability, not a tested integration that already exists.

## User additions

The user selected Next.js, Better Auth, and PostgreSQL on Neon, reported installed GitLab/Neon/Vercel CLIs for later setup, and requested project documentation now. The user clarified that repository agent instructions must use `AGENTS.md`.

## Interpretation boundaries

The PDF does not specify an MVP cut, exact schema, AI provider, scoring policy, delivery dates, monetization, object storage, durable runner, or authentication flows. These documents propose a coherent implementation baseline and mark those choices in [decisions.md](decisions.md). No production resources, credentials, package versions, or performance guarantees are implied.

The phased rollout retains GitHub, MCP, CLI, embeddings/RAG, and broader domains as planned capabilities. Their ordering is an implementation proposal rather than a reduction of the product vision.
