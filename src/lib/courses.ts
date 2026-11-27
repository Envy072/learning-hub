import type { Course, CourseStatus, Enrolment } from '../types';
import { getCourse, getCourseDuration } from '../data/courses';
import { addDays, daysBetween, parseISODate, startOfDay, toISODate } from './date';

export interface EnrolledCourse {
  course: Course;
  enrolment: Enrolment;
  progress: number;
  status: Exclude<CourseStatus, 'not-enrolled'>;
  remainingMinutes: number;
  nextModuleId: string | null;
}

export function getProgress(course: Course, enrolment: Enrolment | undefined): number {
  if (!enrolment || course.modules.length === 0) return 0;
  return Math.round((enrolment.completedModuleIds.length / course.modules.length) * 100);
}

export function getStatus(course: Course, enrolment: Enrolment | undefined): CourseStatus {
  if (!enrolment) return 'not-enrolled';
  const progress = getProgress(course, enrolment);
  if (progress >= 100) return 'completed';
  if (progress > 0) return 'in-progress';
  return 'not-started';
}

export function getRemainingMinutes(course: Course, enrolment: Enrolment | undefined): number {
  const done = new Set(enrolment?.completedModuleIds ?? []);
  return course.modules.filter((m) => !done.has(m.id)).reduce((t, m) => t + m.durationMinutes, 0);
}

export function getNextModuleId(course: Course, enrolment: Enrolment | undefined): string | null {
  const done = new Set(enrolment?.completedModuleIds ?? []);
  return course.modules.find((m) => !done.has(m.id))?.id ?? null;
}

export function getEnrolledCourses(enrolments: Enrolment[]): EnrolledCourse[] {
  return enrolments.flatMap((enrolment) => {
    const course = getCourse(enrolment.courseId);
    if (!course) return [];
    return [
      {
        course,
        enrolment,
        progress: getProgress(course, enrolment),
        status: getStatus(course, enrolment) as EnrolledCourse['status'],
        remainingMinutes: getRemainingMinutes(course, enrolment),
        nextModuleId: getNextModuleId(course, enrolment),
      },
    ];
  });
}

export function getCourseDueDate(course: Course, seededAt: string): string | null {
  if (course.dueInDays === undefined) return null;
  const anchor = new Date(seededAt);
  return toISODate(addDays(startOfDay(Number.isNaN(anchor.getTime()) ? new Date() : anchor), course.dueInDays));
}

export function daysUntil(isoDate: string, today: Date = new Date()): number {
  return daysBetween(today, parseISODate(isoDate));
}

export interface LearningStats {
  enrolled: number;
  completed: number;
  inProgress: number;
  notStarted: number;
  overallProgress: number;
  minutesCompleted: number;
}

export function computeStats(enrolments: Enrolment[]): LearningStats {
  const enrolled = getEnrolledCourses(enrolments);
  const completed = enrolled.filter((e) => e.status === 'completed').length;
  const inProgress = enrolled.filter((e) => e.status === 'in-progress').length;
  const notStarted = enrolled.filter((e) => e.status === 'not-started').length;
  const overallProgress = enrolled.length
    ? Math.round(enrolled.reduce((total, e) => total + e.progress, 0) / enrolled.length)
    : 0;
  const minutesCompleted = enrolled.reduce(
    (total, e) => total + (getCourseDuration(e.course) - e.remainingMinutes),
    0,
  );
  return { enrolled: enrolled.length, completed, inProgress, notStarted, overallProgress, minutesCompleted };
}

export interface CourseFilters {
  query: string;
  categories: string[];
  difficulties: string[];
}

export function matchesQuery(course: Course, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [course.title, course.summary, course.category, course.instructor, ...course.skills]
    .join(' ')
    .toLowerCase()
    .includes(q);
}

export function filterCourses(courses: Course[], filters: CourseFilters): Course[] {
  return courses.filter(
    (course) =>
      matchesQuery(course, filters.query) &&
      (filters.categories.length === 0 || filters.categories.includes(course.category)) &&
      (filters.difficulties.length === 0 || filters.difficulties.includes(course.difficulty)),
  );
}
