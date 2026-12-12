import type { LucideIcon } from "lucide-react";
import {
  Bell,
  Database,
  Keyboard,
  Layers,
  Lightbulb,
  Link2,
  MessageSquareText,
  MonitorSmartphone,
  RotateCcw,
  UserRound,
} from "lucide-react";

/** Static Landing Page content. Every figure here must be verifiable against the project. */

/** Number of automated tests in the Vitest suite. Update it when the suite changes. */
export const AUTOMATED_TESTS = 228;

/** In-page section links, shared by the header and the footer. Each points to a different section. */
export const NAV = [
  { href: "#top", label: "Overview" },
  { href: "#journey", label: "Journey" },
  { href: "#product", label: "Product tour" },
  { href: "#features", label: "Features" },
  { href: "#engineering", label: "Engineering" },
  { href: "#about", label: "About" },
];

/** Extra detail behind an interactive card, shown in a dialog. */
export interface CardDetail {
  body: string;
  points: string[];
  /** A real screenshot of the feature, with an optional phone-sized capture. */
  image?: {
    src: string;
    alt: string;
    width: number;
    height: number;
    mobile?: { src: string; width: number; height: number };
  };
  /** Where to see it in the demo. */
  link?: { to: string; label: string };
  /** How it was verified. */
  evidence?: string;
}

/**
 * Verifiable project figures only, each shown where it explains something: no invented usage figures.
 * The demo-data figures belong to the journey stages they describe; the quality figures to Engineering.
 */
export const ENGINEERING_STATS = [
  { value: String(AUTOMATED_TESTS), label: "automated tests, run before every commit" },
  { value: "8", label: "screen widths checked, 320–1440\u00a0px, in both themes" },
  { value: "23", label: "reproduced focus-loss cases, each with a keyboard test" },
  { value: "12/12", label: "two-tab browser scenarios passed" },
];

export const QUESTIONS: Array<{
  id: string;
  question: string;
  answer: string;
  detail: CardDetail;
}> = [
  {
    id: "next-step",
    question: "What should I do next?",
    answer:
      "The dashboard leads with one recommended next step, chosen from the learning path, and the reason it was chosen.",
    detail: {
      body: "The dashboard opens with a recommended next step: the next course in the current learning-path milestone, why it was chosen, and one action to take.",
      points: [
        "The next action prefers finishing a course already started, then starting one already enrolled in, then enrolling in a new one",
        "Continue Learning lists courses in progress, and “Continue” opens the next unfinished module",
        "Up to four recommendations, each showing the rule that ranked it, such as “Matches your interest in Leadership”",
      ],
      image: {
        src: "/screenshots/dashboard.png",
        alt: "Dashboard with overall progress, three secondary statistics and the recommended next step",
        width: 1440,
        height: 900,
        mobile: {
          src: "/screenshots/mobile-dashboard.png",
          width: 780,
          height: 1688,
        },
      },
      link: { to: "/dashboard", label: "Open the dashboard" },
    },
  },
  {
    id: "deadlines",
    question: "Which training is mandatory, and when is it due?",
    answer:
      "Deadlines appear on the dashboard, the course page, My Learning and the calendar, not on a separate page only.",
    detail: {
      body: "A mandatory course due within 14 days appears as a compact deadline strip on the dashboard, showing how soon it is due, the date and how much is complete.",
      points: [
        "The same deadline appears in Continue Learning, My Learning and on the course page",
        "Mandatory deadlines are added to the training calendar automatically",
        "Every status pairs colour with text or an icon, so it never depends on colour alone",
      ],
      image: {
        src: "/screenshots/learning-calendar.png",
        alt: "Training Calendar month view with a selected day and the month agenda",
        width: 1440,
        height: 900,
      },
      link: { to: "/calendar", label: "Open the calendar" },
    },
  },
  {
    id: "progress",
    question: "How far along am I?",
    answer:
      "Progress is calculated from completed modules, from each course up to the whole learning path.",
    detail: {
      body: "Progress is calculated from completed modules every time it is shown, never stored, so the course page, the dashboard and the learning path always agree.",
      points: [
        "Each course shows the share of its modules completed",
        "Overall progress on the dashboard is the average across enrolled courses",
        "The learning path shows progress per milestone, and milestones unlock in sequence",
      ],
      image: {
        src: "/screenshots/learning-path.png",
        alt: "Learning Path showing 30% progress, 1 of 5 milestones and the next recommended action",
        width: 1440,
        height: 900,
        mobile: {
          src: "/screenshots/learning-path-mobile.png",
          width: 780,
          height: 1440,
        },
      },
      link: { to: "/learning-path", label: "Open the learning path" },
    },
  },
  {
    id: "access",
    question: "Why can’t I open this page?",
    answer:
      "A restricted area explains why, reassures, and offers a way to request access instead of an error.",
    detail: {
      body: "Team Reports is visible in the navigation but locked for the demo user. Instead of an error, the page explains the restriction and offers a way forward.",
      points: [
        "Explains what the area contains and why access is limited",
        "Reassures the user that their own learning is unaffected",
        "A validated request form creates a pending request with a reference number, also listed on the profile",
        "No real access-control system is contacted",
      ],
      image: {
        src: "/screenshots/access-restricted.png",
        alt: "Team Reports access page explaining why access is limited, with the access request form open",
        width: 1440,
        height: 900,
        mobile: {
          src: "/screenshots/access-restricted-mobile.png",
          width: 780,
          height: 1440,
        },
      },
      link: { to: "/team-reports", label: "Open Team Reports" },
    },
  },
];

export interface Journey {
  title: string;
  description: string;
  points: string[];
}

/** The three stages of the learning journey, each with the demo-data figure that belongs to it. */
export const JOURNEYS: Array<Journey & { id: "find" | "progress" | "plan"; fact: { value: string; label: string } }> = [
  {
    id: "find",
    title: "Find the right course",
    description: "Search and filter a catalogue of fictional courses; the view lives in the URL, so it can be shared.",
    points: [
      "Search by title, skill or instructor",
      "Filter by category, level and enrolment status",
      "Filtered views survive a refresh",
    ],
    fact: { value: "17", label: "demo courses across 7 categories" },
  },
  {
    id: "progress",
    title: "Progress module by module",
    description: "Every course offers one clear next step, and progress is recalculated from completed modules every time.",
    points: [
      "The next module is marked “Up next”",
      "Completing it updates the course, My Learning and the dashboard",
      "Deadlines follow the course everywhere it appears",
    ],
    fact: { value: "40→60%", label: "one module completed in the demo course" },
  },
  {
    id: "plan",
    title: "Plan the path ahead",
    description: "A path towards a team-lead role. Milestones unlock in sequence, and the next action is always named.",
    points: [
      "Completed, current and locked milestones",
      "The next action prefers finishing what’s started",
      "Mandatory deadlines appear on the calendar",
    ],
    fact: { value: "5", label: "milestones on the demo learning path" },
  },
];

/** Not covered by the demonstrations, so shown with a screenshot. `mobile` is a separate 390 px capture. */
export const ACCESS_JOURNEY: Journey & {
  image: { src: string; alt: string; mobile: string };
} = {
  title: "A way forward, not a dead end",
  description:
    "Restricted areas explain themselves and offer a guided access request.",
  points: [
    "Explains what the area contains and why access is limited",
    "A validated request form creates a pending request with a reference number",
    "Lists alternatives, such as asking a manager or the L&D team",
  ],
  image: {
    src: "/screenshots/access-restricted.png",
    mobile: "/screenshots/access-restricted-mobile.png",
    alt: "Team Reports access page explaining why access is limited, with the access request form open",
  },
};

export interface IconItem {
  icon: LucideIcon;
  title: string;
  text: string;
}

export const ALSO_INCLUDED: IconItem[] = [
  {
    icon: Lightbulb,
    title: "Explainable recommendations",
    text: "Rule-based suggestions, each showing why it was recommended.",
  },
  {
    icon: Bell,
    title: "Notifications",
    text: "Tabs, category filters, read states and a quick menu in the top bar.",
  },
  {
    icon: UserRound,
    title: "Development profile",
    text: "Skills, goals and interests. Changing interests re-ranks recommendations.",
  },
  {
    icon: MessageSquareText,
    title: "Feedback",
    text: "A validated rating, category and comment form on every page.",
  },
  {
    icon: MonitorSmartphone,
    title: "Designed for phones",
    text: "Layouts from 320 px, with a drawer, bottom-sheet dialogs and day agendas.",
  },
  {
    icon: RotateCcw,
    title: "Resettable demo",
    text: "Restore the original demo data at any time, in every open tab.",
  },
];

export const ENGINEERING: Array<IconItem & { id: string; detail: CardDetail }> =
  [
    {
      id: "persistence",
      icon: Database,
      title: "Validated persistence",
      text: "State is saved to LocalStorage and validated field by field on load. Corrupt or outdated data is repaired, and the user is told.",
      detail: {
        body: "Without a server, the browser’s storage is the only record of the user’s work, so it is treated as untrusted input.",
        points: [
          "Every change is saved to LocalStorage straight away",
          "On load, corrupt or outdated data is replaced, and invalid items, unknown courses or modules and duplicate enrolments are dropped",
          "If anything was repaired, a short notice says so instead of failing silently",
          "If the browser refuses a save, an error explains that changes will not be kept",
        ],
        evidence:
          "Covered by the storage tests: loading, saving, corrupt or outdated data, invalid entries and write failures.",
      },
    },
    {
      id: "tabs",
      icon: Layers,
      title: "Several tabs, kept in sync",
      text: "Open tabs follow each other’s saves. Conflicting saves are detected and reported rather than silently lost.",
      detail: {
        body: "Every open tab shares one saved copy. Without care, a tab with an outdated copy would overwrite newer changes made in another tab.",
        points: [
          "Before each change, a tab re-reads storage and builds on the newest save",
          "Tabs follow each other’s saves live, and catch up when they become visible again",
          "Each save records the saves it builds on, so a replaced change is detected and the user is told",
          "Limitation: edits made in two tabs at practically the same moment are not merged; the later save wins",
        ],
        evidence:
          "Seven unit tests simulate another tab, and two-page browser checks passed 12 of 12 scenarios.",
      },
    },
    {
      id: "url-state",
      icon: Link2,
      title: "URL state without lost updates",
      text: "Filters and calendar views live in the URL, with a fix for rapid updates that the router would otherwise drop.",
      detail: {
        body: "Catalogue filters and the calendar’s date, month and event live in the URL, so views survive a refresh and can be shared.",
        points: [
          "The router applies search-parameter changes as transitions, so two quick updates could start from the same outdated value and one would be lost",
          "A small hook keeps the last intended URL and applies every update on top of it",
          "It re-syncs when the URL changes for any other reason, such as back and forward navigation",
          "Updates replace the history entry, so filtering does not flood the back button",
        ],
        evidence:
          "Regression tests type search terms rapidly and step through months repeatedly.",
      },
    },
    {
      id: "keyboard",
      icon: Keyboard,
      title: "Built for keyboard users",
      text: "Focus trapping, focus recovery when a control disappears, table alternatives for charts and reduced-motion support.",
      detail: {
        body: "Many accessibility bugs only appear when the interface is used from the keyboard, so every focus behaviour is tested that way.",
        points: [
          "Dialogs and the mobile drawer keep focus inside, close on Escape and return focus to their trigger",
          "When an action removes the control in use, such as enrolling or deleting a notification, focus moves to a sensible nearby element",
          "Tabs support arrow keys, Home and End; menus support arrow keys and Escape",
          "Charts have a text summary and a table alternative, and reduced-motion preferences are respected",
        ],
        evidence:
          "Each of the 23 reproduced focus-loss cases has a keyboard test.",
      },
    },
  ];

export const STACK = [
  "React 19",
  "TypeScript (strict)",
  "Vite",
  "Tailwind CSS v4",
  "React Router 7",
  "Recharts",
  "Vitest",
  "Testing Library",
];

export const IS = [
  "An independent frontend portfolio prototype",
  "A complete employee journey, from discovery to access requests",
  "Keyboard and screen-reader support, checked in automated tests and in the browser",
  "Responsive from 320 px phones to 1440 px desktops",
];

export const IS_NOT = [
  "Connected to a backend, accounts or authentication",
  "Used by real people: every person, course and record is fictional",
  "Affiliated with, or based on, any organisation’s internal system",
  "Formally audited for accessibility or tested with real users",
];

/** Real questions about the prototype and its limits. */
export const FAQ = [
  {
    question: "Is Learning Hub a real product?",
    answer:
      "No. It is an independent, frontend-only portfolio prototype. Every person, course and record is fictional, and it is not affiliated with or based on any organisation’s internal system.",
  },
  {
    question: "Where is my data stored?",
    answer:
      "Only in this browser’s LocalStorage. Nothing is sent to a server. Clearing site data removes it, and “Reset demo data” in the demo restores the original state at any time.",
  },
  {
    question: "Does the live preview change the demo?",
    answer:
      "No. The preview keeps its changes in memory only. It never reads or writes the demo’s saved data, and its changes are discarded when you reset it or leave the page.",
  },
  {
    question: "Can I sign in or create an account?",
    answer:
      "No. There is no backend and no authentication. The demo shows a single fictional employee profile.",
  },
  {
    question: "How was it tested?",
    answer: `${AUTOMATED_TESTS} automated tests, type checking, linting and a production build run before every commit. Layout and keyboard behaviour were also checked in a real browser at several screen widths. It has not been formally audited for accessibility or tested with real users.`,
  },
  {
    question: "How was it built?",
    answer:
      "With React, TypeScript, Vite and Tailwind CSS. Most of the code and tests were written with an AI coding assistant (Claude Code), under the author’s product direction and review.",
  },
];
