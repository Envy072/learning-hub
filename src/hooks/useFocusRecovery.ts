import { useCallback, useEffect, useRef, useState } from 'react';

type FocusTarget = () => HTMLElement | null | undefined;

/** True when the browser has dropped focus to <body> (e.g. the focused control was removed or disabled). */
function focusWasLost(): boolean {
  const active = document.activeElement;
  return !active || active === document.body || !active.isConnected;
}

/**
 * Keeps keyboard users in place when an action removes the control they used
 * (an "Enrol" button replaced by an "Enrolled" label, a deleted list item, a dialog
 * whose trigger no longer exists, …). Without this the browser moves focus to <body>
 * and the next Tab starts again from the top of the page.
 *
 * Call `recoverFocus(getTarget)` in the same event as the state change. After the
 * resulting render commits, focus moves to `getTarget()` — but only if focus was
 * actually lost, so it never overrides focus that is still somewhere sensible
 * (dialog restoration, route-change focus, a control that stayed mounted).
 */
export function useFocusRecovery(): (getTarget: FocusTarget) => void {
  const pending = useRef<{ getTarget: FocusTarget; expires: number } | null>(null);
  // Bumping this guarantees a render (and so the effect) even if the action itself changes nothing.
  const [, setRequest] = useState(0);

  // Runs after every render of the owning component while a request is pending: some changes land a
  // render or two later (React Router applies search-param updates as transitions), so the request
  // waits until focus has actually been lost — or gives up after a moment, never stealing focus.
  useEffect(() => {
    const request = pending.current;
    if (!request) return;
    if (focusWasLost()) {
      pending.current = null;
      request.getTarget()?.focus();
    } else if (performance.now() > request.expires) {
      pending.current = null;
    }
  });

  return useCallback((getTarget: FocusTarget) => {
    pending.current = { getTarget, expires: performance.now() + PENDING_MS };
    setRequest((n) => n + 1);
  }, []);
}

/** How long a request waits for the action's re-render to remove the focused control. */
const PENDING_MS = 1000;
