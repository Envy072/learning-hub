import { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { prefersReducedMotion } from './motion';
import { THEME_COLOR, readStoredTheme, storeTheme, systemTheme, systemThemeQuery, type LandingTheme } from './theme';

/**
 * The Landing Page theme: the stored choice if there is one, otherwise the system preference, which
 * is followed live until the visitor chooses. Also mirrors the theme on <html> (page background behind
 * overscroll) and in `<meta name="theme-color">`, and removes both when the Landing Page unmounts so the
 * application is never affected.
 */
export function useLandingTheme() {
  const [stored, setStored] = useState(readStoredTheme);
  const [system, setSystem] = useState(systemTheme);
  const theme: LandingTheme = stored ?? system;

  useEffect(() => {
    if (stored) return;
    const query = systemThemeQuery();
    if (!query) return;
    const onChange = () => setSystem(query.matches ? 'light' : 'dark');
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, [stored]);

  useEffect(() => {
    const html = document.documentElement;
    html.dataset.landingTheme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    const previous = meta?.getAttribute('content');
    meta?.setAttribute('content', THEME_COLOR[theme]);
    return () => {
      delete html.dataset.landingTheme;
      if (meta && previous != null) meta.setAttribute('content', previous);
    };
  }, [theme]);

  const toggle = useCallback(() => {
    const next: LandingTheme = theme === 'dark' ? 'light' : 'dark';
    const apply = () => {
      storeTheme(next);
      flushSync(() => setStored(next));
    };
    // A short cross-fade where supported; an instant switch with reduced motion.
    if (typeof document.startViewTransition === 'function' && !prefersReducedMotion()) document.startViewTransition(apply);
    else apply();
  }, [theme]);

  return { theme, toggle };
}
