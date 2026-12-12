import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { ToastProvider } from '../context/ToastProvider';
import { AppStateProvider } from '../context/AppStateProvider';
import { AppRoutes } from '../AppRoutes';
import { createSeedState } from '../data/seed';
import css from '../index.css?raw';
import { renderApp } from './utils';
import { THEME_STORAGE_KEY } from '../components/landing/theme';
import { INTRO_SESSION_KEY } from '../components/landing/motion';
import { STORAGE_KEY } from '../lib/storage';
import { NAV } from '../components/landing/content';
import { STRIPE_PALETTE } from '../components/landing/palette';

/** Landing Page theme, navigation menu, card dialogs, motion and the live preview. */

type Listener = () => void;

/** matchMedia with controllable answers; `set` changes a query's answer and notifies listeners. */
function mockMatchMedia(initial: Record<string, boolean>) {
  const answers = { ...initial };
  const listeners = new Map<string, Set<Listener>>();
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      return answers[query] ?? false;
    },
    media: query,
    addEventListener: (_: string, fn: Listener) => {
      if (!listeners.has(query)) listeners.set(query, new Set());
      listeners.get(query)!.add(fn);
    },
    removeEventListener: (_: string, fn: Listener) => listeners.get(query)?.delete(fn),
  }));
  return {
    set(query: string, value: boolean) {
      answers[query] = value;
      act(() => listeners.get(query)?.forEach((fn) => fn()));
    },
  };
}

const LIGHT = '(prefers-color-scheme: light)';
const REDUCE = '(prefers-reduced-motion: reduce)';
const landingRoot = () => document.querySelector<HTMLElement>('.landing')!;

afterEach(() => vi.unstubAllGlobals());

describe('Landing theme', () => {
  it('follows the system preference until the visitor chooses, then remembers the choice separately', async () => {
    const media = mockMatchMedia({ [LIGHT]: false });
    const { user } = renderApp({ route: '/' });
    await screen.findByRole('heading', { level: 1 });
    const saved = localStorage.getItem(STORAGE_KEY);
    expect(landingRoot()).toHaveAttribute('data-theme', 'dark');
    expect(document.documentElement.dataset.landingTheme).toBe('dark');

    media.set(LIGHT, true);
    expect(landingRoot()).toHaveAttribute('data-theme', 'light');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    expect(landingRoot()).toHaveAttribute('data-theme', 'dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    // An explicit choice wins over later system changes.
    media.set(LIGHT, false);
    media.set(LIGHT, true);
    expect(landingRoot()).toHaveAttribute('data-theme', 'dark');
    // The application's saved state is never touched.
    expect(localStorage.getItem(STORAGE_KEY)).toBe(saved);
  });

  it('uses a stored choice and ignores invalid stored values', async () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'light');
    const first = renderApp({ route: '/' });
    await screen.findByRole('heading', { level: 1 });
    expect(landingRoot()).toHaveAttribute('data-theme', 'light');
    first.unmount();

    localStorage.setItem(THEME_STORAGE_KEY, 'purple');
    renderApp({ route: '/' });
    await screen.findByRole('heading', { level: 1 });
    expect(landingRoot()).toHaveAttribute('data-theme', 'dark');
  });

  it('removes its page-level theme when the visitor opens the demo', async () => {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = '#14213d';
    document.head.append(meta);
    const { user } = renderApp({ route: '/' });
    const hero = (await screen.findByRole('heading', { level: 1 })).closest('section')!;
    expect(meta.content).toBe('#07092e');
    await user.click(within(hero).getByRole('link', { name: /Open the demo/ }));
    await screen.findByRole('heading', { level: 1, name: /Yasin/ });
    expect(document.documentElement.dataset.landingTheme).toBeUndefined();
    expect(meta.content).toBe('#14213d');
    expect(document.querySelector('[data-theme]')).toBeNull();
    meta.remove();
  });

  it('keeps every text pairing at WCAG AA contrast in both themes and in the Engineering band', () => {
    const palette = Object.fromEntries([...css.matchAll(/--stripe-([a-z-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
    const block = (selector: string) => {
      const start = css.indexOf(`${selector} {`) === -1 ? css.indexOf(`${selector},`) : css.indexOf(`${selector} {`);
      expect(start).toBeGreaterThan(-1);
      const body = css.slice(start, css.indexOf('}', start));
      // Values are either hex colours or references to the Stripe palette.
      return Object.fromEntries(
        [...body.matchAll(/--lp-([a-z0-9-]+):\s*(#[0-9a-f]{6}|var\(--stripe-([a-z-]+)\))/gi)].map((m) => [m[1], m[3] ? palette[m[3]] : m[2]]),
      );
    };
    const dark = block('.landing[data-theme="dark"]');
    const light = { ...dark, ...block('.landing[data-theme="light"]') };
    const band = { ...dark, ...block('.landing .lp-band-night') };
    const darkBand = { ...band, ...block('.landing[data-theme="dark"] .lp-band-night') };
    const luminance = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a: string, b: string) => {
      const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
      return (x + 0.05) / (y + 0.05);
    };
    const pairs: Array<[string, string[]]> = [
      ['fg', ['bg', 'bg-alt', 'surface', 'surface-2']],
      ['fg-muted', ['bg', 'bg-alt', 'surface', 'surface-2']],
      ['fg-subtle', ['bg', 'bg-alt', 'surface']],
      ['accent', ['bg', 'bg-alt', 'surface']],
      ['on-primary', ['primary', 'primary-hover']],
    ];
    for (const [name, theme] of [
      ['dark', dark],
      ['light', light],
      ['engineering band, light page', band],
      ['engineering band, dark page', darkBand],
    ] as const) {
      for (const [text, backgrounds] of pairs) {
        for (const background of backgrounds) {
          expect(theme[text], `${name}: --lp-${text}`).toMatch(/^#[0-9a-f]{6}$/i);
          expect(ratio(theme[text], theme[background]), `${name}: ${text} on ${background}`).toBeGreaterThanOrEqual(4.5);
        }
      }
      // Focus rings are non-text: 3:1.
      for (const background of ['bg', 'bg-alt', 'surface']) {
        expect(ratio(theme.focus, theme[background]), `${name}: focus on ${background}`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('defines every colour of the Stripe study palette exactly once, and uses each one', () => {
    expect(STRIPE_PALETTE).toHaveLength(20);
    expect(STRIPE_PALETTE.filter((c) => c.source === 'study').map((c) => c.hex)).toEqual(['#FDFDFD', '#F5F7FA', '#2B17F2', '#010359', '#5F5BD0', '#07092E']);
    for (const colour of STRIPE_PALETTE) {
      const definitions = [...css.matchAll(new RegExp(`--stripe-${colour.token}:\\s*(#[0-9a-f]{6});`, 'gi'))];
      expect(definitions, `--stripe-${colour.token}`).toHaveLength(1);
      expect(definitions[0][1].toUpperCase()).toBe(colour.hex);
      expect(css.includes(`var(--stripe-${colour.token})`), `--stripe-${colour.token} is used`).toBe(true);
    }
  });
});

describe('Landing mobile menu', () => {
  it('opens with focus on the first link, closes on Escape and returns focus to the button', async () => {
    const { user } = renderApp({ route: '/' });
    const header = await screen.findByRole('banner');
    const button = within(header).getByRole('button', { name: 'Menu' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(document.getElementById('landing-menu')).toBeNull();

    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    const menu = document.getElementById('landing-menu')!;
    expect(within(menu).getByRole('link', { name: 'Overview' })).toHaveFocus();
    expect(within(menu).getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(NAV.map((item) => item.href).concat('/dashboard'));
    expect(within(menu).getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument();
    expect(within(menu).getByRole('link', { name: /Open the demo/ })).toHaveAttribute('href', '/dashboard');

    await user.keyboard('{Escape}');
    expect(document.getElementById('landing-menu')).toBeNull();
    expect(button).toHaveFocus();
  });

  it('closes after choosing a link and on a click outside', async () => {
    const { user } = renderApp({ route: '/' });
    const button = within(await screen.findByRole('banner')).getByRole('button', { name: 'Menu' });
    await user.click(button);
    await user.click(within(document.getElementById('landing-menu')!).getByRole('link', { name: 'About' }));
    expect(button).toHaveAttribute('aria-expanded', 'false');

    await user.click(button);
    fireEvent.pointerDown(screen.getByRole('heading', { level: 1 }));
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('Landing card dialogs', () => {
  it('opens details in a themed dialog, traps focus and returns focus to the card', async () => {
    const { user } = renderApp({ route: '/' });
    await screen.findByRole('heading', { level: 1 });
    const trigger = screen.getByRole('button', { name: 'Learn more: Which training is mandatory, and when is it due?' });
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
    await user.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Which training is mandatory, and when is it due?' });
    expect(landingRoot()).toContainElement(dialog);
    expect(within(dialog).getByRole('link', { name: /Open the calendar/ })).toHaveAttribute('href', '/calendar');
    expect(within(dialog).getByRole('img')).toHaveAttribute('src', '/screenshots/learning-calendar.png');
    for (let i = 0; i < 4; i += 1) {
      await user.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
    expect(document.body.style.overflow).toBe('hidden');

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(document.body.style.overflow).toBe('');
  });

  it('closes from the close button and the backdrop', async () => {
    const { user } = renderApp({ route: '/' });
    await screen.findByRole('heading', { level: 1 });
    await user.click(screen.getByRole('button', { name: 'Learn more: Several tabs, kept in sync' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Learn more: Validated persistence' }));
    await user.click(document.querySelector('.lp-dialog-backdrop')!);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('Landing motion', () => {
  it('plays the entrance once per tab session', async () => {
    const first = renderApp({ route: '/' });
    await screen.findByRole('heading', { level: 1 });
    expect(landingRoot()).toHaveAttribute('data-intro', 'play');
    expect(sessionStorage.getItem(INTRO_SESSION_KEY)).toBe('1');
    first.unmount();

    renderApp({ route: '/' });
    await screen.findByRole('heading', { level: 1 });
    expect(landingRoot()).toHaveAttribute('data-intro', 'off');
  });

  it('never plays with reduced motion, and never hides content for reveals', async () => {
    mockMatchMedia({ [REDUCE]: true });
    renderApp({ route: '/' });
    await screen.findByRole('heading', { level: 1 });
    expect(landingRoot()).toHaveAttribute('data-intro', 'off');
    expect(document.querySelector('[data-reveal="pending"]')).toBeNull();
  });

  it('only hides content below the fold, and reveals each element once', async () => {
    type Callback = (entries: Array<Partial<IntersectionObserverEntry>>) => void;
    const observers = new Map<Element, Callback>();
    const unobserve = vi.fn();
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        callback: Callback;
        constructor(callback: Callback) {
          this.callback = callback;
        }
        observe(el: Element) {
          observers.set(el, this.callback);
        }
        unobserve = unobserve;
        disconnect() {}
      },
    );
    // Everything after the hero starts below the fold.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return { top: this.closest('#top') ? 100 : 5000 } as DOMRect;
    });
    renderApp({ route: '/' });
    await screen.findByRole('heading', { level: 1 });
    const pending = [...document.querySelectorAll<HTMLElement>('[data-reveal="pending"]')];
    expect(pending.length).toBeGreaterThan(5);
    expect(pending.every((el) => !el.closest('#top'))).toBe(true);

    act(() => observers.get(pending[0])!([{ isIntersecting: true, target: pending[0] }]));
    expect(pending[0]).toHaveAttribute('data-reveal', 'shown');
    expect(unobserve).toHaveBeenCalledWith(pending[0]);
    vi.restoreAllMocks();
  });
});

describe('Landing scroll restoration', () => {
  let y = 0;
  const scrollTo = vi.fn();
  function BackButton() {
    const navigate = useNavigate();
    return (
      <button type="button" onClick={() => navigate(-1)}>
        Test: back
      </button>
    );
  }
  function renderWithBack() {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <AppStateProvider initialState={createSeedState()}>
          <MemoryRouter initialEntries={['/']}>
            <AppRoutes />
            <BackButton />
          </MemoryRouter>
        </AppStateProvider>
      </ToastProvider>,
    );
    return user;
  }
  beforeEach(() => {
    y = 0;
    scrollTo.mockReset();
    vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => y);
    vi.spyOn(window, 'scrollTo').mockImplementation(scrollTo);
  });

  it('returns to the position the visitor left when the browser’s own restoration falls short', async () => {
    const user = renderWithBack();
    const hero = (await screen.findByRole('heading', { level: 1 })).closest('section')!;
    expect(scrollTo).not.toHaveBeenCalled();
    y = 2400;
    await user.click(within(hero).getByRole('link', { name: /Open the demo/ }));
    await screen.findByRole('heading', { level: 1, name: /Yasin/ });
    // The browser restores while the shorter dashboard is still shown, so the position is clamped.
    y = 1982;
    scrollTo.mockReset();
    await user.click(screen.getByRole('button', { name: 'Test: back' }));
    await screen.findByRole('heading', { level: 1, name: /Know what to learn next/ });
    expect(scrollTo).toHaveBeenCalledWith({ top: 2400, behavior: 'instant' });
  });

  it('leaves a correct browser restoration alone', async () => {
    const user = renderWithBack();
    const hero = (await screen.findByRole('heading', { level: 1 })).closest('section')!;
    y = 600;
    await user.click(within(hero).getByRole('link', { name: /Open the demo/ }));
    await screen.findByRole('heading', { level: 1, name: /Yasin/ });
    scrollTo.mockReset();
    await user.click(screen.getByRole('button', { name: 'Test: back' }));
    await screen.findByRole('heading', { level: 1, name: /Know what to learn next/ });
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
