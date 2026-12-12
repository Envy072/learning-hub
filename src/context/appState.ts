import { createContext } from 'react';
import type { AccessRequest, AppNotification, AppState, EmployeeProfile, FeedbackEntry } from '../types';
import { getCourse } from '../data/courses';

export type AppAction =
  | { type: 'enrol'; courseId: string; now: string; notificationId: string }
  | { type: 'unenrol'; courseId: string }
  /**
   * `complete` states the intended result ("mark as complete" / "not complete"), so applying the action
   * on top of a change saved meanwhile in another tab can't undo it. Without it the module is toggled.
   */
  | { type: 'toggleModule'; courseId: string; moduleId: string; complete?: boolean; now: string; notificationId: string }
  | { type: 'touchCourse'; courseId: string; now: string }
  | { type: 'resetCourse'; courseId: string; now: string }
  | { type: 'markRead'; id: string; read: boolean }
  | { type: 'markAllRead' }
  | { type: 'deleteNotification'; id: string }
  | { type: 'clearReadNotifications' }
  /** A function patch is computed from the latest profile, so list edits never work from an outdated copy. */
  | { type: 'updateProfile'; patch: ProfilePatch }
  | { type: 'addFeedback'; entry: FeedbackEntry }
  | { type: 'addAccessRequest'; request: AccessRequest }
  | { type: 'replace'; state: AppState };

export type ProfilePatch = Partial<EmployeeProfile> | ((profile: EmployeeProfile) => Partial<EmployeeProfile>);

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'enrol': {
      const course = getCourse(action.courseId);
      // Guard against unknown courses and duplicate enrolments.
      if (!course || state.enrolments.some((e) => e.courseId === action.courseId)) return state;
      const notification: AppNotification = {
        id: action.notificationId,
        title: 'Enrolment confirmed',
        message: `You are now enrolled in ${course.title}. It has been added to My Learning.`,
        category: 'course',
        createdAt: action.now,
        read: false,
        link: `/courses/${course.id}`,
      };
      return {
        ...state,
        enrolments: [
          ...state.enrolments,
          { courseId: course.id, enrolledAt: action.now, lastAccessedAt: action.now, completedModuleIds: [] },
        ],
        notifications: [notification, ...state.notifications],
      };
    }
    case 'unenrol':
      return { ...state, enrolments: state.enrolments.filter((e) => e.courseId !== action.courseId) };
    case 'toggleModule': {
      const course = getCourse(action.courseId);
      const target = state.enrolments.find((e) => e.courseId === action.courseId);
      if (!course || !target || !course.modules.some((m) => m.id === action.moduleId)) return state;
      const done = new Set(target.completedModuleIds);
      const complete = action.complete ?? !done.has(action.moduleId);
      if (complete === done.has(action.moduleId)) return state;
      if (complete) done.add(action.moduleId);
      else done.delete(action.moduleId);
      // Keep module order stable for predictable "next module" behaviour.
      const completedModuleIds = course.modules.map((m) => m.id).filter((id) => done.has(id));
      const nowComplete = completedModuleIds.length === course.modules.length;
      const wasComplete = Boolean(target.completedAt);
      const enrolments = state.enrolments.map((e) =>
        e.courseId === action.courseId
          ? { ...e, completedModuleIds, lastAccessedAt: action.now, completedAt: nowComplete ? (e.completedAt ?? action.now) : undefined }
          : e,
      );
      const notifications =
        nowComplete && !wasComplete
          ? [
              {
                id: action.notificationId,
                title: 'Course completed',
                message: `Congratulations on completing ${course.title}.`,
                category: 'achievement' as const,
                createdAt: action.now,
                read: false,
                link: `/courses/${course.id}`,
              },
              ...state.notifications,
            ]
          : state.notifications;
      return { ...state, enrolments, notifications };
    }
    case 'touchCourse':
      return {
        ...state,
        enrolments: state.enrolments.map((e) => (e.courseId === action.courseId ? { ...e, lastAccessedAt: action.now } : e)),
      };
    case 'resetCourse':
      return {
        ...state,
        enrolments: state.enrolments.map((e) =>
          e.courseId === action.courseId ? { ...e, completedModuleIds: [], completedAt: undefined, lastAccessedAt: action.now } : e,
        ),
      };
    case 'markRead':
      return {
        ...state,
        notifications: state.notifications.map((n) => (n.id === action.id ? { ...n, read: action.read } : n)),
      };
    case 'markAllRead':
      return { ...state, notifications: state.notifications.map((n) => (n.read ? n : { ...n, read: true })) };
    case 'deleteNotification':
      return { ...state, notifications: state.notifications.filter((n) => n.id !== action.id) };
    case 'clearReadNotifications':
      return { ...state, notifications: state.notifications.filter((n) => !n.read) };
    case 'updateProfile': {
      const patch = typeof action.patch === 'function' ? action.patch(state.profile) : action.patch;
      return { ...state, profile: { ...state.profile, ...patch } };
    }
    case 'addFeedback':
      return { ...state, feedback: [action.entry, ...state.feedback] };
    case 'addAccessRequest':
      return { ...state, accessRequests: [action.request, ...state.accessRequests] };
    case 'replace':
      return action.state;
    default:
      return state;
  }
}

export type EnrolResult = 'enrolled' | 'already-enrolled' | 'not-found';

export interface AppStateContextValue {
  state: AppState;
  enrol: (courseId: string) => EnrolResult;
  unenrol: (courseId: string) => void;
  toggleModule: (courseId: string, moduleId: string, complete?: boolean) => void;
  touchCourse: (courseId: string) => void;
  resetCourse: (courseId: string) => void;
  markRead: (id: string, read?: boolean) => void;
  markAllRead: () => void;
  deleteNotification: (id: string) => void;
  clearReadNotifications: () => void;
  updateProfile: (patch: ProfilePatch) => void;
  addFeedback: (entry: Omit<FeedbackEntry, 'id' | 'createdAt'>) => FeedbackEntry;
  addAccessRequest: (request: Pick<AccessRequest, 'resource' | 'role' | 'justification'>) => AccessRequest;
  resetDemo: () => void;
  /** `memory` when nothing may be written to browser storage (the Landing Page preview). */
  persistence: 'local' | 'memory';
}

export const AppStateContext = createContext<AppStateContextValue | null>(null);
