import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PreviewApp } from '../preview/PreviewApp';
import {
  interactionMessage,
  isSameOrigin,
  landingMessage,
  locationMessage,
  parseLandingMessage,
  parsePreviewMessage,
  readyMessage,
  stepAppliedMessage,
  viewForPath,
} from '../preview/protocol';
import { STORAGE_KEY } from '../lib/storage';

/** The Landing Page preview: in-memory state and a strictly validated message protocol. */

describe('preview message protocol', () => {
  it('accepts only the exact message shapes', () => {
    expect(parseLandingMessage(landingMessage('calendar'))).toEqual(landingMessage('calendar'));
    expect(parseLandingMessage(landingMessage('catalogue', 5, true))).toEqual(landingMessage('catalogue', 5, true));
    expect(parsePreviewMessage(readyMessage())).toEqual(readyMessage());
    expect(parsePreviewMessage(stepAppliedMessage('course', 4))).toEqual(stepAppliedMessage('course', 4));
    expect(parsePreviewMessage(interactionMessage())).toEqual(interactionMessage());
    expect(parsePreviewMessage(locationMessage(null))).toEqual(locationMessage(null));
    expect(parsePreviewMessage(locationMessage('catalogue'))).toEqual(locationMessage('catalogue'));

    for (const bad of [
      null,
      'navigate',
      [],
      { type: 'navigate', view: 'calendar' },
      { source: 'learning-hub:landing', type: 'navigate', view: 'settings' },
      { source: 'learning-hub:landing', type: 'navigate', view: 'toString' },
      { source: 'learning-hub:landing', type: 'navigate', view: '__proto__' },
      { source: 'learning-hub:landing', type: 'eval', view: 'calendar' },
      { source: 'learning-hub:preview', type: 'navigate', view: 'calendar' },
      // Steps must exist in that area's demonstration, and `fresh` must be a boolean.
      { source: 'learning-hub:landing', type: 'demo', view: 'calendar', step: 4, fresh: false },
      { source: 'learning-hub:landing', type: 'demo', view: 'calendar', step: -1, fresh: false },
      { source: 'learning-hub:landing', type: 'demo', view: 'calendar', step: 1.5, fresh: false },
      { source: 'learning-hub:landing', type: 'demo', view: 'calendar', step: '1', fresh: false },
      { source: 'learning-hub:landing', type: 'demo', view: 'calendar', step: 1 },
      { source: 'learning-hub:landing', type: 'demo', view: 'calendar', step: 1, fresh: 'yes' },
    ]) {
      expect(parseLandingMessage(bad)).toBeNull();
    }
    for (const bad of [
      null,
      { source: 'learning-hub:landing', type: 'ready' },
      { source: 'learning-hub:preview', type: 'location', view: '/profile' },
      { source: 'learning-hub:preview', type: 'location' },
      { source: 'learning-hub:preview', type: 'unknown' },
      { source: 'learning-hub:preview', type: 'step-applied', view: 'course', step: 9 },
      { source: 'learning-hub:landing', type: 'interaction' },
    ]) {
      expect(parsePreviewMessage(bad)).toBeNull();
    }
  });

  it('only trusts this site’s own origin', () => {
    expect(isSameOrigin(window.location.origin)).toBe(true);
    expect(isSameOrigin('https://example.com')).toBe(false);
    expect(isSameOrigin('null')).toBe(false);
  });

  it('maps routes to preview areas', () => {
    expect(viewForPath('/dashboard')).toBe('dashboard');
    expect(viewForPath('/courses/intro-sql')).toBe('course');
    expect(viewForPath('/my-learning')).toBe('my-learning');
    expect(viewForPath('/profile')).toBe('development');
    expect(viewForPath('/notifications')).toBeNull();
  });
});

describe('PreviewApp isolation', () => {
  const calls: Array<[string, unknown[]]> = [];
  beforeEach(() => {
    calls.length = 0;
    for (const method of ['setItem', 'removeItem', 'clear', 'getItem'] as const) {
      const original = Storage.prototype[method];
      vi.spyOn(Storage.prototype, method).mockImplementation(function (this: Storage, ...args: unknown[]) {
        calls.push([method, args]);
        return (original as (...a: unknown[]) => unknown).apply(this, args);
      } as never);
    }
  });
  afterEach(() => vi.restoreAllMocks());

  it('never reads, writes or clears browser storage while enrolling, navigating and resetting', async () => {
    // A saved demo the preview must neither read nor change.
    localStorage.setItem(STORAGE_KEY, '{"saved":"by the real demo"}');
    localStorage.setItem('learning-hub:sidebar-collapsed', 'true');
    calls.length = 0;
    const before = { ...localStorage };

    const user = userEvent.setup();
    render(<PreviewApp initialView="catalogue" />);
    await user.type(await screen.findByPlaceholderText('Search by title, skill or instructor'), 'sql');
    await user.click(await screen.findByRole('button', { name: 'Enrol in Introduction to SQL' }));
    expect(await screen.findByText('Enrolled successfully')).toBeInTheDocument();

    // Navigate inside the preview, then reset its demo data.
    await user.click(screen.getAllByRole('link', { name: 'Dashboard' })[0]);
    expect(await screen.findByRole('heading', { level: 1, name: /Yasin/ })).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: 'Reset demo data' })[0]);
    const dialog = screen.getByRole('dialog', { name: 'Reset demo data?' });
    await user.click(within(dialog).getByRole('button', { name: /Reset/ }));

    expect(calls).toEqual([]);
    expect({ ...localStorage }).toEqual(before);
  });

  it('starts from fresh seed data even when the real demo has saved changes', async () => {
    localStorage.setItem(STORAGE_KEY, 'not even valid JSON');
    render(<PreviewApp />);
    expect(await screen.findByRole('heading', { level: 1, name: /Yasin/ })).toBeInTheDocument();
    // A corrupt saved demo would show a repair notice in the real app; the preview never looks at it.
    expect(screen.queryByText(/repaired|could not be read/i)).not.toBeInTheDocument();
    expect(localStorage.getItem(STORAGE_KEY)).toBe('not even valid JSON');
  });
});

describe('PreviewApp bridge', () => {
  const post = (data: unknown, origin = window.location.origin, source: MessageEventSource | null = window) =>
    act(() => {
      window.dispatchEvent(new MessageEvent('message', { data, origin, source }));
    });

  it('navigates on a valid message from its parent and ignores everything else', async () => {
    render(<PreviewApp />);
    expect(await screen.findByRole('heading', { level: 1, name: /Yasin/ })).toBeInTheDocument();

    post(landingMessage('calendar'), 'https://evil.example');
    post(landingMessage('calendar'), window.location.origin, null);
    post({ source: 'learning-hub:landing', type: 'demo', view: '../profile', step: 0, fresh: false });
    post({ source: 'learning-hub:landing', type: 'navigate', view: 'calendar' });
    post({ type: 'navigate', view: 'calendar' });
    expect(screen.getByRole('heading', { level: 1, name: /Yasin/ })).toBeInTheDocument();

    // In the test document the preview is its own parent, standing in for the Landing Page.
    post(landingMessage('calendar'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Training Calendar' })).toBeInTheDocument();
  });

  it('keeps the browser URL unchanged', async () => {
    const url = window.location.href;
    const user = userEvent.setup();
    render(<PreviewApp initialView="catalogue" />);
    await user.type(await screen.findByPlaceholderText('Search by title, skill or instructor'), 'excel');
    expect(window.location.href).toBe(url);
  });
});

describe('PreviewApp demonstrations', () => {
  const post = (data: unknown) =>
    act(() => {
      window.dispatchEvent(new MessageEvent('message', { data, origin: window.location.origin, source: window }));
    });

  it('applies steps to the real application: routes, filters, links and buttons', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    // scrollIntoView would also scroll the Landing Page around the frame.
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView');
    render(<PreviewApp />);
    await screen.findByRole('heading', { level: 1, name: /Yasin/ });

    // Catalogue: search and filters through the URL, then a real course link.
    post(landingMessage('catalogue', 3));
    expect(await screen.findByText((_, el) => el?.tagName === 'P' && /^Showing 1 of 17 courses/.test(el.textContent ?? ''))).toBeInTheDocument();
    post(landingMessage('catalogue', 4));
    expect(await screen.findByRole('heading', { level: 1, name: 'Introduction to SQL' }, { timeout: 4000 })).toBeInTheDocument();

    // Course details: the "Complete next module" button moves the course from 40% to 60%.
    post(landingMessage('course', 0));
    const progress = async () => within(await screen.findByRole('region', { name: 'Your progress' })).getByText(/^\d+%$/).textContent;
    await screen.findByRole('heading', { level: 1, name: 'Spreadsheet Analysis Fundamentals' });
    expect(await progress()).toBe('40%');
    post(landingMessage('course', 4));
    await vi.waitFor(async () => expect(await progress()).toBe('60%'), { timeout: 4000 });
    // Going back a step restores that step's progress.
    post(landingMessage('course', 3));
    await vi.waitFor(async () => expect(await progress()).toBe('40%'));

    // Calendar: the event opens in the real details dialog.
    post(landingMessage('calendar', 3));
    expect(await screen.findByRole('dialog', { name: /Presenting with Impact/ })).toBeInTheDocument();
    post(landingMessage('calendar', 0, true));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    expect(setItem).not.toHaveBeenCalled();
    expect(scrollIntoView).not.toHaveBeenCalled();
    setItem.mockRestore();
    scrollIntoView.mockRestore();
  });

  it('reports applied steps and direct use to the Landing Page', async () => {
    const parent = { postMessage: vi.fn() };
    vi.spyOn(window, 'parent', 'get').mockReturnValue(parent as unknown as Window);
    render(<PreviewApp />);
    await screen.findByRole('heading', { level: 1, name: /Yasin/ });
    act(() => {
      window.dispatchEvent(new MessageEvent('message', { data: landingMessage('learning-path', 1), origin: window.location.origin, source: parent as unknown as Window }));
    });
    await vi.waitFor(() => expect(parent.postMessage).toHaveBeenCalledWith(stepAppliedMessage('learning-path', 1), window.location.origin), { timeout: 4000 });
    expect(document.querySelector('[data-demo-spotlight]')).toHaveAttribute('aria-hidden', 'true');

    parent.postMessage.mockClear();
    act(() => {
      window.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    });
    expect(parent.postMessage).toHaveBeenCalledWith(interactionMessage(), window.location.origin);
    vi.restoreAllMocks();
  });
});

describe('PreviewApp when embedded', () => {
  it('announces "ready" once per load, and reports each move to the Landing Page', async () => {
    const parent = { postMessage: vi.fn() };
    vi.spyOn(window, 'parent', 'get').mockReturnValue(parent as unknown as Window);
    const user = userEvent.setup();
    render(<PreviewApp />);
    expect(await screen.findByRole('heading', { level: 1, name: /Yasin/ })).toBeInTheDocument();
    await user.click(screen.getAllByRole('link', { name: 'Calendar' })[0]);
    expect(await screen.findByRole('heading', { level: 1, name: 'Training Calendar' })).toBeInTheDocument();
    await user.click(screen.getAllByRole('link', { name: 'Learning Path' })[0]);
    expect(await screen.findByRole('heading', { level: 1, name: 'Learning Path' })).toBeInTheDocument();

    const sent = parent.postMessage.mock.calls.map(([message, origin]) => {
      expect(origin).toBe(window.location.origin);
      return message;
    });
    expect(sent.filter((m) => m.type === 'ready')).toHaveLength(1);
    expect(sent.filter((m) => m.type === 'location').map((m) => m.view)).toEqual(['dashboard', 'calendar', 'learning-path']);
  });
});
