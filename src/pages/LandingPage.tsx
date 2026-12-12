import type { LucideIcon } from 'lucide-react';
import {
  ArrowRight,
  Bell,
  Check,
  Database,
  Keyboard,
  Link2,
  Lightbulb,
  MessageSquareText,
  Minus,
  MonitorSmartphone,
  RotateCcw,
  UserRound,
  Layers,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { cn } from '../lib/cn';
import { Container, CtaAnchor, CtaLink, SectionHeading, Screenshot, Wordmark } from '../components/landing/primitives';

const NAV = [
  { href: '#product', label: 'Product' },
  { href: '#engineering', label: 'How it’s built' },
  { href: '#scope', label: 'Scope' },
];

/** Verifiable project facts only: no invented usage figures. */
const FACTS = [
  { value: '17', label: 'demo courses across 7 categories' },
  { value: '5', label: 'milestones on the learning path' },
  { value: '149', label: 'automated tests' },
  { value: '7', label: 'screen widths checked, 320–1440 px' },
];

const QUESTIONS = [
  {
    question: 'What should I do next?',
    answer: 'The dashboard leads with one recommended next step, chosen from the learning path, and the reason it was chosen.',
  },
  {
    question: 'Which training is mandatory, and when is it due?',
    answer: 'Deadlines appear on the dashboard, the course page, My Learning and the calendar, not on a separate page only.',
  },
  {
    question: 'How far along am I?',
    answer: 'Progress is calculated from completed modules, from each course up to the whole learning path.',
  },
  {
    question: 'Why can’t I open this page?',
    answer: 'A restricted area explains why, reassures, and offers a way to request access instead of an error.',
  },
];

interface Journey {
  title: string;
  description: string;
  points: string[];
  /** `mobile` is a separate 390 px capture of the same screen, served to phones instead of the desktop image. */
  image: { src: string; alt: string; mobile: string };
}

const JOURNEYS: Journey[] = [
  {
    title: 'Find the right course',
    description: 'A catalogue of fictional courses that can be searched, filtered and shared.',
    points: [
      'Search by title, skill or instructor, from the page or the top bar',
      'Filter by category, difficulty and enrolment status, with five sort orders',
      'Filtered views live in the URL, so they survive a refresh and can be shared',
    ],
    image: {
      src: '/screenshots/course-catalogue.png',
      mobile: '/screenshots/course-catalogue-mobile.png',
      alt: 'Course Catalogue filtered to two categories, with search, filters and course cards',
    },
  },
  {
    title: 'Progress module by module',
    description: 'Every course page offers one clear next step, and My Learning keeps the full picture.',
    points: [
      'Modules are completed one at a time, with the next one marked “Up next”',
      'The progress card always offers a single primary action',
      'My Learning groups courses by status, with search, filters and sorting',
    ],
    image: {
      src: '/screenshots/course-details.png',
      mobile: '/screenshots/course-details-mobile.png',
      alt: 'Course page showing 40% progress, the Complete next module action and the module list',
    },
  },
  {
    title: 'Plan the path ahead',
    description: 'A five-milestone path towards a team-lead role, and a calendar of training.',
    points: [
      'Milestones unlock in sequence as each one is completed',
      'A next recommended action prefers finishing what is already started',
      'Mandatory deadlines are added to the training calendar automatically',
    ],
    image: {
      src: '/screenshots/learning-path.png',
      mobile: '/screenshots/learning-path-mobile.png',
      alt: 'Learning Path showing 30% progress, 1 of 5 milestones and the next recommended action',
    },
  },
  {
    title: 'A way forward, not a dead end',
    description: 'Restricted areas explain themselves and offer a guided access request.',
    points: [
      'Explains what the area contains and why access is limited',
      'A validated request form creates a pending request with a reference number',
      'Lists alternatives, such as asking a manager or the L&D team',
    ],
    image: {
      src: '/screenshots/access-restricted.png',
      mobile: '/screenshots/access-restricted-mobile.png',
      alt: 'Team Reports access page explaining why access is limited, with the access request form open',
    },
  },
];

const ALSO_INCLUDED: Array<{ icon: LucideIcon; title: string; text: string }> = [
  { icon: Lightbulb, title: 'Explainable recommendations', text: 'Rule-based suggestions, each showing why it was recommended.' },
  { icon: Bell, title: 'Notifications', text: 'Tabs, category filters, read states and a quick menu in the top bar.' },
  { icon: UserRound, title: 'Development profile', text: 'Skills, goals and interests. Changing interests re-ranks recommendations.' },
  { icon: MessageSquareText, title: 'Feedback', text: 'A validated rating, category and comment form on every page.' },
  { icon: MonitorSmartphone, title: 'Designed for phones', text: 'Layouts from 320 px, with a drawer, bottom-sheet dialogs and day agendas.' },
  { icon: RotateCcw, title: 'Resettable demo', text: 'Restore the original demo data at any time, in every open tab.' },
];

const ENGINEERING: Array<{ icon: LucideIcon; title: string; text: string }> = [
  {
    icon: Database,
    title: 'Validated persistence',
    text: 'State is saved to LocalStorage and validated field by field on load. Corrupt or outdated data is repaired, and the user is told.',
  },
  {
    icon: Layers,
    title: 'Several tabs, kept in sync',
    text: 'Open tabs follow each other’s saves. Conflicting saves are detected and reported rather than silently lost.',
  },
  {
    icon: Link2,
    title: 'URL state without lost updates',
    text: 'Filters and calendar views live in the URL, with a fix for rapid updates that the router would otherwise drop.',
  },
  {
    icon: Keyboard,
    title: 'Built for keyboard users',
    text: 'Focus trapping, focus recovery when a control disappears, table alternatives for charts and reduced-motion support.',
  },
];

const STACK = ['React 19', 'TypeScript (strict)', 'Vite', 'Tailwind CSS v4', 'React Router 7', 'Recharts', 'Vitest', 'Testing Library'];

const IS = [
  'An independent frontend portfolio prototype',
  'A complete employee journey, from discovery to access requests',
  'Keyboard and screen-reader support, checked in automated tests and in the browser',
  'Responsive from 320 px phones to 1440 px desktops',
];

const IS_NOT = [
  'Connected to a backend, accounts or authentication',
  'Used by real people: every person, course and record is fictional',
  'Affiliated with, or based on, any organisation’s internal system',
  'Formally audited for accessibility or tested with real users',
];

/** Height of the sticky landing header; content behind it does not count as visible. */
const HEADER_HEIGHT = 64;

/**
 * Tracks whether the hero call to action is on screen. Below `md` the header CTA is hidden while it
 * is, so the first screen shows one “Open the demo” button instead of two. Without
 * IntersectionObserver the header CTA simply stays visible.
 */
function useHeroCtaInView() {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(() => typeof IntersectionObserver !== 'undefined');
  useEffect(() => {
    // The ref sits on the hero button group; the primary “Open the demo” button is its first child.
    const el = ref.current?.firstElementChild;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      rootMargin: `-${HEADER_HEIGHT}px 0px 0px 0px`,
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, inView] as const;
}

export default function LandingPage() {
  useDocumentTitle('');
  const [heroCtaRef, heroCtaInView] = useHeroCtaInView();

  return (
    <div className="landing min-h-screen bg-sand-200 text-graphite-900">
      <a
        href="#landing-main"
        className="sr-only z-[70] rounded-lg bg-graphite-900 px-4 py-2 font-medium text-sand-50 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to main content
      </a>

      <header className="landing-dark sticky top-0 z-40 border-b border-graphite-800 bg-graphite-900">
        <Container className="flex h-16 items-center justify-between gap-4">
          <a href="#top" className="inline-flex min-h-11 items-center rounded-lg" aria-label="Learning Hub, back to top">
            <Wordmark />
          </a>
          <nav aria-label="Landing page sections" className="hidden md:block">
            <ul className="flex items-center gap-1">
              {NAV.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className="rounded-md px-3 py-2 text-sm font-medium text-graphite-300 transition-colors hover:text-sand-50">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          {/* `invisible` also removes the hidden button from the tab order and accessibility tree. md and up: always shown. */}
          <CtaLink
            to="/dashboard"
            size="md"
            data-state={heroCtaInView ? 'hidden-on-mobile' : 'shown'}
            className={cn(
              'max-md:h-11 transition-[opacity,visibility,background-color] duration-200 motion-reduce:transition-none',
              heroCtaInView && 'max-md:invisible max-md:opacity-0',
            )}
          >
            Open the demo
          </CtaLink>
        </Container>
      </header>

      <main id="landing-main" tabIndex={-1} className="focus:outline-none">
        {/* Hero */}
        <section id="top" aria-labelledby="hero-heading" className="landing-dark scroll-mt-16 bg-graphite-900">
          <Container className="pt-16 pb-12 sm:pt-24 sm:pb-16">
            <div className="max-w-3xl">
              <p className="text-sm font-semibold text-ignition-500">
                {/* Two deliberate lines on phones, one line with a separator from sm up. */}
                Employee learning &amp; development
                <span className="hidden sm:inline" aria-hidden="true">
                  {' · '}
                </span>
                <br className="sm:hidden" />
                <span className="sr-only sm:hidden">, </span>
                Portfolio prototype
              </p>
              <h1 id="hero-heading" className="mt-4 text-4xl font-semibold tracking-tight text-balance text-sand-50 sm:text-5xl lg:text-6xl lg:leading-[1.05]">
                Know what to learn next, what’s due, and how far you’ve come.
              </h1>
              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-pretty text-graphite-300">
                An employee learning portal that puts progress, deadlines and the next step in one place. Learning Hub is a
                frontend-only prototype, with fictional data that stays in your browser.
              </p>
              <div ref={heroCtaRef} className="mt-8 flex flex-col gap-3 sm:flex-row">
                <CtaLink to="/dashboard">
                  Open the demo
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </CtaLink>
                <CtaAnchor href="#engineering" variant="secondary-dark">
                  See how it’s built
                </CtaAnchor>
              </div>
              <p className="mt-5 text-sm text-graphite-400">No sign-up · Fictional demo data · Saved only in this browser</p>
            </div>

            <Screenshot
              src="/screenshots/dashboard.png"
              alt="Learning Hub dashboard: overall progress of 64%, three secondary statistics, a recommended next step and a mandatory deadline"
              width={1440}
              height={900}
              tone="dark"
              priority
              mobile={{ src: '/screenshots/mobile-dashboard.png', width: 780, height: 1688 }}
              className="mx-auto mt-14 max-w-[17.5rem] sm:mt-16 sm:max-w-none"
            />

            <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-8 border-t border-graphite-800 pt-10 lg:grid-cols-4">
              {FACTS.map((fact) => (
                // Label first in the DOM (dt before dd), value shown first visually.
                <div key={fact.label} className="flex flex-col-reverse">
                  <dt className="mt-1 text-sm text-graphite-300">{fact.label}</dt>
                  <dd className="text-3xl font-semibold tracking-tight text-sand-50 tabular-nums sm:text-4xl">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </Container>
        </section>

        {/* Problem */}
        <section aria-labelledby="problem-heading" className="scroll-mt-16 py-20 sm:py-28">
          <Container>
            <SectionHeading
              id="problem-heading"
              eyebrow="The problem"
              title="Learning tools often hide the answers people need"
              description="The information usually exists, just not where the decision is made. Learning Hub is designed around four questions an employee should be able to answer at a glance."
            />
            <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {QUESTIONS.map((q, i) => (
                <li key={q.question} className="flex flex-col rounded-xl border border-sand-300 bg-sand-50 p-6">
                  <span className="text-sm font-semibold text-ignition-700 tabular-nums" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <h3 className="mt-3 text-lg leading-snug font-semibold text-graphite-900">{q.question}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-graphite-600">{q.answer}</p>
                </li>
              ))}
            </ol>
          </Container>
        </section>

        {/* Product */}
        <section id="product" aria-labelledby="product-heading" className="scroll-mt-16 border-t border-sand-300 bg-sand-100 py-20 sm:py-28">
          <Container>
            <SectionHeading
              id="product-heading"
              eyebrow="The product"
              title="One portal for the whole learning journey"
              description="Every screen is part of a working application with real interactions, built on fictional demo data."
            />

            <div className="mt-12 space-y-14 sm:mt-16 sm:space-y-24">
              {JOURNEYS.map((journey, i) => (
                <article key={journey.title} className="grid items-center gap-8 sm:gap-10 lg:grid-cols-12 lg:gap-14">
                  <div className={i % 2 === 1 ? 'lg:order-2 lg:col-span-5' : 'lg:col-span-5'}>
                    <h3 className="text-2xl font-semibold tracking-tight text-graphite-900">{journey.title}</h3>
                    <p className="mt-3 text-base leading-relaxed text-graphite-600">{journey.description}</p>
                    <ul className="mt-6 space-y-3">
                      {journey.points.map((point) => (
                        <li key={point} className="flex gap-3 text-sm leading-relaxed text-graphite-800">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-ignition-700" aria-hidden="true" />
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Screenshot
                    src={journey.image.src}
                    alt={journey.image.alt}
                    width={1440}
                    height={900}
                    mobile={{ src: journey.image.mobile, width: 780, height: 1440 }}
                    className={cn('mx-auto w-full max-w-[20rem] sm:max-w-none', i % 2 === 1 ? 'lg:order-1 lg:col-span-7' : 'lg:col-span-7')}
                  />
                </article>
              ))}
            </div>

            <div className="mt-16 border-t border-sand-300 pt-12 sm:mt-24 sm:pt-16">
              <h3 className="text-xl font-semibold tracking-tight text-graphite-900">Also included</h3>
              <ul className="mt-8 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                {ALSO_INCLUDED.map(({ icon: Icon, title, text }) => (
                  <li key={title} className="flex gap-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-graphite-900 text-sand-100" aria-hidden="true">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="font-semibold text-graphite-900">{title}</p>
                      <p className="mt-1 text-sm leading-relaxed text-graphite-600">{text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </Container>
        </section>

        {/* Engineering */}
        <section id="engineering" aria-labelledby="engineering-heading" className="landing-dark scroll-mt-16 bg-graphite-900 py-20 sm:py-28">
          <Container>
            <SectionHeading
              id="engineering-heading"
              eyebrow="How it’s built"
              tone="dark"
              title="Without a backend, the hard problems move into the browser"
              description="Consistency, persistence and accessibility all have to be solved in the client. Each issue below was reproduced, traced to a root cause and fixed with a regression test."
            />
            <ul className="mt-12 grid gap-4 sm:grid-cols-2">
              {ENGINEERING.map(({ icon: Icon, title, text }) => (
                <li key={title} className="rounded-xl border border-graphite-700 bg-graphite-800 p-6">
                  <Icon className="h-6 w-6 text-ignition-500" aria-hidden="true" />
                  <h3 className="mt-4 text-lg font-semibold text-sand-50">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-graphite-300">{text}</p>
                </li>
              ))}
            </ul>

            <div className="mt-12 grid gap-8 border-t border-graphite-800 pt-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <h3 className="text-lg font-semibold text-sand-50">Checked before every commit</h3>
                <p className="mt-2 text-sm leading-relaxed text-graphite-300">
                  Strict type checking, linting, 149 automated tests and a production build. Layout and focus behaviour were also checked in a
                  real browser at seven screen widths.
                </p>
              </div>
              <div className="lg:col-span-7">
                <h3 className="text-lg font-semibold text-sand-50">Stack</h3>
                <ul className="mt-3 flex flex-wrap gap-2" aria-label="Technology stack">
                  {STACK.map((item) => (
                    <li key={item} className="rounded-full border border-graphite-700 px-3 py-1 text-sm text-graphite-300">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Container>
        </section>

        {/* Scope */}
        <section id="scope" aria-labelledby="scope-heading" className="scroll-mt-16 py-20 sm:py-28">
          <Container>
            <SectionHeading
              id="scope-heading"
              eyebrow="Scope"
              title="What this is, and what it isn’t"
              description="An honest view of the project, so nothing on this page is mistaken for a production platform."
            />
            <div className="mt-12 grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-sand-300 bg-sand-50 p-6 sm:p-8">
                <h3 className="text-lg font-semibold text-graphite-900">It is</h3>
                <ul className="mt-5 space-y-3">
                  {IS.map((item) => (
                    <li key={item} className="flex gap-3 text-sm leading-relaxed text-graphite-800">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-ignition-700" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-sand-300 bg-sand-100 p-6 sm:p-8">
                <h3 className="text-lg font-semibold text-graphite-900">It isn’t</h3>
                <ul className="mt-5 space-y-3">
                  {IS_NOT.map((item) => (
                    <li key={item} className="flex gap-3 text-sm leading-relaxed text-graphite-800">
                      <Minus className="mt-0.5 h-4 w-4 shrink-0 text-graphite-500" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Container>
        </section>

        {/* Closing call to action */}
        <section aria-labelledby="cta-heading" className="landing-dark bg-graphite-900">
          <Container className="flex flex-col items-start gap-8 py-20 sm:py-24 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <h2 id="cta-heading" className="text-3xl font-semibold tracking-tight text-balance text-sand-50 sm:text-4xl">
                See it working
              </h2>
              <p className="mt-4 text-base leading-relaxed text-graphite-300 sm:text-lg">
                The demo opens on the employee dashboard with fictional data. Changes stay in this browser, and you can reset them at any time.
              </p>
            </div>
            <CtaLink to="/dashboard" className="w-full sm:w-auto">
              Open the demo
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </CtaLink>
          </Container>
        </section>
      </main>

      <footer className="landing-dark border-t border-graphite-800 bg-graphite-950">
        <Container className="flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Wordmark />
            <p className="mt-3 max-w-md text-sm text-graphite-400">
              Independent portfolio prototype. All people, courses and records are fictional, and data is stored only in this browser.
            </p>
          </div>
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm max-sm:gap-y-0">
              {NAV.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className="rounded text-graphite-300 hover:text-sand-50 max-sm:inline-flex max-sm:min-h-11 max-sm:items-center">
                    {item.label}
                  </a>
                </li>
              ))}
              <li>
                <Link to="/dashboard" className="rounded font-medium text-ignition-500 hover:text-ignition-400 max-sm:inline-flex max-sm:min-h-11 max-sm:items-center">
                  Open the demo
                </Link>
              </li>
            </ul>
          </nav>
        </Container>
      </footer>
    </div>
  );
}
