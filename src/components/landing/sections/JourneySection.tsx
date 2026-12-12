import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { Check, Lock, Search } from 'lucide-react';
import { cn } from '../../../lib/cn';
import { COURSES, getCourse } from '../../../data/courses';
import { LEARNING_PATH } from '../../../data/learningPath';
import { createSeedState } from '../../../data/seed';
import { filterCourses } from '../../../lib/courses';
import { getMilestoneProgress, getNextAction } from '../../../lib/learningPath';
import { JOURNEYS } from '../content';
import { prefersReducedMotion, useInView } from '../motion';
import { Container, SplitHeading } from '../primitives';

type StageId = (typeof JOURNEYS)[number]['id'];

/** Each stage keeps its own colour from the ribbon: orange to find, pink to progress, indigo to plan (lilac on dark). */
const STAGE_COLOUR: Record<StageId, string> = {
  find: 'var(--stripe-ribbon-orange)',
  progress: 'var(--stripe-ribbon-pink)',
  plan: 'var(--lp-stage-plan)',
};

/**
 * Plays a short sequence once `active` becomes true: each entry of `delays` is how long to wait before
 * the next phase. With reduced motion it shows the last phase straight away. (Remounting replays it.)
 */
function usePhases(active: boolean, delays: number[]) {
  const last = delays.length;
  const [reduced] = useState(prefersReducedMotion);
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (!active || reduced || phase >= last) return;
    const timer = window.setTimeout(() => setPhase((p) => p + 1), delays[phase]);
    return () => window.clearTimeout(timer);
  }, [active, reduced, phase, last, delays]);
  return reduced ? last : phase;
}

const FIND_DELAYS = [700, 160, 160, 160, 600, 900];
const PROGRESS_DELAYS = [900, 1100];
const PLAN_DELAYS = [400, 260, 260, 260, 260, 700];

function FindVignette({ active }: { active: boolean }) {
  const phase = usePhases(active, FIND_DELAYS);
  const query = 'data'.slice(0, Math.max(0, Math.min(phase, 5) - 1));
  const category = phase >= 5 ? 'Data & Analytics' : null;
  const level = phase >= 6 ? 'Intermediate' : null;
  const results = filterCourses(COURSES, { query, categories: category ? [category] : [], difficulties: level ? [level] : [] });
  return (
    <div className="space-y-3">
      <div className="flex h-10 items-center gap-2 rounded-lg border border-lp-border bg-lp-surface px-3 text-sm">
        <Search className="h-4 w-4 text-lp-fg-subtle" />
        <span className={cn('text-lp-fg', !query && 'text-lp-fg-subtle')}>{query || 'Search courses'}</span>
        {phase >= 1 && phase < 5 && <span className="lp-caret -ml-1.5 h-4 w-px bg-lp-fg" />}
      </div>
      <div className="flex flex-wrap gap-1.5 text-xs">
        {['Data & Analytics', 'Intermediate'].map((chip, i) => {
          const on = i === 0 ? Boolean(category) : Boolean(level);
          return (
            <span
              key={chip}
              className={cn(
                'rounded-full border px-2.5 py-1 font-medium transition-colors duration-300',
                on ? 'border-transparent bg-lp-accent text-lp-bg' : 'border-lp-border-strong text-lp-fg-muted',
              )}
            >
              {chip}
            </span>
          );
        })}
      </div>
      <p className="text-xs text-lp-fg-muted tabular-nums">
        Showing <span className="font-semibold text-lp-fg">{results.length}</span> of {COURSES.length} courses
      </p>
      <ul className="space-y-1.5">
        {results.slice(0, 3).map((course) => (
          <li
            key={course.id}
            className={cn(
              'flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm transition-[border-color,background-color] duration-300',
              results.length === 1 ? 'border-lp-accent bg-lp-surface' : 'border-lp-border bg-lp-surface/60',
            )}
          >
            <span className="truncate text-lp-fg">{course.title}</span>
            <span className="shrink-0 text-xs text-lp-fg-subtle">{course.difficulty}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ProgressVignette({ active }: { active: boolean }) {
  const phase = usePhases(active, PROGRESS_DELAYS);
  const course = getCourse('excel-analysis');
  if (!course) return null;
  const completed = phase >= 2 ? 3 : 2;
  const progress = Math.round((completed / course.modules.length) * 100);
  return (
    <div>
      <p className="truncate text-sm font-semibold text-lp-fg">{course.title}</p>
      <div className="mt-2 flex items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-lp-border">
          <div className="lp-bar h-full rounded-full bg-[var(--stripe-ribbon-pink)]" style={{ width: `${progress}%` }} />
        </div>
        <span className="text-xs font-semibold text-lp-fg tabular-nums">{progress}%</span>
      </div>
      <ol className="mt-3 space-y-1.5">
        {course.modules.map((module, i) => {
          const done = i < completed;
          const upNext = i === completed;
          const pressing = phase === 1 && i === 2;
          return (
            <li
              key={module.id}
              data-flash={pressing}
              className={cn(
                'lp-flash flex items-center gap-2.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors duration-300',
                upNext ? 'border-lp-border-strong bg-lp-surface' : 'border-transparent',
              )}
            >
              <span
                className={cn(
                  'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-300',
                  done ? 'border-transparent bg-[var(--stripe-ribbon-pink)] text-[var(--stripe-deep)]' : 'border-lp-border-strong',
                )}
              >
                {done && <Check className="h-3 w-3" strokeWidth={3} />}
              </span>
              <span className={cn('min-w-0 flex-1 truncate', done ? 'text-lp-fg-muted' : 'text-lp-fg')}>{module.title}</span>
              {upNext && <span className="shrink-0 font-semibold text-lp-accent">Up next</span>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function PlanVignette({ active }: { active: boolean }) {
  const phase = usePhases(active, PLAN_DELAYS);
  const [seed] = useState(() => createSeedState(new Date()));
  const milestones = useMemo(() => getMilestoneProgress(LEARNING_PATH, seed.enrolments), [seed]);
  const next = useMemo(() => getNextAction(LEARNING_PATH, seed.enrolments), [seed]);
  return (
    <div>
      <ol className="relative space-y-1.5">
        <span className="absolute top-3 bottom-3 left-[0.6875rem] w-px bg-lp-border-strong" aria-hidden="true" />
        {milestones.map((m, i) => {
          const shown = phase > i;
          return (
            <li
              key={m.milestone.id}
              className={cn('relative flex items-center gap-3 py-1 text-xs transition-[opacity,transform] duration-500', shown ? 'opacity-100' : 'translate-x-1 opacity-30')}
            >
              <span
                className={cn(
                  'relative flex h-[1.375rem] w-[1.375rem] shrink-0 items-center justify-center rounded-full border-2',
                  m.state === 'completed' && 'border-transparent bg-[var(--stripe-ribbon-indigo)] text-white',
                  m.state === 'current' && 'border-[var(--lp-stage-plan)] bg-lp-surface',
                  m.state === 'locked' && 'border-lp-border-strong bg-lp-surface text-lp-fg-subtle',
                )}
              >
                {m.state === 'completed' ? <Check className="h-3 w-3" strokeWidth={3} /> : m.state === 'locked' ? <Lock className="h-2.5 w-2.5" /> : null}
                {m.state === 'current' && <span className="lp-pulse h-2 w-2 rounded-full bg-[var(--lp-stage-plan)]" />}
              </span>
              <span className={cn('min-w-0 flex-1 truncate', m.state === 'locked' ? 'text-lp-fg-subtle' : 'text-lp-fg')}>{m.milestone.title}</span>
              <span className="shrink-0 text-lp-fg-subtle tabular-nums">
                {m.state === 'completed' ? 'Done' : m.state === 'current' ? `${m.progress}%` : 'Locked'}
              </span>
            </li>
          );
        })}
      </ol>
      {next && (
        <p
          className={cn(
            'mt-3 rounded-lg border border-lp-border bg-lp-surface px-3 py-2 text-xs text-lp-fg-muted transition-[opacity,transform] duration-500',
            phase >= PLAN_DELAYS.length ? 'opacity-100' : 'translate-y-1 opacity-0',
          )}
        >
          <span className="font-semibold text-lp-fg">Next: </span>
          {next.action === 'continue' ? 'continue' : next.action === 'start' ? 'start' : 'enrol in'} {next.course.title}
        </p>
      )}
    </div>
  );
}

const VIGNETTES: Record<StageId, (props: { active: boolean }) => ReactNode> = {
  find: FindVignette,
  progress: ProgressVignette,
  plan: PlanVignette,
};

function Stage({ index, onActive }: { index: number; onActive: (index: number) => void }) {
  const journey = JOURNEYS[index];
  const [setRef, inView] = useInView<HTMLLIElement>({ threshold: 0.45, once: true });
  // Pointing at a stage plays its glimpse again (at most every few seconds, so it never stutters).
  const [round, setRound] = useState({ key: 0, at: 0 });
  const replay = () =>
    setRound((r) => {
      const now = Date.now();
      return now - r.at < 4000 ? r : { key: r.key + 1, at: now };
    });
  useEffect(() => {
    if (inView) onActive(index);
  }, [inView, index, onActive]);
  const Vignette = VIGNETTES[journey.id];

  return (
    <li
      ref={setRef}
      data-reveal=""
      data-reveal-style="scale"
      style={{ '--reveal-index': index, '--stage': STAGE_COLOUR[journey.id] } as CSSProperties}
      className="group/stage relative flex flex-col"
      onPointerEnter={() => inView && replay()}
    >
      {/* The number sits on the thread; on wide screens the title goes below it, clear of the line. */}
      <div className="flex items-center gap-3 lg:flex-col lg:items-start lg:gap-4">
        <span
          className={cn(
            'relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 bg-lp-surface text-sm font-semibold text-lp-fg tabular-nums transition-[border-color,transform] duration-500',
            inView ? 'border-[var(--stage)]' : 'border-lp-border-strong',
            'group-hover/stage:scale-110 motion-reduce:group-hover/stage:scale-100',
          )}
          aria-hidden="true"
        >
          {String(index + 1).padStart(2, '0')}
        </span>
        <h3 className="font-display text-xl font-semibold tracking-tight text-lp-fg">{journey.title}</h3>
      </div>
      <p className="mt-3 text-base leading-relaxed text-lp-fg-muted lg:min-h-[4.5rem]">{journey.description}</p>

      {/* A glimpse of the real interface on frosted glass, playing once as it comes into view. */}
      <div className="lp-glass lp-lift relative mt-5 overflow-hidden rounded-2xl p-4 sm:p-5" aria-hidden="true">
        <span className="absolute inset-x-0 top-0 h-[3px] bg-[var(--stage)]" />
        <Vignette key={round.key} active={inView} />
      </div>

      <div className="mt-5 flex items-baseline gap-3">
        <p className="text-3xl font-semibold tracking-tight text-lp-fg tabular-nums">{journey.fact.value}</p>
        <p className="text-sm text-lp-fg-muted">
          {journey.fact.label}
          <span className="ml-1.5 rounded border border-lp-border-strong px-1.5 py-px text-xs text-lp-fg-subtle">Demo data</span>
        </p>
      </div>
      <ul className="mt-4 space-y-2">
        {journey.points.map((point) => (
          <li key={point} className="flex gap-2.5 text-sm leading-relaxed text-lp-fg">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--stage)]" aria-hidden="true" />
            {point}
          </li>
        ))}
      </ul>
    </li>
  );
}

/**
 * The learning journey: finding a course, progressing through it and planning the path ahead, shown as
 * one connected system. Each stage plays a short glimpse of the real interface as it comes into view,
 * and the line joining them fills as the visitor reaches each one.
 */
export function JourneySection() {
  const [reached, setReached] = useState(0);
  const onActive = useMemo(() => (index: number) => setReached((r) => Math.max(r, index + 1)), []);
  const fill = { '--fill': reached <= 1 ? 0 : (reached - 1) / (JOURNEYS.length - 1) } as CSSProperties;

  return (
    <section id="journey" aria-labelledby="journey-heading" className="lp-daybreak relative scroll-mt-16 overflow-hidden py-20 sm:py-28">
      <Container>
        <SplitHeading
          id="journey-heading"
          eyebrow="The learning journey"
          title="Find it, follow it, plan what’s next."
          continuation="Three steps that work as one system."
          description="What an employee chooses in the catalogue, completes module by module and plans on the path all reads from the same progress, so every view agrees."
        />

        <div className="relative mt-14 sm:mt-16">
          {/* The thread between the stages: across on wide screens, down the side on narrow ones. */}
          <div
            className="absolute top-5 right-[calc((100%-4rem)/3-1.25rem)] left-5 hidden h-0.5 overflow-hidden rounded-full bg-lp-border lg:block xl:right-[calc((100%-6rem)/3-1.25rem)]"
            aria-hidden="true"
          >
            <div className="lp-connector-fill h-full w-full" style={fill} />
          </div>
          <div className="absolute top-5 bottom-0 left-5 w-0.5 overflow-hidden rounded-full bg-lp-border lg:hidden" aria-hidden="true">
            <div className="lp-connector-fill-y h-full w-full" style={fill} />
          </div>
          <ol className="relative grid gap-14 pl-0 max-lg:[&>li]:pl-14 max-lg:[&>li>div:first-child]:-ml-14 lg:grid-cols-3 lg:gap-8 xl:gap-12">
            {JOURNEYS.map((journey, i) => (
              <Stage key={journey.id} index={i} onActive={onActive} />
            ))}
          </ol>
        </div>
      </Container>
    </section>
  );
}
