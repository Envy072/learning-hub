import { useCallback, useEffect, useReducer, useRef, useState, type RefObject } from 'react';
import { DEFAULT_STEP_DURATION, DEMOS } from '../../preview/demos';
import { PREVIEW_VIEW_IDS, isSameOrigin, landingMessage, parsePreviewMessage, type PreviewView } from '../../preview/protocol';
import { prefersReducedMotion } from './motion';

/**
 * - `idle`: not started yet;
 * - `playing`: advancing through the tour (only while the stage is on screen, the tab is visible and
 *   keyboard focus is not inside the tour);
 * - `paused`: reduced motion: the tour waits on a step until the visitor moves on;
 * - `manual`: the visitor is using the preview directly; the tour resumes by itself a few seconds after
 *   they leave it;
 * - `ended`: the last step of the last chapter was shown. Scrolling away and back starts the tour again.
 */
export type PlaybackStatus = 'idle' | 'playing' | 'paused' | 'manual' | 'ended';

/** The tour's chapters, in order. */
export const TOUR: readonly PreviewView[] = PREVIEW_VIEW_IDS;

/** How long the preview is faded between chapters, so one area never cuts abruptly to the next. */
export const CHAPTER_FADE_MS = 260;

/** After using the preview directly, the tour resumes once the pointer has left it for this long. */
export const RESUME_AFTER_MS = 7000;

interface State {
  view: PreviewView;
  step: number;
  status: PlaybackStatus;
  /** The preview has shown the current step. Timing starts only then. */
  applied: boolean;
  /** The current request moves to another chapter (the stage fades while it changes). */
  chapterChange: boolean;
  ready: boolean;
  /** Increases whenever a step is (re)requested, to restart the step's timer and progress. */
  run: number;
  /** Increases with every direct use of the preview, to restart the resume timer. */
  interactions: number;
}

type Action =
  | { type: 'ready' }
  | { type: 'unload' }
  | { type: 'go'; view: PreviewView; step: number; status: PlaybackStatus }
  | { type: 'status'; status: PlaybackStatus }
  | { type: 'applied'; view: PreviewView; step: number }
  | { type: 'interaction' }
  | { type: 'location'; view: PreviewView | null };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'ready':
      return { ...state, ready: true, applied: false, run: state.run + 1 };
    case 'unload':
      return { ...state, ready: false, applied: false };
    case 'go':
      return {
        ...state,
        view: action.view,
        step: action.step,
        status: action.status,
        applied: false,
        chapterChange: action.view !== state.view,
        run: state.run + 1,
      };
    case 'status':
      return { ...state, status: action.status };
    case 'applied':
      return action.view === state.view && action.step === state.step ? { ...state, applied: true, chapterChange: false } : state;
    case 'interaction':
      return { ...state, status: 'manual', chapterChange: false, interactions: state.interactions + 1 };
    case 'location':
      // While the visitor explores, the chapter shown follows where they go.
      return state.status === 'manual' && action.view && action.view !== state.view ? { ...state, view: action.view, step: 0 } : state;
  }
}

export function stepDuration(view: PreviewView, step: number): number {
  return DEMOS[view].steps[step]?.duration ?? DEFAULT_STEP_DURATION;
}

/** The step after this one, across chapters; null after the tour's last step. */
export function nextPosition(view: PreviewView, step: number): { view: PreviewView; step: number } | null {
  if (step + 1 < DEMOS[view].steps.length) return { view, step: step + 1 };
  const chapter = TOUR.indexOf(view);
  return chapter + 1 < TOUR.length ? { view: TOUR[chapter + 1], step: 0 } : null;
}

/** The step before this one, across chapters; null at the tour's first step. */
export function previousPosition(view: PreviewView, step: number): { view: PreviewView; step: number } | null {
  if (step > 0) return { view, step: step - 1 };
  const chapter = TOUR.indexOf(view);
  if (chapter === 0) return null;
  const previous = TOUR[chapter - 1];
  return { view: previous, step: DEMOS[previous].steps.length - 1 };
}

/** True when focus is in `element` and was placed there by the keyboard (not by a click). */
function keyboardFocusWithin(element: HTMLElement | null): boolean {
  const active = document.activeElement;
  if (!element || !active || !element.contains(active) || active.tagName === 'IFRAME') return false;
  try {
    return active.matches(':focus-visible');
  } catch {
    return false;
  }
}

/**
 * Drives the product tour in the preview iframe. The tour starts by itself when the stage comes into
 * view and plays every chapter in order, without controls: timing pauses off screen, in background tabs
 * and while keyboard focus is inside the tour; using the preview directly hands it to the visitor until
 * they leave it. With reduced motion the tour never advances by itself.
 */
export function useDemoPlayback(
  frameRef: RefObject<HTMLIFrameElement | null>,
  stageRef: RefObject<HTMLElement | null>,
  loaded: boolean,
  regionRef?: RefObject<HTMLElement | null>,
) {
  const [state, dispatch] = useReducer(reducer, {
    view: TOUR[0],
    step: 0,
    status: 'idle',
    applied: false,
    chapterChange: false,
    ready: false,
    run: 0,
    interactions: 0,
  } satisfies State);
  const [visible, setVisible] = useState(false);
  const [pageVisible, setPageVisible] = useState(() => typeof document === 'undefined' || document.visibilityState !== 'hidden');
  const [held, setHeld] = useState(false);
  const [pointerInside, setPointerInside] = useState(false);
  const autoStarted = useRef(false);
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);

  // Steps can open real dialogs in the preview, which move focus into the frame. Unless the visitor was
  // already in the preview, focus goes back to where it was once the step is shown.
  const focusBeforeStep = useRef<Element | null>(null);
  const pendingSend = useRef<number | undefined>(undefined);
  const post = useCallback(
    (view: PreviewView, step: number, fresh: boolean) => {
      const frame = frameRef.current;
      focusBeforeStep.current = document.activeElement === frame ? null : document.activeElement;
      frame?.contentWindow?.postMessage(landingMessage(view, step, fresh), window.location.origin);
    },
    [frameRef],
  );
  /** Requests a step from the preview; a new chapter is requested once the stage has faded. */
  const send = useCallback(
    (view: PreviewView, step: number, { fresh = false, fade = false }: { fresh?: boolean; fade?: boolean } = {}) => {
      window.clearTimeout(pendingSend.current);
      if (fade && !prefersReducedMotion()) {
        pendingSend.current = window.setTimeout(() => post(view, step, fresh), CHAPTER_FADE_MS);
      } else {
        post(view, step, fresh);
      }
    },
    [post],
  );
  useEffect(() => () => window.clearTimeout(pendingSend.current), []);

  const go = useCallback(
    (view: PreviewView, step: number, status: PlaybackStatus, fresh = false) => {
      const fade = view !== latest.current.view;
      dispatch({ type: 'go', view, step, status });
      if (latest.current.ready) send(view, step, { fresh, fade });
    },
    [send],
  );

  // Messages from the preview: same origin, from our iframe's window, in a known shape.
  useEffect(() => {
    if (!loaded) return;
    let readyHandled = false;
    function onMessage(event: MessageEvent) {
      const frameWindow = frameRef.current?.contentWindow;
      if (!frameWindow || event.source !== frameWindow || !isSameOrigin(event.origin)) return;
      const message = parsePreviewMessage(event.data);
      if (!message) return;
      if (message.type === 'ready') {
        // Only the first announcement of each load counts.
        if (readyHandled) return;
        readyHandled = true;
        dispatch({ type: 'ready' });
        const { view, step, status } = latest.current;
        // After a reload, return to the step the tour was on. The first start comes from the visibility effect below.
        if (status !== 'manual' && status !== 'idle') send(view, step);
      } else if (message.type === 'step-applied') {
        dispatch({ type: 'applied', view: message.view, step: message.step });
        const previous = focusBeforeStep.current;
        focusBeforeStep.current = null;
        if (previous && document.activeElement === frameRef.current) {
          if (previous instanceof HTMLElement && previous !== document.body) previous.focus({ preventScroll: true });
          if (document.activeElement === frameRef.current) frameRef.current?.blur();
        }
      } else if (message.type === 'interaction') {
        focusBeforeStep.current = null;
        window.clearTimeout(pendingSend.current);
        dispatch({ type: 'interaction' });
      } else {
        dispatch({ type: 'location', view: message.view });
      }
    }
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      dispatch({ type: 'unload' });
    };
  }, [loaded, frameRef, send]);

  // On screen when at least 40% of the stage is visible.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.intersectionRatio >= 0.4), { threshold: [0, 0.4, 0.7] });
    observer.observe(stage);
    return () => observer.disconnect();
  }, [stageRef]);

  useEffect(() => {
    const onVisibility = () => setPageVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Keyboard focus inside the tour holds it on the current step, so it can be read without it moving on.
  useEffect(() => {
    const region = regionRef?.current;
    if (!region) return;
    const update = () => setHeld(keyboardFocusWithin(region));
    const onFocusOut = (event: FocusEvent) => {
      if (!region.contains(event.relatedTarget as Node | null)) setHeld(false);
    };
    region.addEventListener('focusin', update);
    region.addEventListener('focusout', onFocusOut);
    return () => {
      region.removeEventListener('focusin', update);
      region.removeEventListener('focusout', onFocusOut);
    };
  }, [regionRef]);

  // Whether the pointer is over the stage: the tour only resumes after the visitor has left the preview.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const enter = () => setPointerInside(true);
    const leave = () => setPointerInside(false);
    stage.addEventListener('pointerenter', enter);
    stage.addEventListener('pointerleave', leave);
    return () => {
      stage.removeEventListener('pointerenter', enter);
      stage.removeEventListener('pointerleave', leave);
    };
  }, [stageRef]);

  // Start the tour the first time the stage is on screen with the preview ready.
  useEffect(() => {
    if (!visible || !state.ready || autoStarted.current || state.status !== 'idle') return;
    autoStarted.current = true;
    // With reduced motion, show the first step and wait for the visitor.
    dispatch({ type: 'go', view: TOUR[0], step: 0, status: prefersReducedMotion() ? 'paused' : 'playing' });
    send(TOUR[0], 0);
  }, [visible, state.ready, state.status, send]);

  // A finished tour starts again, with fresh demo data, when it comes back into view.
  const leftAfterEnd = useRef(false);
  useEffect(() => {
    if (state.status !== 'ended') {
      leftAfterEnd.current = false;
      return;
    }
    if (!visible) {
      leftAfterEnd.current = true;
      return;
    }
    if (leftAfterEnd.current && state.ready && !prefersReducedMotion()) {
      leftAfterEnd.current = false;
      go(TOUR[0], 0, 'playing', true);
    }
  }, [state.status, state.ready, visible, go]);

  // After the visitor has used the preview, the tour picks up again once they have left it alone.
  useEffect(() => {
    if (state.status !== 'manual' || !state.ready || !visible || !pageVisible || pointerInside || held) return;
    if (prefersReducedMotion()) return;
    const timer = window.setTimeout(() => {
      const { view, step } = latest.current;
      dispatch({ type: 'go', view, step, status: 'playing' });
      send(view, step);
    }, RESUME_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [state.status, state.ready, state.interactions, visible, pageVisible, pointerInside, held, send]);

  // Step timing. Runs only while playing, on screen, in a visible tab, without keyboard focus inside the
  // tour, once the step is shown; the time already spent on a step is kept across pauses.
  const remaining = useRef(0);
  const timedRun = useRef(-1);
  const running = state.status === 'playing' && state.applied && visible && pageVisible && !held;
  useEffect(() => {
    if (timedRun.current !== state.run) {
      timedRun.current = state.run;
      remaining.current = stepDuration(state.view, state.step);
    }
    if (!running) return;
    const started = performance.now();
    const timer = window.setTimeout(() => {
      remaining.current = 0;
      const { view, step } = latest.current;
      const next = nextPosition(view, step);
      if (next) go(next.view, next.step, 'playing');
      else dispatch({ type: 'status', status: 'ended' });
    }, remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - (performance.now() - started));
    };
  }, [running, state.run, state.view, state.step, go]);

  const autoplay = !prefersReducedMotion();
  const statusForJump = (): PlaybackStatus => (prefersReducedMotion() ? 'paused' : 'playing');
  const controls = {
    /** Jump to a chapter; the tour carries on from there (it waits there with reduced motion). */
    chapter(view: PreviewView) {
      autoStarted.current = true;
      go(view, 0, statusForJump());
    },
    /** Reduced motion only: step through the tour by hand. */
    previous() {
      const target = previousPosition(state.view, state.step);
      if (target) go(target.view, target.step, 'paused');
    },
    next() {
      const target = nextPosition(state.view, state.step);
      if (target) go(target.view, target.step, 'paused');
    },
  };

  const veiled = state.chapterChange && !state.applied && state.ready;
  return { ...state, running, visible, pageVisible, held, autoplay, veiled, controls };
}
