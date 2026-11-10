# Kynetic interface

The 2026-11-10 redesign is an **Operate** surface: a working learning workspace. The user's Linear reference pins the charcoal aesthetic; the LMS references inform learning cards and the overview. This replaces the earlier sage interface and the earlier decision to defer visual redesign. Theme switching remains outside this change.

## Navigation and product structure

Eight primary destinations, in order: **Agent, Today, Projects, Goals/Roadmaps, Jobs, Skills, Quiz, Interview**. Projects is primary because learning from selected project code is central to Kynetic. The Library group contains **Saved resources** (`/resources`) and **Profile sources** (`/profile`); Settings is a direct link at the bottom of the sidebar. Resource sections also link directly from tasks/modules. Project files stay in Projects; resume/profile imports stay in Profile sources. Existing module, assessment and plural interview deep links remain valid.

Today defaults to **Overview**, with **Board, List, Progress and Activity** views. Overview puts adopted learning paths and actionable tasks first; scheduling is a focused dialog. Board and List share persistent task state, search and roadmap/status filters. Skipped tasks get a board lane when present. Progress shows required-work completion per goal/roadmap/milestone. Activity retains updates for retired tasks and paused/archived plans, within the service's latest-500-event bound. Filters and Today view have URL state; switching views clears filters to avoid hidden scope.

Roadmaps use goal groups and learning cards, status filters, a goal editor dialog, and Tasks/Progress/Revisions/Project context detail tabs. Changes remain proposals until adopted. Skills separates sourced claims, assessment results and module history. Quiz/Interview setup has core scope controls, optional selected context and saved sessions. Agent setup similarly separates the conversation from optional context and saved conversations. Library resources separates saved sections, discovery/review and retrieved sources.

## Visual system

- Ground `#101012`, sidebar `#0c0c0e`, card `#19191c`, raised `#242428`.
- Primary ink `#ededf0`, secondary `#b4b4bd`, quiet text `#9898a3`; borders around `#2b2b31`, control outlines around `#414149`.
- Learning/progress accent `#aaa6ff`; amber in-progress/attention and coral blocked/error marks. Every status has a text label, not only color.
- Inverted neutral primary buttons, quiet secondary controls, neutral selected navigation. No gradients or decorative card shadows.
- Existing self-hosted Inter and its license retained. Body 14px, page titles 26px, card titles 16–18px, compact controls 13px, metadata at least 11px. Tabular numbers for task/progress comparisons. Monospace reserved for actual paths/code.
- 224px sidebar and 32px desktop content inset; no global breadcrumb/top bar. Learning overview uses a fluid main column plus 280px rail and a 28px gap. Cards use 8px radius, controls 6px, native dialogs 12px.
- Phone layouts replace the sidebar with labelled expandable navigation, stack cards and side content, and scroll the board inside its own region.

## Interaction and states

Every collection has a useful empty state with an action. New workspaces show real zeros and no invented history. Missing skill evidence stays unscored. Loading uses an accessible workspace status and a low-motion skeleton; existing error/retry/cancellation controls remain usable.

Task rows/cards provide a direct completion control, a labelled status select, and a details dialog with an explicit note save, prerequisite context and task history. Completion controls respect unfinished prerequisites; the shared service remains authoritative. This redesign adds no scoring rules or project-completion measure.

Native HTML dialogs stay in a portal, preserve focus isolation, support Escape and restore focus. Transition tokens use `150ms` quick/close and `250ms` standard/open with `cubic-bezier(0.22,1,0.36,1)`. Dialogs enter/exit with scale and opacity; progress fills transition with a transform and saved feedback arrives from its final position. Frequent navigation has no staged page entrance. `prefers-reduced-motion` removes transitions and looping placeholders.

## Verification and limits

Production Playwright workflows cover existing project/module/assessment/JD flows plus tracking prerequisites, saved task notes, URL filters, scheduling, retired-task history, desktop/tablet/phone overflow and reduced-motion dialogs. Synthetic review data lives in temporary directories, never a real workspace. See docs/mvp-status.md for actual check results. No reference implementation code or new UI dependency was copied.


## Navigation continuity

The workspace mounts in the static `(workspace)` App Router layout above the catch-all page, so route changes preserve its state, sidebar and chrome. Only page content changes; initial workspace loading is not replayed on navigation. Today view/filter changes use native history replacement integrated with Next's URL hooks, without server navigation or scroll reset. A stable scrollbar gutter prevents horizontal shifts between short and long views. The browser regression check observes startup flashes, shell DOM continuity, tab-bar bounds and route requests during tab switches.


## Single local app, no workspace interface

The user removed workspaces from the current interface. There is no workspace name, switcher, avatar/menu, global breadcrumb bar or global Ask agent control. Pages start directly with their own heading and actions. Settings is directly accessible in the sidebar and the primary Agent destination remains. Setup introduces local storage and coding-agent selection without asking for a workspace name; Settings has no workspace-name editor. Existing local records and internal isolation identifiers are preserved, with no database migration or data removal.
