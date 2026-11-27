import type { TrainingEvent } from '../types';
import { addDays, startOfDay, toISODate } from '../lib/date';

interface EventTemplate extends Omit<TrainingEvent, 'date'> {
  offsetDays: number;
}

const EVENT_TEMPLATES: EventTemplate[] = [
  {
    id: 'evt-onboarding-cohort',
    title: 'New Starter Learning Orientation',
    type: 'webinar',
    offsetDays: -12,
    startTime: '10:00',
    endTime: '11:00',
    location: 'Online · Video call',
    host: 'Learning & Development Team',
    description: 'An overview of Learning Hub, recommended first courses and how to track your progress.',
  },
  {
    id: 'evt-safety-walkthrough',
    title: 'Site Safety Walkthrough',
    type: 'workshop',
    offsetDays: -5,
    startTime: '14:00',
    endTime: '15:30',
    location: 'Building B · Training Room 2',
    host: 'Priya Raman',
    courseId: 'workplace-safety',
    description: 'A guided, in-person walkthrough applying hazard-identification techniques on site.',
  },
  {
    id: 'evt-presenting-lab',
    title: 'Presenting with Impact — Practice Lab',
    type: 'live-session',
    offsetDays: 2,
    startTime: '13:00',
    endTime: '14:30',
    location: 'Online · Video call',
    host: 'Hannah Lowe',
    courseId: 'presenting-with-impact',
    description: 'Deliver a three-minute presentation in a small group and receive structured peer feedback.',
  },
  {
    id: 'evt-excel-clinic',
    title: 'Spreadsheet Drop-in Clinic',
    type: 'live-session',
    offsetDays: 4,
    startTime: '11:00',
    endTime: '12:00',
    location: 'Online · Video call',
    host: 'Tomás Alvarez',
    courseId: 'excel-analysis',
    description: 'Bring your questions on lookups and pivot tables. No preparation needed.',
  },
  {
    id: 'evt-leadership-roundtable',
    title: 'Aspiring Leaders Roundtable',
    type: 'workshop',
    offsetDays: 8,
    startTime: '09:30',
    endTime: '11:30',
    location: 'Building A · Conference Room 4',
    host: 'Dr. Amara Okafor',
    courseId: 'leading-teams',
    description: 'Discuss real leadership scenarios with peers who are preparing for their first lead role.',
  },
  {
    id: 'evt-wellbeing-session',
    title: 'Wellbeing Week: Managing Energy',
    type: 'webinar',
    offsetDays: 11,
    startTime: '12:30',
    endTime: '13:15',
    location: 'Online · Video call',
    host: 'Dr. Ines Moreau',
    courseId: 'resilience',
    description: 'A short lunchtime session on practical techniques for managing energy across the week.',
  },
  {
    id: 'evt-cloud-intro',
    title: 'Cloud Fundamentals Kick-off',
    type: 'live-session',
    offsetDays: 15,
    startTime: '15:00',
    endTime: '16:00',
    location: 'Online · Video call',
    host: 'Samuel Adeyemi',
    courseId: 'cloud-fundamentals',
    description: 'Meet the instructor and cohort, and get a guided tour of the course labs.',
  },
  {
    id: 'evt-lean-workshop',
    title: 'Lean Process Mapping Workshop',
    type: 'workshop',
    offsetDays: 19,
    startTime: '10:00',
    endTime: '12:30',
    location: 'Building C · Innovation Space',
    host: 'Grace Nakamura',
    courseId: 'lean-operations',
    description: 'Map a real process end to end and identify three improvement opportunities as a team.',
  },
  {
    id: 'evt-quarterly-review',
    title: 'Quarterly Development Review',
    type: 'deadline',
    offsetDays: 26,
    location: 'With your manager',
    description: 'Submit your updated development goals ahead of your quarterly review conversation.',
  },
  {
    id: 'evt-accessibility-talk',
    title: 'Accessibility Lunch & Learn',
    type: 'webinar',
    offsetDays: 33,
    startTime: '12:00',
    endTime: '13:00',
    location: 'Online · Video call',
    host: 'Lena Fischer',
    courseId: 'accessible-design',
    description: 'A practical demo of navigating common tools using only a keyboard and a screen reader.',
  },
];

/**
 * Returns the training events anchored to the date the demo was seeded, so the
 * calendar always contains a realistic spread of past and upcoming events.
 */
export function getTrainingEvents(seededAt: string): TrainingEvent[] {
  const anchor = new Date(seededAt);
  const base = Number.isNaN(anchor.getTime()) ? new Date() : anchor;
  return EVENT_TEMPLATES.map(({ offsetDays, ...event }) => {
    // Scheduled sessions never fall on a weekend: roll Saturday/Sunday forward to Monday.
    const date = addDays(startOfDay(base), offsetDays);
    const day = date.getDay();
    const weekdayOffset = event.type === 'deadline' ? 0 : day === 6 ? 2 : day === 0 ? 1 : 0;
    return { ...event, date: toISODate(addDays(date, weekdayOffset)) };
  });
}
