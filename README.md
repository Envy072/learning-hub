# Learning Hub

A frontend demonstration of an employee learning and development portal, built with React, TypeScript and Tailwind CSS. Users can discover courses, enrol, track progress module by module, follow a learning path, check a training calendar, manage notifications and maintain a development profile.

> **Demo notice.** Learning Hub is a frontend-only portfolio project, not a production platform. It has no backend, API, database, authentication or multi-user support. All people, courses, events and records are **fictional demo data**, and changes are saved only in the browser's LocalStorage. The project is not affiliated with, endorsed by or based on any company's internal system.

**[View the Portfolio Case Study](docs/case-study.md)**: product decisions, architecture, engineering challenges and the QA process behind the project.

## Contents

1. [Overview](#overview)
2. [Key Features](#key-features)
3. [Pages and Routes](#pages-and-routes)
4. [Technology Stack](#technology-stack)
5. [Architecture](#architecture)
6. [State Management and LocalStorage](#state-management-and-localstorage)
7. [Recommendations](#recommendations)
8. [Responsive Design](#responsive-design)
9. [Accessibility](#accessibility)
10. [Screenshots](#screenshots)
11. [Getting Started](#getting-started)
12. [Available Scripts](#available-scripts)
13. [Testing](#testing)
14. [Project Structure](#project-structure)
15. [Limitations](#limitations)
16. [Future Improvements](#future-improvements)

---

## Overview

Internal learning tools often make simple questions hard to answer: *What should I do next? What is mandatory, and when is it due? How far along am I?* Restricted areas often end at a bare "Unauthorized" message with no explanation or next step.

Learning Hub demonstrates one way a learning portal could answer those questions clearly. Its purpose is to show frontend engineering and UX practice: component design, predictable state, validated persistence, responsive layouts, accessibility and automated testing.

### Design approach

The project uses a small set of UX principles as a quality reference. The examples below describe what the current version does. Principles that are only partly applied are listed under [Future Improvements](#future-improvements).

| Principle | How it appears in Learning Hub |
| --- | --- |
| One clear purpose per screen | Each page covers one area, and the dashboard, learning path and course pages each lead with a single primary action (for example *Continue* or *Complete next module*). |
| Chunking | Courses are split into modules, and the learning path is split into five milestones that unlock in sequence. |
| Progressive disclosure | Event details open in a dialog, chart data is available through a "Show table" toggle, and catalogue filters sit behind a button on small screens. |
| Recognition over recall | Active filters stay visible and in the URL, each recommendation states its reason, and "Continue" opens the next unfinished module. |
| Visible feedback and changes | Actions show a confirmation message, unread counts update in the navigation, and mandatory deadlines due within 14 days are highlighted. |
| Clear loading states | A skeleton layout appears while a page loads, and the simulated form submissions show a busy state on the submit button. |
| Meaningful, consistent colour | Colours come from shared design tokens: navy for navigation and primary actions, neutral slate surfaces, and amber as a sparing accent for unread badges, ratings and the active navigation item. Every status pairs colour with text or an icon. |
| Readable numbers | Statistics, progress values and chart figures use tabular (fixed-width) numerals, so values align and are easy to compare. |
| Usability over decoration | There are no decorative gradients. The only gradient is a faint fill under the weekly-activity line, which shows the shape of the data. Shadows use three restrained levels: cards, raised elements (hover states and tooltips), and overlays (menus, dialogs, the mobile drawer and toast messages). Motion is short and is turned off when the user prefers reduced motion. |

---

## Key Features

### Finding and starting learning

- A **course catalogue** of 17 fictional courses across 7 categories and 3 difficulty levels.
- **Search** by title, skill or instructor, from the catalogue or the top bar.
- **Filters** for category, difficulty and enrolment status, plus five sort orders. Search, filters and sort are kept in the URL, so a view survives a refresh and can be shared.
- **Rule-based recommendations** on the dashboard, each showing why it was suggested. See [Recommendations](#recommendations).
- **Enrolment** from the catalogue, dashboard, learning path or course page, with confirmation messages and protection against enrolling twice.

### Tracking progress

- **Dashboard:**
  - greeting and next recommended step;
  - mandatory-deadline banner;
  - statistics: enrolled, completed, in progress and overall progress;
  - Continue Learning list and upcoming training;
  - learning-path summary.
- **Course progress:** each module is marked complete individually, and "Continue" links to the next unfinished module.
- **Course management:** reset progress or unenrol, each behind a confirmation dialog.
- **Charts:** weekly learning time and progress by category (Recharts). Each chart has a text summary and a table view.
- **My Learning:** status tabs (All, In progress, Not started, Completed) with counts, search, a category filter and five sort orders.

### Planning

- **Learning path:**
  - one fictional path, "Operations Team Lead Pathway", with five milestones;
  - milestones show as completed, current or locked;
  - a "next recommended action" panel.
- **Training calendar:**
  - month grid with Monday as the first day, and a "Today" shortcut;
  - selected-day panel, month agenda and an event-details dialog;
  - mandatory course deadlines are added automatically;
  - the selected date, month and event are kept in the URL.

### Notifications and profile

- **Notifications:**
  - All, Unread and Read tabs, plus a category filter;
  - mark individual items read or unread, mark all as read, delete, or clear all read items;
  - a top-bar menu shows the latest four, with an unread count.
- **Profile:**
  - edit dialog with validation;
  - learning statistics and completed courses;
  - skills with levels and development goals;
  - learning interests, which re-rank recommendations immediately;
  - a list of the user's feedback and access requests.

### Feedback, access and demo controls

- **Feedback form:** keyboard-operable star rating, category and comments, with validation, a short simulated submit and a confirmation with a reference code.
- **Access-restricted page (`/team-reports`):**
  - explains why access is limited and offers a validated access-request form;
  - the confirmation shows a reference number, access level and date.
- **Reset demo data:** available from the user menu and the footer, with a confirmation step. It restores the original demo state.

---

## Pages and Routes

| Route | Page | Purpose |
| --- | --- | --- |
| `/` | Landing Page | Public introduction to the prototype, outside the application shell, with links into the demo |
| `/dashboard` | Dashboard | Progress, deadlines, upcoming training, charts, learning path and recommendations |
| `/my-learning` | My Learning | Enrolled courses, with status tabs, search, filter and sort |
| `/catalogue` | Course Catalogue | Browse, search, filter and enrol in courses |
| `/courses/:courseId` | Course detail | Description, skills, modules, progress, deadline, related sessions, and enrol, unenrol or reset |
| `/learning-path` | Learning Path | Milestones, unlock state, per-milestone progress and next action |
| `/calendar` | Calendar | Monthly view of sessions and mandatory deadlines, with day and event details |
| `/notifications` | Notifications | Read, filter and manage notifications |
| `/profile` | My Profile | Profile details, statistics, skills, goals, interests and submissions |
| `/team-reports` | Access restricted | A restricted area with an explanation and an access-request flow |
| any other path | Not found | A 404 page with links to the dashboard and catalogue. An unknown course ID shows a separate "Course not found" page |

---

## Technology Stack

| Area | Choice |
| --- | --- |
| UI | React 19 |
| Language | TypeScript 6 (strict type checking, plus `noUnusedLocals` and `noUnusedParameters`) |
| Build | Vite 8 |
| Styling | Tailwind CSS v4, with design tokens defined using CSS `@theme` |
| Routing | React Router 7, with lazy-loaded application pages |
| Charts | Recharts 3 |
| Landing globe | d3-geo 3, topojson-client 3 and world-atlas 2 (Natural Earth 1:110m country borders, public domain); flag-icons 7 (MIT) for national flags and the ISO code table from i18n-iso-countries 7 (MIT). All in a chunk loaded only as the globe approaches; each flag is a separate file fetched the first time its country is named. Licences and attribution are in `public/THIRD-PARTY-NOTICES.txt`, which ships with the build |
| Icons | Lucide React |
| Persistence | Browser LocalStorage, validated on load |
| Testing | Vitest 5, React Testing Library, user-event, jest-dom, jsdom |
| Linting | ESLint 10 with typescript-eslint, react-hooks and react-refresh plugins |

The runtime dependencies are React, React DOM, React Router, Recharts and Lucide React, plus d3-geo, topojson-client, world-atlas, flag-icons and i18n-iso-countries for the Landing Page's globe (about 170 kB, 61 kB gzipped, in its own lazily loaded chunk; flags load one by one, on demand). There is no backend, API client or separate state-management library.

---

## Architecture

- **Pages and routing.** Each route is a page component in `src/pages`.
  - The Landing Page at `/` is imported directly, so it is part of the main bundle, and it renders outside the application shell.
  - Every other page, including the not-found page, is loaded with `React.lazy` inside a shared `AppLayout`.
  - The application's routes are defined once in `src/routes` and shared with the Landing Page's live preview.
- **Landing Page product tour.** One automatic walkthrough of the real application in seven chapters (Dashboard, My Learning, Course Catalogue, Course details, Learning Path, Training Calendar, Development profile) runs in an `<iframe>` from a second entry point, `preview.html`, which loads as the section approaches. Each step, defined in `src/preview/demos.ts`, is applied to the real application: a route and URL parameters, a real link or button pressed, or a real reducer action, with a neutral outline pointing at the part being described. The tour starts by itself when it comes into view and moves from chapter to chapter with a short fade, without reloading the frame or scrolling the page; there are no Play or Replay buttons. It advances only while on screen, in a visible tab and while keyboard focus is not inside it; using the preview hands it to the visitor and the tour resumes a few seconds after they leave it. A finished tour starts again, with fresh demo data, the next time it comes into view. With reduced motion it never advances by itself and offers Previous and Next instead. The preview's state stays in memory (`AppStateProvider` with `persistence="memory"`), so it never reads or changes the saved demo, and a memory router leaves the browser URL unchanged. The two pages talk through a small message protocol that checks the origin, the sending window and each message's shape, including that a requested step exists. The iframe is not sandboxed: it shares the site's origin, so this isolation is enforced by the preview's code and its tests rather than by the browser (see the case study for why a sandbox was not used).
- **Landing Page themes, colour and motion.** The Landing Page has its own light and dark themes, built from a documented palette of 20 colours taken from a design study (`src/components/landing/palette.ts`, each with its source and use) and organised into semantic tokens. They follow the system setting until the visitor chooses one (saved separately from the demo data). Sections reveal on scroll, the hero shows a live view of the dashboard completing a module, and the journey section plays short glimpses of the catalogue, a course and the learning path. Features shows the portal's six areas as an asymmetrical grid of small working interfaces, beside a draggable canvas globe of real country borders under an illustrative network of 63 great-circle routes between 53 cities (no usage or flight figures), where pointing at, clicking or keyboard-selecting a country shows its name and national flag; a development showcase floats explanatory cards beside the profile; and the closing call to action rises out of a canvas sunburst whose rays and particles lean towards the pointer (up to about 38 px within about 340 px, with frame-rate independent easing), with its own light-theme treatment. Canvases animate only on screen in a visible tab, and all of it respects reduced-motion preferences. None of this applies to the application.
- **Application shell.** `AppLayout` provides:
  - the sidebar and top bar;
  - a skeleton while a page loads;
  - an error boundary, so a failing page shows a recovery screen while navigation keeps working.
- **Design system.** Reusable UI components live in `src/components/ui`:
  - Button, Card, Badge, form fields, Modal, Tabs, DropdownMenu;
  - ProgressBar, EmptyState, Skeleton, Avatar, StarRating, PageHeader.
- **Separate business logic.** Progress and statistics, filtering, learning-path unlocking, recommendations, calendar generation and storage validation are pure functions in `src/lib`. The tests exercise them directly.
- **Derived, not stored.** Course progress, status and dashboard statistics are calculated from enrolments each time, so they cannot fall out of sync.
- **Relative demo dates.** Sessions, deadlines and notification times are generated relative to when the demo data was created, so the calendar always shows a mix of past and upcoming items. Resetting the demo moves the dates to today.

---

## State Management and LocalStorage

All data the user can change is held in one application state object, provided through React context (`src/context`). That includes enrolments, module progress, notifications, profile, feedback and access requests.

- **Pure reducer.** Every change goes through `appReducer` in `src/context/appState.ts`, so updates are predictable and easy to unit-test.
- **Saving.** Each change is saved straight away to `localStorage` under the key `learning-hub:state`.
- **Validation on load.** Saved data is checked field by field before use.
  - Corrupt JSON, data from an older version, invalid items, unknown course or module IDs, and duplicate enrolments are dropped or reset.
  - The user sees a short notice instead of a silent failure or a broken page.
- **Save failures.** If the browser refuses a save, for example because storage is full or blocked, an error message explains that changes will not be kept.
- **Several open tabs.** All tabs in the same browser share one saved copy.
  - A tab picks up changes saved in another tab without reloading.
  - Before each change, a tab re-reads storage so it builds on the newest save.
  - If two tabs save at practically the same moment, the later save wins in both tabs. The tab whose change was replaced shows a notice instead of losing the change silently.
- **Reset.** "Reset demo data" restores the original fictional data, and other open tabs follow the reset.

Because the data lives in one browser's storage, it is per-device and is removed when the site data is cleared.

---

## Recommendations

The dashboard recommends up to four courses that the user is not yet enrolled in. Scores come from transparent rules in `src/lib/recommendations.ts`. They are not machine learning or AI.

| Rule | Points |
| --- | --- |
| Course is part of the current learning-path milestone | +5 |
| Course is mandatory | +4 |
| Category matches one of the user's interests | +3 |
| Course is one difficulty level above the highest the user has completed in that category | +1 |
| Course rating, as a tie-breaker | +0.1 × rating |

Each card shows its main reason, for example "Matches your interest in Leadership". When no rule applies, the reason is "Highly rated in *category*". Changing interests on the Profile page updates the recommendations immediately.

---

## Responsive Design

The layout was checked in a browser at 320, 360, 390, 768, 1024, 1280 and 1440 px widths.

- On smaller screens:
  - the sidebar becomes a slide-in navigation drawer;
  - search opens from a top-bar button;
  - catalogue filters collapse behind a "Filters" button;
  - dialogs open as bottom sheets.
- On course pages, phones show the progress card and its main action above the module list.
- Menus are positioned so they stay on screen on narrow phones.
- Motion is limited to short fades and slides, and is turned off when the user prefers reduced motion.

---

## Accessibility

Accessibility was considered throughout and is covered by automated tests and in-browser keyboard checks. It has not been formally audited against a standard.

- **Structure:**
  - semantic landmarks and a "Skip to main content" link;
  - one `h1` per page;
  - focus moves to the main content on route change.
- **Keyboard support:**
  - a consistent visible focus indicator;
  - tabs with arrow-key, Home and End navigation;
  - menu buttons with arrow keys and Escape;
  - modal dialogs with focus trapping, Escape to close and focus returned to the trigger;
  - a radio-group star rating.
- **Focus is kept in place** when an action removes the control being used. For example, after enrolling, deleting a notification or clearing filters, focus moves to a sensible nearby element instead of being lost.
- **Forms** have visible labels, and errors are linked to their fields with `aria-invalid` and `aria-describedby`.
- **Status changes:** progress bars expose their values, and polite live regions announce result counts and messages.
- **Colour is never the only signal.**
- **Charts** each have a text summary and a data-table alternative.

---

## Screenshots

Screenshots of the real application, captured from a production build using the fictional demo data. Desktop views are 1440 × 900 px. The mobile view is 390 px wide.

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="public/screenshots/dashboard.png" alt="Dashboard with recommended next step, mandatory-deadline banner, learning statistics and upcoming training">
      <p><strong>Dashboard</strong>: next step, deadline banner, statistics and upcoming training.</p>
    </td>
    <td width="50%" valign="top">
      <img src="public/screenshots/course-catalogue.png" alt="Course Catalogue filtered to the Leadership and Data and Analytics categories">
      <p><strong>Course Catalogue</strong>: search, filters and enrolment status, kept in the URL.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="public/screenshots/course-details.png" alt="Course detail page with progress card, module list and related session">
      <p><strong>Course detail</strong>: progress, next module and related sessions.</p>
    </td>
    <td width="50%" valign="top">
      <img src="public/screenshots/my-learning.png" alt="My Learning page with status tabs and enrolled courses with progress bars">
      <p><strong>My Learning</strong>: enrolled courses by status, with progress and resume actions.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="public/screenshots/learning-calendar.png" alt="Training Calendar month view with a selected day and the month agenda">
      <p><strong>Training Calendar</strong>: sessions and deadlines, with the selected day and month agenda.</p>
    </td>
    <td width="50%" valign="top">
      <img src="public/screenshots/profile.png" alt="Profile page with learning statistics, skills and development goals">
      <p><strong>Profile</strong>: learning statistics, skills and development goals.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="public/screenshots/learning-path.png" alt="Learning Path with overall progress, the next recommended action and the first milestones">
      <p><strong>Learning Path</strong>: milestones that unlock in sequence, and the next recommended action.</p>
    </td>
    <td width="50%" valign="top">
      <img src="public/screenshots/access-restricted.png" alt="Access-restricted Team Reports page with an explanation and the access request form open">
      <p><strong>Access restricted</strong>: why access is limited, with a guided access request.</p>
    </td>
  </tr>
</table>

<p align="center">
  <img src="public/screenshots/mobile-dashboard.png" width="300" alt="Dashboard on a 390 px wide phone screen">
  <br>
  <strong>Mobile</strong>: the dashboard on a phone, with the navigation in a menu drawer.
</p>

---

## Getting Started

**Requirements:** Node.js 20.19+ or 22.12+ (required by Vite 8), and npm.

```bash
git clone <repository-url>
cd learning-hub
npm install
npm run dev
```

Open the local address Vite prints, which is usually http://localhost:5173.

No environment variables, API keys or external services are needed. The app starts with fictional demo data, which you can restore at any time with **Reset demo data**.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check (`tsc -b`) and create a production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Run the TypeScript check only (`tsc -b`) |
| `npm run lint` | Run ESLint (`eslint .`) |
| `npm test` | Run Vitest in watch mode |
| `npm run test:run` | Run the test suite once |
| `npm run check` | Run typecheck, lint, tests and build in sequence |

---

## Testing

At the time of writing, Vitest runs **228 tests across 13 test files**, using React Testing Library in jsdom. Some files generate several tests from one definition, for example one test per search term or seeded date, so the source contains fewer `it(` calls than tests run.

| File | Tests | Focus |
| --- | ---: | --- |
| `logic.test.ts` | 15 | Statistics, search and filtering, reducer rules, learning-path unlocking, recommendations, calendar generation |
| `storage.test.ts` | 6 | Loading, saving, corrupt or outdated data, invalid entries, write failures |
| `app.test.tsx` | 18 | Full-app flows: navigation, search, enrolment, progress, notifications, profile, access request, feedback, calendar |
| `regressions.test.tsx` | 23 | Fast catalogue search, calendar navigation and URL syncing, dialog and drawer focus, profile forms |
| `medium-fixes.test.tsx` | 30 | Contrast, rating validation, notification actions and tabs on small screens, relative dates, dialog focus |
| `low-fixes.test.tsx` | 21 | Chart clarity, badges, typography, sidebar states, heading hierarchy, deadline wording, empty states |
| `qa-fixes.test.tsx` | 36 | Menu positioning, focus recovery, multi-tab saving, page headings, ARIA relationships, menu focus styles |
| `landing.test.tsx` | 11 | Landing Page at `/`, calls to action, skip link and section links, screenshots and their phone versions, header call-to-action behaviour, the `/dashboard` route |
| `landing-interactive.test.tsx` | 14 | Landing themes (system preference, saved choice, the contrast of every token pairing in both themes and the Engineering band, every palette colour defined and used), mobile menu, card dialogs, motion and reduced motion, scroll restoration after Back |
| `demo-playback.test.tsx` | 7 | Product tour: loading, validated messages, no play or replay controls, every chapter played in order without reloading the frame, pausing off screen and in a background tab (and saying so in its status), handing over to the visitor and resuming, restarting when a finished tour returns, reduced motion, focus returned after a step opens a dialog |
| `landing-redesign.test.tsx` | 10 | Section navigation and its active state, the hero's live view and reduced motion, the journey section's glimpses, figures in Engineering, palette documentation, the features section, the My Learning and Development chapters in the preview |
| `landing-visuals.test.tsx` | 27 | Globe country lookup on real borders, the route network's size, spread, hierarchy and city placement, far-side clipping, ISO codes and flags (including the dataset's special cases), drag, tilt limits, hover, persistent selection, keyboard turning, selection and announcements, animation only while on screen; sunburst layout, pointer reach and strength, frame-rate independent easing, smooth settling, touch fallback, pausing and reduced motion; the bento grid's sizes, links and filters; the development showcase's highlights and automatic cycle |
| `preview.test.tsx` | 10 | Preview message validation, steps applied to the real application, no storage access or `scrollIntoView`, navigation without changing the browser URL, interaction reports |

```bash
npm run test:run   # run once
npm run check      # typecheck, lint, tests and build
```

---

## Project Structure

```
learning-hub/
├── public/                 Static assets (favicon, screenshots, Landing Page font and its licence, third-party notices)
├── index.html              Application entry (with the Landing Page's pre-paint theme script)
├── preview.html            Entry for the Landing Page's isolated preview (guided demonstrations)
├── vite.config.ts          Vite and Vitest configuration
├── eslint.config.js
├── tsconfig*.json
└── src/
    ├── main.tsx            Entry point
    ├── App.tsx             Providers and router
    ├── AppRoutes.tsx       Route table (Landing Page, then the application routes)
    ├── routes/             Application routes and lazy-loaded pages, shared with the preview
    ├── preview/            Isolated preview: entry, in-memory app, message protocol, demonstration steps and spotlight
    ├── index.css           Tailwind setup and design tokens
    ├── types/              Domain types (Course, Enrolment, AppState, …)
    ├── data/               Fictional demo data and initial state
    ├── lib/                Pure logic: storage, courses, learning path,
    │                       recommendations, calendar, dates, formatting
    ├── context/            App state (reducer, provider) and toast messages
    ├── hooks/              useAppState, useToast, useFocusTrap, useFocusRecovery,
    │                       useSearchParamsUpdater, useEnrolWithFeedback, useDocumentTitle, useScrollLock
    ├── components/
    │   ├── ui/             Reusable design-system components
    │   ├── landing/        Landing Page sections, content, theme, motion, dialogs and primitives
    │   ├── layout/         App layout, sidebar, top bar, navigation, error boundary
    │   ├── course/         Course cards, enrolled-course rows, category and status visuals
    │   ├── dashboard/      Statistic cards and charts
    │   └── feedback/       Feedback form
    ├── pages/              One component per route
    └── test/               Test setup, helpers and test suites
```

---

## Limitations

- **Frontend only.** There is no backend, API, database, authentication or user accounts. The single user profile is fictional.
- **Per-browser data.** Progress is stored in LocalStorage. It doesn't follow the user across devices or browsers, and it is lost when site data is cleared.
- **Same-moment edits in two tabs.** If two tabs save at practically the same moment, one change replaces the other. The affected tab is notified, but the changes are not merged.
- **Simulated content.** There is no course player. Completing a course means marking its modules complete.
- **Static activity data.** The weekly learning-time chart uses fixed demo data, not real study sessions.
- **No approval workflow.** Access requests stay "Pending review".
- **One learning path.** Paths are not configurable by role.
- **No localisation.** The interface is in English only, and dates are formatted for `en-GB`.
- **Validation on submit.** Forms check input when submitted and show an error next to each affected field. They do not validate while the user types or leaves a field.
- **Landing Page preview isolation.** The preview iframe is not sandboxed. It shares the site's origin, so its isolation from the saved demo comes from its own code (in-memory state and router, validated messages) and tests, not from the browser.
- **Scripted demonstrations.** The guided demonstrations follow fixed scripts over the real application and find what to point at by headings and selectors; a redesign of those pages would need the scripts updated (tests cover each area). When a visitor explores the preview themselves, application behaviour that focuses or scrolls to an element (for example a course's "Continue" link) can also scroll the Landing Page.
- **Testing scope.** Automated tests run in jsdom. Responsive and keyboard behaviour was checked manually in a browser, and there is no end-to-end test suite in the repository.

---

## Future Improvements

**Product and engineering**

- A real API with loading, error and optimistic-update states, replacing LocalStorage as the source of truth
- Authentication and a manager view that makes Team Reports functional
- A course player with video, quizzes and certificates
- Calendar export (ICS) and reminders
- Multiple, role-based learning paths
- Internationalisation
- End-to-end and visual-regression tests, for example with Playwright

**UX refinements guided by the design principles**

- **Earlier validation.** Check fields when the user leaves them, so errors are explained before submission.
- **Dashboard hierarchy.** Review the four equally weighted statistic cards in favour of one primary metric with up to three supporting indicators, and remove anything that doesn't help users decide what to do next.
- **Waiting states for real requests.** Once data comes from a network, explain longer waits instead of showing open-ended loading indicators, and keep already-loaded content visible while it refreshes.
- **Change visibility.** Make it easier to notice when dates or deadlines change, for example by highlighting rescheduled sessions.
