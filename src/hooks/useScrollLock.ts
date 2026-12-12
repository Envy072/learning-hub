import { useEffect } from 'react';

/** Locks background page scroll while `active` (modal dialogs). Restores the previous value afterwards. */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [active]);
}
