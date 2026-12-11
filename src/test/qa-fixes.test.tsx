import { describe, expect, it } from 'vitest';
import { act, screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { readStoredState, renderApp } from './utils';
import { createSeedState } from '../data/seed';
import { appReducer } from '../context/appState';
import { menuItemClasses } from '../components/ui/styles';
import { STORAGE_KEY, readRevisions, serialiseState } from '../lib/storage';
import type { AppState } from '../types';

/** Regression tests for the Phase 4 final-QA findings (F-01 – F-07). */

/** Activates a control the way a keyboard user does: focus it, press Enter. */
async function activate(user: UserEvent, element: HTMLElement) {
  element.focus();
  expect(element).toHaveFocus();
  await user.keyboard('{Enter}');
}

/** Asserts focus did not fall back to <body> and is on the expected element. */
async function expectFocusOn(getElement: () => HTMLElement) {
  await waitFor(() => {
    expect(document.activeElement).not.toBe(document.body);
    expect(getElement()).toHaveFocus();
  });
}

const main = () => screen.getByRole('main');

describe('F-01: notification menu stays on screen on phones', () => {
  it('anchors the menu to the header edge below the sm breakpoint and keeps the desktop placement', async () => {
    const { user } = renderApp();
    await screen.findByRole('heading', { level: 1, name: /Yasin/ });
    await user.click(screen.getByRole('button', { name: /^Notifications/ }));
    const menu = screen.getByRole('menu');
    // Phones: fixed to the header's right edge with a 1rem inset (verified in Chromium at 320/360/390px).
    expect(menu).toHaveClass('max-sm:fixed', 'max-sm:right-4', 'max-sm:top-12');
    // sm and up: unchanged — absolutely positioned under the bell, right-aligned.
    expect(menu).toHaveClass('absolute', 'right-0', 'top-full', 'w-[min(22rem,calc(100vw-2rem))]');
  });
});

describe('F-02: keyboard focus is kept when the focused control goes away', () => {
  it('C1 catalogue Enrol → the card’s “Enrolled” label', async () => {
    const { user } = renderApp({ route: '/catalogue?q=sql' });
    await activate(user, await screen.findByRole('button', { name: 'Enrol in Introduction to SQL' }));
    await expectFocusOn(() => within(main()).getByText('Enrolled', { selector: 'span' }));
  });

  it('C2 dashboard recommendation Enrol → “Recommended for you” heading', async () => {
    const { user } = renderApp();
    const section = (await screen.findByRole('heading', { name: 'Recommended for you' })).closest('section')!;
    await activate(user, within(section).getAllByRole('button', { name: /^Enrol in/ })[0]);
    await expectFocusOn(() => screen.getByRole('heading', { name: 'Recommended for you' }));
  });

  it('C3 course Enrol now → “Start: complete module 1”', async () => {
    const { user } = renderApp({ route: '/courses/sql-basics' });
    await activate(user, await screen.findByRole('button', { name: 'Enrol now' }));
    await expectFocusOn(() => screen.getByRole('button', { name: /Start: complete module 1/ }));
  });

  it('C4 completing the last module → completion message', async () => {
    const { user } = renderApp({ route: '/courses/code-of-conduct' });
    for (let i = 0; i < 3; i++) await activate(user, await screen.findByRole('button', { name: /Complete next module/ }));
    await expectFocusOn(() => screen.getByText(/Well done!/).closest('div')!);
  });

  it('C5 confirming Reset progress → “Start: complete module 1”', async () => {
    const { user } = renderApp({ route: '/courses/excel-analysis' });
    await activate(user, await screen.findByRole('button', { name: /Reset progress/ }));
    await activate(user, within(screen.getByRole('dialog')).getByRole('button', { name: 'Reset progress' }));
    await expectFocusOn(() => screen.getByRole('button', { name: /Start: complete module 1/ }));
  });

  it('C6 confirming Unenrol → “Enrol now”', async () => {
    const { user } = renderApp({ route: '/courses/excel-analysis' });
    await activate(user, await screen.findByRole('button', { name: 'Unenrol' }));
    await activate(user, within(screen.getByRole('dialog')).getByRole('button', { name: 'Unenrol' }));
    await expectFocusOn(() => screen.getByRole('button', { name: 'Enrol now' }));
  });

  function pathState(): AppState {
    const state = createSeedState();
    return { ...state, enrolments: state.enrolments.filter((e) => e.courseId !== 'presenting-with-impact') };
  }

  it('C7 learning-path milestone Enrol → that course’s link', async () => {
    const { user } = renderApp({ route: '/learning-path', state: pathState() });
    await activate(user, await screen.findByRole('button', { name: 'Enrol in Presenting with Impact' }));
    await expectFocusOn(() => within(main()).getByRole('link', { name: 'Presenting with Impact' }));
  });

  it('C8 learning-path next-action Enrol now → its “Go to course” link', async () => {
    const { user } = renderApp({ route: '/learning-path', state: pathState() });
    await activate(user, await screen.findByRole('button', { name: 'Enrol now' }));
    await expectFocusOn(() => screen.getByRole('link', { name: /Go to course/ }));
  });

  it('C9 Mark all as read stays focusable (aria-disabled, not disabled) once there is nothing left', async () => {
    const { user } = renderApp({ route: '/notifications' });
    const button = await screen.findByRole('button', { name: /Mark all as read/ });
    await activate(user, button);
    expect(button).not.toBeDisabled();
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveFocus();
    await user.keyboard('{Enter}'); // a further activation is a harmless no-op
    expect(screen.getByRole('button', { name: /^Notifications$/ })).toBeInTheDocument();
  });

  it('C10 Clear read → “Mark all as read”', async () => {
    const { user } = renderApp({ route: '/notifications' });
    await activate(user, await screen.findByRole('button', { name: /Clear read/ }));
    await expectFocusOn(() => screen.getByRole('button', { name: /Mark all as read/ }));
  });

  it('C11 Delete → the next notification’s Delete button', async () => {
    const { user } = renderApp({ route: '/notifications' });
    await activate(user, await screen.findByRole('button', { name: 'Delete notification “Mandatory training due soon”' }));
    await expectFocusOn(() => screen.getByRole('button', { name: 'Delete notification “Practice lab scheduled”' }));
  });

  it('C11 deleting the last item in the list → the previous item, then the panel when empty', async () => {
    const { user } = renderApp({ route: '/notifications' });
    await activate(user, await screen.findByRole('button', { name: 'Delete notification “Profile reminder”' }));
    await expectFocusOn(() => screen.getByRole('button', { name: 'Delete notification “Data Privacy training completed”' }));
  });

  it('C12 marking read on the Unread tab (item leaves the list) → next item’s same action, then the panel', async () => {
    const { user } = renderApp({ route: '/notifications' });
    await user.click(await screen.findByRole('tab', { name: /Unread/ }));
    await activate(user, screen.getByRole('button', { name: 'Mark “Mandatory training due soon” as read' }));
    await expectFocusOn(() => screen.getByRole('button', { name: 'Mark “Practice lab scheduled” as read' }));
    for (const title of ['Practice lab scheduled', 'Milestone completed', 'New course available']) {
      await activate(user, screen.getByRole('button', { name: `Mark “${title}” as read` }));
    }
    await expectFocusOn(() => screen.getByRole('tabpanel'));
  });

  it('C13 empty-state “Show all notifications” → the All tab', async () => {
    const { user } = renderApp({ route: '/notifications' });
    await user.click(await screen.findByRole('tab', { name: /^Read/ }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Category' }), 'deadline');
    await activate(user, screen.getByRole('button', { name: 'Show all notifications' }));
    await expectFocusOn(() => screen.getByRole('tab', { name: /^All/ }));
  });

  it('C14 Remove skill → next skill’s remove button, last one → the new-skill field', async () => {
    const { user } = renderApp({ route: '/profile' });
    await activate(user, await screen.findByRole('button', { name: 'Remove skill Process improvement' }));
    await expectFocusOn(() => screen.getByRole('button', { name: 'Remove skill Data analysis' }));
    await activate(user, screen.getByRole('button', { name: 'Remove skill Presenting' }));
    await expectFocusOn(() => screen.getByRole('button', { name: 'Remove skill People leadership' }));
    for (const name of ['Data analysis', 'Stakeholder communication', 'People leadership']) {
      await activate(user, screen.getByRole('button', { name: `Remove skill ${name}` }));
    }
    await expectFocusOn(() => screen.getByRole('textbox', { name: 'New skill' }));
  });

  it('C15 Delete goal → next goal’s delete button', async () => {
    const { user } = renderApp({ route: '/profile' });
    await activate(user, await screen.findByRole('button', { name: /Delete goal: Complete the Operations/ }));
    await expectFocusOn(() => screen.getByRole('button', { name: /Delete goal: Lead a continuous/ }));
  });

  it('C16–C18 access request: form field on open, button on cancel, confirmation heading on submit', async () => {
    const { user } = renderApp({ route: '/team-reports' });
    await activate(user, await screen.findByRole('button', { name: /Request access/ }));
    await expectFocusOn(() => screen.getByRole('combobox', { name: /Access needed/ }));
    await activate(user, screen.getByRole('button', { name: 'Cancel' }));
    await expectFocusOn(() => screen.getByRole('button', { name: /Request access/ }));

    await activate(user, screen.getByRole('button', { name: /Request access/ }));
    await user.selectOptions(screen.getByRole('combobox', { name: /Access needed/ }), 'Team lead (view my team)');
    await user.type(screen.getByRole('textbox', { name: /Reason for request/ }), 'Covering team lead duties this month.');
    await activate(user, screen.getByRole('button', { name: 'Submit request' }));
    await expectFocusOn(() => screen.getByRole('heading', { level: 1, name: 'Your access request has been submitted' }));
  });

  it('C19–C20 feedback: thanks heading after submit, rating after “Send more feedback”, focus stays in the dialog', async () => {
    const { user } = renderApp();
    await screen.findByRole('heading', { level: 1, name: /Yasin/ });
    await user.click(screen.getAllByRole('button', { name: 'Send feedback' })[0]);
    const dialog = screen.getByRole('dialog', { name: 'Share your feedback' });
    await user.click(within(dialog).getByRole('radio', { name: /^4 stars/ }));
    await user.selectOptions(within(dialog).getByRole('combobox', { name: /Feedback category/ }), 'Usability');
    await user.type(within(dialog).getByRole('textbox', { name: /Comments/ }), 'Clear and helpful dashboard.');
    await activate(user, within(dialog).getByRole('button', { name: 'Submit feedback' }));
    await expectFocusOn(() => within(dialog).getByRole('heading', { name: 'Thanks for your feedback' }));
    await activate(user, within(dialog).getByRole('button', { name: 'Send more feedback' }));
    await expectFocusOn(() => within(dialog).getByRole('radio', { name: /^1 star/ }));
  });

  it('C21 Clear all filters (applied via a router transition) → first filter in the same panel', async () => {
    const { user } = renderApp({ route: '/catalogue?category=Leadership' });
    const panel = await screen.findByRole('complementary', { name: 'Course filters' });
    await activate(user, within(panel).getByRole('button', { name: 'Clear all filters' }));
    await expectFocusOn(() => within(panel).getAllByRole('checkbox')[0]);
  });

  it('C22 catalogue “Reset search and filters” → the search field', async () => {
    const { user } = renderApp({ route: '/catalogue?q=zzzz' });
    await activate(user, await screen.findByRole('button', { name: 'Reset search and filters' }));
    await expectFocusOn(() => screen.getByRole('searchbox', { name: 'Search the catalogue' }));
  });

  it('C23 My Learning “Clear filters” → the search field', async () => {
    const { user } = renderApp({ route: '/my-learning' });
    await user.type(await screen.findByRole('searchbox', { name: 'Search my courses' }), 'zzzz');
    await activate(user, screen.getByRole('button', { name: 'Clear filters' }));
    await expectFocusOn(() => screen.getByRole('searchbox', { name: 'Search my courses' }));
  });

  it('never moves focus that was not lost (dialog restoration still returns to its trigger)', async () => {
    const { user } = renderApp({ route: '/profile' });
    const edit = await screen.findByRole('button', { name: /Edit profile/ });
    await activate(user, edit);
    await user.keyboard('{Escape}');
    expect(edit).toHaveFocus();
  });
});

describe('F-03: several tabs sharing one saved state', () => {
  /** Simulates another tab saving: writes storage and delivers the `storage` event this tab would receive. */
  function saveFromOtherTab(raw: string | null, { deliverEvent = true } = {}) {
    if (raw === null) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, raw);
    if (deliverEvent) act(() => window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY, newValue: raw })));
  }
  /** What another tab would save after adopting this tab's latest save and making `change`. */
  function otherTabSave(change: (state: AppState) => AppState, { includeOurs = true } = {}) {
    const raw = localStorage.getItem(STORAGE_KEY)!;
    const current = readStoredState()!;
    const revisions = includeOurs ? ['rev-other', ...readRevisions(raw)] : ['rev-other'];
    return serialiseState(change(current), revisions);
  }
  const markAllRead = (s: AppState): AppState => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) });
  const addInterest = (c: AppState['profile']['interests'][number]) => (s: AppState): AppState => ({
    ...s,
    profile: { ...s.profile, interests: [...s.profile.interests, c] },
  });

  it('follows another tab’s save live, without reloading and without a conflict notice', async () => {
    renderApp({ route: '/notifications' });
    expect(await screen.findByRole('button', { name: 'Notifications, 4 unread' })).toBeInTheDocument();
    saveFromOtherTab(otherTabSave(markAllRead));
    expect(await screen.findByRole('button', { name: 'Notifications' })).toBeInTheDocument();
    expect(screen.queryByText('Updated from another tab')).not.toBeInTheDocument();
  });

  it('a tab that hasn’t heard about another tab’s save yet still keeps it when it saves (read-modify-write)', async () => {
    const { user } = renderApp({ route: '/profile' });
    await screen.findByRole('heading', { name: 'Learning interests' });
    saveFromOtherTab(otherTabSave(addInterest('Compliance')), { deliverEvent: false });
    await user.click(screen.getByRole('button', { name: 'Technology' }));
    expect(readStoredState()!.profile.interests).toEqual(expect.arrayContaining(['Compliance', 'Technology']));
    expect(screen.getByRole('button', { name: /Compliance/ })).toHaveAttribute('aria-pressed', 'true');
  });

  it('list edits apply to the latest saved list, not the copy on screen', async () => {
    const { user } = renderApp({ route: '/profile' });
    await screen.findByRole('heading', { name: 'Skills' });
    saveFromOtherTab(
      otherTabSave((s) => ({ ...s, profile: { ...s.profile, skills: [...s.profile.skills, { name: 'Coaching', level: 2 }] } })),
      { deliverEvent: false },
    );
    await user.click(screen.getByRole('button', { name: 'Remove skill Presenting' }));
    const names = readStoredState()!.profile.skills.map((s) => s.name);
    expect(names).toContain('Coaching');
    expect(names).not.toContain('Presenting');
  });

  it('when another tab saved at the same moment without this tab’s change, the later save wins and this tab says so', async () => {
    const { user } = renderApp({ route: '/profile' });
    await screen.findByRole('heading', { name: 'Learning interests' });
    await user.click(screen.getByRole('button', { name: 'Technology' })); // this tab's save
    // A save made concurrently from the state before ours (it doesn't list our save).
    const base = createSeedState();
    saveFromOtherTab(serialiseState(addInterest('Compliance')(base), ['rev-other']));
    expect(await screen.findByText('Updated from another tab')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Compliance/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Technology' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('ignores invalid data saved elsewhere and repairs it with its next save', async () => {
    const { user } = renderApp({ route: '/notifications' });
    await screen.findByRole('button', { name: 'Notifications, 4 unread' });
    saveFromOtherTab('{broken');
    expect(screen.getByRole('button', { name: 'Notifications, 4 unread' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Mark all as read/ }));
    expect(readStoredState()!.notifications.every((n) => n.read)).toBe(true);
  });

  it('follows a reset made in another tab quietly (cleared storage is ignored until the reset is saved)', async () => {
    const { user } = renderApp({ route: '/notifications' });
    await user.click(await screen.findByRole('button', { name: /Mark all as read/ }));
    const ours = readRevisions(localStorage.getItem(STORAGE_KEY));
    saveFromOtherTab(null);
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeInTheDocument();
    saveFromOtherTab(serialiseState(createSeedState(), ['rev-reset', ...ours]));
    expect(await screen.findByRole('button', { name: 'Notifications, 4 unread' })).toBeInTheDocument();
    expect(screen.queryByText('Updated from another tab')).not.toBeInTheDocument();
  });

  it('reducer: explicit module completion and function patches are safe to re-apply', () => {
    const seed = createSeedState();
    const action = { type: 'toggleModule', courseId: 'code-of-conduct', moduleId: 'code-of-conduct-m2', complete: true, now: seed.seededAt, notificationId: 'n' } as const;
    const once = appReducer(seed, action);
    expect(appReducer(once, action)).toBe(once); // already complete: no change, not toggled back
    const patched = appReducer(once, { type: 'updateProfile', patch: (p) => ({ interests: [...p.interests, 'Wellbeing'] }) });
    expect(patched.profile.interests).toEqual([...seed.profile.interests, 'Wellbeing']);
  });
});

describe('F-04: unknown course has a page-level heading', () => {
  it('renders “Course not found” as the page h1 with the existing way back', async () => {
    renderApp({ route: '/courses/does-not-exist' });
    expect(await screen.findByRole('heading', { level: 1, name: 'Course not found' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Back to the catalogue' })).toHaveAttribute('href', '/catalogue');
  });
});

describe('F-05: skill names wrap instead of being cut off', () => {
  it('does not truncate skill names', async () => {
    renderApp({ route: '/profile' });
    const name = await screen.findByText('Stakeholder communication');
    expect(name).not.toHaveClass('truncate');
    expect(name).toHaveClass('break-words');
  });
});

describe('F-06: aria-controls only points at rendered elements', () => {
  it('menu buttons reference their menu only while it is open', async () => {
    const { user } = renderApp();
    const bell = await screen.findByRole('button', { name: /^Notifications/ });
    expect(bell).not.toHaveAttribute('aria-controls');
    await user.click(bell);
    expect(document.getElementById(bell.getAttribute('aria-controls')!)).toBe(screen.getByRole('menu'));
  });

  it('mobile search and catalogue filter toggles reference their panels only while open', async () => {
    const { user } = renderApp({ route: '/catalogue' });
    const search = await screen.findByRole('button', { name: 'Search courses' });
    expect(search).not.toHaveAttribute('aria-controls');
    await user.click(search);
    expect(document.getElementById(screen.getByRole('button', { name: 'Close search' }).getAttribute('aria-controls')!)).toBeInTheDocument();

    const filters = screen.getByRole('button', { name: /^Filters/ });
    expect(filters).not.toHaveAttribute('aria-controls');
    await user.click(filters);
    expect(document.getElementById(filters.getAttribute('aria-controls')!)).toBeInTheDocument();
  });

  it('every aria-controls in the rendered app resolves', async () => {
    renderApp({ route: '/catalogue' });
    await screen.findByRole('heading', { level: 1, name: 'Course Catalogue' });
    for (const el of document.querySelectorAll('[aria-controls]')) {
      expect(document.getElementById(el.getAttribute('aria-controls')!)).not.toBeNull();
    }
  });
});

describe('F-07: menu items show a clear keyboard focus indicator', () => {
  it('adds an inset focus-visible outline to menu items', () => {
    // outline-solid is required: focus:outline-none sets Tailwind's outline-style variable to none,
    // which outline-2 alone would inherit (verified in Chromium: computed outline-style stayed "none").
    expect(menuItemClasses).toContain('focus-visible:outline-solid');
    expect(menuItemClasses).toContain('focus-visible:outline-2');
    expect(menuItemClasses).toContain('focus-visible:-outline-offset-2');
    expect(menuItemClasses).toContain('focus-visible:outline-navy-500');
  });
});
