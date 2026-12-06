import type { AppNotification, AppState, Enrolment } from '../types';
import { formatDate, isoTimestampDaysAgo } from '../lib/date';
import { getCourseDueDate } from '../lib/courses';
import { getCourse } from './courses';
import { getTrainingEvents } from './events';
import { DEMO_PROFILE } from './profile';

export const STATE_VERSION = 1;

function enrolment(courseId: string, enrolledDaysAgo: number, completed: number, total: number, finishedDaysAgo?: number, now = new Date()): Enrolment {
  return {
    courseId,
    enrolledAt: isoTimestampDaysAgo(enrolledDaysAgo, 0, now),
    lastAccessedAt: isoTimestampDaysAgo(finishedDaysAgo ?? Math.max(0, Math.floor(enrolledDaysAgo / 3)), 2, now),
    completedModuleIds: Array.from({ length: completed }, (_, i) => `${courseId}-m${i + 1}`),
    completedAt: completed === total ? isoTimestampDaysAgo(finishedDaysAgo ?? 1, 0, now) : undefined,
  };
}

function seedEnrolments(now: Date): Enrolment[] {
  return [
    enrolment('workplace-safety', 40, 5, 5, 24, now),
    enrolment('data-privacy', 30, 4, 4, 12, now),
    enrolment('effective-communication', 21, 4, 4, 6, now),
    enrolment('resilience', 18, 3, 3, 9, now),
    enrolment('presenting-with-impact', 7, 2, 4, undefined, now),
    enrolment('code-of-conduct', 5, 1, 4, undefined, now),
    enrolment('excel-analysis', 10, 2, 5, undefined, now),
    enrolment('cloud-fundamentals', 2, 0, 5, undefined, now),
  ];
}

/** e.g. "Thu 3 Dec" — absolute dates stay accurate however long ago the notification was sent. */
function shortDate(iso: string): string {
  return formatDate(iso, { weekday: 'short', day: 'numeric', month: 'short' });
}

function seedNotifications(now: Date): AppNotification[] {
  // Derive dates from the same sources the dashboard and calendar use, so they always agree
  // (including the weekend shift applied to scheduled sessions).
  const seededAt = now.toISOString();
  const conductCourse = getCourse('code-of-conduct');
  const conductDue = conductCourse ? getCourseDueDate(conductCourse, seededAt) : null;
  const practiceLab = getTrainingEvents(seededAt).find((event) => event.id === 'evt-presenting-lab');

  return [
    {
      id: 'ntf-1',
      title: 'Mandatory training due soon',
      message: `Code of Conduct & Ethical Decision Making is due ${conductDue ? `on ${shortDate(conductDue)}` : 'soon'}. You have 3 modules remaining.`,
      category: 'deadline',
      createdAt: isoTimestampDaysAgo(0, 1, now),
      read: false,
      link: '/courses/code-of-conduct',
    },
    {
      id: 'ntf-2',
      title: 'Practice lab scheduled',
      message: `Your Presenting with Impact practice lab is scheduled${
        practiceLab ? ` for ${shortDate(practiceLab.date)}${practiceLab.startTime ? `, ${practiceLab.startTime}` : ''}` : ''
      }. Prepare a three-minute talk on any topic.`,
      category: 'course',
      createdAt: isoTimestampDaysAgo(0, 4, now),
      read: false,
      link: '/calendar',
    },
    {
      id: 'ntf-3',
      title: 'Milestone completed',
      message: 'You completed “Foundations & Compliance” on your Operations Team Lead pathway.',
      category: 'achievement',
      createdAt: isoTimestampDaysAgo(1, 3, now),
      read: false,
      link: '/learning-path',
    },
    {
      id: 'ntf-4',
      title: 'New course available',
      message: 'Designing Effective Dashboards has been added to the catalogue in Data & Analytics.',
      category: 'course',
      createdAt: isoTimestampDaysAgo(2, 0, now),
      read: false,
      link: '/courses/dashboard-design',
    },
    {
      id: 'ntf-5',
      title: 'Course completed',
      message: 'Congratulations on completing Clear & Effective Workplace Communication.',
      category: 'achievement',
      createdAt: isoTimestampDaysAgo(6, 0, now),
      read: true,
      link: '/courses/effective-communication',
    },
    {
      id: 'ntf-6',
      title: 'Scheduled maintenance',
      message: 'Learning Hub will be briefly unavailable on Sunday between 02:00 and 03:00 for planned maintenance.',
      category: 'system',
      createdAt: isoTimestampDaysAgo(8, 0, now),
      read: true,
    },
    {
      id: 'ntf-7',
      title: 'Data Privacy training completed',
      message: 'Your completion has been recorded. Your next refresher will be due in 12 months.',
      category: 'achievement',
      createdAt: isoTimestampDaysAgo(12, 0, now),
      read: true,
      link: '/courses/data-privacy',
    },
    {
      id: 'ntf-8',
      title: 'Profile reminder',
      message: 'Add your learning interests to receive more relevant course recommendations.',
      category: 'system',
      createdAt: isoTimestampDaysAgo(15, 0, now),
      read: true,
      link: '/profile',
    },
  ];
}

export function createSeedState(now: Date = new Date()): AppState {
  return {
    version: STATE_VERSION,
    seededAt: now.toISOString(),
    enrolments: seedEnrolments(now),
    notifications: seedNotifications(now),
    profile: structuredClone(DEMO_PROFILE),
    feedback: [],
    accessRequests: [],
  };
}
