/**
 * Landing Page theme preference. Stored under its own key, separate from the application's saved
 * state (`learning-hub:state`), and never applied outside the Landing Page.
 * The inline script in index.html repeats this logic so the first paint already uses the right theme.
 */
export type LandingTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'learning-hub:landing-theme';

/** Browser UI colour (`<meta name="theme-color">`) for each theme: the page background. */
export const THEME_COLOR: Record<LandingTheme, string> = { dark: '#07092e', light: '#fdfdfd' };

const LIGHT_QUERY = '(prefers-color-scheme: light)';

/** The visitor's explicit choice, if any. Invalid or unreadable values count as no choice. */
export function readStoredTheme(): LandingTheme | null {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

export function storeTheme(theme: LandingTheme): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    /* The choice still applies for this visit. */
  }
}

export function systemThemeQuery(): MediaQueryList | null {
  return typeof window.matchMedia === 'function' ? window.matchMedia(LIGHT_QUERY) : null;
}

/** Light when the system asks for it; otherwise the dark theme. */
export function systemTheme(): LandingTheme {
  return systemThemeQuery()?.matches ? 'light' : 'dark';
}
