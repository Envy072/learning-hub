import { useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/**
 * Landing Page scroll positions, by history entry, recorded when the visitor leaves for an application
 * page. Kept in memory only: reloads, full page loads and back-forward-cache restores are left to the
 * browser, which handles them correctly.
 */
const positions = new Map<string, number>();

/**
 * Returns the Landing Page to where the visitor left it after Back (or Forward) from an application page.
 * The browser tries to restore the position itself, but it does so while the shorter application page is
 * still rendered, so the position is clamped to that page's height. This corrects it once the Landing Page
 * is rendered again, and only if the browser's position is wrong.
 */
export function useLandingScrollRestoration() {
  const location = useLocation();
  const navigationType = useNavigationType();
  // The entry being shown. In-page links (#about) create new entries without remounting the page.
  const keyRef = useRef(location.key);
  const popRef = useRef(navigationType === 'POP');

  useLayoutEffect(() => {
    keyRef.current = location.key;
  }, [location.key]);

  useLayoutEffect(() => {
    const entries = keyRef;
    const saved = popRef.current ? positions.get(entries.current) : undefined;
    // Screenshots and images have fixed dimensions, so the page already has its final height here.
    if (saved !== undefined && Math.abs(window.scrollY - saved) > 1) window.scrollTo({ top: saved, behavior: 'instant' });
    return () => {
      // Runs before the Landing Page's elements are removed, so this is still the Landing Page position.
      positions.set(entries.current, window.scrollY);
    };
  }, []);
}
