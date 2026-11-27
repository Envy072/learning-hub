import { describe, expect, it } from 'vitest';
import { appReducer } from '../context/appState';
import { createSeedState } from '../data/seed';
import { COURSES, getCourse } from '../data/courses';
import { LEARNING_PATH } from '../data/learningPath';
import { computeStats, filterCourses } from '../lib/courses';
import { getMilestoneProgress, getNextAction } from '../lib/learningPath';
import { getRecommendations } from '../lib/recommendations';
import { getCalendarEvents, getMonthGrid } from '../lib/calendar';

const NOW = '2026-11-27T09:00:00.000Z';

describe('dashboard statistics', () => {
  it('derives counts and average progress from enrolments', () => {
    const stats = computeStats(createSeedState().enrolments);
    // Seed: 4 completed, 3 in progress, 1 not started.
    expect(stats).toMatchObject({ enrolled: 8, completed: 4, inProgress: 3, notStarted: 1 });
    expect(stats.overallProgress).toBe(Math.round((100 * 4 + 50 + 25 + 40 + 0) / 8));
  });

  it('returns zeros for no enrolments', () => {
    expect(computeStats([])).toMatchObject({ enrolled: 0, completed: 0, inProgress: 0, overallProgress: 0 });
  });
});

describe('course filtering and search', () => {
  it('matches title, skill and instructor text case-insensitively', () => {
    expect(filterCourses(COURSES, { query: 'sql', categories: [], difficulties: [] }).map((c) => c.id)).toEqual(['sql-basics']);
    expect(filterCourses(COURSES, { query: 'hannah lowe', categories: [], difficulties: [] })).toHaveLength(2);
  });

  it('combines category and difficulty filters', () => {
    const result = filterCourses(COURSES, { query: '', categories: ['Data & Analytics'], difficulties: ['Advanced'] });
    expect(result.map((c) => c.id)).toEqual(['dashboard-design']);
  });

  it('returns an empty list when nothing matches', () => {
    expect(filterCourses(COURSES, { query: 'quantum basket weaving', categories: [], difficulties: [] })).toEqual([]);
  });
});

describe('reducer', () => {
  it('enrols once and ignores duplicate enrolments', () => {
    const start = createSeedState();
    const once = appReducer(start, { type: 'enrol', courseId: 'sql-basics', now: NOW, notificationId: 'n1' });
    const twice = appReducer(once, { type: 'enrol', courseId: 'sql-basics', now: NOW, notificationId: 'n2' });
    expect(once.enrolments).toHaveLength(start.enrolments.length + 1);
    expect(twice).toBe(once);
    expect(once.notifications[0]).toMatchObject({ id: 'n1', title: 'Enrolment confirmed', read: false });
  });

  it('ignores enrolment in unknown courses', () => {
    const start = createSeedState();
    expect(appReducer(start, { type: 'enrol', courseId: 'nope', now: NOW, notificationId: 'x' })).toBe(start);
  });

  it('marks a course complete and adds an achievement when the last module is done', () => {
    let state = createSeedState(); // presenting-with-impact: 2 of 4 modules done
    const course = getCourse('presenting-with-impact')!;
    for (const m of course.modules.slice(2)) {
      state = appReducer(state, { type: 'toggleModule', courseId: course.id, moduleId: m.id, now: NOW, notificationId: `c-${m.id}` });
    }
    const enrolment = state.enrolments.find((e) => e.courseId === course.id)!;
    expect(enrolment.completedModuleIds).toHaveLength(course.modules.length);
    expect(enrolment.completedAt).toBe(NOW);
    expect(state.notifications[0]).toMatchObject({ category: 'achievement', title: 'Course completed' });
  });

  it('handles notification read state, mark all and delete', () => {
    let state = createSeedState();
    state = appReducer(state, { type: 'markRead', id: 'ntf-1', read: true });
    expect(state.notifications.find((n) => n.id === 'ntf-1')!.read).toBe(true);
    state = appReducer(state, { type: 'markAllRead' });
    expect(state.notifications.every((n) => n.read)).toBe(true);
    state = appReducer(state, { type: 'deleteNotification', id: 'ntf-2' });
    expect(state.notifications.some((n) => n.id === 'ntf-2')).toBe(false);
  });
});

describe('learning path', () => {
  it('unlocks milestones sequentially', () => {
    const progress = getMilestoneProgress(LEARNING_PATH, createSeedState().enrolments);
    expect(progress.map((m) => m.state)).toEqual(['completed', 'current', 'locked', 'locked', 'locked']);
  });

  it('suggests continuing the in-progress course in the current milestone', () => {
    const next = getNextAction(LEARNING_PATH, createSeedState().enrolments);
    expect(next).toMatchObject({ action: 'continue', course: { id: 'presenting-with-impact' } });
  });
});

describe('recommendations', () => {
  it('excludes enrolled courses and explains why each course is suggested', () => {
    const state = createSeedState();
    const recs = getRecommendations(state.profile, state.enrolments, LEARNING_PATH, 20);
    const enrolled = new Set(state.enrolments.map((e) => e.courseId));
    expect(recs.every((r) => !enrolled.has(r.course.id))).toBe(true);
    expect(recs.every((r) => r.reasons.length > 0)).toBe(true);
  });

  it('ranks courses matching selected interests above unrelated ones', () => {
    const state = createSeedState();
    const recs = getRecommendations({ ...state.profile, interests: ['Technology'] }, state.enrolments, LEARNING_PATH, 20);
    const techIndex = recs.findIndex((r) => r.course.category === 'Technology');
    const wellbeingIndex = recs.findIndex((r) => r.course.category === 'Wellbeing' || r.course.category === 'Operations');
    expect(techIndex).toBeGreaterThanOrEqual(0);
    expect(techIndex).toBeLessThan(wellbeingIndex);
  });
});

describe('calendar', () => {
  it('builds a Monday-first six-week grid', () => {
    const grid = getMonthGrid(new Date(2026, 10, 1)); // November 2026 starts on a Sunday
    expect(grid).toHaveLength(42);
    expect(grid[0].iso).toBe('2026-10-26');
    expect(grid[6].iso).toBe('2026-11-01');
  });

  it('adds deadlines for incomplete mandatory courses only', () => {
    const state = createSeedState(new Date(NOW));
    const ids = getCalendarEvents(state.seededAt, state.enrolments).map((e) => e.id);
    expect(ids).toContain('deadline-code-of-conduct');
    expect(ids).not.toContain('deadline-workplace-safety'); // completed in seed
  });
});
