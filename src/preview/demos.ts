/**
 * The Landing Page's product tour: one continuous walkthrough of the real application, chapter by
 * chapter (in `PREVIEW_VIEW_IDS` order). Pure data, shared by the Landing Page (captions and progress)
 * and the preview (which applies each step to the real application).
 *
 * Every step describes a complete target state (a route, any progress it needs, and what to point at),
 * so steps can be applied in any order: Previous, Next, Replay and choosing a step all give the same
 * result as reaching that step by playing.
 */
import type { PreviewView } from './protocol';

/** An element in the application, found by an exact heading text or a CSS selector. */
export type DemoTarget =
  | { heading: string; tag?: 'h1' | 'h2' | 'h3'; container?: string }
  | { selector: string; container?: string }
  | { textStartsWith: string; tag: string };

/** Where a step happens. Calendar locations depend on the demo data's dates, so they are resolved in the preview. */
export type DemoLocation =
  | { path: string }
  | { calendar: 'current-month' | 'next-month' }
  | { calendarEvent: string; open: boolean };

export interface DemoStep {
  title: string;
  caption: string;
  at: DemoLocation;
  /** Course progress this step needs: exactly the first `completed` modules done (real reducer actions). */
  course?: { id: string; completed: number };
  /** A real link or button to press after arriving, as a visitor would (the first match, optionally by its text). */
  press?: { within?: DemoTarget; selector: string; text?: string };
  spotlight?: DemoTarget;
  /** How long the step stays on screen while playing, in milliseconds. */
  duration?: number;
}

export interface Demo {
  label: string;
  /** Short name in the tour's chapter list. */
  chapter: string;
  title: string;
  summary: string;
  /** `wide` gives the application the full width (grids, calendars); `split` puts the steps beside it. */
  layout: 'wide' | 'split';
  steps: DemoStep[];
}

const CARD = '.rounded-card';

export const DEMOS: Record<PreviewView, Demo> = {
  dashboard: {
    label: 'Dashboard',
    chapter: 'Dashboard',
    title: 'Know where you stand',
    summary: 'The dashboard leads with overall progress and one recommended next step, then the courses already under way.',
    layout: 'split',
    steps: [
      {
        title: 'Overall progress',
        caption: 'Average completion across every enrolled course, calculated from completed modules.',
        at: { path: '/dashboard' },
        spotlight: { selector: 'section[aria-labelledby="statistics-heading"] > div' },
      },
      {
        title: 'Enrolled, in progress, completed',
        caption: 'Three secondary figures, each with a short explanation underneath.',
        at: { path: '/dashboard' },
        spotlight: { selector: 'section[aria-labelledby="statistics-heading"] dl' },
      },
      {
        title: 'Recommended next step',
        caption: 'The next course in the current learning-path milestone, with the reason it was chosen.',
        at: { path: '/dashboard' },
        spotlight: { selector: 'section[aria-labelledby="next-step-heading"]' },
      },
      {
        title: 'Courses in progress',
        caption: 'Continue Learning shows each course’s progress and opens its next unfinished module.',
        at: { path: '/dashboard' },
        spotlight: { heading: 'Continue learning', container: CARD },
      },
      {
        title: 'Into the course',
        caption: 'Following a course from the dashboard opens its details page.',
        at: { path: '/dashboard' },
        press: { within: { heading: 'Continue learning', container: CARD }, selector: 'a[href^="/courses/"]' },
        spotlight: { selector: 'main h1' },
        duration: 4200,
      },
    ],
  },
  'my-learning': {
    label: 'My Learning',
    chapter: 'My Learning',
    title: 'Keep every course moving',
    summary: 'My Learning lists every enrolled course with its progress, status and due date, and opens the next module in one step.',
    layout: 'split',
    steps: [
      {
        title: 'Every enrolled course',
        caption: 'All courses in one list, grouped by status, with a count on each tab.',
        at: { path: '/my-learning' },
        press: { within: { selector: 'main [role="tablist"]' }, selector: 'button', text: 'All courses' },
        spotlight: { selector: 'main [role="tablist"]' },
      },
      {
        title: 'Courses in progress',
        caption: 'The “In progress” tab narrows the list to what has been started but not finished.',
        at: { path: '/my-learning' },
        press: { within: { selector: 'main [role="tablist"]' }, selector: 'button', text: 'In progress' },
        spotlight: { selector: '#my-learning-panel' },
      },
      {
        title: 'What to continue',
        caption: 'Each row shows progress, time left and any deadline, with Continue opening the next unfinished module.',
        at: { path: '/my-learning' },
        press: { within: { selector: 'main [role="tablist"]' }, selector: 'button', text: 'In progress' },
        spotlight: { selector: '#my-learning-panel li' },
        duration: 4400,
      },
    ],
  },
  catalogue: {
    label: 'Course Catalogue',
    chapter: 'Catalogue',
    title: 'Find the right course',
    summary: 'Search, filters and sorting live in the URL, so a filtered view survives a refresh and can be shared.',
    layout: 'wide',
    steps: [
      {
        title: 'The catalogue',
        caption: '17 fictional courses across 7 categories and 3 difficulty levels.',
        at: { path: '/catalogue' },
        spotlight: { textStartsWith: 'Showing', tag: 'p' },
      },
      {
        title: 'Search',
        caption: 'Search matches titles, skills and instructors.',
        at: { path: '/catalogue?q=data' },
        spotlight: { selector: 'main input[type="search"]' },
      },
      {
        title: 'Filter by category',
        caption: 'Filters combine with the search, and the count updates straight away.',
        at: { path: '/catalogue?q=data&category=Data+%26+Analytics' },
        spotlight: { textStartsWith: 'Showing', tag: 'p' },
      },
      {
        title: 'Narrow by level',
        caption: 'Adding a difficulty level leaves one intermediate course.',
        at: { path: '/catalogue?q=data&category=Data+%26+Analytics&level=Intermediate' },
        spotlight: { selector: 'main a[href="/courses/sql-basics"]', container: CARD },
      },
      {
        title: 'Open the course',
        caption: 'The course page shows what it covers, how long it takes and its modules.',
        at: { path: '/catalogue?q=data&category=Data+%26+Analytics&level=Intermediate' },
        press: { within: { selector: 'main' }, selector: 'a[href="/courses/sql-basics"]' },
        spotlight: { selector: 'main h1' },
        duration: 4200,
      },
      {
        title: 'Back to the results',
        caption: 'Returning keeps the search and filters, because they are part of the URL.',
        at: { path: '/catalogue?q=data&category=Data+%26+Analytics&level=Intermediate' },
        spotlight: { textStartsWith: 'Showing', tag: 'p' },
      },
    ],
  },
  course: {
    label: 'Course details',
    chapter: 'Course',
    title: 'Progress module by module',
    summary: 'Every course page offers one clear next step. Progress is recalculated from completed modules every time.',
    layout: 'split',
    steps: [
      {
        title: 'Overview',
        caption: 'Spreadsheet Analysis Fundamentals: an enrolled course, two of five modules done.',
        at: { path: '/courses/excel-analysis' },
        course: { id: 'excel-analysis', completed: 2 },
        spotlight: { selector: 'main h1' },
      },
      {
        title: 'Course information',
        caption: 'Duration, level, rating and the skills the course builds.',
        at: { path: '/courses/excel-analysis' },
        course: { id: 'excel-analysis', completed: 2 },
        spotlight: { heading: 'Skills you’ll build', container: CARD },
      },
      {
        title: 'Your progress',
        caption: 'The progress card always offers a single primary action.',
        at: { path: '/courses/excel-analysis' },
        course: { id: 'excel-analysis', completed: 2 },
        spotlight: { selector: 'section[aria-label="Your progress"]' },
      },
      {
        title: 'Modules',
        caption: 'Modules are completed one at a time, and the next one is marked “Up next”.',
        at: { path: '/courses/excel-analysis' },
        course: { id: 'excel-analysis', completed: 2 },
        spotlight: { selector: 'section[aria-labelledby="modules-heading"]' },
      },
      {
        title: 'Complete a module',
        caption: 'Pressing “Complete next module” moves the course from 40% to 60%, here and on the dashboard.',
        at: { path: '/courses/excel-analysis' },
        course: { id: 'excel-analysis', completed: 2 },
        press: { within: { selector: 'section[aria-label="Your progress"]' }, selector: 'button', text: 'Complete next module' },
        spotlight: { selector: 'section[aria-label="Your progress"]' },
        duration: 4200,
      },
    ],
  },
  'learning-path': {
    label: 'Learning Path',
    chapter: 'Learning Path',
    title: 'Plan the path ahead',
    summary: 'A five-milestone path towards a team-lead role. Milestones unlock in sequence as each one is completed.',
    layout: 'split',
    steps: [
      {
        title: 'Path progress',
        caption: 'Progress across the whole path, and how many milestones are achieved.',
        at: { path: '/learning-path' },
        spotlight: { heading: 'Operations Team Lead Pathway', tag: 'h2', container: CARD },
      },
      {
        title: 'A completed milestone',
        caption: 'Foundations & Compliance is done: every course in it is complete.',
        at: { path: '/learning-path' },
        spotlight: { heading: 'Foundations & Compliance', tag: 'h3', container: 'li' },
      },
      {
        title: 'The current milestone',
        caption: 'Communicate with Clarity is in progress, with each course’s status shown.',
        at: { path: '/learning-path' },
        spotlight: { heading: 'Communicate with Clarity', tag: 'h3', container: 'li' },
      },
      {
        title: 'Upcoming milestones',
        caption: 'Later milestones stay locked until the one before is complete.',
        at: { path: '/learning-path' },
        spotlight: { heading: 'Data-Informed Decisions', tag: 'h3', container: 'li' },
      },
      {
        title: 'Next action',
        caption: 'The next recommended action prefers finishing a course that is already started.',
        at: { path: '/learning-path' },
        spotlight: { heading: 'Next recommended action', tag: 'h2', container: CARD },
      },
    ],
  },
  calendar: {
    label: 'Calendar',
    chapter: 'Calendar',
    title: 'See what’s coming up',
    summary: 'Live sessions, workshops, webinars and mandatory deadlines, with the date and month kept in the URL.',
    layout: 'wide',
    steps: [
      {
        title: 'This month',
        caption: 'Every session and deadline for the month, with a legend for each type.',
        at: { calendar: 'current-month' },
        spotlight: { selector: 'h2[aria-live="polite"]', container: CARD },
      },
      {
        title: 'Next month',
        caption: 'The arrows move between months; the month is part of the URL.',
        at: { calendar: 'next-month' },
        spotlight: { selector: 'h2[aria-live="polite"]', container: CARD },
      },
      {
        title: 'Choose a day',
        caption: 'Selecting a day lists its sessions beside the calendar.',
        at: { calendarEvent: 'evt-presenting-lab', open: false },
        spotlight: { selector: '#selected-day-heading', container: CARD },
      },
      {
        title: 'Session details',
        caption: 'A session opens its details: time, format, location and the related course.',
        at: { calendarEvent: 'evt-presenting-lab', open: true },
        spotlight: { selector: '[role="dialog"]' },
        duration: 4500,
      },
    ],
  },
  development: {
    label: 'Development',
    chapter: 'Development',
    title: 'See how far you’ve come',
    summary: 'The development profile brings together what has been completed, the skills being built and the goals still ahead.',
    layout: 'split',
    steps: [
      {
        title: 'Learning at a glance',
        caption: 'Courses completed and in progress, total learning time and progress along the path.',
        at: { path: '/profile' },
        spotlight: { selector: 'section[aria-label="Learning statistics"]' },
      },
      {
        title: 'Skills',
        caption: 'Self-assessed skills, each rated from 1 to 5, show where development is focused.',
        at: { path: '/profile' },
        spotlight: { selector: 'section[aria-labelledby="skills-heading"]' },
      },
      {
        title: 'Development goals',
        caption: 'Goals are ticked off as they are achieved, so the next steps stay visible.',
        at: { path: '/profile' },
        spotlight: { selector: 'section[aria-labelledby="goals-heading"]' },
      },
      {
        title: 'What’s been achieved',
        caption: 'Completed courses are kept on the profile as a record of progress.',
        at: { path: '/profile' },
        spotlight: { selector: 'section[aria-labelledby="completed-heading"]' },
      },
      {
        title: 'One connected system',
        caption: 'Back on the dashboard, overall progress includes the module completed earlier in the tour: every view reads the same data.',
        at: { path: '/dashboard' },
        course: { id: 'excel-analysis', completed: 3 },
        spotlight: { selector: 'section[aria-labelledby="statistics-heading"] > div' },
        duration: 5200,
      },
    ],
  },
};

export const DEFAULT_STEP_DURATION = 3800;
