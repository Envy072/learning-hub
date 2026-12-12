/**
 * Message protocol between the Landing Page and its isolated preview (`/preview.html`, in an iframe).
 * Both sides accept a message only if it comes from the same origin, from the expected window, and
 * matches one of these exact shapes. Anything else is ignored.
 */
import { DEMOS } from './demos';

/**
 * The areas of the application the Landing Page's product tour visits, in tour order, and the app route
 * each one opens.
 */
export const PREVIEW_VIEWS = {
  dashboard: { label: 'Dashboard', path: '/dashboard' },
  'my-learning': { label: 'My Learning', path: '/my-learning' },
  catalogue: { label: 'Course Catalogue', path: '/catalogue' },
  course: { label: 'Course details', path: '/courses/excel-analysis' },
  'learning-path': { label: 'Learning Path', path: '/learning-path' },
  calendar: { label: 'Calendar', path: '/calendar' },
  development: { label: 'Development', path: '/profile' },
} as const;

export type PreviewView = keyof typeof PREVIEW_VIEWS;

export const PREVIEW_VIEW_IDS = Object.keys(PREVIEW_VIEWS) as PreviewView[];

export function isPreviewView(value: unknown): value is PreviewView {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(PREVIEW_VIEWS, value);
}

/** The preview area a route belongs to, if any (course pages all count as "Course details"). */
export function viewForPath(pathname: string): PreviewView | null {
  if (pathname.startsWith('/courses/')) return 'course';
  return PREVIEW_VIEW_IDS.find((view) => PREVIEW_VIEWS[view].path === pathname) ?? null;
}

const FROM_LANDING = 'learning-hub:landing';
const FROM_PREVIEW = 'learning-hub:preview';

/**
 * Landing Page -> preview: show step `step` of an area's demonstration (see `demos.ts`).
 * `fresh` first restores the preview's demo data to its initial state.
 */
export type LandingMessage = { source: typeof FROM_LANDING; type: 'demo'; view: PreviewView; step: number; fresh: boolean };
/**
 * Preview -> Landing Page.
 * - `ready`: the preview has loaded and listens for messages (once per load).
 * - `location`: the visitor moved; `view` is null outside the tour's areas.
 * - `step-applied`: a requested step is on screen.
 * - `interaction`: the visitor used the preview directly (pointer, keyboard, wheel or touch).
 */
export type PreviewMessage =
  | { source: typeof FROM_PREVIEW; type: 'ready' }
  | { source: typeof FROM_PREVIEW; type: 'location'; view: PreviewView | null }
  | { source: typeof FROM_PREVIEW; type: 'step-applied'; view: PreviewView; step: number }
  | { source: typeof FROM_PREVIEW; type: 'interaction' };

export const landingMessage = (view: PreviewView, step = 0, fresh = false): LandingMessage => ({ source: FROM_LANDING, type: 'demo', view, step, fresh });
export const readyMessage = (): PreviewMessage => ({ source: FROM_PREVIEW, type: 'ready' });
export const locationMessage = (view: PreviewView | null): PreviewMessage => ({ source: FROM_PREVIEW, type: 'location', view });
export const stepAppliedMessage = (view: PreviewView, step: number): PreviewMessage => ({ source: FROM_PREVIEW, type: 'step-applied', view, step });
export const interactionMessage = (): PreviewMessage => ({ source: FROM_PREVIEW, type: 'interaction' });

/** A step index that exists in that area's demonstration. */
export function isDemoStep(view: PreviewView, step: unknown): step is number {
  return typeof step === 'number' && Number.isInteger(step) && step >= 0 && step < DEMOS[view].steps.length;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Validates a message received by the preview. */
export function parseLandingMessage(data: unknown): LandingMessage | null {
  if (!isRecord(data) || data.source !== FROM_LANDING || data.type !== 'demo' || !isPreviewView(data.view)) return null;
  if (!isDemoStep(data.view, data.step) || typeof data.fresh !== 'boolean') return null;
  return landingMessage(data.view, data.step, data.fresh);
}

/** Validates a message received by the Landing Page. */
export function parsePreviewMessage(data: unknown): PreviewMessage | null {
  if (!isRecord(data) || data.source !== FROM_PREVIEW) return null;
  if (data.type === 'ready') return readyMessage();
  if (data.type === 'location' && (data.view === null || isPreviewView(data.view))) return locationMessage(data.view);
  if (data.type === 'step-applied' && isPreviewView(data.view) && isDemoStep(data.view, data.step)) return stepAppliedMessage(data.view, data.step);
  if (data.type === 'interaction') return interactionMessage();
  return null;
}

/** True only for messages from this site's own origin. */
export function isSameOrigin(origin: string): boolean {
  return origin === window.location.origin;
}
