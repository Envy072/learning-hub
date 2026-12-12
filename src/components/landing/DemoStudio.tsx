import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/cn';
import { DEMOS } from '../../preview/demos';
import { PREVIEW_VIEWS, type PreviewView } from '../../preview/protocol';
import { CtaArrow, CtaLink } from './primitives';
import { TOUR, stepDuration, useDemoPlayback, type PlaybackStatus } from './useDemoPlayback';

/** Real screenshots shown until the preview has loaded, one per chapter. */
const POSTERS: Record<PreviewView, { src: string; mobile?: string; alt: string }> = {
  dashboard: { src: '/screenshots/dashboard.png', mobile: '/screenshots/mobile-dashboard.png', alt: 'Preview of the dashboard: overall progress, a recommended next step and a mandatory deadline' },
  'my-learning': { src: '/screenshots/my-learning.png', alt: 'Preview of My Learning: enrolled courses with progress and status' },
  catalogue: { src: '/screenshots/course-catalogue.png', mobile: '/screenshots/course-catalogue-mobile.png', alt: 'Preview of the Course Catalogue: search, filters and course cards' },
  course: { src: '/screenshots/course-details.png', mobile: '/screenshots/course-details-mobile.png', alt: 'Preview of a course page: modules, progress and the enrol action' },
  'learning-path': { src: '/screenshots/learning-path.png', mobile: '/screenshots/learning-path-mobile.png', alt: 'Preview of the Learning Path: milestones, progress and the next recommended action' },
  calendar: { src: '/screenshots/learning-calendar.png', alt: 'Preview of the Training Calendar: month view with a selected day and its agenda' },
  development: { src: '/screenshots/profile.png', alt: 'Preview of the development profile: learning statistics, skills and goals' },
};

/** The same height before and after the preview loads, so loading never shifts the page. */
const FRAME_HEIGHT = 'h-[34rem] sm:h-[40rem]';

const STATUS_TEXT: Record<PlaybackStatus, string> = {
  idle: 'Starts when it comes into view',
  playing: 'Playing automatically',
  paused: 'Autoplay is off (reduced motion): use Previous and Next',
  manual: 'Paused while you explore: the tour resumes when you leave the preview',
  ended: 'Tour complete: it plays again when you return to it',
};

/**
 * The product tour: one continuous, automatic walkthrough of the real application, from the dashboard
 * to the development profile, running in an isolated preview (`/preview.html`): in-memory data, an
 * in-memory router and a validated message protocol. The preview loads as the section approaches and
 * the tour starts when the stage comes into view; there are no play or replay controls.
 */
export function DemoStudio() {
  const regionRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  // Without IntersectionObserver there is no way to load on approach, so the preview loads straight away.
  const [loaded, setLoaded] = useState(() => typeof IntersectionObserver === 'undefined');
  const playback = useDemoPlayback(frameRef, stageRef, loaded, regionRef);
  const { view, step, status, ready, running, run, autoplay, veiled, held, visible, pageVisible, controls } = playback;
  // What the tour is actually doing: a playing tour that is off screen, in a background tab or held for
  // a reader is paused, and says so.
  const statusText =
    status !== 'playing'
      ? STATUS_TEXT[status]
      : !pageVisible
        ? 'Paused while this tab is in the background'
        : !visible
          ? 'Paused while off screen: it continues when you scroll back'
          : held
            ? 'Holding on this step while you read'
            : STATUS_TEXT.playing;
  // The address bar follows what the stage shows: during a chapter fade it keeps the previous address.
  const [barView, setBarView] = useState(view);
  if (!veiled && barView !== view) setBarView(view);
  const demo = DEMOS[view];
  const chapterIndex = TOUR.indexOf(view);
  // The area the iframe first loads; later chapters are reached through messages, without reloading.
  const [initialView] = useState<PreviewView>(TOUR[0]);

  // Load the preview as the section approaches (it is not part of the Landing Page's initial load).
  useEffect(() => {
    const region = regionRef.current;
    if (!region || loaded || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setLoaded(true), { rootMargin: '800px 0px' });
    observer.observe(region);
    return () => observer.disconnect();
  }, [loaded]);

  // No CSS focus state matches an iframe whose document has focus, so the stage's focus ring follows
  // `document.activeElement`, which is the iframe while the visitor is inside the preview.
  const [frameFocused, setFrameFocused] = useState(false);
  useEffect(() => {
    if (!loaded) return;
    const frame = frameRef.current;
    const update = () => window.setTimeout(() => setFrameFocused(document.activeElement === frame), 0);
    window.addEventListener('blur', update);
    window.addEventListener('focus', update);
    frame?.addEventListener('blur', update);
    frame?.addEventListener('focus', update);
    return () => {
      window.removeEventListener('blur', update);
      window.removeEventListener('focus', update);
      frame?.removeEventListener('blur', update);
      frame?.removeEventListener('focus', update);
    };
  }, [loaded]);

  const poster = POSTERS[view];
  const started = status !== 'idle';
  const showStep = started && status !== 'manual';
  const current = demo.steps[step];
  const atStart = chapterIndex === 0 && step === 0;
  const atEnd = chapterIndex === TOUR.length - 1 && step === demo.steps.length - 1;

  /** One chapter's progress: a segment per step, filling while that step plays. */
  const segments = (id: PreviewView, index: number) => (
    <span className="flex gap-0.5" aria-hidden="true">
      {DEMOS[id].steps.map((s, i) => {
        const isCurrent = started && index === chapterIndex && i === step;
        const done = started && (index < chapterIndex || (index === chapterIndex && (i < step || status === 'ended')));
        return (
          <span key={s.title} className="relative block h-1 flex-1 overflow-hidden rounded-full bg-lp-border-strong">
            <span
              key={isCurrent ? run : 'idle'}
              data-state={done ? 'done' : isCurrent ? (status === 'playing' ? 'playing' : 'current') : 'todo'}
              className="lp-demo-progress absolute inset-0 origin-left bg-lp-accent"
              style={
                isCurrent && !done
                  ? ({ animationDuration: `${stepDuration(id, i)}ms`, animationPlayState: running ? 'running' : 'paused' } as CSSProperties)
                  : undefined
              }
            />
          </span>
        );
      })}
    </span>
  );

  return (
    <div id="preview" ref={regionRef} className="scroll-mt-20">
      {/* The chapters of the tour: progress first; choosing one is optional, the tour never needs it. */}
      {/* Below md the strip has no room for labels, so the current chapter is named above it. */}
      <p className="mb-1 flex items-baseline gap-2 text-sm font-medium text-lp-fg md:hidden" aria-hidden="true">
        <span className="text-lp-accent tabular-nums">{String(chapterIndex + 1).padStart(2, '0')}</span>
        {DEMOS[TOUR[chapterIndex]].chapter}
        <span className="ml-auto text-xs font-normal text-lp-fg-subtle tabular-nums">
          {chapterIndex + 1} / {TOUR.length}
        </span>
      </p>
      <ol aria-label="Product tour chapters" className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {TOUR.map((id, index) => {
          const isCurrent = index === chapterIndex;
          return (
            <li key={id} className="min-w-0">
              <button
                type="button"
                onClick={() => controls.chapter(id)}
                aria-current={isCurrent ? 'step' : undefined}
                aria-label={`Chapter ${index + 1} of ${TOUR.length}: ${DEMOS[id].label}`}
                className="group/chapter flex min-h-11 w-full flex-col justify-end gap-2 rounded-md pt-2 text-left"
              >
                <span
                  className={cn(
                    'hidden truncate text-xs font-medium transition-colors duration-300 md:block lg:text-sm',
                    isCurrent ? 'text-lp-fg' : 'text-lp-fg-subtle group-hover/chapter:text-lp-fg-muted',
                  )}
                >
                  <span className="tabular-nums">{String(index + 1).padStart(2, '0')}</span> {DEMOS[id].chapter}
                </span>
                {segments(id, index)}
              </button>
            </li>
          );
        })}
      </ol>

      <div className="mt-6 grid gap-6 sm:mt-8 xl:grid-cols-[minmax(0,1fr)_18rem] xl:gap-8">
        <div className="min-w-0">
          {/* The stage: the real application in a browser-like frame, on a soft gradient floor. */}
          <div className="lp-stage-floor relative rounded-[1.25rem] p-2 max-sm:-mx-5 max-sm:rounded-none sm:p-3 lg:p-4">
            <div
              ref={stageRef}
              data-tour-stage=""
              data-focus={frameFocused ? '' : undefined}
              className="relative overflow-hidden rounded-xl border border-lp-border bg-lp-surface shadow-[var(--lp-shadow)] data-[focus]:outline-2 data-[focus]:outline-offset-2 data-[focus]:outline-lp-focus"
            >
              <div className="flex h-9 items-center gap-3 border-b border-lp-border bg-lp-surface px-3" aria-hidden="true">
                <span className="flex gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-lp-border-strong" />
                  <span className="h-2.5 w-2.5 rounded-full bg-lp-border-strong" />
                  <span className="h-2.5 w-2.5 rounded-full bg-lp-border-strong" />
                </span>
                <span className="min-w-0 flex-1 truncate rounded-md bg-lp-bg-alt px-3 py-1 text-xs text-lp-fg-muted tabular-nums">
                  learning-hub{PREVIEW_VIEWS[barView].path}
                </span>
              </div>
              <div className="relative">
                {loaded && (
                  <iframe
                    ref={frameRef}
                    src={`/preview.html?view=${initialView}`}
                    title="Product tour: the Learning Hub demo running on fictional data kept separate from your saved demo"
                    className={cn('block w-full bg-white', FRAME_HEIGHT)}
                  />
                )}
                {/* Between chapters the stage fades briefly, so one area never cuts abruptly to the next. */}
                <div data-state={veiled ? 'on' : 'off'} className="lp-stage-veil pointer-events-none absolute inset-0 bg-white" aria-hidden="true" />
                {!ready && (
                  <div className={cn('absolute inset-0 overflow-hidden', !loaded && 'relative inset-auto', FRAME_HEIGHT)}>
                    <picture>
                      {poster.mobile && <source media="(max-width: 639px)" srcSet={poster.mobile} />}
                      <img src={poster.src} alt={poster.alt} width={1440} height={900} loading="lazy" decoding="async" className="h-full w-full object-cover object-top" />
                    </picture>
                    <div className="absolute inset-0 flex items-end justify-center p-3 sm:items-center sm:p-4">
                      <p className="rounded-lg border border-lp-border bg-lp-surface px-4 py-3 text-sm text-lp-fg-muted shadow-[var(--lp-shadow)]">
                        <span
                          className="mr-3 inline-block h-4 w-4 animate-spin rounded-full border-2 border-lp-border-strong border-t-lp-accent align-[-3px] motion-reduce:animate-none"
                          aria-hidden="true"
                        />
                        {loaded ? 'Loading the product tour…' : 'The product tour loads as you scroll to it'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* The current step, below the stage until the side panel shows it. */}
          <p key={`${view}-${step}-${showStep}`} className="lp-caption mt-5 min-h-12 max-w-2xl text-sm leading-relaxed text-lp-fg-muted sm:text-base xl:hidden" aria-hidden="true">
            {showStep ? (
              <>
                <span className="font-semibold text-lp-fg">
                  {demo.chapter} · {current.title}.{' '}
                </span>
                {current.caption}
              </>
            ) : (
              statusText
            )}
          </p>
        </div>

        {/* The chapter being shown: what it is for and its steps (beside the stage on wide screens). */}
        <aside className="flex min-w-0 flex-col" aria-label="Current chapter">
          <p className="text-sm font-semibold text-lp-accent tabular-nums">
            Chapter {chapterIndex + 1} of {TOUR.length}
          </p>
          <h3 key={view} className="lp-caption mt-2 font-display text-2xl font-semibold tracking-tight text-lp-fg">
            {demo.title}
          </h3>
          <p key={`${view}-summary`} className="lp-caption mt-2 text-base leading-relaxed text-lp-fg-muted">
            {demo.summary}
          </p>
          <ol className="mt-5 hidden border-t border-lp-border xl:block" aria-label={`${demo.label}: steps`}>
            {demo.steps.map((s, i) => {
              const isCurrent = showStep && i === step;
              const done = started && (i < step || status === 'ended');
              return (
                <li
                  key={s.title}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={cn('relative border-b border-lp-border py-3 pl-6 transition-colors duration-300', isCurrent ? 'text-lp-fg' : 'text-lp-fg-subtle')}
                >
                  <span
                    className={cn(
                      'absolute top-[1.15rem] left-0 h-2 w-2 rounded-full transition-[background-color,transform] duration-300',
                      isCurrent ? 'scale-125 bg-lp-accent' : done ? 'bg-lp-fg-muted' : 'bg-lp-border-strong',
                    )}
                    aria-hidden="true"
                  />
                  <span className="block text-sm font-medium">{s.title}</span>
                  {isCurrent && <span className="lp-caption mt-1 block text-sm leading-relaxed text-lp-fg-muted">{s.caption}</span>}
                </li>
              );
            })}
          </ol>
          <p className="mt-5 text-sm text-lp-fg-subtle" data-testid="tour-status">
            <span className={cn('mr-2 inline-block h-2 w-2 rounded-full align-middle', running ? 'lp-pulse bg-lp-accent' : 'bg-lp-border-strong')} aria-hidden="true" />
            {statusText}
          </p>
          {!autoplay && started && (
            <div className="mt-4 flex gap-2" role="group" aria-label="Tour steps">
              <button type="button" className={stepButton} onClick={() => atStart || controls.previous()} aria-disabled={atStart}>
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </button>
              <button type="button" className={stepButton} onClick={() => atEnd || controls.next()} aria-disabled={atEnd}>
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
          <CtaLink to="/dashboard" variant="secondary" size="md" className="mt-6 self-start max-md:h-11">
            Open the full demo
            <CtaArrow className="h-4 w-4" />
          </CtaLink>
        </aside>
      </div>

      <p role="status" className="sr-only">
        {!loaded || !ready
          ? ''
          : status === 'playing' && !held
            ? ''
            : showStep
              ? `Chapter ${chapterIndex + 1} of ${TOUR.length}, ${demo.label}. Step ${step + 1} of ${demo.steps.length}: ${current.title}. ${current.caption}`
              : STATUS_TEXT[status]}
      </p>
      <p className="mt-6 max-w-2xl text-sm text-lp-fg-subtle">
        The tour runs the real application on fictional demo data. Anything you change stays in the preview: it never touches your saved
        demo. Using the preview yourself pauses the tour until you leave it.
      </p>
    </div>
  );
}

const stepButton =
  'inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-lp-border-strong px-4 text-sm font-medium text-lp-fg transition-colors hover:bg-lp-surface-2 aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-disabled:hover:bg-transparent';
