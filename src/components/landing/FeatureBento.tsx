import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, Lock, Sparkles } from 'lucide-react';
import { cn } from '../../lib/cn';
import { COURSES } from '../../data/courses';
import { LEARNING_PATH } from '../../data/learningPath';
import { createSeedState } from '../../data/seed';
import { getWeeklyActivity } from '../../data/activity';
import { computeStats, filterCourses, getEnrolledCourses } from '../../lib/courses';
import { getMilestoneProgress, getPathProgress } from '../../lib/learningPath';
import { getRecommendations } from '../../lib/recommendations';
import { getCalendarEvents, getMonthGrid, WEEKDAY_LABELS } from '../../lib/calendar';
import { formatDate, toISODate } from '../../lib/date';
import { useInView } from './motion';

/**
 * An asymmetrical grid of the portal's six areas: one large card, a tall one beside it, three smaller ones
 * and a wide one. Each glimpse is drawn from the seeded demo data with the application's own functions,
 * and the smaller interactive parts (tabs, category filters, calendar days) really filter that data.
 * The corner of every card opens that area of the demo.
 */

type Tone = 'warm' | 'violet' | 'grid' | 'amber' | 'plain' | 'hatch';

interface BentoCardProps {
  title: string;
  description: string;
  to: string;
  tone: Tone;
  className?: string;
  /** Text beside the visual (wide card) rather than above it. */
  layout?: 'stacked' | 'side';
  index: number;
  children: ReactNode;
}

function BentoCard({ title, description, to, tone, className, layout = 'stacked', index, children }: BentoCardProps) {
  return (
    <li
      data-reveal=""
      data-reveal-style={index === 0 ? 'scale' : undefined}
      style={{ '--reveal-index': index % 3 } as CSSProperties}
      className={cn('group lp-bento relative flex overflow-hidden rounded-3xl border border-lp-border bg-lp-surface', layout === 'side' ? 'flex-col lg:flex-row' : 'flex-col', className)}
    >
      <div className={cn('relative z-10 p-6 pr-16 sm:p-7 sm:pr-16', layout === 'side' && 'lg:w-[38%] lg:shrink-0 lg:self-center lg:p-10')}>
        <h3 className="font-display text-xl font-semibold tracking-tight text-balance text-lp-fg sm:text-2xl">{title}</h3>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-lp-fg-muted sm:text-base">{description}</p>
      </div>
      <Link
        to={to}
        aria-label={`Open ${title} in the demo`}
        className="lp-corner absolute top-5 right-5 z-20 flex h-9 w-9 items-center justify-center rounded-lg border border-lp-border-strong bg-lp-surface text-lp-fg-muted sm:top-6 sm:right-6"
      >
        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
      </Link>
      <div className={cn('lp-bento-floor relative flex flex-1 items-end justify-center px-5 pt-2 pb-0 sm:px-7', `lp-bento-${tone}`, layout === 'side' && 'lg:items-center lg:py-8 lg:pr-8')}>
        <div className="lp-bento-panel relative w-full">{children}</div>
      </div>
    </li>
  );
}

/** The application's own surfaces: the glimpses show the app itself, which keeps its design in both themes. */
const panel = 'rounded-t-2xl border border-b-0 border-slate-200 bg-white p-4 text-left text-slate-900 shadow-[0_24px_48px_-24px_rgb(7_9_46/0.35)] sm:p-5';
const panelFull = 'rounded-2xl border border-slate-200 bg-white p-4 text-left text-slate-900 shadow-[0_24px_48px_-24px_rgb(7_9_46/0.35)] sm:p-5';

function useDemo() {
  const [seed] = useState(() => createSeedState(new Date()));
  return seed;
}

function DashboardGlimpse({ shown }: { shown: boolean }) {
  const seed = useDemo();
  const stats = computeStats(seed.enrolments);
  const courses = getEnrolledCourses(seed.enrolments)
    .filter((c) => c.status === 'in-progress')
    .slice(0, 3);
  const recommendation = getRecommendations(seed.profile, seed.enrolments, LEARNING_PATH, 1)[0];
  const ring = 2 * Math.PI * 26;
  return (
    <div className={cn(panel, 'grid gap-4 sm:grid-cols-[11rem_minmax(0,1fr)]')} aria-hidden="true">
      <div className="flex items-center gap-4 sm:flex-col sm:items-start">
        <svg viewBox="0 0 60 60" className="h-16 w-16 shrink-0 -rotate-90 sm:h-20 sm:w-20">
          <circle cx="30" cy="30" r="26" fill="none" strokeWidth="6" className="stroke-slate-200" />
          <circle
            cx="30"
            cy="30"
            r="26"
            fill="none"
            strokeWidth="6"
            strokeLinecap="round"
            className="lp-ring stroke-navy-700"
            strokeDasharray={ring}
            strokeDashoffset={ring * (1 - (shown ? stats.overallProgress : 0) / 100)}
          />
        </svg>
        <div>
          <p className="text-2xl font-semibold tracking-tight tabular-nums">{stats.overallProgress}%</p>
          <p className="text-xs text-slate-500">overall progress</p>
          <p className="mt-2 text-xs text-slate-600 tabular-nums">
            {stats.inProgress} in progress · {stats.completed} completed
          </p>
        </div>
      </div>
      <div className="min-w-0 space-y-3">
        <p className="text-xs font-semibold text-slate-600">Continue learning</p>
        {courses.map((c, i) => (
          <div key={c.course.id}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate font-medium">{c.course.title}</span>
              <span className="shrink-0 text-xs font-semibold text-slate-700 tabular-nums">{c.progress}%</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200">
              <div
                className="lp-bar h-full rounded-full bg-navy-700"
                style={{ width: shown ? `${c.progress}%` : '0%', transitionDelay: `${i * 120}ms` }}
              />
            </div>
          </div>
        ))}
        {recommendation && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
              <Sparkles className="h-3.5 w-3.5" />
              Recommended for you
            </p>
            <p className="mt-1 truncate text-sm font-medium">{recommendation.course.title}</p>
            <p className="truncate text-xs text-slate-600">{recommendation.reasons[0]}</p>
          </div>
        )}
      </div>
    </div>
  );
}

const LEARNING_TABS = [
  { id: 'all', label: 'All' },
  { id: 'in-progress', label: 'In progress' },
  { id: 'completed', label: 'Completed' },
] as const;

function MyLearningGlimpse() {
  const seed = useDemo();
  const enrolled = useMemo(() => getEnrolledCourses(seed.enrolments), [seed]);
  const [tab, setTab] = useState<(typeof LEARNING_TABS)[number]['id']>('in-progress');
  const list = tab === 'all' ? enrolled : enrolled.filter((c) => c.status === tab);
  return (
    <div className={panel}>
      <div className="flex gap-1 rounded-lg bg-slate-100 p-1" role="group" aria-label="Filter the demo courses">
        {LEARNING_TABS.map((t) => {
          const count = t.id === 'all' ? enrolled.length : enrolled.filter((c) => c.status === t.id).length;
          return (
            <button
              key={t.id}
              type="button"
              aria-pressed={tab === t.id}
              onClick={() => setTab(t.id)}
              className="flex min-h-9 flex-1 items-center justify-center gap-1 rounded-md px-1.5 text-xs font-medium whitespace-nowrap text-slate-600 transition-colors hover:text-slate-900 aria-pressed:bg-white aria-pressed:text-slate-900 aria-pressed:shadow-sm"
            >
              {t.label}
              <span className="text-slate-500 tabular-nums">{count}</span>
            </button>
          );
        })}
      </div>
      <ul className="mt-3 space-y-2" aria-live="polite">
        {list.slice(0, 4).map((c) => (
          <li key={c.course.id} className="lp-caption flex items-center gap-3 rounded-lg border border-slate-100 px-3 py-2">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{c.course.title}</span>
              <span className="mt-1 block h-1 overflow-hidden rounded-full bg-slate-200">
                <span className={cn('block h-full rounded-full', c.status === 'completed' ? 'bg-emerald-600' : 'bg-navy-700')} style={{ width: `${c.progress}%` }} />
              </span>
            </span>
            <span className="shrink-0 text-xs font-semibold text-slate-700 tabular-nums">{c.progress}%</span>
          </li>
        ))}
      </ul>
      {list.length > 4 && <p className="mt-2 text-xs text-slate-500">and {list.length - 4} more</p>}
    </div>
  );
}

const CATALOGUE_CHIPS = ['Data & Analytics', 'Leadership', 'Compliance', 'Wellbeing'];

function CatalogueGlimpse() {
  const [category, setCategory] = useState<string | null>('Data & Analytics');
  const results = filterCourses(COURSES, { query: '', categories: category ? [category] : [], difficulties: [] });
  return (
    <div className={panel}>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter the demo catalogue by category">
        {CATALOGUE_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            aria-pressed={category === chip}
            onClick={() => setCategory((c) => (c === chip ? null : chip))}
            className="min-h-8 rounded-full border border-slate-300 px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-500 aria-pressed:border-transparent aria-pressed:bg-navy-800 aria-pressed:text-white"
          >
            {chip}
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs text-slate-600 tabular-nums" aria-live="polite">
        Showing <span className="font-semibold text-slate-900">{results.length}</span> of {COURSES.length} demo courses
      </p>
      <ul className="mt-2 space-y-1.5" aria-hidden="true">
        {results.slice(0, 2).map((course) => (
          <li key={course.id} className="lp-caption flex items-center justify-between gap-3 rounded-lg border border-slate-100 px-3 py-2 text-sm">
            <span className="min-w-0 truncate">{course.title}</span>
            <span className="shrink-0 text-xs text-slate-500">{course.difficulty}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PathGlimpse() {
  const seed = useDemo();
  const milestones = getMilestoneProgress(LEARNING_PATH, seed.enrolments);
  const progress = getPathProgress(LEARNING_PATH, seed.enrolments);
  return (
    <div className={panel} aria-hidden="true">
      <div className="flex items-baseline justify-between">
        <p className="text-xs font-semibold text-slate-600">{LEARNING_PATH.targetRole}</p>
        <p className="text-xs font-semibold tabular-nums">{progress}%</p>
      </div>
      <ol className="relative mt-3 space-y-2">
        <span className="absolute top-2 bottom-2 left-[0.5625rem] w-px bg-slate-200" />
        {milestones.map((m) => (
          <li key={m.milestone.id} className="relative flex items-center gap-2.5 text-xs">
            <span
              className={cn(
                'flex h-[1.125rem] w-[1.125rem] shrink-0 items-center justify-center rounded-full border-2',
                m.state === 'completed' && 'border-transparent bg-navy-700 text-white',
                m.state === 'current' && 'border-navy-700 bg-white',
                m.state === 'locked' && 'border-slate-300 bg-white text-slate-400',
              )}
            >
              {m.state === 'completed' ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : m.state === 'locked' ? <Lock className="h-2 w-2" /> : null}
            </span>
            <span className={cn('min-w-0 flex-1 truncate', m.state === 'locked' ? 'text-slate-500' : 'text-slate-900')}>{m.milestone.title}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function CalendarGlimpse() {
  const seed = useDemo();
  const today = useMemo(() => new Date(), []);
  const events = useMemo(() => getCalendarEvents(seed.seededAt, seed.enrolments), [seed]);
  const byDate = useMemo(() => {
    const map = new Map<string, typeof events>();
    for (const e of events) map.set(e.date, [...(map.get(e.date) ?? []), e]);
    return map;
  }, [events]);
  const grid = getMonthGrid(today);
  const firstEvent = [...byDate.keys()].sort().find((d) => d >= toISODate(today) && grid.some((g) => g.iso === d));
  const [selected, setSelected] = useState<string | undefined>(firstEvent);
  const chosen = selected ? byDate.get(selected) : undefined;
  return (
    <div className={panel}>
      <p className="text-xs font-semibold text-slate-600">{formatDate(today, { month: 'long', year: 'numeric' })}</p>
      <div className="mt-2 grid grid-cols-7 gap-0.5 text-center text-[0.625rem] text-slate-500" aria-hidden="true">
        {WEEKDAY_LABELS.map((d) => (
          <span key={d}>{d.slice(0, 2)}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-0.5" role="group" aria-label="Days with demo sessions this month">
        {grid.map((day) => {
          const has = day.inMonth && byDate.has(day.iso);
          const label = has ? `${formatDate(day.iso, { day: 'numeric', month: 'long' })}: ${byDate.get(day.iso)!.length} session(s)` : undefined;
          return has ? (
            <button
              key={day.iso}
              type="button"
              aria-pressed={selected === day.iso}
              aria-label={label}
              onClick={() => setSelected(day.iso)}
              className="relative flex h-7 items-center justify-center rounded-md text-[0.6875rem] font-semibold text-slate-900 transition-colors hover:bg-violet-50 aria-pressed:bg-navy-800 aria-pressed:text-white"
            >
              {day.date.getDate()}
              <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-[var(--stripe-ribbon-coral)]" aria-hidden="true" />
            </button>
          ) : (
            <span key={day.iso} className={cn('flex h-7 items-center justify-center text-[0.6875rem]', day.inMonth ? 'text-slate-600' : 'text-slate-300')} aria-hidden="true">
              {day.date.getDate()}
            </span>
          );
        })}
      </div>
      <p className="mt-3 min-h-10 truncate rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700" aria-live="polite">
        {chosen ? (
          <>
            <span className="font-semibold text-slate-900">{chosen[0].title}</span>
            {chosen[0].startTime ? ` · ${chosen[0].startTime}` : ''}
          </>
        ) : (
          'No sessions left this month'
        )}
      </p>
    </div>
  );
}

function ProgressGlimpse({ shown }: { shown: boolean }) {
  const seed = useDemo();
  const activity = getWeeklyActivity(seed.seededAt);
  const max = Math.max(...activity.map((w) => w.minutes));
  const skills = seed.profile.skills.slice(0, 3);
  return (
    <div className={cn(panelFull, 'grid gap-5 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]')}>
      <figure>
        <figcaption className="text-xs font-semibold text-slate-600">Weekly learning, minutes (demo data)</figcaption>
        <div className="mt-3 flex h-32 items-end gap-1.5 sm:gap-2" aria-hidden="true">
          {activity.map((w, i) => (
            <div key={w.week} className="group/bar relative flex h-full flex-1 items-end">
              <div
                className={cn('lp-grow w-full rounded-t-md', i === activity.length - 1 ? 'bg-[var(--stripe-ribbon-violet)]' : 'bg-violet-200 group-hover/bar:bg-violet-300')}
                style={{ height: shown ? `${(w.minutes / max) * 100}%` : '6%', transitionDelay: `${i * 50}ms` }}
              />
              <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 rounded bg-slate-900 px-1.5 py-0.5 text-[0.625rem] whitespace-nowrap text-white opacity-0 transition-opacity group-hover/bar:opacity-100">
                {w.minutes} min
              </span>
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex justify-between text-[0.625rem] text-slate-500" aria-hidden="true">
          <span>{activity[0].week}</span>
          <span>{activity[activity.length - 1].week}</span>
        </div>
        <p className="sr-only">
          {activity.map((w) => `Week of ${w.week}: ${w.minutes} minutes`).join('. ')}
        </p>
      </figure>
      <div>
        <p className="text-xs font-semibold text-slate-600">Skills from the development profile</p>
        <ul className="mt-3 space-y-3">
          {skills.map((s) => (
            <li key={s.name} className="text-sm">
              <div className="flex justify-between gap-2">
                <span className="truncate">{s.name}</span>
                <span className="shrink-0 text-xs text-slate-500 tabular-nums">Level {s.level} of 5</span>
              </div>
              <div className="mt-1.5 flex gap-1" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((n) => (
                  <span key={n} className={cn('h-1.5 flex-1 rounded-full', n <= s.level ? 'bg-navy-700' : 'bg-slate-200')} />
                ))}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function FeatureBento() {
  const [setRef, inView] = useInView<HTMLUListElement>({ threshold: 0.15, once: true });
  return (
    <ul ref={setRef} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5" aria-label="The portal’s six areas">
      <BentoCard
        index={0}
        tone="warm"
        className="sm:col-span-2 lg:min-h-[30rem]"
        title="A dashboard that answers “what next?”"
        description="Overall progress, the courses under way and a recommendation with its reason, calculated from completed modules."
        to="/dashboard"
      >
        <DashboardGlimpse shown={inView} />
      </BentoCard>
      <BentoCard
        index={1}
        tone="violet"
        className="lg:min-h-[30rem]"
        title="My Learning, sorted by status"
        description="Every enrolled course with its progress. Try the tabs."
        to="/my-learning"
      >
        <MyLearningGlimpse />
      </BentoCard>
      <BentoCard
        index={2}
        tone="grid"
        title="A catalogue you can narrow fast"
        description="Search and filters that live in the URL. Pick a category."
        to="/catalogue"
      >
        <CatalogueGlimpse />
      </BentoCard>
      <BentoCard
        index={3}
        tone="amber"
        title="A path towards the next role"
        description="Milestones unlock in order, each with the courses that complete it."
        to="/learning-path"
      >
        <PathGlimpse />
      </BentoCard>
      <BentoCard
        index={4}
        tone="plain"
        title="Sessions and deadlines by month"
        description="Workshops, live sessions and mandatory due dates. Choose a marked day."
        to="/calendar"
      >
        <CalendarGlimpse />
      </BentoCard>
      <BentoCard
        index={5}
        tone="hatch"
        layout="side"
        className="sm:col-span-2 lg:col-span-3"
        title="Progress you can see building"
        description="Weekly learning time and skill levels from the development profile, alongside goals you can tick off."
        to="/profile"
      >
        <ProgressGlimpse shown={inView} />
      </BentoCard>
    </ul>
  );
}
