import { useEffect, useRef } from 'react';
import { MemoryRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ToastProvider } from '../context/ToastProvider';
import { AppStateProvider } from '../context/AppStateProvider';
import { useAppState } from '../hooks/useAppState';
import { applicationRoutes } from '../routes/applicationRoutes';
import { getCourse } from '../data/courses';
import { getTrainingEvents } from '../data/events';
import { toISODate } from '../lib/date';
import { DEMOS, type DemoLocation, type DemoStep } from './demos';
import {
  PREVIEW_VIEWS,
  interactionMessage,
  isSameOrigin,
  locationMessage,
  parseLandingMessage,
  readyMessage,
  stepAppliedMessage,
  viewForPath,
  type PreviewMessage,
  type PreviewView,
} from './protocol';
import { Spotlight, findTarget, prefersReducedMotion, scrollToTarget, waitFor } from './spotlight';

const monthKey = (date: Date) => toISODate(date).slice(0, 7);

/** The route a demonstration step happens at. Calendar dates come from the demo data, which is relative to today. */
function resolveLocation(at: DemoLocation, seededAt: string): string {
  if ('path' in at) return at.path;
  if ('calendar' in at) {
    if (at.calendar === 'current-month') return '/calendar';
    const next = new Date();
    next.setDate(1);
    next.setMonth(next.getMonth() + 1);
    return `/calendar?month=${monthKey(next)}`;
  }
  const event = getTrainingEvents(seededAt).find((e) => e.id === at.calendarEvent);
  if (!event) return '/calendar';
  const params = new URLSearchParams({ date: event.date, month: event.date.slice(0, 7) });
  if (at.open) params.set('event', event.id);
  return `/calendar?${params}`;
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Connects the preview to the Landing Page. Messages are accepted only from the parent window on the
 * same origin, and only in the shapes defined in `protocol.ts`. Demonstration steps are applied to the
 * real application: real routes, real reducer actions and real links, with a spotlight on the part
 * being described.
 */
function PreviewBridge() {
  const navigate = useNavigate();
  const location = useLocation();
  const app = useAppState();
  const embedded = window.parent !== window;

  // Latest values for the asynchronous step runner.
  const live = useRef({ navigate, location, app });
  useEffect(() => {
    live.current = { navigate, location, app };
  }, [navigate, location, app]);

  const spotlightRef = useRef<Spotlight | null>(null);
  const runRef = useRef(0);

  useEffect(() => {
    const spotlight = new Spotlight();
    spotlightRef.current = spotlight;
    return () => {
      spotlight.destroy();
      spotlightRef.current = null;
    };
  }, []);

  useEffect(() => {
    const post = (message: PreviewMessage) => {
      if (embedded) window.parent.postMessage(message, window.location.origin);
    };

    async function applyStep(view: PreviewView, index: number, fresh: boolean) {
      const run = ++runRef.current;
      const cancelled = () => run !== runRef.current;
      const step: DemoStep = DEMOS[view].steps[index];
      const spotlight = spotlightRef.current;
      spotlight?.hide();

      if (fresh) {
        live.current.app.resetDemo();
        await nextFrame();
      }
      if (step.course) {
        const course = getCourse(step.course.id);
        const { app: current } = live.current;
        if (course) {
          if (!current.state.enrolments.some((e) => e.courseId === course.id)) current.enrol(course.id);
          course.modules.forEach((module, i) => current.toggleModule(course.id, module.id, i < step.course!.completed));
        }
      }

      const path = resolveLocation(step.at, live.current.app.state.seededAt);
      const { pathname, search } = live.current.location;
      if (pathname + search !== path) {
        const before = live.current.location.key;
        live.current.navigate(path);
        // Look for targets only once the new route has rendered.
        if (!(await waitFor(() => (live.current.location.key !== before ? true : null), cancelled))) return;
        await nextFrame();
      }

      if (step.press) {
        const { within, selector, text } = step.press;
        const control = await waitFor(() => {
          const root = within ? findTarget(within) : document;
          const matches = root ? [...root.querySelectorAll<HTMLElement>(selector)] : [];
          return matches.find((el) => !text || el.textContent?.trim().startsWith(text)) ?? null;
        }, cancelled);
        if (!control || cancelled()) return;
        scrollToTarget(control);
        spotlight?.show(control);
        await sleep(prefersReducedMotion() ? 200 : 1000);
        if (cancelled()) return;
        spotlight?.hide();
        const before = live.current.location.key;
        control.click();
        if (control instanceof HTMLAnchorElement) {
          if (!(await waitFor(() => (live.current.location.key !== before ? true : null), cancelled))) return;
        }
        await nextFrame();
      }

      const target = step.spotlight ? await waitFor(() => findTarget(step.spotlight!), cancelled) : null;
      if (cancelled()) return;
      if (target) {
        scrollToTarget(target);
        spotlight?.show(target);
      } else {
        window.scrollTo({ top: 0 });
      }
      post(stepAppliedMessage(view, index));
    }

    function onMessage(event: MessageEvent) {
      if (!isSameOrigin(event.origin) || event.source !== window.parent) return;
      const message = parseLandingMessage(event.data);
      if (message) void applyStep(message.view, message.step, message.fresh);
    }

    // Direct use of the preview stops the demonstration. The step runner never produces these events:
    // it only calls `click()`, which dispatches a click without pointer or keyboard events.
    let lastReported = 0;
    function onUserInput() {
      runRef.current += 1;
      spotlightRef.current?.hide();
      const now = performance.now();
      if (now - lastReported < 400) return;
      lastReported = now;
      post(interactionMessage());
    }
    const inputEvents = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;

    window.addEventListener('message', onMessage);
    for (const type of inputEvents) window.addEventListener(type, onUserInput, { capture: true, passive: true });
    return () => {
      runRef.current += 1;
      window.removeEventListener('message', onMessage);
      for (const type of inputEvents) window.removeEventListener(type, onUserInput, { capture: true });
    };
  }, [embedded]);

  // "Ready" is announced once per load, after the listeners above are in place.
  useEffect(() => {
    if (embedded) window.parent.postMessage(readyMessage(), window.location.origin);
  }, [embedded]);

  useEffect(() => {
    if (embedded) window.parent.postMessage(locationMessage(viewForPath(location.pathname)), window.location.origin);
  }, [embedded, location.pathname]);

  return null;
}

/**
 * The real application pages, isolated for the Landing Page preview: in-memory state (nothing read from
 * or written to browser storage), an in-memory router (the browser URL never changes) and its own toasts.
 * It runs in its own document inside an iframe, so dialogs, the drawer, scroll locking and the page title
 * stay inside the frame. The iframe is same-origin and not sandboxed: this is isolation by design, not a
 * browser-enforced security boundary.
 */
export function PreviewApp({ initialView = 'dashboard' }: { initialView?: PreviewView }) {
  return (
    <ToastProvider>
      <AppStateProvider persistence="memory">
        <MemoryRouter initialEntries={[PREVIEW_VIEWS[initialView].path]}>
          <PreviewBridge />
          <Routes>
            <Route index element={<Navigate to="/dashboard" replace />} />
            {applicationRoutes}
          </Routes>
        </MemoryRouter>
      </AppStateProvider>
    </ToastProvider>
  );
}
