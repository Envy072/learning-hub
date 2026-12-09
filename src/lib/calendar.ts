import type { Enrolment, TrainingEvent, TrainingEventType } from '../types';
import { COURSES } from '../data/courses';
import { getTrainingEvents } from '../data/events';
import { getCourseDueDate, getStatus } from './courses';
import { parseISODate, toISODate } from './date';

export interface CalendarDay {
  date: Date;
  iso: string;
  inMonth: boolean;
}

/** Returns a Monday-first 6-week grid for the month containing `month`. */
export function getMonthGrid(month: Date): CalendarDay[] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7; // Monday = 0
  const start = new Date(first);
  start.setDate(first.getDate() - offset);
  return Array.from({ length: 42 }, (_, i) => {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    return { date, iso: toISODate(date), inMonth: date.getMonth() === month.getMonth() };
  });
}

export const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const EVENT_TYPE_LABEL: Record<TrainingEventType, string> = {
  'live-session': 'Live session',
  workshop: 'Workshop',
  deadline: 'Deadline',
  webinar: 'Webinar',
};

/**
 * All calendar items: scheduled events plus generated deadlines for mandatory
 * courses that are not yet complete.
 */
export function getCalendarEvents(seededAt: string, enrolments: Enrolment[]): TrainingEvent[] {
  const byCourse = new Map(enrolments.map((e) => [e.courseId, e]));
  const deadlines: TrainingEvent[] = COURSES.flatMap((course) => {
    const due = getCourseDueDate(course, seededAt);
    if (!due || getStatus(course, byCourse.get(course.id)) === 'completed') return [];
    return [
      {
        id: `deadline-${course.id}`,
        title: `Due: ${course.title}`,
        type: 'deadline' as const,
        date: due,
        location: 'Online · Self-paced',
        description: `Mandatory training deadline. Complete all ${course.modules.length} modules before the end of the day.`,
        courseId: course.id,
      },
    ];
  });
  return [...getTrainingEvents(seededAt), ...deadlines].sort(
    (a, b) => a.date.localeCompare(b.date) || (a.startTime ?? '').localeCompare(b.startTime ?? ''),
  );
}

export function groupEventsByDate(events: TrainingEvent[]): Map<string, TrainingEvent[]> {
  const map = new Map<string, TrainingEvent[]>();
  for (const event of events) {
    const list = map.get(event.date) ?? [];
    list.push(event);
    map.set(event.date, list);
  }
  return map;
}

export function getUpcomingEvents(events: TrainingEvent[], today: Date = new Date(), limit = 5): TrainingEvent[] {
  const todayIso = toISODate(today);
  return events.filter((e) => e.date >= todayIso).slice(0, limit);
}

export function isSameMonth(iso: string, month: Date): boolean {
  const d = parseISODate(iso);
  return d.getFullYear() === month.getFullYear() && d.getMonth() === month.getMonth();
}
