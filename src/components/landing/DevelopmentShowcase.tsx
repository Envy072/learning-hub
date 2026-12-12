import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  Map as MapIcon,
  Scale,
  Sparkles,
  Target,
  User,
} from 'lucide-react';
import { cn } from '../../lib/cn';
import { CATEGORIES } from '../../data/courses';
import { LEARNING_PATH } from '../../data/learningPath';
import { createSeedState } from '../../data/seed';
import { computeStats } from '../../lib/courses';
import { formatDuration } from '../../lib/format';
import { getPathProgress } from '../../lib/learningPath';
import { getRecommendations } from '../../lib/recommendations';
import { prefersReducedMotion, useInView, usePageVisible } from './motion';
import { Container, SplitHeading } from './primitives';

/**
 * The development profile, explained. A faithful replica of the application's profile page (its
 * statistics, skills, goals and interests, from the demo data) sits in a colourful frame, with glass
 * cards explaining each part. Pointing at or focusing a card highlights its part of the interface; while
 * nobody is pointing, the highlight moves from part to part on its own (on screen only, never with
 * reduced motion). Below `xl` the cards sit under the interface instead of over it.
 */

type Region = 'progress' | 'skills' | 'goals' | 'interests';

const CARDS: Array<{ region: Region; title: string; text: string; place: string }> = [
  {
    region: 'progress',
    title: 'Learning progress',
    text: 'Completed courses, time spent and path progress, all recalculated from completed modules.',
    place: 'xl:top-[16%] xl:left-4',
  },
  {
    region: 'skills',
    title: 'Skill levels',
    text: 'Rated from 1 to 5 by the employee, and editable at any time.',
    place: 'xl:top-[54%] xl:left-4',
  },
  {
    region: 'goals',
    title: 'Development goals',
    text: 'Ticking one off is celebrated, and kept with the rest of the demo.',
    place: 'xl:top-[28%] xl:right-4',
  },
  {
    region: 'interests',
    title: 'Interests shape recommendations',
    text: 'Each dashboard recommendation shows the rule behind it.',
    place: 'xl:top-[62%] xl:right-4',
  },
];

const CYCLE_MS = 3400;

const FEATURES = [
  { icon: Scale, title: 'Rule-based, not a black box.', text: 'Recommendations come from a handful of visible rules, each listed beside the course.' },
  { icon: User, title: 'Owned by the employee.', text: 'Skills, goals and interests are edited on the profile, and the dashboard follows.' },
  { icon: Clock, title: 'Kept in this browser.', text: 'Every change is saved locally and validated on load; nothing is sent anywhere.' },
];

function useRegionCycle(active: boolean) {
  const [region, setRegion] = useState<Region>('progress');
  const [pinned, setPinned] = useState(false);
  useEffect(() => {
    if (!active || pinned) return;
    const timer = window.setTimeout(() => {
      setRegion((r) => CARDS[(CARDS.findIndex((c) => c.region === r) + 1) % CARDS.length].region);
    }, CYCLE_MS);
    return () => window.clearTimeout(timer);
  }, [active, pinned, region]);
  return { region, setRegion, pinned, setPinned };
}

/** The highlight drawn around a part of the interface while its card is active. */
function zone(on: boolean) {
  return cn(
    'relative rounded-xl transition-[box-shadow,background-color] duration-300 motion-reduce:transition-none',
    on ? 'bg-violet-50/70 shadow-[0_0_0_2px_var(--stripe-action),0_0_0_6px_rgb(43_23_242/0.12)]' : 'shadow-[0_0_0_0_transparent]',
  );
}

function ProfileReplica({ region }: { region: Region }) {
  const [seed] = useState(() => createSeedState(new Date()));
  const stats = computeStats(seed.enrolments);
  const pathProgress = getPathProgress(LEARNING_PATH, seed.enrolments);
  const recommendation = getRecommendations(seed.profile, seed.enrolments, LEARNING_PATH, 1)[0];
  const { profile } = seed;
  return (
    <div className="flex min-h-[27rem] text-left text-slate-900" aria-hidden="true">
      <nav className="hidden w-44 shrink-0 flex-col gap-0.5 bg-navy-900 p-3 text-xs text-white/75 sm:flex">
        <p className="mb-3 flex items-center gap-2 px-2 py-1 text-sm font-semibold text-white">
          <GraduationCap className="h-4 w-4" /> Learning Hub
        </p>
        {[
          [LayoutDashboard, 'Dashboard'],
          [BookOpen, 'My Learning'],
          [ListChecks, 'Course Catalogue'],
          [MapIcon, 'Learning Path'],
          [CalendarDays, 'Calendar'],
          [User, 'My Profile'],
        ].map(([Icon, label]) => {
          const I = Icon as typeof User;
          return (
            <span key={label as string} className={cn('flex items-center gap-2 rounded-md px-2 py-1.5', label === 'My Profile' && 'bg-white/15 text-white')}>
              <I className="h-3.5 w-3.5" />
              {label as string}
            </span>
          );
        })}
      </nav>
      <div className="min-w-0 flex-1 space-y-3 bg-slate-50 p-4 sm:p-5">
        <div>
          <p className="text-base font-semibold">My Profile</p>
          <p className="text-xs text-slate-500">{profile.jobTitle} · {profile.department}</p>
        </div>
        <div className={cn(zone(region === 'progress'), 'grid grid-cols-2 gap-2 p-1 md:grid-cols-4')}>
          {[
            [CheckCircle2, 'Courses completed', String(stats.completed)],
            [BookOpen, 'In progress', String(stats.inProgress)],
            [Clock, 'Learning time', formatDuration(stats.minutesCompleted)],
            [Target, 'Path progress', `${pathProgress}%`],
          ].map(([Icon, label, value]) => {
            const I = Icon as typeof User;
            return (
              <div key={label as string} className="rounded-lg border border-slate-200 bg-white p-2.5">
                <p className="flex items-center gap-1.5 text-[0.6875rem] text-slate-500">
                  <I className="h-3 w-3" />
                  {label as string}
                </p>
                <p className="mt-1 text-lg font-semibold tabular-nums">{value as string}</p>
              </div>
            );
          })}
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <div className={cn(zone(region === 'skills'), 'border border-slate-200 bg-white p-3')}>
            <p className="text-xs font-semibold">Skills</p>
            <ul className="mt-2 space-y-2">
              {profile.skills.slice(0, 4).map((s) => (
                <li key={s.name} className="text-[0.6875rem]">
                  <div className="flex justify-between gap-2">
                    <span className="truncate">{s.name}</span>
                    <span className="text-slate-500 tabular-nums">{s.level}/5</span>
                  </div>
                  <div className="mt-1 flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span key={n} className={cn('h-1 flex-1 rounded-full', n <= s.level ? 'bg-navy-700' : 'bg-slate-200')} />
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div className={cn(zone(region === 'goals'), 'border border-slate-200 bg-white p-3')}>
            <p className="text-xs font-semibold">Development goals</p>
            <ul className="mt-2 space-y-2">
              {profile.goals.map((g) => (
                <li key={g.id} className="flex items-start gap-2 text-[0.6875rem]">
                  <span
                    className={cn(
                      'mt-px flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border',
                      g.done ? 'border-transparent bg-emerald-600 text-white' : 'border-slate-300',
                    )}
                  >
                    {g.done && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                  </span>
                  <span className={cn(g.done && 'text-slate-500 line-through')}>{g.text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className={cn(zone(region === 'interests'), 'border border-slate-200 bg-white p-3')}>
          <p className="text-xs font-semibold">Learning interests</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <span
                key={c}
                className={cn(
                  'rounded-full border px-2 py-0.5 text-[0.6875rem]',
                  profile.interests.includes(c) ? 'border-transparent bg-navy-800 text-white' : 'border-slate-200 text-slate-600',
                )}
              >
                {c}
              </span>
            ))}
          </div>
          {recommendation && (
            <p className="mt-2.5 flex items-center gap-1.5 text-[0.6875rem] text-amber-900">
              <Sparkles className="h-3 w-3 shrink-0" />
              <span className="truncate">
                On the dashboard: {recommendation.course.title}, “{recommendation.reasons[0]}”
              </span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function DevelopmentShowcase() {
  const [setStage, inView] = useInView<HTMLDivElement>({ threshold: 0.3 });
  const pageVisible = usePageVisible();
  const [reduced] = useState(prefersReducedMotion);
  const { region, setRegion, setPinned } = useRegionCycle(inView && pageVisible && !reduced);
  const cardsRef = useRef<HTMLUListElement>(null);

  const pin = (r: Region) => {
    setRegion(r);
    setPinned(true);
  };
  // Leaving the cards (pointer and focus) hands the highlight back to the idle cycle.
  const release = () => {
    if (!cardsRef.current?.contains(document.activeElement)) setPinned(false);
  };

  return (
    <section id="development" aria-labelledby="development-heading" className="relative scroll-mt-16 bg-lp-bg-alt py-20 sm:py-28">
      <Container>
        <SplitHeading
          id="development-heading"
          eyebrow="Development profile"
          title="Development, made visible."
          continuation="Every recommendation shows its reason."
          description="The profile, the learning path and the dashboard read the same progress. Point at a card, or tab to it, to see where that part lives in the interface."
        />

        <div ref={setStage} data-active={inView && !reduced ? 'true' : 'false'} className="relative mt-12 sm:mt-14">
          {/* The colourful environment, with the interface set into it. */}
          <div className="lp-showcase-env relative overflow-hidden rounded-3xl px-3 pt-8 sm:px-10 sm:pt-12 lg:px-16 lg:pt-14 xl:px-[21%] xl:pt-16">
            <div className="relative mx-auto overflow-hidden rounded-t-xl border border-b-0 border-white/70 bg-white shadow-[0_40px_80px_-30px_rgb(7_9_46/0.5)]">
              <div className="flex h-8 items-center gap-1.5 border-b border-slate-200 bg-white px-3" aria-hidden="true">
                <span className="h-2 w-2 rounded-full bg-slate-300" />
                <span className="h-2 w-2 rounded-full bg-slate-300" />
                <span className="h-2 w-2 rounded-full bg-slate-300" />
                <span className="ml-3 truncate rounded bg-slate-100 px-2 py-0.5 text-[0.6875rem] text-slate-500">learning-hub/profile</span>
              </div>
              <ProfileReplica region={region} />
            </div>
          </div>

          {/* Glass cards: floating beside the frame from xl, a grid below it on smaller screens. */}
          <ul
            ref={cardsRef}
            aria-label="Parts of the development profile"
            className="mt-4 grid gap-3 sm:grid-cols-2 xl:pointer-events-none xl:absolute xl:inset-0 xl:mt-0 xl:block"
            onPointerLeave={release}
            onBlur={(e) => {
              if (!cardsRef.current?.contains(e.relatedTarget as Node)) setPinned(false);
            }}
          >
            {CARDS.map((card, i) => (
              <li
                key={card.region}
                data-reveal=""
                style={{ '--reveal-index': i, '--float-delay': `${i * -1.7}s` } as CSSProperties}
                className={cn('xl:pointer-events-auto xl:absolute xl:w-60', card.place)}
              >
                <button
                  type="button"
                  aria-pressed={region === card.region}
                  onPointerEnter={() => pin(card.region)}
                  onFocus={() => pin(card.region)}
                  onClick={() => pin(card.region)}
                  className="lp-float-card group/float block w-full rounded-2xl p-4 text-left"
                >
                  <span className="flex items-center gap-2 text-sm font-semibold text-lp-fg">
                    <span className="lp-float-dot h-2 w-2 shrink-0 rounded-full" aria-hidden="true" />
                    {card.title}
                  </span>
                  <span className="mt-1 block text-sm leading-snug text-lp-fg-muted">{card.text}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <ul className="mt-12 grid gap-8 sm:grid-cols-3 sm:gap-6 lg:mt-14">
          {FEATURES.map(({ icon: Icon, title, text }, i) => (
            <li key={title} data-reveal="" data-reveal-style="fade" style={{ '--reveal-index': i } as CSSProperties}>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-lp-border-strong text-lp-accent" aria-hidden="true">
                <Icon className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <p className="mt-4 text-base leading-relaxed text-lp-fg-muted">
                <span className="font-semibold text-lp-fg">{title}</span> {text}
              </p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
