import type {
  AccessRequest,
  AppNotification,
  AppState,
  CourseCategory,
  DevelopmentGoal,
  EmployeeProfile,
  Enrolment,
  FeedbackCategory,
  FeedbackEntry,
  NotificationCategory,
  Skill,
} from '../types';
import { CATEGORIES, getCourse } from '../data/courses';
import { DEMO_PROFILE } from '../data/profile';
import { STATE_VERSION, createSeedState } from '../data/seed';

export const STORAGE_KEY = 'learning-hub:state';

export type LoadResult =
  | { status: 'fresh'; state: AppState }
  | { status: 'loaded'; state: AppState }
  | { status: 'recovered'; state: AppState; reason: string };

type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isString = (value: unknown): value is string => typeof value === 'string';
const isValidTimestamp = (value: unknown): value is string => isString(value) && !Number.isNaN(Date.parse(value));

const NOTIFICATION_CATEGORIES: NotificationCategory[] = ['course', 'deadline', 'achievement', 'system'];
export const FEEDBACK_CATEGORIES: FeedbackCategory[] = [
  'Course content',
  'Usability',
  'Bug report',
  'Feature request',
  'Other',
];

function sanitiseEnrolment(value: unknown): Enrolment | null {
  if (!isRecord(value) || !isString(value.courseId)) return null;
  const course = getCourse(value.courseId);
  if (!course) return null;
  const validModuleIds = new Set(course.modules.map((m) => m.id));
  const completedModuleIds = Array.isArray(value.completedModuleIds)
    ? [...new Set(value.completedModuleIds.filter((id): id is string => isString(id) && validModuleIds.has(id)))]
    : [];
  const enrolledAt = isValidTimestamp(value.enrolledAt) ? value.enrolledAt : new Date().toISOString();
  const isComplete = completedModuleIds.length === course.modules.length;
  return {
    courseId: course.id,
    enrolledAt,
    lastAccessedAt: isValidTimestamp(value.lastAccessedAt) ? value.lastAccessedAt : enrolledAt,
    completedModuleIds,
    completedAt: isComplete ? (isValidTimestamp(value.completedAt) ? value.completedAt : enrolledAt) : undefined,
  };
}

function sanitiseNotification(value: unknown): AppNotification | null {
  if (!isRecord(value)) return null;
  const { id, title, message, category, createdAt, read, link } = value;
  if (!isString(id) || !isString(title) || !isString(message)) return null;
  if (!NOTIFICATION_CATEGORIES.includes(category as NotificationCategory)) return null;
  return {
    id,
    title,
    message,
    category: category as NotificationCategory,
    createdAt: isValidTimestamp(createdAt) ? createdAt : new Date().toISOString(),
    read: read === true,
    link: isString(link) && link.startsWith('/') ? link : undefined,
  };
}

function sanitiseFeedback(value: unknown): FeedbackEntry | null {
  if (!isRecord(value)) return null;
  const { id, rating, category, comment, createdAt, page } = value;
  if (!isString(id) || typeof rating !== 'number' || rating < 1 || rating > 5) return null;
  if (!FEEDBACK_CATEGORIES.includes(category as FeedbackCategory) || !isString(comment)) return null;
  return {
    id,
    rating: Math.round(rating),
    category: category as FeedbackCategory,
    comment,
    createdAt: isValidTimestamp(createdAt) ? createdAt : new Date().toISOString(),
    page: isString(page) ? page : undefined,
  };
}

function sanitiseAccessRequest(value: unknown): AccessRequest | null {
  if (!isRecord(value)) return null;
  const { id, resource, role, justification, requestedAt, reference } = value;
  if (![id, resource, role, justification, reference].every(isString)) return null;
  return {
    id: id as string,
    resource: resource as string,
    role: role as string,
    justification: justification as string,
    reference: reference as string,
    requestedAt: isValidTimestamp(requestedAt) ? requestedAt : new Date().toISOString(),
    status: 'pending',
  };
}

function sanitiseProfile(value: unknown): EmployeeProfile {
  const base = structuredClone(DEMO_PROFILE);
  if (!isRecord(value)) return base;
  const stringFields = ['firstName', 'lastName', 'jobTitle', 'department', 'location', 'email', 'bio'] as const;
  for (const field of stringFields) {
    const candidate = value[field];
    if (isString(candidate) && (field === 'bio' || candidate.trim().length > 0)) base[field] = candidate;
  }
  if (Array.isArray(value.interests)) {
    base.interests = value.interests.filter((c): c is CourseCategory => CATEGORIES.includes(c as CourseCategory));
  }
  if (Array.isArray(value.skills)) {
    const skills = value.skills.filter(
      (s): s is Skill =>
        isRecord(s) && isString(s.name) && typeof s.level === 'number' && Number.isInteger(s.level) && s.level >= 1 && s.level <= 5,
    );
    base.skills = skills;
  }
  if (Array.isArray(value.goals)) {
    base.goals = value.goals.filter(
      (g): g is DevelopmentGoal => isRecord(g) && isString(g.id) && isString(g.text) && typeof g.done === 'boolean',
    );
  }
  if (typeof value.weeklyGoalMinutes === 'number' && value.weeklyGoalMinutes > 0 && value.weeklyGoalMinutes <= 2400) {
    base.weeklyGoalMinutes = Math.round(value.weeklyGoalMinutes);
  }
  return base;
}

function sanitiseList<T>(value: unknown, sanitise: (item: unknown) => T | null): { items: T[]; dropped: number } {
  if (!Array.isArray(value)) return { items: [], dropped: value === undefined ? 0 : 1 };
  const items: T[] = [];
  let dropped = 0;
  for (const raw of value) {
    const item = sanitise(raw);
    if (item) items.push(item);
    else dropped += 1;
  }
  return { items, dropped };
}

/** Validates arbitrary parsed JSON into a safe AppState. Invalid entries are dropped, never trusted. */
export function sanitiseState(raw: unknown): { state: AppState; dropped: number } {
  if (!isRecord(raw)) throw new Error('Stored data is not an object');
  const enrolments = sanitiseList(raw.enrolments, sanitiseEnrolment);
  // De-duplicate enrolments by course id (keeps the first, prevents duplicate enrolment states).
  const seen = new Set<string>();
  const uniqueEnrolments = enrolments.items.filter((e) => (seen.has(e.courseId) ? false : (seen.add(e.courseId), true)));
  const notifications = sanitiseList(raw.notifications, sanitiseNotification);
  const feedback = sanitiseList(raw.feedback, sanitiseFeedback);
  const accessRequests = sanitiseList(raw.accessRequests, sanitiseAccessRequest);

  return {
    state: {
      version: STATE_VERSION,
      seededAt: isValidTimestamp(raw.seededAt) ? raw.seededAt : new Date().toISOString(),
      enrolments: uniqueEnrolments,
      notifications: notifications.items,
      profile: sanitiseProfile(raw.profile),
      feedback: feedback.items,
      accessRequests: accessRequests.items,
    },
    dropped:
      enrolments.dropped +
      (enrolments.items.length - uniqueEnrolments.length) +
      notifications.dropped +
      feedback.dropped +
      accessRequests.dropped,
  };
}

export function loadState(storage: Storage | undefined = safeLocalStorage()): LoadResult {
  if (!storage) return { status: 'fresh', state: createSeedState() };
  let raw: string | null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return { status: 'recovered', state: createSeedState(), reason: 'Browser storage is unavailable. Changes will not be saved.' };
  }
  return parseStoredState(raw);
}

/** Validates a raw stored value (as read from storage) into a state; never throws. */
export function parseStoredState(raw: string | null): LoadResult {
  if (raw === null) return { status: 'fresh', state: createSeedState() };

  try {
    const parsed: unknown = JSON.parse(raw);
    if (isRecord(parsed) && parsed.version !== STATE_VERSION) {
      return { status: 'recovered', state: createSeedState(), reason: 'Saved data was from an older version and has been reset.' };
    }
    const { state, dropped } = sanitiseState(parsed);
    if (dropped > 0) {
      return { status: 'recovered', state, reason: `Some saved items were invalid and have been skipped (${dropped}).` };
    }
    return { status: 'loaded', state };
  } catch {
    return { status: 'recovered', state: createSeedState(), reason: 'Saved data could not be read and has been reset to the demo defaults.' };
  }
}

export function saveState(state: AppState, storage: Storage | undefined = safeLocalStorage()): boolean {
  return writeRawState(JSON.stringify(state), storage);
}

/*
 * Cross-tab support. Every open tab shares this one stored value. Each save also records the ids of
 * the most recent saves it builds on (newest first), so a tab can tell whether a value saved by
 * another tab already contains its own latest change or was saved concurrently without it.
 * The extra `sync` field is ignored by `sanitiseState`, so older saved data stays compatible.
 */
export const MAX_REVISIONS = 20;

export function serialiseState(state: AppState, revisions: string[]): string {
  return JSON.stringify({ ...state, sync: { revisions: revisions.slice(0, MAX_REVISIONS) } });
}

/** Save ids recorded in a stored value, newest first (empty for older data or anything unreadable). */
export function readRevisions(raw: string | null): string[] {
  if (raw === null) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    const revisions = isRecord(parsed) && isRecord(parsed.sync) ? parsed.sync.revisions : undefined;
    return Array.isArray(revisions) ? revisions.filter(isString) : [];
  } catch {
    return [];
  }
}

/** The raw stored value: `null` when nothing is stored, `undefined` when storage can't be read. */
export function readRawState(storage: Storage | undefined = safeLocalStorage()): string | null | undefined {
  try {
    return storage ? storage.getItem(STORAGE_KEY) : undefined;
  } catch {
    return undefined;
  }
}

export function writeRawState(raw: string, storage: Storage | undefined = safeLocalStorage()): boolean {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, raw);
    return true;
  } catch {
    return false;
  }
}

export function clearState(storage: Storage | undefined = safeLocalStorage()): void {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {
    /* ignore — storage unavailable */
  }
}

function safeLocalStorage(): Storage | undefined {
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined;
  } catch {
    return undefined;
  }
}
