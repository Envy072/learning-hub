import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import type { AccessRequest, AppState, EmployeeProfile, FeedbackEntry } from '../types';
import { AppStateContext, appReducer, type AppStateContextValue, type EnrolResult } from './appState';
import { clearState, loadState, saveState } from '../lib/storage';
import { createSeedState } from '../data/seed';
import { getCourse } from '../data/courses';
import { createId } from '../lib/format';
import { useToast } from '../hooks/useToast';

interface AppStateProviderProps {
  children: ReactNode;
  /** Optional initial state, used by tests to start from a known fixture. */
  initialState?: AppState;
}

export function AppStateProvider({ children, initialState }: AppStateProviderProps) {
  const { notify } = useToast();
  const [initial] = useState(() =>
    initialState ? { status: 'loaded' as const, state: initialState } : loadState(),
  );
  const [state, dispatch] = useReducer(appReducer, initial.state);
  const saveFailedRef = useRef(false);
  const announcedRecoveryRef = useRef(false);

  // Tell the user once if their saved data could not be restored as-is.
  useEffect(() => {
    if (initial.status === 'recovered' && !announcedRecoveryRef.current) {
      announcedRecoveryRef.current = true;
      notify({ tone: 'info', title: 'Saved data restored', description: initial.reason });
    }
  }, [initial, notify]);

  // Persist every change. Failures are surfaced, not swallowed.
  useEffect(() => {
    const ok = saveState(state);
    if (!ok && !saveFailedRef.current) {
      notify({
        tone: 'error',
        title: 'Changes could not be saved',
        description: 'Browser storage is full or unavailable. Your changes will be lost when you close this tab.',
      });
    }
    saveFailedRef.current = !ok;
  }, [state, notify]);

  const enrol = useCallback(
    (courseId: string): EnrolResult => {
      if (!getCourse(courseId)) return 'not-found';
      if (state.enrolments.some((e) => e.courseId === courseId)) return 'already-enrolled';
      dispatch({ type: 'enrol', courseId, now: new Date().toISOString(), notificationId: createId('ntf') });
      return 'enrolled';
    },
    [state.enrolments],
  );

  // Actions only depend on the stable `dispatch`, so they keep the same identity across renders.
  const actions = useMemo(
    () => ({
      unenrol: (courseId: string) => dispatch({ type: 'unenrol', courseId }),
      toggleModule: (courseId: string, moduleId: string) =>
        dispatch({ type: 'toggleModule', courseId, moduleId, now: new Date().toISOString(), notificationId: createId('ntf') }),
      touchCourse: (courseId: string) => dispatch({ type: 'touchCourse', courseId, now: new Date().toISOString() }),
      resetCourse: (courseId: string) => dispatch({ type: 'resetCourse', courseId, now: new Date().toISOString() }),
      markRead: (id: string, read = true) => dispatch({ type: 'markRead', id, read }),
      markAllRead: () => dispatch({ type: 'markAllRead' }),
      deleteNotification: (id: string) => dispatch({ type: 'deleteNotification', id }),
      clearReadNotifications: () => dispatch({ type: 'clearReadNotifications' }),
      updateProfile: (patch: Partial<EmployeeProfile>) => dispatch({ type: 'updateProfile', patch }),
      addFeedback: (input: Omit<FeedbackEntry, 'id' | 'createdAt'>) => {
        const entry: FeedbackEntry = { ...input, id: createId('fb'), createdAt: new Date().toISOString() };
        dispatch({ type: 'addFeedback', entry });
        return entry;
      },
      addAccessRequest: (input: Pick<AccessRequest, 'resource' | 'role' | 'justification'>) => {
        const request: AccessRequest = {
          ...input,
          id: createId('acc'),
          requestedAt: new Date().toISOString(),
          status: 'pending',
          reference: `AR-${Math.floor(100000 + Math.random() * 900000)}`,
        };
        dispatch({ type: 'addAccessRequest', request });
        return request;
      },
      resetDemo: () => {
        clearState();
        dispatch({ type: 'replace', state: createSeedState() });
      },
    }),
    [],
  );

  const value = useMemo<AppStateContextValue>(() => ({ state, enrol, ...actions }), [state, enrol, actions]);

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}
