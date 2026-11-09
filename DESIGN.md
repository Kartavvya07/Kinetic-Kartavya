# Kynetic interface

The tokens and layout below describe the current implementation based on the user's eleven dark references from 2026-11-07. The user subsequently expressed dissatisfaction with the UI: overly simple, generated-looking screens with unrelated content, except for the existing Projects flow. This document is not approval to reproduce that appearance in a redesign. Feature implementation comes first; visual redesign and theme switching are deferred. Preserve the useful Projects flow. This is an Operate surface: actual tasks, clear context and functioning controls lead.

## Latest functional interface requirements — 2026-11-09

Primary tabs, exactly in order: **Agent, Today, Goals/Roadmaps, Jobs, Skills, Quiz (assessment), Interview**. Supporting project/module, Sources and Settings views remain accessible without extra primary tabs. Quiz directly configures/runs adaptive assessments; do not create a separate assessment hub or curriculum browser. Roadmaps show personalized skills/topics and exact resource sections. Today leads with real tasks and goal/roadmap completion using a stated work-progress basis; skill scores remain distinct. Project progress tracking was withdrawn. Sources combine multiple resumes and other imports; no resume builder or required current-position profile is needed. These are functional requirements; the app has not yet been changed to implement them.

Future visual work needs a fresh direction and real-browser review of the actual flows. Do not block feature implementation on that future design work or claim a visual review occurred during this specification update. The following implementation description remains useful for preserving existing behavior until redesign.

## Tokens

- Ground `#141513`, panel `#1d1e1b`, raised surface `#262823`.
- Primary text `#f2f0ea`, secondary text `#bebfb7`, quiet metadata `#94988e`.
- Border `#454840`, selected navigation `#414d39`, sage status/focus `#b8cda9` / `#c2d3b4`.
- Primary button `#f1ede4` with ink `#171915`; secondary buttons are outlined.
- Inter variable font, self-hosted in `public/fonts/inter.ttf`, SIL Open Font License in the same folder. The sans face follows the supplied references; the mechanical detector's generic overused-font warning is intentionally accepted.
- Body 15px/1.55; page heading 30px/1.25 at weight 650; section heading 23px; metadata 13px. Paths/source use monospace.
- Panels have 9px radii and 1px borders. Dialogs have 12px radii and a floating shadow. Icons are authored 24px SVG geometry with one 1.65px stroke system.

## Layout and behavior

Persistent 232px sidebar with five primary destinations, a Career grouping, and a bottom workspace/settings menu. Setup opens automatically for a fresh local workspace and proceeds through Workspace and Coding agent steps. Completion is saved in local preferences; returning users go straight to the app. Setup is absent from the workspace menu; editable preferences remain in Settings. No cloud account or sign-out affordance is invented. At small widths, a labelled navigation toggle replaces the sidebar. Main content uses a title/action row, tabs and list/table surfaces. Relevant module context appears in a narrower right column on wide screens, below the main task on smaller screens.

Project list supports actual search and list/grid layouts. Add Project opens an accessible native HTML dialog with Open local folder, Clone from Git and Create new project choices. Desktop folder selection uses a narrow authenticated service-to-Electron-main bridge; browser users have an explicit directory picker with a path input. Forms include their destination preview, cancellation, useful failure state and actual asynchronous status.

Project detail uses Modules, Project files and Activity tabs. Module detail uses Overview, Topics, Resources, Notes and History. File metadata is listed only for directories the user deliberately opens inside an approved root; source capture remains an explicit bounded selection. Assessment and interview pages show issued context/version, question navigation, real saved answers and specific review criteria. Reading, practice, assisted work and unknown understanding stay distinct.

Dialogs render into a body portal, isolate focus, close with Escape and restore focus. Native folder dialogs stay in Electron's main process; the renderer retains no Node integration. Reduced motion removes dialog travel. Error/live-status regions, labels, visible focus and horizontal table scrolling remain usable with a keyboard.

## Content and verification

The reference images' Taskboard, personal names, dates, examples and demonstrated feedback are not seeded into a real workspace. Tests use clearly synthetic projects. No untested agent is labelled connected. Explanations/interviews remain ungraded; this revision does not turn visual feedback examples into invented assessment results.

Reference fidelity is checked in production browser screenshots at desktop, 768px and 390px, together with real project and learning/career workflows. Decorative texture is omitted in favor of flat opaque surfaces. Existing `implementation/` UI is not copied.
