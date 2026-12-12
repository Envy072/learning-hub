import { useEffect, useRef, useState } from 'react';

/** Height of the sticky landing header; content behind it does not count as visible. */
const HEADER_HEIGHT = 64;

/**
 * Tracks whether the hero call to action is on screen. Below `md` the header CTA is hidden while it
 * is, so the first screen shows one “Open the demo” button instead of two. Without
 * IntersectionObserver the header CTA simply stays visible.
 */
export function useHeroCtaInView() {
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
