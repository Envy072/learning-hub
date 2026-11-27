# Learning Hub

An employee learning and development platform built as a **frontend portfolio project**. It covers course discovery, enrolment, progress tracking, personalised learning paths, a training calendar, notifications and a profile, all in a responsive enterprise SaaS interface.

> **Disclaimer.** Learning Hub is an independent portfolio prototype. Its navigation patterns draw loosely on general enterprise learning platforms, but it is **not** affiliated with, endorsed by, or derived from any company's internal system. It uses no proprietary branding, internal APIs or real employee data. Every name, course and record is fictional, and all data lives only in the browser's LocalStorage.

---

## Features

| Area | What you can do |
| --- | --- |
| **Dashboard** | Time-of-day greeting and recommended next step; banner for mandatory deadlines due soon; live statistics (enrolled, completed, in progress, overall %); Continue Learning list; upcoming training; weekly learning-time and progress-by-category charts (each with an accessible table view); learning-path summary; rule-based recommendations |
| **My Learning** | Status tabs (All / In progress / Not started / Completed) with counts; search; category filter; 5 sort orders; resume buttons that deep-link to the next module |
| **Course Catalogue** | Search by title, skill or instructor; category, difficulty and enrolment-status filters; sorting; results count; empty state with reset. Filters live in the URL, so results survive refresh and can be shared |
| **Course detail** | Description, skills, modules with per-module completion, progress card, mandatory deadline, related sessions, enrol / unenrol / reset progress (with confirmation dialogs) |
| **Learning Path** | Five milestones that unlock in sequence (completed / current / locked), per-milestone progress, next recommended action, enrol directly from a milestone |
| **Calendar** | Monday-first month grid, date navigation and "Today", colour-plus-label legend, selected-day panel, month agenda, event details dialog. Mandatory deadlines are generated automatically |
| **Notifications** | All / Unread / Read tabs, category filter, mark read/unread, mark all read, delete, clear read. A top-bar popover shows the latest four |
| **Profile** | Demo identity, edit dialog with validation, learning statistics, skills (add / remove / set level), development goals (add / complete / delete), learning interests (these drive recommendations), completed courses, submission history |
| **Access control demo** | `/team-reports` replaces a bare "Unauthorized" screen with a plain explanation, a validated access-request form, a confirmation state (reference, access level, date), next steps and a route back to the dashboard |
| **Feedback** | Star rating (keyboard-operable radio group), category, comments with validation, simulated submit state, confirmation with reference; stored locally |
| **Demo controls** | "Reset demo data" in the user menu and footer, with a confirmation step |

## Technology stack

- **React 19** + **TypeScript** (strict) + **Vite 8**
- **Tailwind CSS v4** (CSS-first `@theme` design tokens)
- **React Router 7** (lazy-loaded routes)
- **Lucide React** icons, **Recharts** charts
- **LocalStorage** persistence with schema validation
- **Vitest** + **React Testing Library** + **user-event** (jsdom)
- **ESLint** (typescript-eslint, react-hooks, react-refresh)

There is no backend and there are no extra runtime dependencies.

## Getting started

Requires Node.js 20+.

```bash
npm install
npm run dev        # http://localhost:5173
```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check (`tsc -b`) and create a production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | TypeScript project check only |
| `npm run lint` | ESLint |
| `npm test` | Vitest in watch mode |
| `npm run test:run` | Run the test suite once |
| `npm run check` | Typecheck → lint → tests → build (run before committing) |

## Architecture

```
src/
├── types/              Domain interfaces (Course, Enrolment, TrainingEvent, AppState, …)
├── data/               Static demo data + seed state (courses, path, events, profile, activity)
├── lib/                Pure, unit-tested business logic
│   ├── storage.ts        Load / validate / save LocalStorage state
│   ├── courses.ts        Progress, status, stats, search & filtering
│   ├── learningPath.ts   Milestone unlocking + next action
│   ├── recommendations.ts Rule-based scoring with human-readable reasons
│   ├── calendar.ts       Month grid, event + deadline aggregation
│   └── date.ts, format.ts, cn.ts
├── context/            appState.ts (reducer + context), AppStateProvider, ToastProvider
├── hooks/              useAppState, useToast, useEnrolWithFeedback, useDocumentTitle
├── components/
│   ├── ui/               Design system: Button, Card, Badge, Field, Modal, Tabs, DropdownMenu,
│   │                     ProgressBar, EmptyState, Skeleton, Avatar, StarRating, PageHeader
│   ├── layout/           AppLayout, Sidebar, TopBar, navigation config, RouteErrorBoundary
│   ├── course/           CourseCard, EnrolledCourseRow, status/difficulty/category visuals
│   ├── dashboard/        StatCard, LearningCharts
│   └── feedback/         FeedbackForm
├── pages/              One lazily loaded component per route
├── test/               Test setup, helpers and suites
├── AppRoutes.tsx       Route table
└── App.tsx             Providers + BrowserRouter
```

**State and data flow.** A single `useReducer` store (`context/appState.ts`) holds everything the user can change: enrolments, module progress, notifications, profile, feedback and access requests. Course progress, status and dashboard statistics are **derived** from enrolments and never stored, so they can't drift out of sync. Action functions keep the same identity across renders, so effects can depend on them honestly.

**Persistence.** Every state change is saved to `localStorage["learning-hub:state"]`. On load, `sanitiseState` validates each field: corrupt JSON, unknown versions, invalid items, unknown course or module IDs and duplicate enrolments are dropped or reset. When that happens a toast tells the user, rather than failing silently. If a save fails (quota exceeded or storage blocked), an error toast says so.

**Relative dates.** Events, deadlines and notification times are generated relative to the moment the demo was seeded (`state.seededAt`). The calendar therefore always shows a realistic mix of past and upcoming items, and dates stay stable across visits. Scheduled sessions never land on a weekend. Resetting the demo re-anchors everything to today.

**Routing.** Routes are code-split with `React.lazy` and wrapped in a skeleton `Suspense` fallback plus an error boundary. A failing page shows a recovery screen; the shell and navigation keep working.

## Personalisation (rule-based, not AI)

Recommendations come from transparent scoring rules in `lib/recommendations.ts`:

| Rule | Points |
| --- | --- |
| Course belongs to the user's current learning-path milestone | +5 |
| Mandatory course not yet enrolled | +4 |
| Category matches one of the user's selected interests | +3 |
| Next difficulty level after a completed course in the same category | +1 |
| Course rating (tie-breaker) | +0.1 × rating |

Each card shows the top reason ("Why: matches your interest in Leadership"). Changing interests on the Profile page re-ranks the dashboard immediately.

## UX decisions

- **Explain, then offer a way forward.** The access-restricted page doesn't stop at "Unauthorized" or ask for an opaque identifier. It says *why* access is limited, reassures the user that their own learning is unaffected, offers a guided request with a confirmation and reference number, and lists alternatives (ask your manager, contact L&D).
- **Deadlines surface where decisions are made.** Mandatory courses due within 14 days get a dashboard banner. Due dates also appear in Continue Learning, My Learning and the course page, and as calendar entries.
- **One obvious next step.** The dashboard hero, the learning-path panel and each course page lead with a single primary action (Continue / Start / Complete next module). "Continue" deep-links straight to the next unfinished module.
- **State is never ambiguous.** Status badges always pair colour with a text label. Locked milestones explain how to unlock them, and every list has an empty state with an action.
- **Shareable, refresh-safe views.** Catalogue filters and the calendar's selected date or event are stored in the URL.
- **Mobile is designed, not shrunk.** On phones the sidebar becomes a drawer, filters collapse behind a button, the calendar shows event dots with a day agenda, dialogs become bottom sheets, and the course page moves the progress action above the module list.
- **Restrained visuals.** Navy navigation, white and slate surfaces, and one amber accent for the primary call to action. There are no decorative gradients, and motion is limited to short fades and slides (disabled under `prefers-reduced-motion`).

## Accessibility

- Semantic landmarks, a skip link, a single `h1` per page, and focus moved to `<main>` on route change
- A consistent `:focus-visible` ring (amber on the dark sidebar)
- WAI-ARIA patterns: tabs with roving tabindex and arrow keys; menu button (arrows, Home/End, Escape); modal dialog (focus trap, Escape, focus restore, scroll lock); radio-group star rating
- Labelled form fields with `aria-invalid` / `aria-describedby` error messages
- `role="progressbar"` with values; live regions for result counts and toasts
- Each chart has a text description and a "Show table" alternative
- Colour is never the only signal (badges, icons and text labels)

## Testing

```bash
npm run test:run
```

There are 39 tests across 3 suites:

- **`logic.test.ts`**: dashboard statistics, search and filtering, reducer (duplicate-enrolment guard, course completion, notifications), learning-path unlocking and next action, recommendations, calendar grid and deadlines
- **`storage.test.ts`**: fresh seed, round-trip, corrupt JSON, invalid and duplicate entries, version mismatch, storage write failure
- **`app.test.tsx`**: full-app integration with RTL. Covers navigation to every section, 404 and unknown course, catalogue search, global search, filters and empty state, enrolment updating dashboard stats and My Learning, module progress, notification management with persistence, profile editing with validation, the access-request flow, feedback submission, and calendar event details and month navigation

## Known limitations

- There is no backend or authentication. Data is per-browser and cleared with site data.
- Course "content" is simulated by marking modules complete; there is no video or player.
- Weekly activity chart data is static demo data, not derived from real study sessions.
- Access requests stay "Pending review" forever, because no approval workflow is simulated.
- Only one learning path exists; it is not role-configurable.
- Dates are formatted for `en-GB`; there is no i18n framework.
- The Dashboard chunk includes Recharts (~130 kB gzipped); other routes don't load it.

## Possible future improvements

- A real API (e.g. REST or GraphQL) with optimistic updates and request/error states
- Authentication and a manager view that makes Team Reports functional
- A course player with video, quizzes and certificates
- Calendar export (ICS) and reminders
- Multiple, role-based learning paths and skills-gap analysis
- A dark theme, i18n, and Playwright end-to-end and visual-regression tests
