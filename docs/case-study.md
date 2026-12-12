# Learning Hub: Case Study

**An employee learning portal, built as a frontend-only portfolio prototype**

> **About this project.** Learning Hub is an independent portfolio prototype, not a deployed or production platform. It runs entirely in the browser, uses only fictional demo data, and saves changes to the browser's LocalStorage. It has no backend, authentication or real users, and it is not affiliated with or based on any organisation's internal system. No user research was carried out, so this document describes design reasoning and engineering work, not measured outcomes.

![Learning Hub dashboard](../public/screenshots/dashboard.png)

## Executive Summary

- **What was built.** An eleven-route React and TypeScript application: a public Landing Page, and an employee's learning journey covering catalogue, enrolment, module progress, a learning path, a training calendar, notifications, a profile and a restricted-access flow.
- **Product approach.** Every main screen leads with one next step, deadlines appear wherever decisions are made, recommendations explain themselves, and a restricted page offers a way forward instead of an error.
- **Hardest problems.** Lost updates in URL state, several tabs overwriting each other's saved data, and keyboard focus lost when controls disappear. Each was traced to a root cause and fixed with a regression test.
- **Quality evidence.** 228 automated tests, four review-and-fix cycles ranked by severity, and browser checks at seven screen widths for the application and eight for the Landing Page.
- **Main limits.** No backend, data held in one browser, and concurrent edits in two tabs detected but not merged.

## My Role

I initiated Learning Hub and led it as product owner and reviewer. I used Claude Code, an AI coding assistant, for most of the implementation and testing work. Every commit in the repository includes a `Co-Authored-By: Claude Opus 5.5` trailer. The trailers record that AI assistance was involved, but they don't show how much of any commit it produced. The division of work described here is my own account.

My contribution:

- **Concept and scope.** I started the project and defined the product idea: an employee learning portal that makes the next step, deadlines and progress obvious, built as a frontend-only prototype.
- **Product direction and UX decisions.** I set the direction for the key product and design choices described in this document, such as one primary action per screen, explainable recommendations and a helpful access-restricted page.
- **Reviewing and directing improvements.** I reviewed the implementation at each stage, set priorities, and approved or redirected changes. That included the fix rounds ranked by severity and the decision to keep the multi-tab solution simple rather than attempt a full merge.
- **Quality standards.** I defined how quality would be assessed: read-only audits before changes, a reproduced root cause for every fix, a regression test for each finding, real-browser checks at seven screen widths, and the same verification gate (type check, lint, tests, build) before every commit.

Claude Code wrote most of the code and tests under this direction, investigated root causes, and ran the automated and browser checks. I made the decisions on what to build, what to fix, and when the work met the standard.

## Contents

**Introduction**

- [Executive Summary](#executive-summary)
- [My Role](#my-role)

**Case study**

1. [Project Overview](#1-project-overview)
2. [The Problem and Product Context](#2-the-problem-and-product-context)
3. [Product Goals](#3-product-goals)
4. [Intended Users and Scope](#4-intended-users-and-scope)
5. [Core Features and User Journeys](#5-core-features-and-user-journeys)
6. [UX and Design Decisions](#6-ux-and-design-decisions)
7. [Technical Architecture](#7-technical-architecture)
8. [State Management and Data Persistence](#8-state-management-and-data-persistence)
9. [Recommendation Engine](#9-recommendation-engine)
10. [Engineering Challenges and Solutions](#10-engineering-challenges-and-solutions)
11. [Responsive Design and Accessibility](#11-responsive-design-and-accessibility)
12. [Quality Assurance and Testing](#12-quality-assurance-and-testing)
13. [Limitations and Trade-offs](#13-limitations-and-trade-offs)
14. [Future Improvements](#14-future-improvements)
15. [Key Engineering Learnings](#15-key-engineering-learnings)

---

## 1. Project Overview

Learning Hub is a single-page application that simulates an employee learning and development portal. A fictional employee can browse a course catalogue, enrol, complete courses module by module, follow a five-milestone learning path, check a training calendar, manage notifications, maintain a development profile, give feedback, and request access to a restricted manager area. A public Landing Page at `/` introduces the prototype and links into the demo, which starts at `/dashboard`.

| | |
| --- | --- |
| **Type** | Independent frontend portfolio prototype |
| **Stack** | React 19, TypeScript 6 (strict), Vite 8, Tailwind CSS v4, React Router 7, Recharts 3, Lucide React |
| **Testing** | Vitest 5, React Testing Library, user-event, jsdom (228 tests) |
| **Data** | Fictional seed data, persisted in LocalStorage with validation |
| **Size** | 7,841 lines of application code and 1,691 lines of test code at `ae0f2bd`. These are physical lines (`wc -l`, including blanks and comments) in the `.ts` and `.tsx` files under `src/` outside `src/test/`, and all files in `src/test/` (1,602 of them in the `*.test.*` files). |
| **Timeline** | Eight commits from 27 November to 11 December 2026 (author dates, from the initial commit `84d22a5` to `8d33350`), followed on 11 December by a dashboard redesign (`e08da6c`) and updated dashboard screenshots (`527a6b2`), and on 12 December by the public Landing Page (`ae0f2bd`). Commits that only add or edit this document are not counted. |

The project is deliberately limited to the frontend. Without a backend, the hard problems move into the browser: keeping URL state, React state and stored data consistent; recovering from invalid saved data; keeping several open tabs from overwriting each other; and making a dense, interactive interface work by keyboard and on a 320-pixel screen. Most of this document is about those problems.

---

## 2. The Problem and Product Context

The premise below is a design assumption, not a research finding.

Internal learning tools often make simple questions hard to answer:

- *What should I do next?*
- *Which training is mandatory, and when is it due?*
- *How far along am I, and what does finishing this lead to?*
- *Why can't I open this page, and what can I do about it?*

Each of these points to a common failure: information exists, but not where the decision is made. A deadline may be visible only on a separate compliance page. A recommendation may appear without a reason. A permission error may end at "Unauthorized" with no explanation and no next step.

Learning Hub explores how a portal can answer each question on the screen where it arises, using only information the application already has.

---

## 3. Product Goals

1. **Make the next step obvious.** Every main screen leads with one primary action.
2. **Show obligations early.** Mandatory deadlines appear on the dashboard, the course, the learning list and the calendar, not on a separate page only.
3. **Make personalisation explainable.** Recommendations come from simple rules, and each one states its reason.
4. **Turn dead ends into paths.** A restricted area explains itself and offers a way forward.
5. **Never lose or corrupt the user's work.** Saved data is validated, save failures are reported, and open tabs stay in sync, with conflicting saves detected and reported rather than silently lost.
6. **Work for everyone who uses it.** That means keyboard and screen-reader support, and layouts designed for phones rather than shrunk to fit them.

Goals 5 and 6 drove most of the engineering effort described in [Engineering Challenges and Solutions](#10-engineering-challenges-and-solutions).

---

## 4. Intended Users and Scope

### Users

The only evidence of intended users is the demo data itself:

- **The primary user** is an individual employee. The app is shown through a fictional demo persona, "Yasin Morgan", a Senior Operations Specialist in Fulfilment Operations working towards a team-lead role. The persona is defined in the seed data (`src/data/profile.ts`) and is not a real user or research participant. Its team-lead goal is what the learning path ("Operations Team Lead Pathway") is built around.
- **A second role is referenced but not implemented.** The "Manager tools" section and the Team Reports page imply people managers and L&D administrators. The app only shows the restricted state for that role.

No personas were researched and no users were interviewed.

### In scope

- The employee experience end to end: discovery, enrolment, progress, planning, notifications, profile, feedback and an access request
- Persistence, validation and multi-tab consistency in the browser
- Responsive layouts from 320 px to 1440 px
- Keyboard and screen-reader support
- Automated tests for logic and full-application flows

### Out of scope, by design

- Backend services, APIs and databases
- Authentication, accounts and permissions
- Real course content (there is no video player or quiz engine)
- A manager or administrator experience
- Localisation

---

## 5. Core Features and User Journeys

### Entry point: the Landing Page

The Landing Page at `/` is the public, portfolio-facing introduction: it explains what the prototype is and links into the working demo. It renders outside the application shell, so it has no sidebar, demo user or data controls. The Dashboard moved from `/` to `/dashboard`, and every "Open the demo" link, the Dashboard navigation item and the "Return to dashboard" and "Go to dashboard" links point there.

- **Sections, in order:**
  - a hero: a short two-tone headline on the left, the description and calls to action on the right, then a live view of the dashboard built from the demo data, in which the next module of the course in progress is completed and overall progress moves (three loops at most, only while on screen and not hovered, and static with reduced motion);
  - *The problem*, the four questions from [The Problem and Product Context](#2-the-problem-and-product-context) in an asymmetric grid, each opening a dialog with more detail, a real screenshot and a link into the demo;
  - *The learning journey*: finding a course, progressing module by module and planning the path, as three connected stages on frosted panels. Each plays a short glimpse of the interface as it comes into view, computed with the application's own functions (the catalogue filter, module progress and the learning-path rules), and the line joining them fills as each stage is reached. Each stage carries one figure from the demo data, labelled as such;
  - *Product tour*: one automatic walkthrough of the application in seven chapters (described below);
  - *Features*: the access-request journey, joined to the tour by a coloured thread, then six further features;
  - *Engineering*, on a night-blue band in both themes: the project's quality figures (tests, screen widths, focus-loss cases, two-tab scenarios), then the argument and stack on the left and four rows on persistence, multi-tab saving, URL state and keyboard support (each opening a dialog) on the right;
  - *About*, which lists what the prototype is and what it isn't, followed by answers to six common questions;
  - a closing call to action with two specific places to start, and a footer.
- **Figures.** The hero no longer carries figures. Each figure now sits where it explains something: the demo-data counts beside the journey stage they describe, and the project's quality figures in Engineering.
- **Navigation.** From 1024 px up, a sticky header shows the wordmark, six section links (Overview, Journey, Product tour, Features, Engineering, About), a theme switch and "Open the demo"; the link for the section being read is marked (`aria-current="location"`, found with an `IntersectionObserver`). Below 1024 px, a menu button opens a panel with the same links and the theme switch; below 640 px it also holds "Open the demo". The panel closes on Escape (returning focus to the button), on a click outside and after a link is chosen. Links scroll smoothly unless reduced motion is preferred. The old `#scope` link still resolves, to the About section.
- **Layout.** Content sits in a wide container (88rem, about 1400 px). Running text keeps a readable measure, while the demonstrations, screenshots and grids use the full width. Sections deliberately use different compositions rather than repeating one card grid.
- **Product tour.** The tour shows seven areas of the real application inside the Landing Page, in an `<iframe>` loading a separate entry point (`preview.html`). The frame loads as the section approaches (it is not part of the page's initial load); before that, a real screenshot holds its place at the same height.
  - *Steps.* Each chapter is a short list of steps in `src/preview/demos.ts`. A step names where it happens (a route with URL parameters, or a calendar date resolved from the demo data), any course progress it needs (applied with the real reducer actions), an optional real link or button to press, and the part of the interface to point at. Because every step describes a complete state, jumping to a chapter gives the same result as playing up to it.
    - *Dashboard:* overall progress, the enrolled, in-progress and completed figures, the recommended next step, courses in progress, then a course link followed into its details page.
    - *My Learning:* every enrolled course, the in-progress tab, and what to continue.
    - *Course Catalogue:* the full catalogue, a search, a category filter, a difficulty filter, a course opened from the results, and the filtered results again (kept in the URL).
    - *Course details:* overview, course information, the progress card, the module list, then the real "Complete next module" button pressed, moving the course from 40% to 60%.
    - *Learning Path:* path progress, a completed milestone, the current milestone, a locked upcoming milestone and the next recommended action.
    - *Training Calendar:* the current month, the next month, a selected day with its sessions, and a session's details dialog.
    - *Development:* learning statistics, skills, development goals and completed courses on the profile, then back on the dashboard, where overall progress includes the module completed earlier.
  - *Pointing.* A neutral outline (an element inside the frame that ignores pointer events) follows the part being described. The preview scrolls only its own window: `scrollIntoView` would also scroll the Landing Page around the frame.
  - *Playback.* The tour starts by itself when its stage comes into view and runs through every chapter in order. Between chapters the stage fades briefly while the next chapter loads in the same frame, which is never reloaded. It advances only on screen, in a visible tab and while keyboard focus is not inside the tour, and only after the preview confirms the step is shown; time already spent on a step is kept across pauses. A finished tour stays on its last step, and starts again with fresh demo data the next time it comes into view. There are no Play, Pause or Replay buttons: a chapter strip shows progress and lets the visitor jump to a chapter, and a status line says what the tour is doing. With reduced motion it never advances by itself: Previous and Next (across chapters) appear instead, and each step is announced in a polite live region.
  - *The visitor takes over.* Pointer, keyboard, wheel or touch input inside the preview hands the tour to the visitor: the chapter strip follows wherever they go, and the tour resumes seven seconds after they leave the preview. Steps that open a real dialog would move keyboard focus into the frame, so the Landing Page returns focus to the control the visitor used.
  - The preview's state is held in memory only: `AppStateProvider` has a `memory` mode that never reads, writes or clears browser storage, and the sidebar's collapsed-state preference isn't stored either. A memory router keeps the browser URL unchanged, and because the preview is its own document, its dialogs, drawer, toasts, scroll locking and page title stay inside the frame.
  - The Landing Page and the preview exchange a small set of messages: the Landing Page asks for a demonstration step; the preview reports that it is ready (once per load), where the visitor is, that a step is shown, and that the visitor used it directly. Each side accepts a message only from the same origin, from the expected window, and in one of the defined shapes, including a step index that exists in that demonstration.
  - Tests check that the preview makes no storage calls while enrolling, navigating, resetting and applying demonstration steps, and that invalid or foreign messages are ignored. Browser checks confirmed that LocalStorage, the page URL, the title and the history length were unchanged after using the preview.
  - *Limitation: the iframe is not sandboxed.* It is served from the same origin as the Landing Page, so the browser does not separate them: code in the preview could reach the page's storage and DOM. The isolation above comes from the preview's own code (memory mode, a memory router and validated messages) and is enforced by tests, not by the browser. Both documents run the same first-party code from the same build, and the preview loads no third-party content.
  - Sandboxing was tested and rejected. With `sandbox="allow-scripts"`, the preview gets an opaque origin and its JavaScript modules fail to load, because module scripts need CORS headers that the static server doesn't send for that origin. Adding `allow-same-origin` lets it run, but the frame could then read the page's storage and remove its own `sandbox` attribute, so it would only appear sandboxed. Browser-enforced isolation would need the preview on a separate origin (for example its own subdomain) or a separate non-module build with CORS headers on its assets; neither fits the current single static deployment.
- **Light and dark themes.** The Landing Page has a dark theme (deep navy background, indigo surfaces, off-white text) and a light theme (off-white background, cool grey alternate sections, navy text), built from the same semantic tokens. On a first visit it follows the system setting, and keeps following it until the visitor chooses a theme. The choice is saved under its own LocalStorage key, separate from the demo data. A small inline script in `index.html` applies the theme before the first paint, on `/` only; the application never uses these themes.
- **Motion.** The hero plays a short entrance once per browser-tab session. Sections reveal as they first scroll into view, each in its own way (rising, scaling, or the two halves of a split heading arriving from opposite sides on wide screens), with staggered children. Cards lift on hover, card corners fill when hovered or focused, and buttons respond to hover and press. Repeating motion (the hero view, the tour, the journey glimpses, the hero glow) runs only while on screen and in a visible tab. All of it is off when the user prefers reduced motion, and content is visible by default, so nothing depends on JavaScript or an animation finishing. Animations use only opacity and transforms, and no animation library is used.
- **Interactive visuals.** Four pieces added in the final polish, each drawn from real demo data or real geography:
  - *Feature grid.* The portal's six areas as an asymmetrical grid (one large card, a medium card, three small ones and one wide one). Each card holds a small working interface built from the demo's own functions: My Learning tabs, catalogue category chips, the current month's calendar with selectable session days, the learning path's milestones and the weekly activity chart, labelled as demo data. A corner link opens the area in the demo.
  - *Development showcase.* The profile page shown large inside a colourful frame, with four glass cards beside it. Pointing at or focusing a card highlights its part of the interface; on screen the highlight moves on by itself every few seconds unless a card is held, and never with reduced motion. Below 1280 px the cards sit under the frame instead of beside it.
  - *Globe.* A canvas globe (d3-geo orthographic projection) of Natural Earth's 1:110m country borders, from the public-domain `world-atlas` package. Over it runs an illustrative network of 63 great-circle routes between 53 real cities on six continents, built around many hubs rather than one origin: 14 prominent routes over 49 quieter ones, with moving highlights on a few prominent routes at a time and gentle pulses at the hubs. Routes are clipped at the horizon, so the far side never shows through. Drag turns it (horizontal spin, vertical tilt within ±55°), with an idle spin that resumes after interaction. Pointing at a country shows its name and national flag; a click, a tap or Enter keeps it selected until another is chosen, the sea is clicked or Escape is pressed. Names and ISO 3166-1 codes come from the dataset (numeric codes mapped to alpha-2 with the `i18n-iso-countries` table), and flags from `flag-icons`. Special cases follow the dataset: Kosovo uses XK; Northern Cyprus and Somaliland have no ISO code and show no flag; Western Sahara shows none because the territory has no agreed flag. The network is labelled illustrative connectivity, not flights or usage data. The code and data, about 61 kB gzipped, load only as the card approaches; each flag is fetched the first time its country is named.
  - *Sunburst.* The closing call to action sits over a canvas field of rays fanning up from one point, each ending in a particle. Ray tips within about 340 px of the pointer lean towards it by up to about 38 px (less on phones), with a smoothstep falloff; nearby particles drift, brighten and grow, a soft wave runs through the closest rays, a small glow follows the pointer and the light at the source leans towards it. Pointer, strength and tips are eased with frame-rate independent smoothing, so the field follows fluidly and settles back over about two seconds. Screens without hover get a slowly drifting focus, and a tap draws the field towards the finger. The light theme has its own treatment (layered warm-to-violet gradients, three ray layers coloured by distance from a bright source); the dark theme is unchanged. About 240 rays on wide screens, fewer on phones and low-core devices.
  - The canvases keep their animation state in refs, so React never renders per frame; they animate only on screen in a visible tab, and with reduced motion they are drawn once and stay still.
- **Typography.** Headings use Instrument Sans (SIL Open Font License 1.1), served as a 30 kB Latin WOFF2 with a variable weight axis and preloaded on `/` only. The licence is in `public/fonts/`.
- **Colour.** The Landing Page's colours come from a design study of a payments company's site: 6 values recorded in the study and 14 sampled from frames of the same recording (all 20 are estimates, read from a screen recording). They live as `--stripe-*` variables, listed with their source and use in `src/components/landing/palette.ts`, and the page uses them only through semantic tokens. The page keeps Learning Hub's own structure and content; the palette is borrowed, not the design.
  - Action blue for primary actions and accents on the light theme, a softer glow-violet on the dark theme; a deep navy for the dark background and the Engineering band; a six-colour ribbon gradient for the header rule, the hero glow and the thread into the features; daybreak, pre-dawn and sunrise washes for the journey, the tour stage and the closing call to action. Text never sits directly on a gradient.
  - A test reads the theme colours from the stylesheet and checks every text and background pairing at WCAG AA in both themes and on the Engineering band, and that every palette colour is defined once and used.
  - *Exceptions:* the screenshots, the hero's live view and the live preview show the application itself, which keeps its navy and amber design system.
- **Screenshots on phones.** Every screenshot is a capture of the real application with the demo data.
  - Below 640 px, a `<picture>` element serves a separate 390 px-wide capture of the same screen instead of the desktop image. A 1440 px screenshot scaled down to a phone made the interface text unreadable.
  - Wider screens get the 1440 × 900 originals.
- **One call to action at a time on phones.** Below 768 px, the header's "Open the demo" button is hidden while the hero's button is on screen, and appears once it scrolls away (`IntersectionObserver`).
  - While hidden, it is also removed from the tab order.
  - Its fade is turned off when the user prefers reduced motion.
- **Stated limits.** The hero notes that the demo needs no sign-up, uses fictional data and saves only in the browser. The About section says the prototype has no backend or authentication and no real users, isn't affiliated with any organisation's system, and hasn't been formally audited for accessibility or tested with users.

### Journey 1: Find and start a course

The catalogue offers 17 fictional courses across 7 categories and 3 difficulty levels.

- **Search** matches title, skill or instructor, and is also available from the top bar.
- **Filters** cover category, difficulty and enrolment status, alongside five sort orders.
- **The URL holds the view.** Search, filters and sort are written to the URL, so a filtered view survives a refresh and can be shared.
- **Enrolment** is available from the catalogue card, the course page, the dashboard recommendations and the learning path. Each confirms the result, and enrolling twice is prevented.

![Course Catalogue filtered to two categories](../public/screenshots/course-catalogue.png)

### Journey 2: Track progress and continue

- **Course page.** It shows the description, skills, modules, progress, the mandatory deadline if there is one, and related sessions. Modules are completed one at a time, and the next module is marked "Up next".
- **One primary action.** The progress card always offers a single next step: "Enrol now", "Start: complete module 1", "Complete next module", or a completion message.
- **My Learning.** Enrolled courses are grouped by status (In progress, Not started, Completed) with search, a category filter and five sort orders. Each row's "Continue" link opens the course at the next unfinished module.

![Course detail with progress card and module list](../public/screenshots/course-details.png)

![My Learning with status tabs and progress](../public/screenshots/my-learning.png)

### Journey 3: Plan with the learning path and calendar

- **Learning path.** The path has five milestones that unlock in sequence: a milestone becomes available once every course in the previous one is complete. A "Next recommended action" panel prefers finishing a course already started, then starting one already enrolled in, then enrolling in a new one.
- **Training calendar.** It shows a month grid starting on Monday, a selected-day panel, a month agenda and an event-details dialog. Mandatory course deadlines are added to the calendar automatically, and the selected date, month and event are kept in the URL.

![Learning Path with milestone progression and next recommended action](../public/screenshots/learning-path.png)

![Training Calendar with a selected day and the month agenda](../public/screenshots/learning-calendar.png)

### Journey 4: Request access to a restricted area

Team Reports is visible in the navigation but locked for the demo user. The page:

- explains what Team Reports contains and why access is limited;
- reassures the user that their own learning is unaffected;
- offers a validated access-request form with an access level and a reason;
- lists alternatives: ask the named manager, or contact the L&D team.

Submitting creates a pending request with a reference number, which also appears on the profile. A footnote states that no real access-control system is contacted.

![Access-restricted page with the access request form open](../public/screenshots/access-restricted.png)

### Supporting features

- **Dashboard.** A learning-statistics card led by overall progress, a recommended next step, a mandatory-deadline strip, Continue Learning, upcoming training, two charts (each with a table view), a learning-path summary and recommendations. Its layout is described in [UX and Design Decisions](#a-dashboard-built-around-progress-and-the-next-step).
- **Notifications.** Tabs and a category filter; mark read or unread, mark all as read, delete, or clear read items. A top-bar menu shows the latest four.
- **Profile.** Editable details, statistics, skills with levels, development goals, learning interests (which re-rank recommendations), completed courses and submissions.
- **Feedback.** Star rating, category and comment, with validation and a short simulated submit.
- **Reset demo data.** Restores the original state, after a confirmation.

![Profile with skills and development goals](../public/screenshots/profile.png)

---

## 6. UX and Design Decisions

Each decision below is implemented. Principles the project does not yet fully meet are listed separately in [Future Improvements](#14-future-improvements).

### One primary action per screen

**Decision.** The dashboard's recommended-next-step card, the learning-path panel and the course progress card each show a single primary button. Secondary actions such as "Reset progress" and "Unenrol" are visually quieter and protected by confirmation dialogs.

**Why.** The design assumes a learning portal is visited briefly and often. A clear next step is intended to reduce the decision-making needed on each visit, and keeping destructive actions secondary, behind confirmations, guards against accidental data loss.

### Deadlines where decisions are made

**Decision.** A mandatory course due within 14 days produces a compact deadline strip on the dashboard, showing the course, how soon it is due, the date and how much is complete. The same deadline appears in Continue Learning, My Learning, on the course page and as a calendar entry.

**Why.** A deadline is only useful if it is seen while the user is deciding what to do. Repeating it in context is intended to make it harder to miss than if it appeared only on a single compliance page. This is a design rationale; it was not measured.

### A dashboard built around progress and the next step

**Decision.** The dashboard was redesigned (`e08da6c`) around a clear order of importance. It previously opened with a large navy greeting banner and four statistic cards of equal weight, so overall progress looked no more important than the number of enrolled courses. It now reads, from the top:

1. **A plain page heading.** The greeting and one line of supporting text, with no banner.
2. **Learning statistics.** Overall progress (64% in the demo data) is the only large figure. It is followed by a progress bar, the average it represents ("average completion across 8 enrolled courses") and the learning time completed. Below a divider, three secondary metrics share one smaller style: Enrolled, In progress and Completed. Each has a short hint calculated from the same data, such as "1 not started" or "2 h 33 min left".
3. **Recommended next step.** A separate navy card, the only dark block on the page. It names the course chosen by the learning-path logic, explains it as the next course in the current milestone, shows progress and time left when the course is under way, and ends with one amber action ("Continue course", "Start course" or "View course"). When every milestone is complete, it says so and links to the catalogue instead.
4. **The mandatory deadline strip,** in amber, only when a deadline is within 14 days.
5. **Supporting sections:** Continue Learning and upcoming training, then the charts and learning-path summary, then recommendations.

Every figure still comes from the existing calculations; the redesign changed presentation only. Decorative icons were removed from the statistics and learning-path summary, and upcoming sessions no longer use the red error colour for "In 3 days": amber is kept for deadlines.

**Why.** The aim is that a user can answer "how far along am I?" and "what should I do next?" from the first two blocks, then check for obligations, before reading anything else. Giving one figure clear priority, and making the next action the only strongly coloured block, is intended to make the page quicker to scan. As with the other decisions here, this is design reasoning; it was not measured with users.

### Explainable recommendations

**Decision.** Recommendations come from a small set of weighted rules (see [Recommendation Engine](#9-recommendation-engine)), and each card shows its main reason, for example "Matches your interest in Leadership".

**Why.** Suggestions without a reason can be easy to dismiss. When the reason is visible, users can judge it and change their interests to influence it.

### A helpful dead end

**Decision.** The restricted page explains, reassures and offers three ways forward, instead of an error code.

**Why.** Permission errors are common in internal tools, and can leave users unsure whether something is broken. The design treats the restriction as a normal state with a clear next step.

### The URL as the source of truth for views

**Decision.** Catalogue filters and the calendar's date, month and event live in the URL.

**Why.** It makes views refresh-safe and shareable, and it lets other pages deep-link into a filtered catalogue or a specific calendar event. It also introduced the race condition described in [Challenge 1](#challenge-1-lost-updates-in-url-state).

### Derived, never stored

**Decision.** Course progress, status and dashboard statistics are calculated from enrolments every time and are never saved.

**Why.** Stored totals can disagree with the data they summarise. Deriving them removes that whole class of inconsistency.

### Realistic, stable demo dates

**Decision.** Sessions, deadlines and notification times are generated relative to when the demo data was created, and scheduled sessions never fall on a weekend.

**Why.** Fixed dates would soon all be in the past and make the calendar look broken. Relative dates keep a realistic mix of past and upcoming items, and they stay stable between visits.

### Restrained, consistent visual design

- **Colour** in the application comes from shared design tokens: navy for navigation and primary actions, slate surfaces, and amber as a sparing accent (the recommended-next-step button, unread badges, ratings, the active navigation item). Every status pairs colour with text or an icon. The Landing Page uses its own palette, described in [Entry point: the Landing Page](#entry-point-the-landing-page).
- **Numbers** use tabular (fixed-width) numerals, so they align and are easy to compare.
- **Shadows** use three levels: cards, raised elements (hover states and tooltips) and overlays (menus, dialogs, the mobile drawer and toast messages).
- **Gradients** are not used for decoration. The only one is a faint fill under the weekly-activity line, which shows the shape of the data.
- **Motion** is short and is turned off when the user prefers reduced motion.

![Dashboard on a phone](../public/screenshots/mobile-dashboard.png)

---

## 7. Technical Architecture

```
src/
├── pages/        One component per route; all except the Landing Page load lazily
├── routes/       The application's routes, shared by the app and the preview
├── preview/      The isolated Landing Page preview and its message protocol
├── components/
│   ├── ui/       Design-system components (Button, Card, Modal, Tabs, DropdownMenu, …)
│   ├── landing/  Landing Page sections, content, theme, motion and dialogs
│   ├── layout/   AppLayout, Sidebar, TopBar, navigation, error boundary
│   └── course/, dashboard/, feedback/   Feature components
├── context/      App state (reducer + provider), toast messages
├── hooks/        Focus trap, focus recovery, URL updater, document title, …
├── lib/          Pure logic: storage, courses, learning path, recommendations, calendar, dates
├── data/         Fictional seed data
└── types/        Domain types
```

The structure follows these principles:

- **Pure logic separated from React.** Progress and statistics, filtering, learning-path unlocking, recommendations, calendar generation and storage validation are plain functions in `src/lib`. They hold the business rules and are unit-tested directly, without rendering components.
- **Route-level code splitting.** The Landing Page is imported directly, so a first-time visitor doesn't wait for a second request; it is part of the main bundle (about 128 kB of JavaScript transferred on a first visit). The preview used by the demonstrations is a separate entry point (about 2.5 kB gzipped, plus the application chunks it shares) that loads only as the visitor approaches the demonstrations. The other ten routes, including the not-found page, are loaded with `React.lazy` inside `AppLayout`. `AppLayout` shows a skeleton while a page loads, and an error boundary keeps the shell and navigation working if one page fails. The dashboard bundle includes Recharts (about 131 kB gzipped); other routes don't load it.
- **A small design system.** Shared components encode accessible patterns once: dialogs with focus trapping, menus with keyboard navigation, tabs with arrow-key and Home/End support, and a radio-group star rating.
- **Few dependencies.** The runtime dependencies are React, React DOM, React Router, Recharts and Lucide React. There is no state-management or form library, because the problem didn't need one.

---

## 8. State Management and Data Persistence

### One state object, one reducer

All data the user can change (enrolments, module progress, notifications, profile, feedback and access requests) is held in one state object provided through React context. Every change goes through a pure reducer, `appReducer`, which makes updates predictable and unit-testable. An action that would not change anything returns the existing state, so nothing is re-rendered or saved.

### Saving and loading

- **Saving.** Each change is written to `localStorage` under `learning-hub:state` immediately.
- **Loading.** Saved data is validated field by field (`sanitiseState`):
  - corrupt JSON and data from an older version are replaced with the demo data;
  - invalid items, unknown course or module IDs, and duplicate enrolments are dropped.
- **Reporting.** If anything was repaired, the user sees a short notice instead of a silent reset or a crash. If the browser refuses a save, for example because storage is full or blocked, an error message explains that changes won't be kept.

### Several open tabs

Every tab in the same browser shares one stored value. [Challenge 2](#challenge-2-several-tabs-overwriting-each-other) explains how the app reduces stale overwrites and detects conflicts between tabs. In summary:

1. **Read before write.** Before applying any change, a tab re-reads storage and adopts a newer save if one exists.
2. **Live sync.** A tab follows other tabs' saves through the `storage` event, and catches up when it becomes visible again.
3. **Detected conflicts.** Each save records the IDs of recent saves it builds on. If a tab finds its own latest save was replaced by a concurrent one, it adopts the winning save and tells the user.
4. **Quiet reset.** A demo reset in one tab is followed by the others without a conflict notice.

This is conflict *detection*, not transactional consistency. LocalStorage has no locking or compare-and-set, so a read and the following write are not atomic. Two tabs saving within the same few milliseconds can still overwrite each other. When that happens, the later save wins and the other tab is notified the next time it syncs, but the two edits are not merged.

---

## 9. Recommendation Engine

Recommendations are produced by `getRecommendations` in `src/lib/recommendations.ts`. It is a transparent rule-based scorer, not machine learning.

**Input:** the user's profile (interests), enrolments and the learning path.
**Candidates:** every course the user is not enrolled in.
**Output:** the four highest-scoring courses, each with the reasons it scored.

| Rule | Points | Reason shown |
| --- | --- | --- |
| Course belongs to the user's current milestone | +5 | "Next step in your *milestone* milestone" |
| Course is mandatory | +4 | "Mandatory training for your role" |
| Category is one of the user's interests | +3 | "Matches your interest in *category*" |
| Course is one difficulty level above the highest the user has completed in that category | +1 | "Builds on *category* courses you have completed" |
| Course rating | +0.1 × rating | (tie-breaker only) |

How the result is used:

- **The current milestone** is the first one that is unlocked but not yet complete, using the same logic as the learning-path page.
- **Ordering.** Courses are sorted by score, then alphabetically by title, so the output is deterministic.
- **Reasons.** Each card shows the first reason, which is the highest-weighted rule that applied. When no rule applies, the card says "Highly rated in *category*".
- **Live updates.** Changing interests on the Profile page re-ranks the dashboard straight away, because recommendations are derived from state rather than stored.

The weights put working towards the user's own goal first (the path), then obligations (mandatory training), then preference (interests). Progression is a small boost, and rating only breaks ties. These weights are a design judgement, not values tuned against data.

---

## 10. Engineering Challenges and Solutions

The challenges below were found by testing the running application, reproduced, traced to a root cause and fixed with a regression test. Browser results quoted here come from automated checks run against the production build during development. Those scripts are not part of the repository; the Vitest regression tests are.

### Challenge 1: Lost updates in URL state

**Symptom.** Typing quickly in the catalogue search could drop characters, and clicking "next month" twice in quick succession on the calendar could advance only one month.

**Root cause.** React Router 7 applies search-parameter navigation as a transition, and the updater function receives the parameters captured at render time. Two writes made before the next render both started from the same outdated value, so the second write silently overwrote the first.

**Solution.**
- The `useSearchParamsUpdater` hook keeps a reference to the last *intended* URL, and applies every write on top of it.
- The reference re-syncs whenever the URL changes for any other reason, such as back/forward navigation or a link, so the router stays the source of truth.
- Writes use `replace`, so filter changes don't flood the browser history.
- The calendar computes "next month" from the latest intended month, not the month captured when the button rendered.

**Evidence.** The `H4` tests in `regressions.test.tsx` type several search terms rapidly, navigate months repeatedly, and check that the calendar stays in sync with the URL.

### Challenge 2: Several tabs overwriting each other

**Symptom.** With two tabs open, a change made in one tab could be silently erased by the next change in the other.

**Root cause.** Each tab kept its own copy of the state in memory and saved the whole object on every change. Nothing told a tab that another tab had saved, so its next save wrote its outdated copy over the newer data.

**Options considered.** A full merge would replay each tab's actions on top of the other's, with a deterministic tie-break. That would mean an action log and a substantially more complex architecture. Instead, the project chose a smaller solution with two aims: make stale overwrites much less likely, and make any remaining overwrite visible rather than silent. It does not attempt a fragile partial merge.

**Solution.**

1. **Read-modify-write.** Before applying an action, the provider re-reads storage and adopts any newer valid save. Changes therefore build on the latest save that has reached storage, even if the `storage` event hasn't arrived yet. This narrows the race window but does not close it, because another tab can still write between this tab's read and its write.
2. **Live sync.** A `storage` event listener, plus a check when the tab becomes visible, keeps other tabs up to date without reloading.
3. **Actions that state intent.** "Toggle module" became "mark complete" or "mark incomplete", and profile list edits (skills, goals and interests) are computed from the latest stored list, keyed by name or ID rather than position. For these actions, applying a change on top of newer data is designed not to undo the other tab's edit. Two tabs changing the same profile field still resolve to whichever save comes last.
4. **Revision history.** Each save records the IDs of the last 20 saves it builds on. If a tab finds its own latest save missing from the stored history, a concurrent save replaced it. The tab adopts the winning state and shows "Updated from another tab". The rule is deterministic: the later save wins in every tab, and the tab that lost is told the next time it syncs. Detection relies on the 20-entry history. In the unlikely case that a tab misses more than 20 saves, it could show the notice when no conflict occurred; that would be a false alarm, not a loss of data.
5. **Safe handling of bad data.** Invalid data written elsewhere is ignored rather than adopted, and the next save repairs it. A cleared value is treated as a reset in progress and ignored until the reset is saved.

**Evidence.**
- *Browser checks.* Two separate pages shared the same storage in Chromium and passed 12 of 12 checks: sequential edits in both tabs, a stale tab acting first, reset propagation, invalid data, and duplicate-enrolment protection.
- *Same-millisecond clicks.* Across 20 rounds, both tabs always ended up identical, and the tab whose change was replaced was notified every time.
- *Clicks 2 to 100 ms apart.* Both edits were kept in all 25 rounds.
- *Scope of the evidence.* These checks show conflicts being detected and reported in the scenarios tested. They do not prove that concurrent edits are always preserved, and same-moment edits are still resolved as "later save wins".
- *Unit tests.* Seven tests in `qa-fixes.test.tsx` simulate another tab by writing storage and dispatching `storage` events.
- *Mutation check.* With the listener and the read-before-write removed, five of the seven multi-tab tests failed. The two that still passed cover ignoring invalid data and the reducer changes, which don't depend on either mechanism.

### Challenge 3: Keyboard focus lost when controls disappear

**Symptom.** In 23 reproduced cases, activating a control from the keyboard sent focus to the top of the page. The next Tab then restarted from the beginning. Examples include enrolling from a card, deleting a notification, removing a skill, and clearing filters.

**Root cause.** Three patterns were found:

1. **The action removes its own control.** For example, "Enrol" is replaced by an "Enrolled" label, or "Delete" removes its own row. When a focused element is removed, browsers move focus to `<body>`.
2. **The control becomes disabled.** "Mark all as read" disabled itself once nothing was unread, and a disabled element loses focus.
3. **A dialog's return target is removed.** "Unenrol" and "Reset progress" are confirmed in a dialog, which normally returns focus to its trigger. The confirmed action removes that trigger, so there is nothing to return to.

One further case was timing. "Clear all filters" updates the URL through a router transition, so the button disappears a render or two later than the click.

**Solution.**
- A small hook, `useFocusRecovery`, lets each action name where focus should go if it is lost. Targets include the "Enrolled" label, the same action on the next notification (or the previous one, if it was the last), the first filter in the same panel, or the confirmation heading.
- After the resulting renders, the hook moves focus only if it actually ended up on `<body>`. It never overrides focus that is still in a sensible place, so dialog focus restoration, route-change focus and the mobile drawer keep their existing behaviour.
- The hook keeps checking for up to one second, which covers changes that land in a later render.
- "Mark all as read" now uses `aria-disabled` instead of `disabled`, so it stays focusable once it has done its job.

**Evidence.**
- *Tests.* Each case has a test in `qa-fixes.test.tsx` that activates the control from the keyboard and asserts where focus lands.
- *Mutation check.* With the recovery disabled, all 20 focus-recovery tests failed. The two other tests in the group still passed, as expected: one covers the `aria-disabled` change, and the other checks that focus which was not lost is left alone.
- *Browser checks.* All cases were also confirmed in Chromium at desktop and phone widths.

### Challenge 4: Responsive layout problems

Several issues only appeared at particular widths:

- **Notification menu off-screen on phones.**
  - *Symptom.* The menu is right-aligned to the bell icon. On phones the bell is not at the screen edge, so the 22rem menu extended past the left edge (to x = −28 px at 320 px).
  - *Root cause.* The sticky header uses `backdrop-filter`, which makes it the containing block for its fixed-position children.
  - *Fix.* Below the `sm` breakpoint, the menu is anchored to the header's right edge with a 1rem inset (x = 16–304 px at 320 px). Its desktop position is pixel-identical to before.
- **Misaligned progress bars.**
  - *Symptom.* In My Learning, progress bars and percentages shifted by up to 27 px between rows.
  - *Root cause.* Each row is a flexible content column next to a button sized to its label: "Start" is 79 px, "Review" 95 px and "Continue" 106 px. A narrower button gave the progress bar more room.
  - *Fix.* The button now sits in a minimum-width action column. Every bar and percentage ends at the same position at every desktop width, the buttons keep their sizes, and no overflow was observed at any of the tested widths.
- **Earlier fixes.**
  - A profile header whose name and job title overlapped the dark banner, and profile cards that couldn't shrink on phones (`H1/H2`).
  - Status tabs that didn't wrap (`M5`).
  - Notification actions that didn't fit one row on phones (`M7`).
  - Stat-card labels that misaligned (`L5`).
  - Skill names that were cut off at 320 px (`F-05`).

**Evidence.** Each issue has a regression test. Every route was also checked at 320, 360, 390, 768, 1024, 1280 and 1440 px for horizontal overflow and overlapping elements.

### Challenge 5: Data that contradicted itself

**Symptom.** Seeded notifications mentioned dates that didn't match the actual course deadlines and calendar events (`M1`).

**Root cause.** The notifications computed their dates separately from the sources the dashboard and calendar use, including the rule that moves weekend sessions to a weekday.

**Fix.** Notification dates are now derived from those same sources. A separate fix (`M1b`) made relative labels such as "in 3 days" compare calendar days rather than 24-hour periods. The tests check this across a range of seed dates.

---

## 11. Responsive Design and Accessibility

### Responsive design

- **Smaller screens:**
  - the sidebar becomes a slide-in drawer with focus management;
  - search opens from a top-bar button;
  - catalogue filters collapse behind a "Filters" button;
  - dialogs open as bottom sheets.
- **Dashboard:** below 1280 px the paired sections stack into one column instead of being squeezed side by side. On a phone, the three secondary metrics stay in one row, with labels that reserve two lines so the values line up. At 390 × 844, overall progress, the secondary metrics and the next-step action all fit on the first screen.
- **Course page:** on phones the grid places the progress card and its primary action above the module list.
- **Calendar:** on small screens it shows event dots and a day agenda.
- **Widths checked:** every route at seven widths from 320 to 1440 px, with no horizontal overflow.

### Accessibility

These features are implemented and covered by tests or in-browser checks. The project has not been formally audited, and it was not tested with real assistive technology.

- **Structure:**
  - semantic landmarks and a skip link;
  - one `h1` per page, including the "Course not found" state (`F-04`);
  - focus moves to the main content on route change.
- **Keyboard support:**
  - a consistent visible focus indicator, extended to menu items (`F-07`);
  - tabs with arrow keys, Home and End;
  - menu buttons with arrow keys and Escape;
  - dialogs and the drawer trap focus, close on Escape and return focus to the trigger (`H3`, `M2`);
  - focus recovery when a control disappears (Challenge 3).
- **Forms:** visible labels, with errors linked through `aria-invalid` and `aria-describedby`. The star-rating error is associated with the rating group (`M4`).
- **ARIA:** `aria-controls` only refers to elements that are currently rendered (`F-06`). Progress bars expose their values, and polite live regions announce result counts and messages.
- **Perception:**
  - colour is never the only signal, and placeholder text contrast was raised (`M3`);
  - each chart has a text summary and a table alternative (`L1`);
  - reduced-motion preferences are respected.

---

## 12. Quality Assurance and Testing

### Process

Quality was handled as a series of review-and-fix cycles. Each finding was ranked by severity, and each fix was committed together with a regression test.

| Commit | Stage | Findings | Regression tests |
| --- | --- | --- | --- |
| `84d22a5` | Initial build | – | `logic`, `storage`, `app` |
| `d8a23ce` | High-priority fixes | H1–H4: responsive forms, drawer focus, URL race conditions | `regressions.test.tsx` |
| `ae9807f` | Medium-priority fixes | M1–M7: date consistency, dialog focus, contrast, validation, small screens | `medium-fixes.test.tsx` |
| `85489ad` | Low-priority fixes | L1–L15: chart clarity, heading hierarchy, target sizes, wording, empty states | `low-fixes.test.tsx` |
| `cac6d75` | Final QA audit | F-01–F-07: menu position, focus recovery, multi-tab saving, headings, ARIA, focus styles | `qa-fixes.test.tsx` |
| `8d33350` | Screenshot review | Progress-bar alignment | Verified in the browser |
| `e08da6c` | Dashboard redesign | Visual hierarchy: one dominant metric, a separate next-step card, a compact deadline strip | Existing 149 tests pass unchanged; browser checks at seven widths |
| `ae0f2bd` | Landing Page | Public entry page at `/` with the dashboard moved to `/dashboard`; a mobile visual review led to phone-sized screenshots, tighter spacing and a single call to action on the first screen | `landing.test.tsx`; browser checks at seven widths |

The final audit was carried out read-only first: findings were reported and approved before any code changed. Fixes then followed a "reproduce, find the root cause, fix, verify" sequence.

### Automated tests

Vitest runs **228 tests across 13 files**. Some tests are generated from lists, for example one per search term or seed date.

| File | Tests | Covers |
| --- | ---: | --- |
| `logic.test.ts` | 15 | Statistics, filtering, reducer rules, path unlocking, recommendations, calendar |
| `storage.test.ts` | 6 | Loading, saving, corrupt or outdated data, write failures |
| `app.test.tsx` | 18 | Full-app flows across every page |
| `regressions.test.tsx` | 23 | URL race conditions, dialog and drawer focus, profile forms |
| `medium-fixes.test.tsx` | 30 | Dates, validation, small screens, dialog focus |
| `low-fixes.test.tsx` | 21 | Visual consistency, headings, wording, empty states |
| `qa-fixes.test.tsx` | 36 | Focus recovery, multi-tab saving, ARIA, headings, menu styles |
| `landing.test.tsx` | 11 | Landing Page, calls to action, screenshots and phone versions, header call to action, the `/dashboard` route |
| `landing-interactive.test.tsx` | 14 | Landing themes, token contrast in both themes and the Engineering band, the full palette defined and used, mobile menu, card dialogs, motion and reduced motion, scroll restoration after Back |
| `demo-playback.test.tsx` | 7 | Product tour loading and messages, every chapter in order without reloading, pausing off screen, handing over and resuming, restart, reduced motion, focus returned after a step |
| `landing-redesign.test.tsx` | 10 | Navigation active state, hero live view, journey glimpses, relocated figures, palette documentation, new tour chapters |
| `landing-visuals.test.tsx` | 27 | Globe country lookup on real borders, the route network's size, spread, hierarchy and city placement, far-side clipping, ISO codes and flags (including the dataset's special cases), drag, tilt limits, hover, persistent selection, keyboard turning, selection and announcements, animation only while on screen; sunburst layout, pointer reach and strength, frame-rate independent easing, smooth settling, touch fallback, pausing and reduced motion; the bento grid's sizes, links and filters; the development showcase's highlights and automatic cycle |
| `preview.test.tsx` | 10 | Preview message validation, steps applied to the real application, no storage access or `scrollIntoView`, navigation that leaves the browser URL unchanged |

Every cycle finished with the same gate:

```bash
npx tsc -b        # type check
npx eslint .      # lint
npm run test      # all tests
npm run build     # production build
```

`npm run check` runs typecheck, lint, the tests and the build together.

To show the new tests guard the fixes, key fixes were temporarily disabled and the relevant tests were confirmed to fail (see Challenges 2 and 3).

### Browser verification

Because jsdom doesn't calculate layout, layout and focus behaviour was also checked in headless Chromium against the production build:

- every route at seven widths, checking overflow and overlaps;
- 92 functional user-flow checks;
- an accessibility probe for contrast, accessible names, broken ARIA references and visible focus;
- the two-page multi-tab tests.

These scripts were run during development and are not in the repository.

### What was not tested

- No end-to-end suite is included in the repository.
- No visual-regression tests.
- No formal accessibility audit and no testing with assistive technology.
- No performance measurement beyond the production build's bundle sizes.
- No testing with real users.

---

## 13. Limitations and Trade-offs

| Limitation | Trade-off behind it |
| --- | --- |
| **Frontend only:** no backend, accounts or authentication | Kept the scope on frontend architecture and UX. Real permissions, the manager role and server validation are not represented. |
| **Data lives in one browser** and is lost when site data is cleared | LocalStorage needs no infrastructure, but it isn't durable or shared across devices. |
| **Same-moment edits in two tabs are not merged:** the later save wins, and the other tab is told | A true merge would need an action log and replay. This was judged too complex for a demo with a window of a few milliseconds. |
| **Forms validate on submit,** with an error next to each affected field | Simple and predictable, but errors appear later than they could. |
| **The dashboard deadline strip comes after progress and the next step;** on a phone it starts at the bottom of the first screen | Progress and the next action were given priority. The same deadline is also shown in Continue Learning and on the calendar. |
| **Simulated content:** no course player, and the weekly activity chart uses fixed demo data | The focus is on the portal experience, not content delivery. |
| **One learning path,** English only, dates formatted for `en-GB` | Keeps the data model simple. |
| **Recommendation weights are judgement calls,** not tuned against data | There was no usage data to tune them with. |
| **The Landing Page's preview iframe is not sandboxed;** its isolation from the saved demo is enforced by its own code and tests | A working sandbox needs a separate origin or a non-module build with CORS headers, which the single static deployment doesn't have (see Landing Page). |
| **The globe's borders are simplified** (1:110m), so small countries and islands may be missing or hard to point at (Singapore lies inside Malaysia's outline, Hong Kong inside China's), outlines can overlap (Morocco's covers part of Western Sahara), and disputed borders follow Natural Earth's conventions | The smallest public-domain dataset keeps the lazily loaded chunk near 61 kB gzipped. |
| **The guided demonstrations are scripted,** finding their targets by headings and selectors | They show the real application rather than recordings, but a redesign of those pages needs the scripts updated. Tests apply steps from every area. |
| **While a visitor explores the preview,** application behaviour that focuses or scrolls to an element (for example a course's "Continue" link) can also scroll the Landing Page | The demonstrations themselves scroll only the preview and return focus; changing the application's own behaviour for the preview was out of scope. |

---

## 14. Future Improvements

None of the following is implemented.

### Product and engineering

- A real API with loading, error and optimistic-update states, replacing LocalStorage as the source of truth
- Authentication and a manager view that makes Team Reports functional
- A course player with video, quizzes and certificates
- Calendar export (ICS) and reminders
- Multiple, role-based learning paths
- Internationalisation
- End-to-end and visual-regression tests, for example with Playwright

### UX refinements

- **Earlier validation.** Check fields when the user leaves them, so errors are explained before submission.
- **Waiting states for real requests.** Once data comes from a network, explain longer waits instead of showing open-ended spinners, and keep already-loaded content visible while it refreshes.
- **Change visibility.** Make rescheduled sessions and changed deadlines easy to notice.

---

## 15. Key Engineering Learnings

These lessons come directly from issues found and fixed in this project.

1. **Asynchronous updates need a "latest intended value".** When a framework defers an update (as React Router does with transitions), building each update on the value seen at render time loses changes. Tracking the last *intended* value, and re-syncing from the real source when it changes, fixed both the catalogue search and the calendar navigation.

2. **Shared storage is shared state.** LocalStorage is shared by every tab, so saving a whole object from memory is a last-writer-wins race. Reading before writing, stating intent ("mark complete") instead of toggling, and recording save history reduced the likelihood of stale overwrites in the tested scenarios, and made conflicts deterministic and visible.

3. **Accessibility bugs often live in state changes, not markup.** The markup was correct, but focus was lost whenever an action removed or disabled the control being used. These bugs only appear when you operate the interface by keyboard, which is why every focus test activates controls by keyboard.

4. **jsdom tests and browser checks answer different questions.** Unit and integration tests proved behaviour and guarded against regressions. Layout problems (an off-screen menu, misaligned bars) and focus timing needed a real browser. The project used both, and named what each one covers.

5. **Derive data rather than store it.** Calculating progress and statistics from enrolments, and calendar and notification dates from shared sources, removed a whole category of "the numbers don't match" bugs. The one place this rule wasn't followed (seed notification dates) is where such a bug appeared.

6. **Choose the smallest solution that is honest about its limits.** For multi-tab editing, a notified "later save wins" policy was chosen over a fragile partial merge, and the remaining limitation is documented rather than hidden.
