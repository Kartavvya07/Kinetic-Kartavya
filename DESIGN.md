# Kynetic interface

Topic extension (2026-11-14): retain the existing module plan dialog and add a secondary Add a topic disclosure with name, relevance, explanation criterion, optional aliases and explicitly labelled Requires prerequisites. New definitions appear in review with their criterion and prerequisite context; only adoption adds them to the topic inventory. Custom-only resource views omit the catalog's dated review banner, show the missing-resource state and start practice against the module's saved criteria. Skills uses the custom topic name and a module-check link, keeping internal identities out of the learning UI. Custom explanation feedback stays visibly ungraded and has no fabricated resource link. Existing Today, Documents, Agent and goal simplifications remain intact.

The 2026-11-10 redesign is an **Operate** surface: a working learning workspace. The user's Linear reference pins the charcoal aesthetic; the LMS references inform learning cards and the overview. This replaces the earlier sage interface and the earlier decision to defer visual redesign. Theme switching remains outside this change.

## Navigation and product structure

Eight primary destinations, in order: **Agent, Today, Projects, Goals, Jobs, Skills, Quiz, Interview**. Projects is primary because learning from selected project code is central to Kynetic. The Library group contains **Documents** (`/resources`); Settings is a direct link at the bottom of the sidebar. Resource sections also link directly from tasks/modules. Project files stay in Projects; resumes and other imports stay in Documents. Existing module, assessment and plural interview deep links remain valid.

First-launch setup uses one centered column with a Goal, Starting point, and Sources progress indicator. It shares the goal wizard’s outcome inputs and opens the existing Revisions view on completion. Back preserves answers, the Sources step can be passed without importing anything, and Skip setup opens Projects. Source actions use the existing project and upload dialogs so the learner can return to the same step.

Today defaults to **List**, with **Kanban** and **Eisenhower** tabs along the top edge of the daily task panel. Activity remains in the page header. The daily task area stays on the left and active-goal roadmap completion stays on the right. The two 2026-11-11 dashboard references guide this composition within the charcoal theme. The user's annotated follow-up removes the daily-plan heading, task counters, search/filter toolbar, active-goals header/count/expand control, progress disclaimer, scheduling summary/buttons, Add tasks page button, task footer and attention panel. There are no hidden task filters from legacy URLs. Empty daily plans lead to Create a goal (or Open goals when goals exist), with no Choose tasks action.

Unfinished tasks from active adopted goal roadmaps appear in Today automatically, including undated work. Explicit future dates defer tasks; unfinished past work carries over. Paused/retired roadmap work stays out. Dates and priority persist separately from adopted roadmap versions. List/Kanban/Eisenhower share status, completion, notes and prerequisite checks. The task tabs update native URL state; old Overview/Board URLs resolve to List/Kanban. Activity remains an explicit page action; detailed progress remains compatible with saved `?view=progress` links.

Eisenhower displays Do first, Schedule, Delegate and Eliminate quadrants with importance/urgency descriptions and an explicit unprioritized area. Each task's priority combobox moves it between quadrants without changing status or sending work elsewhere. The rail groups roadmaps under goals with at least one active roadmap, showing required-task completion and milestone counts; paused/completed followed roadmaps remain in that goal's declared denominator. Task history retains updates for retired tasks and paused/archived plans within the latest-500-event service bound.

Goals use one learning card per goal with its personalized roadmap, status filters, a goal editor dialog, and Tasks/Progress/Revisions/Project context detail tabs. Changes remain proposals until adopted. Skills uses compact linked cards with a logo, name and quiz estimate. Each skill page opens with a back link at the top left. Previous quizzes and their scores occupy the main column, and borderless project links sit in a right sidebar that stacks below on narrow screens. Empty lists use plain text. Projects opened from a skill link back to that skill. Quiz has three launchers for skills, project modules and reviewed jobs, with shared settings and a searchable History dialog in the top-right. Interview setup has scope controls, optional selected context and saved sessions. Agent uses a centered first-message composer, optional context drawer and searchable conversation-history dialog. Documents uses a searchable file list, category filters and an upload dialog. Learning-material discovery is a secondary dialog.

The `/roadmaps` section uses **Goals** in the sidebar, page heading, browser title and links from other pages, following the 2026-11-11 feedback. Goals use a target icon. Each goal is the destination with one personalized roadmap containing its task sequence. The collection shows a goal count for the current status filter, with no separately named roadmap creation. Earlier alternate pathways remain linked in a disclosure. The sidebar device-storage note and Agent welcome storage/provider note are removed; Settings stays at the sidebar bottom. Saved resources describes its practical role as a library of learning sections, notes and reading progress for roadmap tasks.

## Visual system

Quiz shows claimed skills, projects, and jobs in three card grids. Quiz and Skills use canonical technology names and locally served brand logos. The last skill card opens the remaining skills when the gallery has more than six. Choosing a skill or job opens a centered setup screen with level and question count. Choosing a project opens the module picker. Preparation has a dedicated loading state.

- Ground `#101012`, sidebar `#0c0c0e`, card `#19191c`, raised `#242428`.
- Primary ink `#ededf0`, secondary `#b4b4bd`, quiet text `#9898a3`; borders around `#2b2b31`, control outlines around `#414149`.
- Learning/progress accent `#aaa6ff`; amber in-progress/attention and coral blocked/error marks. Every status has a text label, not only color.
- Inverted neutral primary buttons, quiet secondary controls, neutral selected navigation. No gradients or decorative card shadows.
- Existing self-hosted Inter and its license retained. Body 14px, page titles 26px, card titles 16–18px, compact controls 13px, metadata at least 11px. Tabular numbers for task/progress comparisons. Monospace reserved for actual paths/code.
- 224px sidebar and 32px desktop content inset; no global breadcrumb/top bar. Today uses a fluid task panel plus a 310px roadmap rail with a 20px gap (340px/24px on wide screens). Cards use 8px radius, controls 6px, native dialogs 12px.
- Phone layouts replace the sidebar with labelled expandable navigation, stack cards and side content, and scroll the board inside its own region.

## Interaction and states

Icons use original Kynetic SVG outlines on a 24px grid with a shared 1.7px stroke and rounded terminals, informed by Pikaicons' outline style. Agent uses a compact assistant, Today a sunrise, Projects a code folder, Goals a target, Jobs a briefcase, Skills connected concepts, Quiz an assessment clipboard, and Interview paired conversation bubbles. Documents uses a book and Profile sources an identity document. Reuse these meanings in cards, prompts and empty states; ordinary folder browsing, schedules, task lists and conversations retain their own distinct glyphs. Send uses an upward arrow without CSS rotation, history a rewind clock, and mobile navigation a menu. All icons inherit text color, remain outside the accessibility tree, and preserve visible labels or the enclosing control's accessible name. Names are checked by TypeScript in `src/components/icons.tsx`; no external icon package or paid assets are required. The Kynetic wordmark remains the brand mark.

Every collection has a useful empty state with an action. New workspaces show real zeros and no invented history. Missing skill evidence stays unscored. Loading uses an accessible workspace status and a low-motion skeleton; existing error/retry/cancellation controls remain usable.

Task rows/cards provide a direct completion control, a labelled status select, and a details dialog with an explicit note save, prerequisite context and task history. Completion controls respect unfinished prerequisites; the shared service remains authoritative. This redesign adds no scoring rules or project-completion measure.

Native HTML dialogs stay in a portal, preserve focus isolation, support Escape and restore focus. Transition tokens use `150ms` quick/close and `250ms` standard/open with `cubic-bezier(0.22,1,0.36,1)`. Dialogs enter/exit with scale and opacity; progress fills transition with a transform and saved feedback arrives from its final position. Frequent navigation has no staged page entrance. `prefers-reduced-motion` removes transitions and looping placeholders.

## Verification and limits

Production Playwright workflows cover existing project/module/assessment/JD flows plus daily planning, task priorities, prerequisites, saved task notes, retired-task history, desktop/tablet/phone overflow and reduced-motion dialogs. Synthetic review data lives in temporary directories, never a real workspace. See docs/mvp-status.md for actual check results. No reference implementation code or new UI dependency was copied.


## Navigation continuity

The workspace mounts in the static `(workspace)` App Router layout above the catch-all page, so route changes preserve its state, sidebar and chrome. Only page content changes; initial workspace loading is not replayed on navigation. Today view changes use native history replacement integrated with Next's URL hooks, without server navigation or scroll reset. A stable scrollbar gutter prevents horizontal shifts between short and long views. The browser regression check observes startup flashes, shell DOM continuity, task-tab bounds and route requests during view changes.


## Single local app, no workspace interface

The user removed workspaces from the current interface. There is no workspace name, switcher, avatar/menu, global breadcrumb bar or global Ask agent control. Pages start directly with their own heading and actions. Settings is directly accessible in the sidebar and the primary Agent destination remains. Setup introduces local storage and coding-agent selection without asking for a workspace name; Settings has no workspace-name editor. Existing local records and internal isolation identifiers are preserved, with no database migration or data removal.

## Agent conversation surface

The 2026-11-11 follow-up uses **Agent / conversation title** in the toolbar. Agent links to the fresh-chat view; titles come from the first prompt's first line and persist across reloads. The toolbar has no Settings shortcut. The welcome view shows the three most recently created saved chats as compact title/date links, with View all opening searchable history when more exist. An empty history shows an explanatory sentence without invented chats. Long titles truncate visually while retaining their full accessible text, including on phones.

The latest Notion/Linear references guide the Agent tab: a quiet charcoal canvas, centered greeting and composer, compact installed-agent selector, and three prompt starters for projects, learning plans and interviews. Starter cards open a context-selection dialog focused on projects, goals/roadmaps or jobs. Its Start conversation action sends the request immediately through the normal conversation flow. Context opens in a drop-up category menu, with further selections in an overlay; selected context survives closing it. The first submitted message creates the local conversation, derives its title and sends through the existing service. A failed send keeps the draft, conversation ID and idempotency key for retry. History is a searchable, keyboard-accessible dialog rather than a permanent side rail.

Saved conversations share the composer and show user/agent turns, explicit run states, cancellation/retry, proposed-action inspection and receipts. The composer opens context inspection. Conversation deletion is available only in the History dialog, with confirmation before deleting the selected conversation and its action records. Enter sends and Shift+Enter inserts a line break; IME composition does not submit. Cards stack on phones. This is a page-local toolbar, with no global app header or new provider compatibility claim.


## Authored controls and context pickers — 2026-11-10

All app selects use the shared custom combobox/listbox: authored popup styling, keyboard arrows/Home/End, type-ahead, Enter/Space selection and Escape dismissal. The concealed native select retains form values, required validation and resets; it never opens a browser menu. Checkboxes use authored appearance with focus, checked and disabled states while retaining native keyboard/form semantics.

Agent Context opens upward without resizing the composer. Its menu lists Projects, Documents, Goals, Roadmaps and Jobs. The overlay stages changes until Use selected context; Cancel discards changes. Project choices expose fresh, unarchived modules and selected file paths, never implicit whole-repository access. Documents combine included imported sources and saved learning documents. Existing-conversation context is inspectable; a new conversation is required to change it. Goal/roadmap selections identify focus while app-control state remains disclosed as included.

The Documents Library at `/resources` opens with imported documents and saved learning sources, showing source kind and context inclusion. Document review is nested under `/resources/documents/{id}`; legacy `/profile` links redirect into Documents. Learning section notes and discovery remain available through document detail and the secondary discovery dialog.

Agent composers keep the message field, Send, and a plus icon for Context on one row. The compact Agent and Model controls align right underneath, with a rounded gray background on hover, keyboard focus, and while open. Enter sends and Shift+Enter inserts a newline. Menus open upward. Selecting a custom model reveals its ID field below the controls. Model discovery failures show a retry. Per-turn headers retain the original agent and model.

While a turn runs, the thread shows context preparation, thinking and reply progress. Reply text appears as the provider sends it. A collapsible reasoning summary appears when Codex supplies one and stays available for the current visit after a successful turn. The thread follows live text while the reader is near the bottom.

User messages sit in content-sized, right-aligned bubbles with an inline edit control. Save and resend appends an edited message and a fresh reply using the original agent and model. Previous messages and action receipts remain in the thread. Replies use a readable text width and render Markdown paragraphs, lists, and code. A completed reply appears on its own. Running and error states still have explicit labels. The composer uses **Ask Kynetic** and sits closer to the bottom of the thread.


## Unified Documents — 2026-11-11

Documents is the single library for resumes, job descriptions, learning material and other documents. Remove the separate Profile sources navigation/page, the four collection tabs and the context-introduction strip. The primary and empty-state action is **Add a document**, opening a native-dialog upload surface with a keyboard-accessible file input and drag/drop area. Search and a document-type filter replace the tabs. Category detection uses filename/content signals and supports correction in document detail. Imported documents retain their source versions and claim review inside the library.

The empty state sits directly on the page without a tinted card, border or icon tile. Rows show category, inclusion and indexing status with retry after failure. Onboarding has a skippable third Documents step using the same upload component. Relevant included passages are retrieved automatically for app-agent conversations, module guidance/topic requests and generated quiz/interview context; the composer explains this behavior. Existing selected project-file boundaries and assessment rules remain.


Goal pathway refinement — 2026-11-11: creating a goal opens its automatically created draft roadmap. Goal cards use the goal title/outcome once, with status, progress, Edit goal and Open roadmap. Existing goal-only records can initialize their pathway with Plan roadmap, without entering another title. Today task tabs use 10px top / 8px bottom padding instead of 15px on both sides.


## Today and Documents refinement — 2026-11-11

The latest annotations supersede the earlier detailed goal rail and resource-discovery dialog. Tasks and Goals headings sit above their respective panels/cards, aligned on desktop with identical heading styles and spacing below. The rail is headed Goals; each goal has its own bordered card showing only a linked goal title and required-task progress, with the entire card serving as the goal link. The Goals heading and View all goals button sit outside the cards, with no enclosing card around the rail. Empty rails use one explanatory sentence without a second CTA. The main empty-state goal action appears only when the rail has no active cards.

List task rows have completion ticks only; Kanban uses status selectors, and Eisenhower uses completion ticks plus priority selectors. No redundant status marks, dots buttons or List column heading remain. A native title button has a stretched hit area over the task surface; independently operable completion/context/status/priority controls sit above it. Keyboard focus outlines the task surface. All task padding is 16px. Dialogs preserve saved priority outside Eisenhower, where its field is not displayed.

Documents lists uploaded/imported user documents only. Remove Find learning material, its dialog and manual resource-discovery UI, while retaining uploaded learning-material categories, section notes and saved resource deep links. Public resource discovery stays in shared app/Agent planning services.

## Jobs search — 2026-11-24

Jobs opens with one underlined role-or-company search field, followed by Location, Skill and Work arrangement pills. Location and Skill open text fields with examples inside. Text edits search after a short pause, arrangement changes search immediately, and Clear at the right of the filters reloads unfiltered listings. **Search Jobs** focuses the field or reveals it from a saved job. **Add Job** opens the paste-and-review dialog. Results show title, company, location and reported arrangement in a flat list with a description disclosure, original posting link and save action.

## Projects and project quizzes — 2026-11-24

Projects uses the Quiz card grid. Adding a folder, new project or clone opens its progress page and then the project’s module cards. The detail page has one Modules section with retry or reanalysis controls when applicable. Quiz project cards open a dialog with All modules and the individual modules, then Start quiz. Skill and job cards continue to open their quiz setup screens. Explicit résumé skills appear in Skills and the Quiz skill cards as soon as the upload is parsed.


## Quiz player — 2026-11-25

The quiz session uses a single centered question and a vertical group of radio options. Previous sits on the left and Next on the right. The last question uses Submit. History lives on the launcher. No session metadata, assistance selector, answer commentary, or adaptive reasoning appears while the learner answers. The destination is labelled Quiz.

The submitted Quiz page shows four compact result rows for correct answers, time taken, accuracy, and estimated skill level. The Back to Quiz button returns to the launcher.
