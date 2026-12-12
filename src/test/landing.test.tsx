import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, screen, within } from '@testing-library/react';
import { renderApp } from './utils';

/** Landing Page at `/` and the dashboard route migration to `/dashboard`. */

describe('Landing Page', () => {
  it('renders at / outside the application shell', async () => {
    renderApp({ route: '/' });
    const heading = await screen.findByRole('heading', { level: 1 });
    expect(heading).toHaveTextContent('Know what to learn next. And how far you’ve come.');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    // No sidebar, user menu or demo-user greeting: the landing page is public.
    expect(screen.queryByRole('navigation', { name: 'Main navigation' })).not.toBeInTheDocument();
    expect(screen.queryByText(/Yasin/)).not.toBeInTheDocument();
    expect(document.title).toBe('Learning Hub');
  });

  it('points every “Open the demo” call to action at the dashboard', async () => {
    renderApp({ route: '/' });
    const ctas = await screen.findAllByRole('link', { name: /Open the demo/ });
    expect(ctas.length).toBeGreaterThanOrEqual(3);
    for (const cta of ctas) expect(cta).toHaveAttribute('href', '/dashboard');
  });

  it('opens the dashboard from the hero call to action', async () => {
    const { user } = renderApp({ route: '/' });
    const hero = (await screen.findByRole('heading', { level: 1 })).closest('section')!;
    await user.click(within(hero).getByRole('link', { name: /Open the demo/ }));
    expect(await screen.findByRole('heading', { level: 1, name: /Yasin/ })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument();
  });

  it('has a skip link and in-page links that resolve to sections', async () => {
    const { container } = renderApp({ route: '/' });
    const skip = await screen.findByRole('link', { name: 'Skip to main content' });
    expect(container.querySelector(skip.getAttribute('href')!)).toBeInTheDocument();
    const sectionNav = screen.getByRole('navigation', { name: 'Landing page sections' });
    for (const link of within(sectionNav).getAllByRole('link')) {
      const target = container.querySelector(link.getAttribute('href')!);
      expect(target).toBeInTheDocument();
      expect(target!.tagName.toLowerCase()).toBe('section');
    }
  });

  it('uses real screenshots with alt text and fixed dimensions, all lazy-loaded below the live hero', async () => {
    renderApp({ route: '/' });
    await screen.findByRole('heading', { level: 1 });
    const images = screen.getAllByRole('img').filter((img) => img.tagName === 'IMG');
    // The product tour's poster (until the preview loads) and the access journey; the hero is a live view.
    expect(images).toHaveLength(2);
    for (const img of images) {
      expect(img.getAttribute('src')).toMatch(/^\/screenshots\/[a-z-]+\.png$/);
      expect(img).toHaveAttribute('width', '1440');
      expect(img).toHaveAttribute('height', '900');
      expect(img.getAttribute('alt')!.length).toBeGreaterThan(20);
      expect(img).toHaveAttribute('loading', 'lazy');
    }
  });

  it('states the demo scope plainly', async () => {
    renderApp({ route: '/' });
    expect(await screen.findByText(/Frontend-only prototype · Fictional demo data/)).toBeInTheDocument();
    const scope = screen.getByRole('heading', { name: 'What this is, and what it isn’t' }).closest('section')!;
    expect(scope).toHaveAttribute('id', 'about');
    expect(scope).toHaveTextContent('Connected to a backend, accounts or authentication');
    expect(scope).toHaveTextContent('every person, course and record is fictional');
  });
});

describe('Dashboard route migration', () => {
  it('serves the dashboard at /dashboard and marks it current in the navigation', async () => {
    renderApp({ route: '/dashboard' });
    expect(await screen.findByRole('heading', { level: 1, name: /Yasin/ })).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Dashboard' });
    expect(link).toHaveAttribute('href', '/dashboard');
    expect(link).toHaveAttribute('aria-current', 'page');
  });

  it('sends “Go to dashboard” on the not-found page to /dashboard', async () => {
    renderApp({ route: '/no-such-page' });
    expect(await screen.findByRole('link', { name: 'Go to dashboard' })).toHaveAttribute('href', '/dashboard');
  });

  it('serves phone-sized captures of every screenshot below 640 px', async () => {
    renderApp({ route: '/' });
    await screen.findByRole('heading', { level: 1 });
    const sources = [...document.querySelectorAll('main picture source')];
    expect(sources.map((s) => s.getAttribute('srcset'))).toEqual(['/screenshots/mobile-dashboard.png', '/screenshots/access-restricted-mobile.png']);
    for (const source of sources) expect(source).toHaveAttribute('media', '(max-width: 639px)');
  });

  describe('header call to action on small screens', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('is hidden while the hero call to action is on screen and returns once it scrolls away', async () => {
      type Callback = (entries: Array<Partial<IntersectionObserverEntry>>) => void;
      const callbacks = new Map<Element, Callback>();
      vi.stubGlobal(
        'IntersectionObserver',
        class {
          callback: Callback;
          constructor(callback: Callback) {
            this.callback = callback;
          }
          observe(el: Element) {
            callbacks.set(el, this.callback);
          }
          unobserve() {}
          disconnect() {}
        },
      );
      renderApp({ route: '/' });
      const header = await screen.findByRole('banner');
      const headerCta = within(header).getByRole('link', { name: 'Open the demo' });
      const heroCta = within(document.getElementById('top')!).getByRole('link', { name: /Open the demo/ });
      const notify: Callback = (entries) => callbacks.get(heroCta)!(entries);
      // Hidden from the first render, so the first screen never shows two identical buttons.
      expect(headerCta).toHaveClass('max-md:invisible');
      act(() => notify([{ isIntersecting: false }]));
      expect(headerCta).not.toHaveClass('max-md:invisible');
      act(() => notify([{ isIntersecting: true }]));
      expect(headerCta).toHaveClass('max-md:invisible');
    });

    it('stays visible when IntersectionObserver is unavailable', async () => {
      vi.stubGlobal('IntersectionObserver', undefined);
      renderApp({ route: '/' });
      const header = await screen.findByRole('banner');
      expect(within(header).getByRole('link', { name: 'Open the demo' })).not.toHaveClass('max-md:invisible');
    });
  });
});
