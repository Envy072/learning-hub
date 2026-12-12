import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AccessRequest, AppState, FeedbackEntry } from '../types';
import { AppStateContext, appReducer, type AppAction, type AppStateContextValue, type EnrolResult, type ProfilePatch } from './appState';
import {
  MAX_REVISIONS,
  STORAGE_KEY,
  clearState,
  loadState,
  parseStoredState,
  readRawState,
  readRevisions,
  serialiseState,
  writeRawState,
} from '../lib/storage';
import { createSeedState } from '../data/seed';
import { getCourse } from '../data/courses';
import { createId } from '../lib/format';
import { useToast } from '../hooks/useToast';

interface AppStateProviderProps {
  children: ReactNode;
  /** Optional initial state, used by tests to start from a known fixture. */
  initialState?: AppState;
  /**
   * `local` (default) loads from and saves to localStorage and follows other tabs.
   * `memory` never reads, writes, clears or listens to storage: state starts from the seed data (or
   * `initialState`) and lives only as long as the provider. Used by the Landing Page's isolated preview.
   */
  persistence?: 'local' | 'memory';
}

/**
 * Holds the app state and persists it to localStorage.
 *
 * Several tabs can be open at once and they all share one stored value, so every change is a
 * read-modify-write: a tab first adopts anything another tab has saved since it last looked, applies
 * its action on top of that, and saves immediately. Tabs also follow each other's saves live via the
 * `storage` event. If two tabs save at practically the same moment (within the few milliseconds it
 * takes a save to reach the other tab), the later save wins in both tabs, and the tab whose change was
 * replaced says so instead of dropping it silently.
 */
export function AppStateProvider({ children, initialState, persistence = 'local' }: AppStateProviderProps) {
  const { notify } = useToast();
  // Fixed for the provider's lifetime: switching persistence mid-session is not supported.
  const [memory] = useState(persistence === 'memory');
  const [initial] = useState(() => {
    if (memory) {
      return { status: 'loaded' as const, state: initialState ?? createSeedState(), raw: null, revisions: [] as string[], mustSave: false };
    }
    const raw = readRawState();
    const loaded = initialState ? { status: 'loaded' as const, state: initialState } : loadState();
    return { ...loaded, raw, revisions: initialState ? [] : readRevisions(raw ?? null), mustSave: Boolean(initialState) || loaded.status !== 'loaded' };
  });
  const [state, setState] = useState<AppState>(initial.state);

  /** Latest state, readable synchronously between renders. */
  const stateRef = useRef(state);
  /** The stored value this tab last wrote or read, to tell another tab's saves apart from its own. */
  const lastRawRef = useRef<string | null | undefined>(initial.raw);
  /** Ids of the saves the current state builds on, newest first. */
  const revisionsRef = useRef<string[]>(initial.revisions);
  /** This tab's latest save, until it is confirmed (or found replaced) by a save from another tab. */
  const ownRevisionRef = useRef<string | null>(null);
  const saveFailedRef = useRef(false);
  const announcedRecoveryRef = useRef(false);

  const show = useCallback((next: AppState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  /** Saves `next` now. Failures are surfaced, not swallowed. */
  const persist = useCallback(
    (next: AppState) => {
      if (memory) return;
      const revision = createId('rev');
      const revisions = [revision, ...revisionsRef.current].slice(0, MAX_REVISIONS);
      const raw = serialiseState(next, revisions);
      const ok = writeRawState(raw);
      if (ok) {
        lastRawRef.current = raw;
        revisionsRef.current = revisions;
        ownRevisionRef.current = revision;
      } else {
        // Remember what is actually stored so this tab's own older save is never mistaken for another tab's.
        lastRawRef.current = readRawState();
        if (!saveFailedRef.current) {
          notify({
            tone: 'error',
            title: 'Changes could not be saved',
            description: 'Browser storage is full or unavailable. Your changes will be lost when you close this tab.',
          });
        }
      }
      saveFailedRef.current = !ok;
    },
    [memory, notify],
  );

  /** Adopts the stored state if another tab has saved since this tab last wrote or read it. */
  const syncFromStorage = useCallback((): AppState | null => {
    if (memory) return null;
    const raw = readRawState();
    // Unchanged, unreadable, or cleared (a reset elsewhere clears, then saves again): nothing to adopt.
    if (raw == null || raw === lastRawRef.current) return null;
    lastRawRef.current = raw;
    const result = parseStoredState(raw);
    // Only adopt data that validates cleanly; this tab's next save replaces anything else.
    if (result.status !== 'loaded') return null;
    const revisions = readRevisions(raw);
    const own = ownRevisionRef.current;
    ownRevisionRef.current = null;
    if (own && !revisions.includes(own)) {
      notify({
        tone: 'info',
        title: 'Updated from another tab',
        description: 'Another tab saved changes at the same moment and replaced your last change here. Please check it and redo it if needed.',
      });
    }
    revisionsRef.current = revisions;
    show(result.state);
    return result.state;
  }, [memory, notify, show]);

  /** Read-modify-write: applies an action on top of the latest saved state and saves the result. */
  const apply = useCallback(
    (action: AppAction) => {
      const base = syncFromStorage() ?? stateRef.current;
      const next = appReducer(base, action);
      if (next === base) return;
      show(next);
      persist(next);
    },
    [persist, show, syncFromStorage],
  );

  // Save on start-up when the state didn't come from storage as-is (first visit, recovered data, test fixtures).
  useEffect(() => {
    if (initial.mustSave && stateRef.current === initial.state) persist(initial.state);
  }, [initial, persist]);

  // Tell the user once if their saved data could not be restored as-is.
  useEffect(() => {
    if (initial.status === 'recovered' && !announcedRecoveryRef.current) {
      announcedRecoveryRef.current = true;
      notify({ tone: 'info', title: 'Saved data restored', description: initial.reason });
    }
  }, [initial, notify]);

  // Follow saves made in other tabs (the event never fires in the tab that saved), and catch up
  // when a tab becomes visible again in case events were missed while it was suspended.
  useEffect(() => {
    if (memory) return;
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) syncFromStorage();
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') syncFromStorage();
    };
    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [memory, syncFromStorage]);

  const enrol = useCallback(
    (courseId: string): EnrolResult => {
      if (!getCourse(courseId)) return 'not-found';
      const latest = syncFromStorage() ?? stateRef.current;
      if (latest.enrolments.some((e) => e.courseId === courseId)) return 'already-enrolled';
      apply({ type: 'enrol', courseId, now: new Date().toISOString(), notificationId: createId('ntf') });
      return 'enrolled';
    },
    [apply, syncFromStorage],
  );

  const actions = useMemo(
    () => ({
      unenrol: (courseId: string) => apply({ type: 'unenrol', courseId }),
      toggleModule: (courseId: string, moduleId: string, complete?: boolean) =>
        apply({ type: 'toggleModule', courseId, moduleId, complete, now: new Date().toISOString(), notificationId: createId('ntf') }),
      touchCourse: (courseId: string) => apply({ type: 'touchCourse', courseId, now: new Date().toISOString() }),
      resetCourse: (courseId: string) => apply({ type: 'resetCourse', courseId, now: new Date().toISOString() }),
      markRead: (id: string, read = true) => apply({ type: 'markRead', id, read }),
      markAllRead: () => apply({ type: 'markAllRead' }),
      deleteNotification: (id: string) => apply({ type: 'deleteNotification', id }),
      clearReadNotifications: () => apply({ type: 'clearReadNotifications' }),
      updateProfile: (patch: ProfilePatch) => apply({ type: 'updateProfile', patch }),
      addFeedback: (input: Omit<FeedbackEntry, 'id' | 'createdAt'>) => {
        const entry: FeedbackEntry = { ...input, id: createId('fb'), createdAt: new Date().toISOString() };
        apply({ type: 'addFeedback', entry });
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
        apply({ type: 'addAccessRequest', request });
        return request;
      },
      resetDemo: () => {
        // In memory mode nothing is stored, so there is nothing to clear (and the real demo data must survive).
        if (!memory) clearState();
        // Saved as a normal change (keeping the save history), so other open tabs follow the reset quietly.
        const seed = createSeedState();
        show(seed);
        persist(seed);
      },
    }),
    [apply, memory, persist, show],
  );

  const value = useMemo<AppStateContextValue>(
    () => ({ state, enrol, ...actions, persistence: memory ? 'memory' : 'local' }),
    [state, enrol, actions, memory],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}
