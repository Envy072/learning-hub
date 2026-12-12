import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, GraduationCap, Sparkles } from 'lucide-react';
import { cn } from '../../lib/cn';
import { createSeedState } from '../../data/seed';
import { getCourse } from '../../data/courses';
import { LEARNING_PATH } from '../../data/learningPath';
import { computeStats, getEnrolledCourses } from '../../lib/courses';
import { getNextAction } from '../../lib/learningPath';
import { getCalendarEvents, getUpcomingEvents } from '../../lib/calendar';
import { formatDate } from '../../lib/date';
import type { Enrolment } from '../../types';
import { prefersReducedMotion, useInView, usePageVisible } from './motion';

/**
 * The hero's live product view: the dashboard's main cards, drawn from the real demo data and the
 * application's own calculations (progress, statistics, the next recommended action, upcoming sessions).
 * It plays one short story: resume a course, complete its next module, and watch every figure update.
 * It runs only while on screen in a visible tab and not hovered, stops after a few loops, and stays on
 * its first scene with reduced motion. It never touches the saved demo.
 */

/** resume → complete → updated; `reset` briefly fades before the story starts again. */
const SCENES = ['resume', 'complete', 'updated', 'reset'] as const;
type Scene = (typeof SCENES)[number];
const SCENE_MS: Record<Scene, number> = { resume: 2800, complete: 3200, updated: 3600, reset: 700 };
const MAX_LOOPS = 3;

const SHOWCASE_STEPS = ['Pick up where you left off', 'Complete the next module', 'Every view updates'];

function completeNextModule(enrolments: Enrolment[], courseId: string): Enrolment[] {
  const course = getCourse(courseId);
  return enrolments.map((e) => {
    if (e.courseId !== courseId || !course) return e;
    const next = course.modules.find((m) => !e.completedModuleIds.includes(m.id));
    return next ? { ...e, completedModuleIds: [...e.completedModuleIds, next.id] } : e;
  });
}

export function HeroShowcase() {
  const [seed] = useState(() => createSeedState(new Date()));
  const story = useMemo(() => {
    const before = seed.enrolments;
    const focus = getEnrolledCourses(before)
      .filter((c) => c.status === 'in-progress')
      .sort((a, b) => b.enrolment.lastAccessedAt.localeCompare(a.enrolment.lastAccessedAt))[0];
    const after = focus ? completeNextModule(before, focus.course.id) : before;
    const module = focus?.course.modules.find((m) => m.id === focus.nextModuleId) ?? null;
    return { before, after, focus, module };
  }, [seed]);

  const [setRef, inView] = useInView<HTMLElement>({ threshold: 0.3 });
  const pageVisible = usePageVisible();
  const [hovered, setHovered] = useState(false);
  const [sceneIndex, setSceneIndex] = useState(0);
  const [loops, setLoops] = useState(0);
  const [reduced] = useState(prefersReducedMotion);
  const finished = loops >= MAX_LOOPS;
  const playing = !reduced && !finished && inView && pageVisible && !hovered;
  const scene: Scene = finished ? 'updated' : SCENES[sceneIndex];

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (sceneIndex === SCENES.length - 1) {
        setLoops((n) => n + 1);
        setSceneIndex(0);
      } else {
        setSceneIndex((i) => i + 1);
      }
    }, SCENE_MS[SCENES[sceneIndex]]);
    return () => window.clearTimeout(timer);
  }, [playing, sceneIndex]);

  const enrolments = scene === 'complete' || scene === 'updated' ? story.after : story.before;
  const stats = computeStats(enrolments);
  const courses = getEnrolledCourses(enrolments)
    .filter((c) => c.status === 'in-progress' || c.course.id === story.focus?.course.id)
    .sort((a, b) => (a.course.id === story.focus?.course.id ? -1 : b.course.id === story.focus?.course.id ? 1 : b.progress - a.progress))
    .slice(0, 3);
  const next = getNextAction(LEARNING_PATH, enrolments);
  const upcoming = useMemo(() => getUpcomingEvents(getCalendarEvents(seed.seededAt, seed.enrolments), new Date(), 1)[0], [seed]);
  const step = scene === 'resume' ? 0 : scene === 'complete' ? 1 : scene === 'updated' ? 2 : -1;

  const ring = 2 * Math.PI * 30;
  const beforeStats = computeStats(story.before);
  const afterStats = computeStats(story.after);

  return (
    <figure
      ref={setRef}
      data-active={playing ? 'true' : 'false'}
      className="relative"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <div className="lp-aurora" aria-hidden="true" />
      <figcaption className="sr-only">
        A live view of the Learning Hub dashboard, on fictional demo data. It shows a course being resumed, its next module
        {story.module ? ` (“${story.module.title}”)` : ''} being completed, and overall progress moving from {beforeStats.overallProgress}% to{' '}
        {afterStats.overallProgress}% as a result.
      </figcaption>

      {/* A replica of the application's dashboard cards: decorative for assistive technology, described above. */}
      <div aria-hidden="true" className="relative overflow-hidden rounded-2xl border border-white/60 bg-white text-left shadow-[0_40px_80px_-30px_rgb(7_9_46/0.45),0_2px_8px_rgb(7_9_46/0.08)]">
        <div className="flex h-11 items-center gap-3 bg-navy-900 px-4 text-white">
          <GraduationCap className="h-4 w-4" />
          <span className="text-sm font-semibold">Learning Hub</span>
          <span className="ml-4 hidden gap-1 text-xs md:flex">
            {['Dashboard', 'My Learning', 'Catalogue', 'Learning Path', 'Calendar'].map((item, i) => (
              <span key={item} className={cn('rounded-md px-2.5 py-1', i === 0 ? 'bg-white/15 text-white' : 'text-white/70')}>
                {item}
              </span>
            ))}
          </span>
          <span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-[0.6875rem] text-white/80">Demo data</span>
        </div>

        <div data-fading={scene === 'reset'} className="lp-scene grid grid-cols-[minmax(0,1fr)] gap-3 bg-slate-50 p-3 sm:grid-cols-2 sm:gap-4 sm:p-5 lg:grid-cols-[1.05fr_1fr_1fr] [&>*]:min-w-0">
          {/* Overall progress, from completed modules. */}
          <div data-flash={scene === 'updated'} className="lp-flash rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-600">Overall progress</p>
            <div className="mt-3 flex items-center gap-4">
              <svg viewBox="0 0 72 72" className="h-[4.5rem] w-[4.5rem] -rotate-90">
                <circle cx="36" cy="36" r="30" fill="none" strokeWidth="7" className="stroke-slate-200" />
                <circle
                  cx="36"
                  cy="36"
                  r="30"
                  fill="none"
                  strokeWidth="7"
                  strokeLinecap="round"
                  className="lp-ring stroke-navy-700"
                  strokeDasharray={ring}
                  strokeDashoffset={ring * (1 - stats.overallProgress / 100)}
                />
              </svg>
              <div>
                <p className="text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">{stats.overallProgress}%</p>
                <p className="text-xs text-slate-500">across {stats.enrolled} enrolled courses</p>
              </div>
            </div>
            <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center">
              {[
                ['In progress', stats.inProgress],
                ['Completed', stats.completed],
                ['Not started', stats.notStarted],
              ].map(([label, value]) => (
                <div key={label}>
                  <dd className="text-base font-semibold text-slate-900 tabular-nums">{value}</dd>
                  <dt className="text-[0.6875rem] text-slate-500">{label}</dt>
                </div>
              ))}
            </dl>
          </div>

          {/* Continue learning: the course being followed rises to the top. */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-2">
            <p className="text-xs font-semibold text-slate-600">Continue learning</p>
            <ul className="mt-3 space-y-3">
              {courses.map((c) => {
                const isFocus = c.course.id === story.focus?.course.id;
                const upNext = c.course.modules.find((m) => m.id === c.nextModuleId);
                return (
                  <li key={c.course.id} data-flash={isFocus && scene === 'resume'} className={cn('lp-flash rounded-lg p-2', isFocus && 'bg-slate-50')}>
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="min-w-0 truncate text-sm font-medium text-slate-900">{c.course.title}</p>
                      <p className="shrink-0 text-xs font-semibold text-slate-700 tabular-nums">{c.progress}%</p>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                      <div className={cn('lp-bar h-full rounded-full', c.progress === 100 ? 'bg-emerald-600' : 'bg-navy-700')} style={{ width: `${c.progress}%` }} />
                    </div>
                    <p className="mt-1.5 truncate text-[0.6875rem] text-slate-500">
                      {c.status === 'completed' ? 'Completed' : upNext ? `Up next: ${upNext.title}` : ''}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* The next recommended action, from the learning path. */}
          {next && (
            <div data-flash={scene === 'updated'} className="lp-flash rounded-xl border border-amber-200 bg-amber-50 p-4 sm:col-span-1 lg:col-span-2">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                <Sparkles className="h-3.5 w-3.5" />
                Recommended next step
              </p>
              <p className="mt-2 text-sm font-semibold text-slate-900">{next.course.title}</p>
              <p className="mt-0.5 text-xs text-slate-600">
                {next.milestone.title} · {next.action === 'continue' ? 'Continue the course' : next.action === 'start' ? 'Start the course' : 'Enrol to begin'}
              </p>
            </div>
          )}

          {upcoming && (
            <div className="hidden rounded-xl border border-slate-200 bg-white p-4 sm:block">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <CalendarDays className="h-3.5 w-3.5" />
                Coming up
              </p>
              <p className="mt-2 line-clamp-2 text-sm font-medium text-slate-900">{upcoming.title}</p>
              <p className="mt-0.5 text-xs text-slate-500">
                {formatDate(upcoming.date, { weekday: 'short', day: 'numeric', month: 'short' })}
                {upcoming.startTime ? ` · ${upcoming.startTime}` : ''}
              </p>
            </div>
          )}
        </div>

        {/* The confirmation the application shows when a module is completed. */}
        <div
          data-shown={scene === 'complete' || scene === 'updated'}
          className="lp-toast absolute right-3 bottom-3 left-3 flex items-center gap-3 rounded-xl border border-emerald-200 bg-white p-3 shadow-lg sm:left-auto sm:w-80"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900">Module completed</p>
            <p className="truncate text-xs text-slate-600">{story.module?.title ?? 'Next module'}</p>
          </div>
        </div>
      </div>

      {/* The story in three steps, readable without the animation. */}
      <ol className="relative mt-5 grid gap-2 text-sm sm:grid-cols-3 sm:gap-4">
        {SHOWCASE_STEPS.map((label, i) => (
          <li
            key={label}
            aria-current={step === i ? 'step' : undefined}
            className={cn(
              'flex items-center gap-3 rounded-lg px-1 transition-colors duration-300',
              step === i ? 'text-lp-fg' : 'text-lp-fg-subtle',
            )}
          >
            <span
              className={cn(
                'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold tabular-nums transition-colors duration-300',
                step === i ? 'border-lp-accent bg-lp-accent text-lp-bg' : 'border-lp-border-strong',
              )}
              aria-hidden="true"
            >
              {i + 1}
            </span>
            {label}
          </li>
        ))}
      </ol>
    </figure>
  );
}
