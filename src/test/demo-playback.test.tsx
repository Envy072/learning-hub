import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen, within } from '@testing-library/react';
import { renderApp } from './utils';
import { DEMOS } from '../preview/demos';
import { interactionMessage, landingMessage, locationMessage, readyMessage, stepAppliedMessage, type PreviewView } from '../preview/protocol';
import { CHAPTER_FADE_MS, RESUME_AFTER_MS, TOUR, nextPosition, stepDuration } from '../components/landing/useDemoPlayback';

/** The Landing Page's product tour: loading, validated messages, automatic playback across chapters. */

type Callback = (entries: Array<Partial<IntersectionObserverEntry>>) => void;

/** IntersectionObserver that the test drives: `show(el, ratio)` reports an element's visibility. */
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

/** Sends a message to the Landing Page as if from `source`. */
const receive = (data: unknown, source: MessageEventSource | null, origin = window.location.origin) =>
  act(() => {
    window.dispatchEvent(new MessageEvent('message', { data, origin, source }));
  });

/** Renders the Landing Page and brings the tour's preview in: loaded, ready and (optionally) on screen. */
async function renderTour({ onScreen = true } = {}) {
  const io = mockIntersection();
  const result = renderApp({ route: '/' });
  await screen.findByRole('heading', { level: 1 });
  const region = document.getElementById('preview')!;
  io.show(region, 0.01);
  const frame = region.querySelector('iframe')!;
  const frameWindow = frame.contentWindow!;
  const postMessage = vi.spyOn(frameWindow, 'postMessage').mockImplementation(() => {});
  const stage = region.querySelector<HTMLElement>('[data-tour-stage]')!;
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'Date'] });
  receive(readyMessage(), frameWindow);
  if (onScreen) io.show(stage, 0.8);
  const sent = () => postMessage.mock.calls.map(([message]) => message);
  const last = () => postMessage.mock.lastCall?.[0];
  const status = () => within(region).getByTestId('tour-status').textContent;
  return { ...result, io, region, frame, frameWindow, postMessage, stage, sent, last, status };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Landing product tour', () => {
  it('loads as the section approaches, accepts only validated messages, and has no play or replay controls', async () => {
    const io = mockIntersection();
    renderApp({ route: '/' });
    await screen.findByRole('heading', { level: 1 });
    const region = document.getElementById('preview')!;
    expect(region.querySelector('iframe')).toBeNull();
    for (const name of [/^Play/, /^Pause/, /^Replay/, /Load the preview/]) expect(within(region).queryByRole('button', { name })).toBeNull();
    // Seven chapters, in tour order.
    const chapters = within(region).getByRole('list', { name: 'Product tour chapters' });
    expect(within(chapters).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(
      TOUR.map((view, i) => `Chapter ${i + 1} of 7: ${DEMOS[view].label}`),
    );

    io.show(region, 0.01);
    const frame = region.querySelector('iframe')!;
    expect(frame).toHaveAttribute('src', '/preview.html?view=dashboard');
    expect(frame.title).toMatch(/^Product tour: the Learning Hub demo/);
    expect(within(region).getByText('Loading the product tour…')).toBeInTheDocument();

    const frameWindow = frame.contentWindow!;
    const postMessage = vi.spyOn(frameWindow, 'postMessage').mockImplementation(() => {});
    // Wrong origin, wrong window, or an unknown shape: ignored.
    receive(readyMessage(), frameWindow, 'https://evil.example');
    receive(readyMessage(), window);
    receive({ source: 'learning-hub:preview', type: 'ready', extra: true }, null);
    expect(within(region).getByText('Loading the product tour…')).toBeInTheDocument();

    receive(readyMessage(), frameWindow);
    expect(within(region).queryByText('Loading the product tour…')).not.toBeInTheDocument();
    // Ready, but the stage itself is not on screen yet: nothing plays.
    expect(postMessage).not.toHaveBeenCalled();
    expect(within(region).getByTestId('tour-status')).toHaveTextContent('Starts when it comes into view');
    // A repeated "ready" from the same load changes nothing.
    receive(readyMessage(), frameWindow);
    expect(postMessage).not.toHaveBeenCalled();
    expect(within(region).getByRole('link', { name: /Open the full demo/ })).toHaveAttribute('href', '/dashboard');
  });

  it('plays every chapter in order by itself, fading between chapters, without reloading the preview', async () => {
    const { region, frame, frameWindow, sent, last, status } = await renderTour();
    expect(last()).toEqual(landingMessage('dashboard', 0));
    expect(status()).toMatch(/Playing automatically/);

    let position: { view: PreviewView; step: number } | null = { view: 'dashboard', step: 0 };
    const visited: string[] = [];
    while (position) {
      const { view, step } = position;
      visited.push(`${view}:${step}`);
      expect(within(region).getByRole('button', { name: new RegExp(`: ${DEMOS[view].label}$`) })).toHaveAttribute('aria-current', 'step');
      // Timing starts once the preview has shown the step.
      receive(stepAppliedMessage(view, step), frameWindow);
      act(() => vi.advanceTimersByTime(stepDuration(view, step)));
      position = nextPosition(view, step);
      if (position && position.view !== view) {
        // A new chapter is requested once the stage has faded.
        expect(region.querySelector('.lp-stage-veil')).toHaveAttribute('data-state', 'on');
        expect(last()).toEqual(landingMessage(view, step));
        act(() => vi.advanceTimersByTime(CHAPTER_FADE_MS));
      }
      if (position) expect(last()).toEqual(landingMessage(position.view, position.step));
    }

    const total = TOUR.reduce((n, view) => n + DEMOS[view].steps.length, 0);
    expect(visited).toHaveLength(total);
    expect(sent()).toHaveLength(total);
    expect(TOUR).toEqual(['dashboard', 'my-learning', 'catalogue', 'course', 'learning-path', 'calendar', 'development']);
    expect(status()).toMatch(/Tour complete/);
    // One iframe, never reloaded.
    expect(region.querySelectorAll('iframe')).toHaveLength(1);
    expect(region.querySelector('iframe')).toBe(frame);
    expect(frame).toHaveAttribute('src', '/preview.html?view=dashboard');
  });

  it('pauses off screen and in a background tab, keeping the time already spent on the step', async () => {
    const { io, stage, frameWindow, postMessage, last, status } = await renderTour();
    receive(stepAppliedMessage('dashboard', 0), frameWindow);
    act(() => vi.advanceTimersByTime(1000));
    io.show(stage, 0);
    act(() => vi.advanceTimersByTime(60_000));
    expect(postMessage).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
    // The status says so, rather than claiming the tour is playing.
    expect(status()).toMatch(/^Paused while off screen/);
    io.show(stage, 0.8);
    expect(status()).not.toMatch(/Paused/);

    const hidden = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    act(() => vi.advanceTimersByTime(60_000));
    expect(postMessage).toHaveBeenCalledTimes(1);
    expect(status()).toMatch(/^Paused while this tab is in the background/);
    hidden.mockReturnValue('visible');
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    act(() => vi.advanceTimersByTime(stepDuration('dashboard', 0) - 1000));
    expect(last()).toEqual(landingMessage('dashboard', 1));
    hidden.mockRestore();
  });

  it('hands the preview to the visitor while they use it, and resumes once they leave it', async () => {
    const { stage, frameWindow, postMessage, last, status, region } = await renderTour();
    receive(stepAppliedMessage('dashboard', 0), frameWindow);
    fireEvent.pointerEnter(stage);
    receive(interactionMessage(), frameWindow);
    // Where the visitor goes is followed, not overridden.
    receive(locationMessage('calendar'), frameWindow);
    expect(within(region).getByRole('button', { name: /: Calendar$/ })).toHaveAttribute('aria-current', 'step');
    expect(status()).toMatch(/Paused while you explore/);
    act(() => vi.advanceTimersByTime(60_000));
    expect(postMessage).toHaveBeenCalledTimes(1);

    // Leaving the preview starts the resume timer; using it again restarts it.
    fireEvent.pointerLeave(stage);
    act(() => vi.advanceTimersByTime(RESUME_AFTER_MS - 1000));
    receive(interactionMessage(), frameWindow);
    act(() => vi.advanceTimersByTime(RESUME_AFTER_MS - 1000));
    expect(postMessage).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(1000));
    expect(last()).toEqual(landingMessage('calendar', 0));
    expect(status()).toMatch(/Playing automatically/);
  });

  it('starts again with fresh demo data when a finished tour comes back into view', async () => {
    const { io, stage, region, frameWindow, last, status } = await renderTour();
    // Jump to the last chapter and play its steps to the end.
    fireEvent.click(within(region).getByRole('button', { name: /: Development$/ }));
    act(() => vi.advanceTimersByTime(CHAPTER_FADE_MS));
    expect(last()).toEqual(landingMessage('development', 0));
    const steps = DEMOS.development.steps.length;
    for (let step = 0; step < steps; step += 1) {
      receive(stepAppliedMessage('development', step), frameWindow);
      act(() => vi.advanceTimersByTime(stepDuration('development', step)));
    }
    expect(status()).toMatch(/Tour complete/);
    // Staying in view does not restart it; leaving and returning does.
    act(() => vi.advanceTimersByTime(60_000));
    io.show(stage, 0);
    io.show(stage, 0.8);
    act(() => vi.advanceTimersByTime(CHAPTER_FADE_MS));
    expect(last()).toEqual(landingMessage('dashboard', 0, true));
    expect(status()).toMatch(/Playing automatically/);
  });

  it('never advances by itself with reduced motion, and offers Previous and Next across chapters instead', async () => {
    reducedMotion();
    const { region, frameWindow, postMessage, last } = await renderTour();
    expect(last()).toEqual(landingMessage('dashboard', 0));
    receive(stepAppliedMessage('dashboard', 0), frameWindow);
    act(() => vi.advanceTimersByTime(60_000));
    expect(postMessage).toHaveBeenCalledTimes(1);
    expect(within(region).getByRole('status')).toHaveTextContent(`Step 1 of 5: ${DEMOS.dashboard.steps[0].title}`);

    const steps = within(region).getByRole('group', { name: 'Tour steps' });
    expect(within(steps).getByRole('button', { name: 'Previous' })).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(within(region).getByRole('button', { name: /: Dashboard$/ }));
    for (let i = 0; i < DEMOS.dashboard.steps.length; i += 1) fireEvent.click(within(steps).getByRole('button', { name: 'Next' }));
    // Past the last dashboard step, straight into My Learning (no fade with reduced motion).
    expect(last()).toEqual(landingMessage('my-learning', 0));
    fireEvent.click(within(steps).getByRole('button', { name: 'Previous' }));
    expect(last()).toEqual(landingMessage('dashboard', 4));
  });

  it('gives focus back when a step opens a dialog inside the preview', async () => {
    reducedMotion();
    const { region, frame, frameWindow } = await renderTour();
    fireEvent.click(within(region).getByRole('button', { name: /: Calendar$/ }));
    const next = within(within(region).getByRole('group', { name: 'Tour steps' })).getByRole('button', { name: 'Next' });
    fireEvent.click(next);
    fireEvent.click(next);
    next.focus();
    fireEvent.click(next);
    // The session dialog takes focus inside the preview…
    frame.focus();
    expect(document.activeElement).toBe(frame);
    receive(stepAppliedMessage('calendar', 3), frameWindow);
    // …and the Landing Page returns it to the control the visitor used.
    expect(next).toHaveFocus();
  });
});
