import { addDays, formatDate, startOfDay } from '../lib/date';

/** Demo weekly learning minutes for the eight weeks leading up to the seed date. */
const WEEKLY_MINUTES = [45, 70, 30, 95, 120, 80, 135, 110];

export interface WeeklyActivity {
  week: string;
  minutes: number;
}

export function getWeeklyActivity(seededAt: string): WeeklyActivity[] {
  const anchor = new Date(seededAt);
  const base = startOfDay(Number.isNaN(anchor.getTime()) ? new Date() : anchor);
  const monday = addDays(base, -((base.getDay() + 6) % 7));
  return WEEKLY_MINUTES.map((minutes, i) => ({
    week: formatDate(addDays(monday, (i - (WEEKLY_MINUTES.length - 1)) * 7), { day: 'numeric', month: 'short' }),
    minutes,
  }));
}
