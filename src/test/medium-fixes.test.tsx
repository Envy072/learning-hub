import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import { renderApp } from './utils';
import { fieldClasses } from '../components/ui/styles';
import { createSeedState } from '../data/seed';
import { getCourse } from '../data/courses';
import { getTrainingEvents } from '../data/events';
import { daysUntil, getCourseDueDate } from '../lib/courses';
import { describeDueIn, formatDate, formatRelative, parseISODate } from '../lib/date';

/** Regression tests for the Medium-severity findings from the Phase 2.2 audit (M1–M7). */

const shortDate = (iso: string) => formatDate(iso, { weekday: 'short', day: 'numeric', month: 'short' });

describe('M3: placeholder contrast', () => {
  it('uses the slate-500 placeholder token (4.76:1 on white) in the shared field style', () => {
    expect(fieldClasses).toContain('placeholder:text-slate-500');
    expect(fieldClasses).not.toContain('placeholder:text-slate-400');
  });
});

describe('M4: feedback rating validation is associated with the star group', () => {
  async function openFeedback() {
    const utils = renderApp();
    await screen.findByRole('heading', { level: 1, name: /Yasin/ });
    await utils.user.click(screen.getAllByRole('button', { name: 'Send feedback' })[0]);
    const dialog = screen.getByRole('dialog', { name: 'Share your feedback' });
    return { ...utils, dialog };
  }

  it('exposes the rating error as the star group’s accessible description', async () => {
    const { user, dialog } = await openFeedback();
    const group = within(dialog).getByRole('radiogroup', { name: /How would you rate your experience/ });
    expect(group).not.toHaveAttribute('aria-describedby');

    await user.click(within(dialog).getByRole('button', { name: 'Submit feedback' }));

    expect(group).toHaveAttribute('aria-invalid', 'true');
    expect(group).toHaveAccessibleDescription('Please choose a rating from 1 to 5 stars.');
  });

  it('clears the invalid state and the association once a rating is chosen', async () => {
    const { user, dialog } = await openFeedback();
    await user.click(within(dialog).getByRole('button', { name: 'Submit feedback' }));
    const group = within(dialog).getByRole('radiogroup');

    await user.click(within(dialog).getByRole('radio', { name: /^3 stars/ }));

    expect(group).not.toHaveAttribute('aria-invalid');
    expect(group).not.toHaveAttribute('aria-describedby');
    expect(within(dialog).queryByText('Please choose a rating from 1 to 5 stars.')).not.toBeInTheDocument();
  });

  it('keeps arrow-key rating selection', async () => {
    const { user, dialog } = await openFeedback();
    await user.click(within(dialog).getByRole('radio', { name: /^3 stars/ }));
    await user.keyboard('{ArrowRight}');
    expect(within(dialog).getByRole('radio', { name: /^4 stars/ })).toHaveAttribute('aria-checked', 'true');
    expect(within(dialog).getByRole('radio', { name: /^4 stars/ })).toHaveFocus();
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(within(dialog).getByRole('radio', { name: /^2 stars/ })).toHaveAttribute('aria-checked', 'true');
  });
});

describe('M6: enrolled-course progress bars are not width-capped', () => {
  it('lets the progress bar fill its column on My Learning', async () => {
    renderApp({ route: '/my-learning' });
    const bar = await screen.findByRole('progressbar', { name: 'Presenting with Impact progress' });
    expect(bar.parentElement).not.toHaveClass('max-w-md');
  });
});

describe('M7: notification actions on small screens', () => {
  it('keeps descriptive accessible names while hiding the text labels only on narrow screens', async () => {
    renderApp({ route: '/notifications' });
    const markRead = await screen.findByRole('button', { name: 'Mark “Mandatory training due soon” as read' });
    const del = screen.getByRole('button', { name: 'Delete notification “Mandatory training due soon”' });
    for (const button of [markRead, del]) {
      const label = button.querySelector('span');
      expect(label).toHaveClass('sr-only', 'sm:not-sr-only');
    }
  });

  it('read/unread and delete still work from the keyboard', async () => {
    const { user } = renderApp({ route: '/notifications' });
    const markRead = await screen.findByRole('button', { name: 'Mark “Mandatory training due soon” as read' });
    markRead.focus();
    await user.keyboard('{Enter}');
    const markUnread = screen.getByRole('button', { name: 'Mark “Mandatory training due soon” as unread' });
    markUnread.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Mark “Mandatory training due soon” as read' })).toBeInTheDocument();

    screen.getByRole('button', { name: 'Delete notification “Mandatory training due soon”' }).focus();
    await user.keyboard('{Enter}');
    expect(within(screen.getByRole('tabpanel')).queryByRole('heading', { name: 'Mandatory training due soon' })).not.toBeInTheDocument();
  });
});

describe('M5: My Learning status tabs wrap on small screens', () => {
  it('opts My Learning into the two-column wrapping layout and leaves Notifications unchanged', async () => {
    renderApp({ route: '/my-learning' });
    const tabs = await screen.findByRole('tablist', { name: 'Filter by status' });
    expect(tabs).toHaveClass('grid', 'grid-cols-2', 'sm:flex');
    expect(tabs).not.toHaveClass('overflow-x-auto');
    expect(within(tabs).getAllByRole('tab').map((t) => t.textContent?.replace(/\d+$/, ''))).toEqual([
      'All courses',
      'In progress',
      'Not started',
      'Completed',
    ]);
  });

  it('keeps Notifications tabs as a single scrolling row', async () => {
    renderApp({ route: '/notifications' });
    const tabs = await screen.findByRole('tablist', { name: 'Filter notifications' });
    expect(tabs).toHaveClass('flex', 'overflow-x-auto');
    expect(tabs).not.toHaveClass('grid');
  });

  it('keeps Arrow, Home and End keyboard navigation', async () => {
    const { user } = renderApp({ route: '/my-learning' });
    const all = await screen.findByRole('tab', { name: /All courses/ });
    all.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: /In progress/ })).toHaveFocus();
    expect(screen.getByRole('tab', { name: /In progress/ })).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{End}');
    expect(screen.getByRole('tab', { name: /Completed/ })).toHaveFocus();
    await user.keyboard('{Home}');
    expect(all).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: /Completed/ })).toHaveAttribute('aria-selected', 'true');
  });
});

describe('M1: seeded notification dates match the real course and event dates', () => {
  // Seed on each day of one week (Mon 23 Nov – Sun 29 Nov 2026) to cover the weekend shift.
  const seedDays = Array.from({ length: 7 }, (_, i) => new Date(2026, 10, 23 + i, 9, 30));

  it.each(seedDays.map((d) => [d.toDateString(), d] as const))('seeded on %s', (_label, now) => {
    const state = createSeedState(now);
    const due = getCourseDueDate(getCourse('code-of-conduct')!, state.seededAt)!;
    const lab = getTrainingEvents(state.seededAt).find((e) => e.id === 'evt-presenting-lab')!;
    const [deadline, labNote] = state.notifications;

    expect(deadline.message).toContain(`is due on ${shortDate(due)}.`);
    expect(labNote.title).toBe('Practice lab scheduled');
    expect(labNote.message).toContain(`scheduled for ${shortDate(lab.date)}, ${lab.startTime}.`);
    // The weekend shift is respected: the session (and therefore the message) is never on a weekend.
    expect([0, 6]).not.toContain(parseISODate(lab.date).getDay());
    // No relative wording that would go stale.
    expect(deadline.message + labNote.title + labNote.message).not.toMatch(/\bin \d+ days?\b/);
  });

  it('does not contradict the dashboard deadline banner', async () => {
    const state = createSeedState();
    const due = getCourseDueDate(getCourse('code-of-conduct')!, state.seededAt)!;
    renderApp({ state });
    const banner = await screen.findByRole('region', { name: 'Upcoming mandatory deadlines' });
    expect(banner).toHaveTextContent(describeDueIn(daysUntil(due)).toLowerCase());
    expect(state.notifications[0].message).toContain(shortDate(due));
  });
});

describe('M1b: formatRelative compares calendar days', () => {
  const at = (d: number, h: number, m: number, s = 0) => new Date(2026, 10, d, h, m, s);
  const iso = (date: Date) => date.toISOString();

  it.each([
    ['23:59 yesterday, seen at 00:01 → Yesterday', at(28, 23, 59), at(29, 0, 1), 'Yesterday'],
    ['00:01 yesterday, seen at 23:59 → Yesterday', at(28, 0, 1), at(29, 23, 59), 'Yesterday'],
    ['00:01 yesterday, seen at 16:48 → Yesterday (previously "2 days ago")', at(28, 0, 1), at(29, 16, 48), 'Yesterday'],
    ['10 seconds before midnight, seen just after → Yesterday', at(28, 23, 59, 50), at(29, 0, 0, 10), 'Yesterday'],
    ['two calendar days back → 2 days ago', at(27, 23, 59), at(29, 0, 1), '2 days ago'],
    ['six days back → 6 days ago', at(23, 12, 0), at(29, 12, 0), '6 days ago'],
    ['today, 00:01 seen at 23:59 → 23 h ago (previously "Yesterday")', at(29, 0, 1), at(29, 23, 59), '23 h ago'],
    ['today, 3 hours ago → 3 h ago', at(29, 9, 0), at(29, 12, 0), '3 h ago'],
    ['today, 5 minutes ago → 5 min ago', at(29, 0, 1), at(29, 0, 6), '5 min ago'],
    ['today, seconds ago → Just now', at(29, 12, 0, 0), at(29, 12, 0, 20), 'Just now'],
  ])('%s', (_label, value, now, expected) => {
    expect(formatRelative(iso(value), now)).toBe(expected);
  });

  it('shows a date for anything a week or more old', () => {
    expect(formatRelative(iso(at(20, 12, 0)), at(29, 12, 0))).toBe(formatDate(at(20, 12, 0)));
  });
});

describe('M2: dialogs opened from the user menu restore focus to the trigger', () => {
  it('returns focus to the user-menu trigger after Reset demo data is dismissed', async () => {
    const { user } = renderApp();
    await screen.findByRole('heading', { level: 1, name: /Yasin/ });
    const trigger = screen.getByRole('button', { name: /^User menu for/ });

    await user.click(trigger);
    await user.click(screen.getByRole('menuitem', { name: /Reset demo data/ }));
    const dialog = screen.getByRole('dialog', { name: 'Reset demo data?' });
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    // Same result when dismissed with the Cancel button.
    await user.click(trigger);
    await user.click(screen.getByRole('menuitem', { name: /Reset demo data/ }));
    await user.click(within(screen.getByRole('dialog', { name: 'Reset demo data?' })).getByRole('button', { name: 'Cancel' }));
    expect(trigger).toHaveFocus();
  });
});
