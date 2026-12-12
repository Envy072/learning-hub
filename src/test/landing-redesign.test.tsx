import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { renderApp } from './utils';
import { PreviewApp } from '../preview/PreviewApp';
import { landingMessage, stepAppliedMessage } from '../preview/protocol';
import { AUTOMATED_TESTS, NAV } from '../components/landing/content';
import { createSeedState } from '../data/seed';
import { computeStats } from '../lib/courses';
import { STRIPE_PALETTE } from '../components/landing/palette';

/** The redesigned Landing Page: navigation, hero live view, journey section, relocated figures, new tour chapters. */

type Callback = (entries: Array<Partial<IntersectionObserverEntry>>) => void;

function mockIntersection() {
  const observers = new Map<Element, Callback[]>();
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      callback: Callback;
      constructor(callback: Callback) {
        this.callback = callback;
      }
      observe(el: Element) {
        observers.set(el, [...(observers.get(el) ?? []), this.callback]);
      }
      unobserve() {}
      disconnect() {}
    },
  );
  return {
    show(el: Element, ratio: number) {
      act(() => observers.get(el)?.forEach((cb) => cb([{ target: el, isIntersecting: ratio > 0, intersectionRatio: ratio }])));
    },
  };
}

function reducedMotion() {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(prefers-reduced-motion: reduce)',
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
}

/** Advances fake time in small steps, letting React schedule each next timer in between. */
function advance(ms: number, step = 100) {
  for (let t = 0; t < ms; t += step) act(() => vi.advanceTimersByTime(step));
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Landing navigation', () => {
  it('links six distinct sections, in page order, and marks the one being read', async () => {
    const io = mockIntersection();
    const { container } = renderApp({ route: '/' });
    await screen.findByRole('heading', { level: 1 });
    expect(NAV.map((item) => item.label)).toEqual(['Overview', 'Journey', 'Product tour', 'Features', 'Engineering', 'About']);
    const targets = NAV.map((item) => container.querySelector<HTMLElement>(item.href)!);
    expect(new Set(targets).size).toBe(NAV.length);
    // Page order matches the navigation order.
    for (let i = 1; i < targets.length; i += 1) {
      expect(targets[i - 1].compareDocumentPosition(targets[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }

    const nav = within(screen.getByRole('banner')).getByRole('navigation', { name: 'Landing page sections' });
    expect(within(nav).queryByRole('link', { current: 'location' })).toBeNull();
    io.show(document.getElementById('journey')!, 0.1);
    expect(within(nav).getByRole('link', { name: 'Journey' })).toHaveAttribute('aria-current', 'location');
    // When two sections touch the reading line, the later one wins; leaving it hands back to the earlier.
    io.show(document.getElementById('product')!, 0.1);
    expect(within(nav).getByRole('link', { name: 'Product tour' })).toHaveAttribute('aria-current', 'location');
    expect(within(nav).getByRole('link', { name: 'Journey' })).not.toHaveAttribute('aria-current');
    io.show(document.getElementById('product')!, 0);
    expect(within(nav).getByRole('link', { name: 'Journey' })).toHaveAttribute('aria-current', 'location');
  });
});

describe('Landing hero', () => {
  it('shows a short two-tone headline with the idea beside it, and no project figures', async () => {
    renderApp({ route: '/' });
    const heading = await screen.findByRole('heading', { level: 1 });
    expect(heading.textContent!.length).toBeLessThan(60);
    const hero = document.getElementById('top')!;
    expect(hero).toHaveTextContent('Courses, progress, deadlines and the learning path in one employee portal');
    // The project's figures live where they explain something, not over the hero.
    expect(hero).not.toHaveTextContent(String(AUTOMATED_TESTS));
    expect(hero).not.toHaveTextContent('screen widths');
    expect(within(hero).getByRole('link', { name: 'Watch the product tour' })).toHaveAttribute('href', '#product');
  });

  it('plays a live story on real demo data: a module is completed and overall progress moves', async () => {
    const io = mockIntersection();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    renderApp({ route: '/' });
    await act(async () => {});
    const hero = document.getElementById('top')!;
    const figure = hero.querySelector('figure')!;
    const seed = createSeedState(new Date());
    const before = computeStats(seed.enrolments).overallProgress;
    const toast = () => figure.querySelector('.lp-toast')!;
    const steps = within(figure).getByRole('list');
    expect(within(steps).getAllByRole('listitem')[0]).toHaveAttribute('aria-current', 'step');
    expect(figure).toHaveTextContent(`${before}%`);
    expect(toast()).toHaveAttribute('data-shown', 'false');

    // Nothing moves until the view is on screen.
    act(() => vi.advanceTimersByTime(10_000));
    expect(toast()).toHaveAttribute('data-shown', 'false');
    io.show(figure, 0.6);
    act(() => vi.advanceTimersByTime(2800));
    expect(toast()).toHaveAttribute('data-shown', 'true');
    expect(within(steps).getAllByRole('listitem')[1]).toHaveAttribute('aria-current', 'step');
    const after = Number(figure.querySelector('.lp-ring')!.closest('div')!.parentElement!.textContent!.match(/(\d+)%/)![1]);
    expect(after).toBeGreaterThan(before);
    expect(figure.querySelector('figcaption')).toHaveTextContent(`from ${before}% to ${after}%`);

    // Pointing at it holds the story where it is.
    fireEvent.pointerEnter(figure);
    act(() => vi.advanceTimersByTime(60_000));
    expect(within(steps).getAllByRole('listitem')[1]).toHaveAttribute('aria-current', 'step');
    fireEvent.pointerLeave(figure);
    act(() => vi.advanceTimersByTime(3200));
    expect(within(steps).getAllByRole('listitem')[2]).toHaveAttribute('aria-current', 'step');

    // It stops for good after a few loops, on the updated state.
    advance(120_000, 500);
    expect(vi.getTimerCount()).toBe(0);
    expect(toast()).toHaveAttribute('data-shown', 'true');
  });

  it('stays still with reduced motion', async () => {
    reducedMotion();
    const io = mockIntersection();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    renderApp({ route: '/' });
    await act(async () => {});
    const figure = document.getElementById('top')!.querySelector('figure')!;
    io.show(figure, 0.6);
    act(() => vi.advanceTimersByTime(60_000));
    expect(figure.querySelector('.lp-toast')).toHaveAttribute('data-shown', 'false');
  });
});

describe('Landing journey section', () => {
  it('runs each stage’s glimpse of the interface as it comes into view, with its demo-data figure', async () => {
    const io = mockIntersection();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    renderApp({ route: '/' });
    await act(async () => {});
    const journey = document.getElementById('journey')!;
    const stages = within(journey).getAllByRole('listitem').filter((li) => li.parentElement?.tagName === 'OL' && li.parentElement.parentElement?.parentElement === journey.firstElementChild);
    expect(stages).toHaveLength(3);
    expect(journey).toHaveTextContent('17demo courses across 7 categories');
    expect(journey).toHaveTextContent('5milestones on the demo learning path');
    expect(within(journey).getAllByText('Demo data')).toHaveLength(3);

    const [find, progress] = stages;
    expect(find).toHaveTextContent('Showing 17 of 17 courses');
    io.show(find, 0.6);
    advance(5000);
    // The real catalogue filter: "data", Data & Analytics, Intermediate leaves one course.
    expect(find).toHaveTextContent('Showing 1 of 17 courses');
    expect(find).toHaveTextContent('Introduction to SQL');

    expect(progress).toHaveTextContent('40%');
    io.show(progress, 0.6);
    advance(3000);
    expect(progress).toHaveTextContent('60%');
  });

  it('shows each stage’s final state straight away with reduced motion', async () => {
    reducedMotion();
    renderApp({ route: '/' });
    await screen.findByRole('heading', { level: 1 });
    const journey = document.getElementById('journey')!;
    expect(journey).toHaveTextContent('Showing 1 of 17 courses');
    expect(journey).toHaveTextContent('60%');
    expect(journey).toHaveTextContent(/Next: (continue|start|enrol in)/);
  });
});

describe('Landing figures and colour', () => {
  it('shows the quality figures in Engineering, on the night band', async () => {
    renderApp({ route: '/' });
    await screen.findByRole('heading', { level: 1 });
    const engineering = document.getElementById('engineering')!;
    expect(engineering).toHaveClass('lp-band-night');
    expect(engineering).toHaveTextContent(`automated tests, run before every commit${AUTOMATED_TESTS}`);
    expect(engineering).toHaveTextContent('screen widths checked, 320–1440 px, in both themes8');
  });

  it('documents a source and a use for every palette colour', () => {
    for (const colour of STRIPE_PALETTE) {
      expect(colour.hex).toMatch(/^#[0-9A-F]{6}$/);
      expect(colour.origin.length).toBeGreaterThan(5);
      expect(colour.use.length).toBeGreaterThan(5);
    }
    expect(new Set(STRIPE_PALETTE.map((c) => c.hex)).size).toBe(STRIPE_PALETTE.length);
  });

  it('keeps the bridge into the features as part of the Features section', async () => {
    renderApp({ route: '/' });
    await screen.findByRole('heading', { level: 1 });
    const features = document.getElementById('features')!;
    expect(within(features).getByRole('heading', { name: /A way forward, not a dead end/ })).toBeInTheDocument();
    expect(within(features).getByRole('link', { name: /Try the access request/ })).toHaveAttribute('href', '/team-reports');
    expect(within(features).getByRole('heading', { name: /Also included/ })).toBeInTheDocument();
  });
});

describe('Product tour chapters in the preview', () => {
  it('applies the My Learning and Development steps to the real application', async () => {
    const parent = { postMessage: vi.fn() };
    vi.spyOn(window, 'parent', 'get').mockReturnValue(parent as unknown as Window);
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    render(<PreviewApp />);
    await screen.findByRole('heading', { level: 1, name: /Yasin/ });
    const post = (data: unknown) =>
      act(() => {
        window.dispatchEvent(new MessageEvent('message', { data, origin: window.location.origin, source: parent as unknown as Window }));
      });

    post(landingMessage('my-learning', 1));
    expect(await screen.findByRole('heading', { level: 1, name: 'My Learning' })).toBeInTheDocument();
    await vi.waitFor(() => expect(screen.getByRole('tab', { name: /In progress/ })).toHaveAttribute('aria-selected', 'true'), { timeout: 4000 });
    await vi.waitFor(() => expect(parent.postMessage).toHaveBeenCalledWith(stepAppliedMessage('my-learning', 1), window.location.origin), { timeout: 4000 });

    post(landingMessage('development', 2));
    expect(await screen.findByRole('heading', { name: 'Development goals' })).toBeInTheDocument();
    await vi.waitFor(() => expect(parent.postMessage).toHaveBeenCalledWith(stepAppliedMessage('development', 2), window.location.origin), { timeout: 4000 });

    // The tour ends back on the dashboard, with the module completed in the course chapter counted.
    post(landingMessage('development', 4));
    await screen.findByRole('heading', { level: 1, name: /Yasin/ });
    await vi.waitFor(() => expect(parent.postMessage).toHaveBeenCalledWith(stepAppliedMessage('development', 4), window.location.origin), { timeout: 4000 });
    expect(setItem).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });
});
