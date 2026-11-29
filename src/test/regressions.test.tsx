import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { renderApp, typeRapidly, withoutAct } from './utils';
import { COURSES } from '../data/courses';
import { getTrainingEvents } from '../data/events';
import { createSeedState } from '../data/seed';
import { filterCourses } from '../lib/courses';
import { formatDate, toISODate } from '../lib/date';

/** Regression tests for the High-severity findings from the Phase 2 audit (H3, H4). */

describe('H4: catalogue search keeps every keystroke', () => {
  it('does not drop characters when typing rapidly', async () => {
    renderApp({ route: '/catalogue' });
    const search = await screen.findByRole<HTMLInputElement>('searchbox', { name: 'Search the catalogue' });

    await withoutAct(() => typeRapidly(search, 'python'));

    await waitFor(() => expect(search).toHaveValue('python'));
    const results = screen.getByRole('region', { name: 'Course results' });
    await waitFor(() => expect(within(results).getAllByRole('article')).toHaveLength(1));
    expect(within(results).getByRole('link', { name: 'Automating Everyday Tasks with Python' })).toBeInTheDocument();
    // The query is written to the URL once typing pauses.
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/catalogue?q=python'));
  });

  it.each(['SQL', 'JavaScript', 'React', 'Web Development'])('keeps the full value and correct results for rapidly typed "%s"', async (term) => {
    renderApp({ route: '/catalogue' });
    const search = await screen.findByRole<HTMLInputElement>('searchbox', { name: 'Search the catalogue' });

    await withoutAct(() => typeRapidly(search, term));

    await waitFor(() => expect(search).toHaveValue(term));
    const expected = filterCourses(COURSES, { query: term, categories: [], difficulties: [] }).length;
    const results = screen.getByRole('region', { name: 'Course results' });
    await waitFor(() => expect(within(results).queryAllByRole('article')).toHaveLength(expected));
    if (expected === 0) expect(within(results).getByText('No courses found')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(`q=${encodeURIComponent(term).replace(/%20/g, '+')}`));
  });

  it('loads the initial query and filters directly from the URL', async () => {
    renderApp({ route: '/catalogue?q=sql&level=Intermediate' });
    const search = await screen.findByRole('searchbox', { name: 'Search the catalogue' });
    expect(search).toHaveValue('sql');
    const filters = screen.getByRole('complementary', { name: 'Course filters' });
    expect(within(filters).getByRole('checkbox', { name: 'Intermediate' })).toBeChecked();
    const results = screen.getByRole('region', { name: 'Course results' });
    expect(within(results).getAllByRole('article')).toHaveLength(1);
    expect(within(results).getByRole('link', { name: 'Introduction to SQL' })).toBeInTheDocument();
  });

  it('keeps filters and search when both change in quick succession', async () => {
    const { user } = renderApp({ route: '/catalogue' });
    const filters = await screen.findByRole('complementary', { name: 'Course filters' });
    await user.click(within(filters).getByRole('checkbox', { name: 'Technology' }));
    await user.type(screen.getByRole('searchbox', { name: 'Search the catalogue' }), 'cloud');
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/catalogue?category=Technology&q=cloud'));
    expect(within(filters).getByRole('checkbox', { name: 'Technology' })).toBeChecked();
  });

  it('syncs the field when the URL query changes from elsewhere', async () => {
    const { user } = renderApp({ route: '/catalogue?q=zzzz' });
    const search = await screen.findByRole('searchbox', { name: 'Search the catalogue' });
    expect(search).toHaveValue('zzzz');
    await user.click(screen.getByRole('button', { name: 'Reset search and filters' }));
    expect(search).toHaveValue('');
    // Global top-bar search navigates to the catalogue with a new query.
    const topSearch = screen.getAllByRole('searchbox', { name: 'Search courses' })[0];
    await user.type(topSearch, 'sql{Enter}');
    await waitFor(() => expect(search).toHaveValue('sql'));
  });
});

describe('H4: calendar month navigation uses the latest month', () => {
  it('advances one month per click when clicked rapidly', async () => {
    renderApp({ route: '/calendar?date=2026-11-15' });
    expect(await screen.findByRole('heading', { name: 'November 2026' })).toBeInTheDocument();
    const next = screen.getByRole('button', { name: 'Next month' });

    await withoutAct(() => {
      next.click();
      next.click();
    });

    expect(await screen.findByRole('heading', { name: 'January 2027' })).toBeInTheDocument();
  });

  it('goes back one month per click when clicked rapidly, and Today still works', async () => {
    const { user } = renderApp({ route: '/calendar?date=2026-11-15' });
    const previous = await screen.findByRole('button', { name: 'Previous month' });

    await withoutAct(() => {
      previous.click();
      previous.click();
      previous.click();
    });

    expect(await screen.findByRole('heading', { name: 'August 2026' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Today' }));
    const thisMonth = new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    expect(screen.getByRole('heading', { name: thisMonth })).toBeInTheDocument();
  });
});

describe('H4: calendar URL synchronisation', () => {
  it('writes the visible month to the URL and keeps the selected date', async () => {
    const { user } = renderApp({ route: '/calendar?date=2026-11-15' });
    await user.click(await screen.findByRole('button', { name: 'Next month' }));
    expect(screen.getByRole('heading', { name: 'December 2026' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/calendar?date=2026-11-15&month=2026-12'));
    // The selected-day panel still shows the date from the URL.
    expect(screen.getByRole('heading', { name: 'Sunday 15 November' })).toBeInTheDocument();
  });

  it('opens an event dialog from a deep link and clears it from the URL on close', async () => {
    const state = createSeedState();
    const eventDate = getTrainingEvents(state.seededAt).find((e) => e.id === 'evt-presenting-lab')!.date;
    // The same URL shape the dashboard's "Upcoming training" links use.
    const { user } = renderApp({ route: `/calendar?date=${eventDate}&event=evt-presenting-lab`, state });
    const dialog = await screen.findByRole('dialog', { name: 'Presenting with Impact — Practice Lab' });
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it.each(['2026-02-31', 'not-a-date', '2026-13-01'])('falls back to today for an invalid date parameter (%s)', async (bad) => {
    renderApp({ route: `/calendar?date=${bad}` });
    const thisMonth = new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    expect(await screen.findByRole('heading', { name: thisMonth })).toBeInTheDocument();
    const todayLabel = formatDate(toISODate(new Date()), { weekday: 'long', day: 'numeric', month: 'long' });
    expect(screen.getByRole('heading', { name: todayLabel })).toBeInTheDocument();
  });
});

describe('Dialog focus restoration', () => {
  it('returns focus to the user-menu trigger after closing a dialog opened from the menu', async () => {
    const { user } = renderApp();
    await screen.findByRole('heading', { level: 1, name: /Yasin/ });
    const trigger = screen.getByRole('button', { name: /^User menu for/ });
    await user.click(trigger);
    await user.click(screen.getByRole('menuitem', { name: /Send feedback/ }));
    expect(screen.getByRole('dialog', { name: 'Share your feedback' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('keeps existing modal behaviour: initial focus, Tab trap and focus return', async () => {
    const { user } = renderApp();
    await screen.findByRole('heading', { level: 1, name: /Yasin/ });
    const footerReset = screen.getByRole('button', { name: 'Reset demo data' });
    await user.click(footerReset);
    const dialog = screen.getByRole('dialog', { name: 'Reset demo data?' });
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();
    for (let i = 0; i < 5; i += 1) {
      await user.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(footerReset).toHaveFocus();
  });
});

describe('H1/H2: profile forms still work after the layout changes', () => {
  it('adds a skill and a development goal', async () => {
    const { user } = renderApp({ route: '/profile' });
    await user.type(await screen.findByRole('textbox', { name: 'New skill' }), 'Coaching');
    await user.click(within(screen.getByRole('region', { name: 'Skills' })).getByRole('button', { name: /Add/ }));
    expect(screen.getByRole('combobox', { name: 'Level for Coaching' })).toBeInTheDocument();

    await user.type(screen.getByRole('textbox', { name: 'New goal' }), 'Mentor a new starter');
    await user.click(within(screen.getByRole('region', { name: 'Development goals' })).getByRole('button', { name: /Add/ }));
    expect(screen.getByRole('checkbox', { name: 'Mentor a new starter' })).not.toBeChecked();
  });
});

describe('H3: mobile navigation drawer focus management', () => {
  async function openDrawer() {
    const utils = renderApp();
    await screen.findByRole('heading', { level: 1, name: /Yasin/ });
    const trigger = screen.getByRole('button', { name: 'Open navigation menu' });
    await utils.user.click(trigger);
    const drawer = screen.getByRole('dialog', { name: 'Navigation menu' });
    return { ...utils, trigger, drawer };
  }

  it('moves focus to the close button when opened', async () => {
    const { drawer } = await openDrawer();
    expect(within(drawer).getByRole('button', { name: 'Close navigation menu' })).toHaveFocus();
  });

  it('keeps Tab and Shift+Tab inside the drawer', async () => {
    const { user, drawer } = await openDrawer();
    const close = within(drawer).getByRole('button', { name: 'Close navigation menu' });
    const last = within(drawer).getByRole('button', { name: 'Send feedback' });

    await user.tab({ shift: true });
    expect(last).toHaveFocus();
    await user.tab();
    expect(close).toHaveFocus();

    // Walking forward through every item never escapes the drawer.
    for (let i = 0; i < 12; i += 1) {
      await user.tab();
      expect(drawer).toContainElement(document.activeElement as HTMLElement);
    }
  });

  it('closes on Escape and returns focus to the menu trigger', async () => {
    const { user, trigger } = await openDrawer();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Navigation menu' })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('returns focus to the menu trigger when closed with the close button', async () => {
    const { user, trigger, drawer } = await openDrawer();
    await user.click(within(drawer).getByRole('button', { name: 'Close navigation menu' }));
    expect(screen.queryByRole('dialog', { name: 'Navigation menu' })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('closes after navigating and moves focus to the new page content', async () => {
    const { user, drawer } = await openDrawer();
    await user.click(within(drawer).getByRole('link', { name: 'My Learning' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'My Learning' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Navigation menu' })).not.toBeInTheDocument();
    await waitFor(() => expect(document.getElementById('main-content')).toHaveFocus());
  });
});
