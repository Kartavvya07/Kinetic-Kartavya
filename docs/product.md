# Product definition

## Vision

**Kynetic. Knowledge in motion.**

Help people turn ambition into demonstrated capability by understanding where they are, discovering what their goal requires, and learning through purposeful work.

The product spans technology, business, design, finance, science, mathematics, languages, music, research, and professional skills. The capability model must accommodate additional domains without code changes to its core entities.

## Problem

Resumes, courses, portfolios, repositories, and completed projects provide fragmented signals about what someone can do. A generic curriculum cannot reliably translate those signals into the next useful step toward a particular goal. Self-reported familiarity, visible work, and assessed performance also carry different levels of confidence.

Kynetic connects those signals to a goal and keeps the resulting plan responsive to new evidence.

## Users and jobs

| User | Job to be done |
| --- | --- |
| Learner exploring a field | Understand current strengths and a realistic next step |
| Person pursuing a career transition | Compare existing capabilities with a target role and prioritize gaps |
| Builder with a project goal | Learn the concepts needed to produce a working outcome |
| Practitioner improving an existing skill | Verify uncertain areas and demonstrate progress through work |
| User of an external AI agent | Carry learning context into their tools and return evidence to Kynetic |

Initial validation should use individual learners and builders. Team administration, hiring workflows, and institution-wide reporting are outside the proposed first release.

## Core experience

1. **Know:** add claims and evidence from prior learning and work. Review the extracted capabilities and their provenance.
2. **Plan:** describe a career or project goal. Review its required capabilities and compare them with the profile.
3. **Focus:** identify high-impact gaps and uncertainties. Verify relevant capabilities with targeted assessments when useful.
4. **Build:** follow a roadmap of resources, practice, and projects, with contextual AI guidance.
5. **Prove and grow:** submit work, review feedback, update the profile, and propose the next roadmap revision.

Users can begin with a goal and a sparse profile. Importing a resume, linking GitHub, or taking an assessment must not be mandatory just to explore a path.

## Product principles

- Evidence is inspectable; estimates are explainable and correctable.
- Unknown capability is visible instead of being scored as failure.
- Learning serves the user's goal, available time, and constraints.
- Practical work and targeted assessment provide better signals than course completion alone.
- The profile evolves without erasing the history behind its changes.
- The user controls source inclusion, corrections, integration permissions, and roadmap adoption.
- Agent integrations extend the same knowledge engine used by the web application.

## Example

A user wants to build a distributed job queue. Their work already supports backend and React capability, while system design is uncertain. Kynetic proposes a focused system-design assessment, then a project path covering concurrency, Redis, and fault tolerance. Work artifacts and assessment results refine the profile. New recommendations reference those changes rather than restarting a generic course.

Equivalent paths must work for designing a product, starting a business, conducting research, or learning a language, with appropriate evidence and rubrics.

## Proposed release boundary

The first usable release should complete the Know → Plan → Build → Prove loop in the web application. Begin with user-entered claims, pasted evidence, resume PDF uploads, and manually attached project artifacts. Ship a deliberately small curated capability/resource catalog with both a technology and a non-technology example path; do not claim comprehensive coverage of every field.

GitHub synchronization and MCP/CLI connectivity follow after the core evidence and authorization model works. These remain part of the product vision. See [features.md](features.md) and [roadmap.md](roadmap.md).

## Success measures

Instrument these before setting numerical launch targets:

- Activation: proportion of new users who review a profile, adopt a goal roadmap, and start a step.
- Time to first useful plan: elapsed time from goal submission to user adoption, with import wait time measured separately.
- Learning loop completion: proportion of adopted roadmaps with a work submission and resulting profile update.
- Recommendation usefulness: user acceptance, dismissal reasons, and corrections.
- Evidence quality: proportion of capability estimates with valid source citations and an explanation.
- Trust and reliability: unsupported verification claims, cross-user data exposure, failed jobs, and recovery rates.

Define event denominators and reporting windows before interpreting results. Engagement alone does not demonstrate improved capability. Research should combine these measures with rubric-based work evaluation and user interviews.

## Outside the initial scope

Accredited certification, guaranteed employment or mastery, automated hiring decisions, a course marketplace, social feeds, enterprise organizations, and autonomous agents editing a user's external repositories. Monetization and public profile sharing remain open product decisions.
