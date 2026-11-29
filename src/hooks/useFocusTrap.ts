import { useEffect, useRef, type RefObject } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface FocusTrapOptions {
  /** Called when Escape is pressed while the trap is active. */
  onEscape: () => void;
  /** Element to focus when the trap deactivates. Defaults to whatever had focus when it activated. */
  returnFocusRef?: RefObject<HTMLElement | null>;
}

/**
 * Shared focus management for modal surfaces (dialogs, the mobile navigation drawer):
 * - focuses `[data-autofocus]`, else the first focusable element, else the container;
 * - keeps Tab / Shift+Tab cycling inside the container;
 * - calls `onEscape` on Escape;
 * - restores focus when deactivated.
 */
export function useFocusTrap(containerRef: RefObject<HTMLElement | null>, active: boolean, { onEscape, returnFocusRef }: FocusTrapOptions) {
  const onEscapeRef = useRef(onEscape);

  useEffect(() => {
    onEscapeRef.current = onEscape;
  }, [onEscape]);

  useEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    // Captured on activation: an explicit return target (e.g. the menu button), else whatever had focus.
    const returnTarget = returnFocusRef?.current ?? (document.activeElement as HTMLElement | null);
    const initial = container?.querySelector<HTMLElement>('[data-autofocus]') ?? container?.querySelector<HTMLElement>(FOCUSABLE);
    (initial ?? container)?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onEscapeRef.current();
        return;
      }
      if (event.key !== 'Tab' || !container) return;
      const focusable = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const inside = container.contains(document.activeElement);
      if (event.shiftKey && (document.activeElement === first || !inside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !inside)) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      returnTarget?.focus?.();
    };
  }, [active, containerRef, returnFocusRef]);
}
