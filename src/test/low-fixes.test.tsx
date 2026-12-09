import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { renderApp } from './utils';
import { createSeedState } from '../data/seed';
import { getCourse } from '../data/courses';
import { getCalendarEvents } from '../lib/calendar';
import { getCourseDueDate } from '../lib/courses';

/** Regression tests for the Low-severity findings from the Phase 3.1 audit. */

describe('L1: dashboard chart clarity', () => {
  it('lists every enrolled category in table view, including 0%, and the toggle switches back to the chart', async () => {
    const { user } = renderApp();
    const figure = (await screen.findByText('Progress by category')).closest('figure')!;
    await user.click(within(figure).getByRole('button', { name: 'Show table' }));
    const rows = within(within(figure).getByRole('table')).getAllByRole('row').slice(1);
    const cells = rows.map((r) => r.textContent);
    expect(cells).toHaveLength(5);
    expect(cells).toContain('Technology0%');
    await user.click(within(figure).getByRole('button', { name: 'Show chart' }));
    expect(within(figure).queryByRole('table')).not.toBeInTheDocument();
  });


  it('keeps chart titles and table toggles on one row (toggle never shrinks or wraps)', async () => {
    renderApp();
    await screen.findByText('Progress by category');
    for (const toggle of screen.getAllByRole('button', { name: 'Show table' })) {
      expect(toggle).toHaveClass('shrink-0', 'whitespace-nowrap');
      expect(toggle.parentElement).not.toHaveClass('flex-wrap');
    }
  });

  it('describes the weekly goal in the activity chart’s text alternative', async () => {
    renderApp();
    expect(await screen.findByRole('img', { name: /against a goal of 120 minutes/ })).toBeInTheDocument();
  });
});

describe('L2: Dashboard spacing above “View learning path”', () => {
  it('uses fixed spacing rather than mt-auto', async () => {
    renderApp();
    const link = await screen.findByRole('link', { name: 'View learning path' });
    expect(link).toHaveClass('mt-4');
    expect(link).not.toHaveClass('mt-auto');
  });
});

describe('L3: unread badges share one visual token', () => {
  it('uses the amber accent for both the header and sidebar badges, never red', async () => {
    renderApp();
    const header = await screen.findByRole('button', { name: 'Notifications, 4 unread' });
    const sidebar = screen.getByRole('link', { name: 'Notifications, 4 unread' });
    const headerBadge = header.querySelector('span')!;
    const sidebarBadge = [...sidebar.querySelectorAll('span')].find((s) => s.textContent === '4')!;
    for (const badge of [headerBadge, sidebarBadge]) {
      expect(badge).toHaveClass('bg-accent-500', 'text-navy-950');
      expect(badge).not.toHaveClass('bg-red-600');
      expect(badge).toHaveTextContent('4');
    }
  });
});

describe('L4: course rating typography', () => {
  it('matches the neighbouring course details on the Course page', async () => {
    renderApp({ route: '/courses/sql-basics' });
    const rating = (await screen.findByText('Rating')).nextElementSibling!;
    const instructor = screen.getByText('Instructor').nextElementSibling!;
    expect(rating).toHaveTextContent('4.7 out of 5');
    for (const cls of ['text-sm', 'font-medium', 'text-slate-900']) {
      expect(rating).toHaveClass(cls);
      expect(instructor).toHaveClass(cls);
    }
  });

  it('leaves the compact rating on course cards unchanged', async () => {
    renderApp({ route: '/catalogue?q=sql' });
    const card = (await screen.findByRole('link', { name: 'Introduction to SQL' })).closest('article')!;
    expect(within(card).getByText('4.7').parentElement).toHaveClass('text-xs');
  });
});

describe('L5: stat card label alignment on small screens', () => {
  it('reserves two label lines below sm and none from sm up', async () => {
    renderApp();
    const label = await screen.findByText('Enrolled courses');
    expect(label).toHaveClass('min-h-10', 'sm:min-h-0');
  });
});

describe('L7: collapsed sidebar labels and restricted state', () => {
  async function renderCollapsed() {
    localStorage.setItem('learning-hub:sidebar-collapsed', '1');
    const utils = renderApp();
    await screen.findByRole('heading', { level: 1, name: /Yasin/ });
    const nav = screen.getByRole('navigation', { name: 'Main navigation' });
    return { ...utils, nav };
  }

  it('keeps accessible names and restricted-access announcements, without native title tooltips', async () => {
    const { nav } = await renderCollapsed();
    const team = within(nav).getByRole('link', { name: 'Team Reports, restricted access' });
    expect(within(nav).getByRole('link', { name: 'Notifications, 4 unread' })).toBeInTheDocument();
    for (const link of within(nav).getAllByRole('link')) expect(link).not.toHaveAttribute('title');
    expect(within(team).getByTestId('collapsed-lock')).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows a visible label on hover and on keyboard focus, dismissible with Escape', async () => {
    const { user, nav } = await renderCollapsed();
    const calendar = within(nav).getByRole('link', { name: 'Calendar' });

    await user.hover(calendar);
    expect(within(calendar).getByTestId('collapsed-label')).toHaveTextContent('Calendar');
    await user.unhover(calendar);
    expect(within(calendar).queryByTestId('collapsed-label')).not.toBeInTheDocument();

    const team = within(nav).getByRole('link', { name: 'Team Reports, restricted access' });
    team.focus();
    await waitFor(() => expect(within(team).getByTestId('collapsed-label')).toHaveTextContent('Team Reports (restricted)'));
    expect(within(team).getByTestId('collapsed-label')).toHaveAttribute('aria-hidden', 'true');
    await user.keyboard('{Escape}');
    expect(within(team).queryByTestId('collapsed-label')).not.toBeInTheDocument();
    expect(team).toHaveFocus();
  });

  it('labels the Expand sidebar control and restores normal labels when expanded', async () => {
    const { user } = await renderCollapsed();
    const expand = screen.getByRole('button', { name: 'Expand sidebar' });
    expand.focus();
    await waitFor(() => expect(within(expand).getByTestId('collapsed-label')).toHaveTextContent('Expand sidebar'));
    await user.click(expand);
    const nav = screen.getByRole('navigation', { name: 'Main navigation' });
    expect(within(nav).getByText('Calendar')).toBeVisible();
    expect(screen.queryByTestId('collapsed-label')).not.toBeInTheDocument();
    expect(screen.queryByTestId('collapsed-lock')).not.toBeInTheDocument();
  });
});

describe('L8: heading hierarchy', () => {
  const levels = (container: HTMLElement) => [...container.querySelectorAll('h1, h2, h3')].map((h) => h.tagName);

  it('Catalogue: h1 → h2 “Course results” → h3 course cards, with no skipped level', async () => {
    renderApp({ route: '/catalogue' });
    expect(await screen.findByRole('heading', { level: 2, name: 'Course results' })).toBeInTheDocument();
    const order = levels(screen.getByRole('main'));
    expect(order.slice(0, 3)).toEqual(['H1', 'H2', 'H3']);
    expect(screen.getByRole('region', { name: 'Course results' })).toBeInTheDocument();
  });

  it('404: h1 followed by an h2 message', async () => {
    renderApp({ route: '/nope' });
    expect(await screen.findByRole('heading', { level: 2, name: 'We couldn’t find that page' })).toBeInTheDocument();
    expect(levels(screen.getByRole('main'))).toEqual(['H1', 'H2']);
  });
});

describe('L9: larger profile delete targets', () => {
  it('gives skill-remove and goal-delete buttons 32px targets (16px icon + p-2)', async () => {
    renderApp({ route: '/profile' });
    await screen.findByRole('button', { name: 'Remove skill Process improvement' });
    const targets = [...screen.getAllByRole('button', { name: /^Remove skill / }), ...screen.getAllByRole('button', { name: /^Delete goal:/ })];
    expect(targets.length).toBeGreaterThan(5);
    for (const b of targets) expect(b).toHaveClass('p-2');
  });
});

describe('L10: course modules before and after enrolment', () => {
  it('shows non-interactive markers before enrolment and working toggles after', async () => {
    const { user } = renderApp({ route: '/courses/sql-basics' });
    await screen.findByText('5 modules · enrol to start tracking your progress');
    expect(screen.queryByRole('button', { name: /as complete$/ })).not.toBeInTheDocument();
    const markers = screen.getAllByTestId('module-marker');
    expect(markers).toHaveLength(5);
    for (const m of markers) expect(m).toHaveAttribute('aria-hidden', 'true');

    await user.click(screen.getByRole('button', { name: 'Enrol now' }));
    expect(screen.queryByTestId('module-marker')).not.toBeInTheDocument();
    const toggle = screen.getByRole('button', { name: 'Mark “Relational data concepts” as complete' });
    await user.click(toggle);
    expect(screen.getByRole('button', { name: 'Mark “Relational data concepts” as not complete' })).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('L11: dashboard deadline banner layout', () => {
  it('keeps the icon and text in one row at every width, with wrapping text', async () => {
    renderApp();
    const banner = await screen.findByRole('region', { name: 'Upcoming mandatory deadlines' });
    expect(banner).toHaveClass('flex', 'items-start');
    expect(banner).not.toHaveClass('flex-col');
    const [icon, text] = [...banner.children];
    expect(icon.tagName.toLowerCase()).toBe('svg');
    expect(text).toHaveClass('min-w-0', 'flex-1');
  });
});

describe('L12: deadline wording and calendar chip titles', () => {
  it('generates “Due: {course}” deadline titles', () => {
    const state = createSeedState();
    const deadline = getCalendarEvents(state.seededAt, state.enrolments).find((e) => e.id === 'deadline-code-of-conduct')!;
    expect(deadline.title).toBe('Due: Code of Conduct & Ethical Decision Making');
  });

  it('gives calendar chips a native title with the full text, keeping the full accessible name', async () => {
    const state = createSeedState();
    const due = getCourseDueDate(getCourse('code-of-conduct')!, state.seededAt)!;
    renderApp({ route: `/calendar?date=${due}`, state });
    const chip = (await screen.findAllByRole('button', { name: 'Due: Code of Conduct & Ethical Decision Making' })).find((b) => b.hasAttribute('title'))!;
    expect(chip).toHaveAttribute('title', 'Due: Code of Conduct & Ethical Decision Making');
  });
});

describe('L15: EmptyState variants', () => {
  it('uses the borderless inset variant inside cards (no nested dashed border)', async () => {
    renderApp({ route: '/profile' });
    const empty = (await screen.findByRole('heading', { name: 'Nothing submitted yet' })).parentElement!;
    expect(empty).not.toHaveClass('border-dashed');
    expect(empty).not.toHaveClass('border');
    expect(empty).toHaveClass('bg-slate-50');
  });

  it('presents the 404 message on a solid surface, not a dashed drop-zone', async () => {
    renderApp({ route: '/nope' });
    const box = (await screen.findByRole('heading', { name: 'We couldn’t find that page' })).parentElement!;
    expect(box).not.toHaveClass('border-dashed');
    expect(box).toHaveClass('border', 'border-slate-200');
  });

  it('keeps the default dashed variant where no variant is requested', async () => {
    const state = { ...createSeedState(), enrolments: [] };
    renderApp({ route: '/my-learning', state });
    const empty = (await screen.findByRole('heading', { name: 'You’re not enrolled in any courses yet' })).parentElement!;
    expect(empty).toHaveClass('border-dashed');
  });
});
