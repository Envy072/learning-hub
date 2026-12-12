import { useEffect, useLayoutEffect, useState, type RefObject } from 'react';

/**
 * Landing Page motion rules:
 * - the hero entrance plays once per browser-tab session (not on refresh, not when returning from the
 *   app, not after back/forward or a back-forward-cache restore), and never with reduced motion;
 * - scroll reveals run on every visit while motion is allowed, only for content that starts below the
 *   fold, and each element reveals once;
 * - everything is visible by default, so content never depends on JavaScript or animations finishing.
 */
export const INTRO_SESSION_KEY = 'learning-hub:landing-intro-seen';

export function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function introSeen(): boolean {
  try {
    return sessionStorage.getItem(INTRO_SESSION_KEY) === '1';
  } catch {
    // Without session storage there is no way to avoid replays, so skip the entrance.
    return true;
  }
}

/** `play` on the first visit of the session (motion allowed); otherwise `off`. */
export function useIntro(): 'play' | 'off' {
  const [mode] = useState<'play' | 'off'>(() => (!prefersReducedMotion() && !introSeen() ? 'play' : 'off'));
  useEffect(() => {
    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      /* non-essential */
    }
  }, []);
  return mode;
}

/**
 * Reveals `[data-reveal]` elements inside `rootRef` as they scroll into view. Only elements that start
 * below the fold are hidden first; anything already visible (or above, after a restored scroll
 * position) is left alone. On cleanup, nothing is left hidden.
 */
export function useScrollReveal(rootRef: RefObject<HTMLElement | null>, enabled: boolean) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!enabled || !root || typeof IntersectionObserver === 'undefined') return;
    const fold = window.innerHeight;
    const targets = [...root.querySelectorAll<HTMLElement>('[data-reveal]')].filter((el) => el.getBoundingClientRect().top > fold);
    if (targets.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.reveal = 'shown';
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    for (const el of targets) {
      el.dataset.reveal = 'pending';
      observer.observe(el);
    }
    return () => {
      observer.disconnect();
      for (const el of targets) if (el.dataset.reveal === 'pending') el.dataset.reveal = 'shown';
    };
  }, [enabled, rootRef]);
}

/**
 * Whether an element is on screen (at `threshold` of its area). Without IntersectionObserver it counts as
 * always visible, so nothing waits for an event that never comes. With `once`, it stays true after the
 * first time.
 */
export function useInView<T extends HTMLElement>(options: { threshold?: number; rootMargin?: string; once?: boolean } = {}) {
  const { threshold = 0.25, rootMargin = '0px', once = false } = options;
  const [element, setElement] = useState<T | null>(null);
  const [inView, setInView] = useState(() => typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.isIntersecting && (entry.intersectionRatio ?? 1) >= Math.min(threshold, 0.99) * 0.999;
        if (once && !visible) return;
        setInView(visible);
        if (once && visible) observer.disconnect();
      },
      { threshold: [0, threshold], rootMargin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, threshold, rootMargin, once]);
  return [setElement, inView] as const;
}

/** Whether the browser tab is visible; repeating animations stop while it is in the background. */
export function usePageVisible() {
  const [visible, setVisible] = useState(() => typeof document === 'undefined' || document.visibilityState !== 'hidden');
  useEffect(() => {
    const update = () => setVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);
  return visible;
}
