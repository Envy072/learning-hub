import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { readStoredState, renderApp } from './utils';

function mainNav() {
  return screen.getByRole('navigation', { name: 'Main navigation' });
}

describe('navigation', () => {
  it('renders the dashboard greeting for the demo user', async () => {
    renderApp();
    expect(await screen.findByRole('heading', { level: 1, name: /, Yasin$/ })).toBeInTheDocument();
  });

  it('navigates between every main section via the sidebar', async () => {
    const { user } = renderApp();
    await screen.findByRole('heading', { level: 1, name: /Yasin/ });
    const destinations: Array<[RegExp, RegExp]> = [
      [/^My Learning$/, /^My Learning$/],
      [/^Course Catalogue$/, /^Course Catalogue$/],
      [/^Learning Path$/, /^Learning Path$/],
      [/^Calendar$/, /^Training Calendar$/],
      [/^Notifications/, /^Notifications$/],
      [/^My Profile$/, /^My Profile$/],
      [/^Team Reports/, /access to Team Reports/],
    ];
    for (const [link, heading] of destinations) {
      await user.click(within(mainNav()).getByRole('link', { name: link }));
      expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
      expect(within(mainNav()).getByRole('link', { name: link })).toHaveAttribute('aria-current', 'page');
    }
  });

  it('shows a helpful 404 for unknown routes', async () => {
    renderApp({ route: '/does-not-exist' });
    expect(await screen.findByText('We couldn’t find that page')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to dashboard' })).toBeInTheDocument();
  });

  it('shows a not-found state for unknown course ids', async () => {
    renderApp({ route: '/courses/unknown' });
    expect(await screen.findByText('Course not found')).toBeInTheDocument();
  });
});

describe('course catalogue', () => {
  it('filters by search text', async () => {
    const { user } = renderApp({ route: '/catalogue' });
    const search = await screen.findByRole('searchbox', { name: 'Search the catalogue' });
    await user.type(search, 'python');
    const results = screen.getByRole('region', { name: 'Course results' });
    expect(within(results).getAllByRole('article')).toHaveLength(1);
    expect(within(results).getByRole('link', { name: 'Automating Everyday Tasks with Python' })).toBeInTheDocument();
  });

  it('reads the search query from the global top-bar search', async () => {
    const { user } = renderApp();
    await screen.findByRole('heading', { level: 1, name: /Yasin/ });
    const topSearch = screen.getAllByRole('searchbox', { name: 'Search courses' })[0];
    await user.type(topSearch, 'dashboards{Enter}');
    expect(await screen.findByRole('heading', { level: 1, name: 'Course Catalogue' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Designing Effective Dashboards' })).toBeInTheDocument();
  });

  it('filters by category and difficulty and supports clearing', async () => {
    const { user } = renderApp({ route: '/catalogue' });
    const filters = await screen.findByRole('complementary', { name: 'Course filters' });
    await user.click(within(filters).getByRole('checkbox', { name: 'Technology' }));
    const results = screen.getByRole('region', { name: 'Course results' });
    expect(within(results).getAllByRole('article')).toHaveLength(3);
    await user.click(within(filters).getByRole('checkbox', { name: 'Beginner' }));
    expect(within(results).getAllByRole('article')).toHaveLength(1);
    await user.click(within(filters).getByRole('button', { name: 'Clear all filters' }));
    expect(within(results).getAllByRole('article').length).toBeGreaterThan(10);
  });

  it('shows an empty state with a reset action when nothing matches', async () => {
    const { user } = renderApp({ route: '/catalogue?q=zzzz' });
    expect(await screen.findByText('No courses found')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Reset search and filters' }));
    expect(screen.queryByText('No courses found')).not.toBeInTheDocument();
  });
});

describe('enrolment', () => {
  it('enrols from the catalogue, prevents duplicates and updates dashboard stats', async () => {
    const { user } = renderApp({ route: '/catalogue?q=sql' });
    await user.click(await screen.findByRole('button', { name: 'Enrol in Introduction to SQL' }));
    expect(await screen.findByText('Enrolled successfully')).toBeInTheDocument();
    // The enrol button is replaced, so a duplicate enrolment cannot be triggered from the card.
    expect(screen.queryByRole('button', { name: 'Enrol in Introduction to SQL' })).not.toBeInTheDocument();
    expect(screen.getByText('Enrolled', { selector: 'span' })).toBeInTheDocument();

    expect(readStoredState()!.enrolments.filter((e) => e.courseId === 'sql-basics')).toHaveLength(1);

    await user.click(within(mainNav()).getByRole('link', { name: 'Dashboard' }));
    const stats = await screen.findByRole('region', { name: 'Learning statistics' });
    expect(within(stats).getByText('Enrolled courses').parentElement!.parentElement).toHaveTextContent('9');

    await user.click(within(mainNav()).getByRole('link', { name: 'My Learning' }));
    expect(await screen.findByRole('link', { name: 'Introduction to SQL' })).toBeInTheDocument();
  });

  it('updates course progress when modules are completed', async () => {
    const { user } = renderApp({ route: '/courses/presenting-with-impact' });
    const progressRegion = await screen.findByRole('region', { name: 'Your progress' });
    expect(within(progressRegion).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50');
    await user.click(screen.getByRole('button', { name: 'Mark “Designing clear slides” as complete' }));
    expect(within(progressRegion).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '75');
    await user.click(within(progressRegion).getByRole('button', { name: /Complete next module/ }));
    expect(within(progressRegion).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
    expect(await screen.findByText('Course completed!')).toBeInTheDocument();
    const stored = readStoredState()!.enrolments.find((e) => e.courseId === 'presenting-with-impact')!;
    expect(stored.completedModuleIds).toHaveLength(4);
    expect(stored.completedAt).toBeTruthy();
  });

  it('lets a user enrol from the course detail page', async () => {
    const { user } = renderApp({ route: '/courses/sql-basics' });
    await user.click(await screen.findByRole('button', { name: 'Enrol now' }));
    expect(await screen.findByRole('heading', { name: 'Your progress' })).toBeInTheDocument();
  });
});

describe('notifications', () => {
  it('marks single notifications read, marks all read and deletes, persisting changes', async () => {
    const { user } = renderApp({ route: '/notifications' });
    await screen.findByRole('heading', { level: 1, name: 'Notifications' });
    expect(screen.getByRole('tab', { name: /Unread/ })).toHaveTextContent('4');

    await user.click(screen.getByRole('button', { name: 'Mark “Mandatory training due soon” as read' }));
    expect(screen.getByRole('tab', { name: /Unread/ })).toHaveTextContent('3');
    expect(readStoredState()!.notifications.find((n) => n.id === 'ntf-1')!.read).toBe(true);

    await user.click(screen.getByRole('button', { name: /Mark all as read/ }));
    expect(screen.getByRole('tab', { name: /Unread/ })).toHaveTextContent('0');
    expect(readStoredState()!.notifications.every((n) => n.read)).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Delete notification “Scheduled maintenance”' }));
    const panel = screen.getByRole('tabpanel');
    expect(within(panel).queryByRole('heading', { name: 'Scheduled maintenance' })).not.toBeInTheDocument();
    expect(screen.getByText('Notification deleted')).toBeInTheDocument();
    expect(readStoredState()!.notifications.some((n) => n.title === 'Scheduled maintenance')).toBe(false);
  });

  it('filters unread notifications and shows an empty state when caught up', async () => {
    const { user } = renderApp({ route: '/notifications' });
    await user.click(await screen.findByRole('button', { name: /Mark all as read/ }));
    await user.click(screen.getByRole('tab', { name: /Unread/ }));
    expect(screen.getByText('You’re all caught up')).toBeInTheDocument();
  });
});

describe('profile, access requests and feedback', () => {
  it('edits and persists profile fields', async () => {
    const { user } = renderApp({ route: '/profile' });
    await user.click(await screen.findByRole('button', { name: /Edit profile/ }));
    const dialog = screen.getByRole('dialog', { name: 'Edit profile' });
    const title = within(dialog).getByLabelText(/Job title/);
    await user.clear(title);
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(within(dialog).getByText('This field is required.')).toBeInTheDocument();
    await user.type(title, 'Operations Team Lead');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getAllByText(/Operations Team Lead/).length).toBeGreaterThan(0);
    expect(readStoredState()!.profile.jobTitle).toBe('Operations Team Lead');
  });

  it('submits a simulated access request and shows confirmation', async () => {
    const { user } = renderApp({ route: '/team-reports' });
    await user.click(await screen.findByRole('button', { name: /Request access/ }));
    await user.click(screen.getByRole('button', { name: 'Submit request' }));
    expect(screen.getByText('Choose the level of access you need.')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText(/Access needed/), 'Team lead (view my team)');
    await user.type(screen.getByLabelText(/Reason for request/), 'Covering team lead duties next month.');
    await user.click(screen.getByRole('button', { name: 'Submit request' }));
    expect(await screen.findByRole('heading', { name: 'Your access request has been submitted' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Return to dashboard/ })).toHaveAttribute('href', '/dashboard');
    expect(readStoredState()!.accessRequests).toHaveLength(1);
  });

  it('validates and submits feedback, persisting it locally', async () => {
    const { user } = renderApp();
    await screen.findByRole('heading', { level: 1, name: /Yasin/ });
    await user.click(screen.getAllByRole('button', { name: 'Send feedback' })[0]);
    const dialog = screen.getByRole('dialog', { name: 'Share your feedback' });
    await user.click(within(dialog).getByRole('button', { name: 'Submit feedback' }));
    expect(within(dialog).getByText('Please choose a rating from 1 to 5 stars.')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('radio', { name: /4 stars/ }));
    await user.selectOptions(within(dialog).getByLabelText(/Feedback category/), 'Usability');
    await user.type(within(dialog).getByLabelText(/Comments/), 'The calendar is really easy to use.');
    await user.click(within(dialog).getByRole('button', { name: 'Submit feedback' }));
    expect(await within(dialog).findByText('Thanks for your feedback')).toBeInTheDocument();
    expect(readStoredState()!.feedback[0]).toMatchObject({ rating: 4, category: 'Usability' });
  });
});

describe('calendar', () => {
  it('displays events and opens event details', async () => {
    const { user } = renderApp({ route: '/calendar' });
    const agenda = await screen.findByRole('region', { name: 'This month' });
    const firstEvent = within(agenda).getAllByRole('button')[0];
    await user.click(firstEvent);
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Location')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('navigates between months', async () => {
    const { user } = renderApp({ route: '/calendar?date=2026-11-15' });
    expect(await screen.findByRole('heading', { name: 'November 2026' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByRole('heading', { name: 'December 2026' })).toBeInTheDocument();
  });
});
