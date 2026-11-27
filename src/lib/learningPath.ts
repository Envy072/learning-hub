import type { Course, Enrolment, LearningPath, Milestone } from '../types';
import { getCourse } from '../data/courses';
import { getStatus } from './courses';

export type MilestoneState = 'completed' | 'current' | 'locked';

export interface MilestoneProgress {
  milestone: Milestone;
  state: MilestoneState;
  courses: Course[];
  completedCount: number;
  progress: number;
}

/**
 * Milestones unlock sequentially: a milestone is available once every course
 * in the previous milestone is complete. The first unfinished, unlocked
 * milestone is the "current" one.
 */
export function getMilestoneProgress(path: LearningPath, enrolments: Enrolment[]): MilestoneProgress[] {
  const byCourse = new Map(enrolments.map((e) => [e.courseId, e]));
  let previousComplete = true;

  return path.milestones.map((milestone) => {
    const courses = milestone.courseIds.map(getCourse).filter((c): c is Course => Boolean(c));
    const completedCount = courses.filter((c) => getStatus(c, byCourse.get(c.id)) === 'completed').length;
    const isComplete = courses.length > 0 && completedCount === courses.length;

    let state: MilestoneState;
    if (isComplete && previousComplete) state = 'completed';
    else if (previousComplete) state = 'current';
    else state = 'locked';

    previousComplete = previousComplete && isComplete;
    return {
      milestone,
      state,
      courses,
      completedCount,
      progress: courses.length ? Math.round((completedCount / courses.length) * 100) : 0,
    };
  });
}

export interface NextAction {
  milestone: Milestone;
  course: Course;
  action: 'enrol' | 'start' | 'continue';
}

export function getNextAction(path: LearningPath, enrolments: Enrolment[]): NextAction | null {
  const current = getMilestoneProgress(path, enrolments).find((m) => m.state === 'current');
  if (!current) return null;
  const byCourse = new Map(enrolments.map((e) => [e.courseId, e]));
  // Prefer finishing something already started, then something enrolled, then a new enrolment.
  const ranked = current.courses
    .map((course) => ({ course, status: getStatus(course, byCourse.get(course.id)) }))
    .filter((c) => c.status !== 'completed')
    .sort((a, b) => rank(a.status) - rank(b.status));
  const next = ranked[0];
  if (!next) return null;
  const action = next.status === 'in-progress' ? 'continue' : next.status === 'not-started' ? 'start' : 'enrol';
  return { milestone: current.milestone, course: next.course, action };
}

function rank(status: string): number {
  return status === 'in-progress' ? 0 : status === 'not-started' ? 1 : 2;
}

export function getPathProgress(path: LearningPath, enrolments: Enrolment[]): number {
  const milestones = getMilestoneProgress(path, enrolments);
  const total = milestones.reduce((t, m) => t + m.courses.length, 0);
  const done = milestones.reduce((t, m) => t + m.completedCount, 0);
  return total ? Math.round((done / total) * 100) : 0;
}
