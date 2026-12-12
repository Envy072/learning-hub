import { useCallback, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useScrollLock } from '../../hooks/useScrollLock';
import { prefersReducedMotion } from './motion';
import { useLandingPortal } from './portal';

interface LandingDialogProps {
  open: boolean;
  onClose: () => void;
  eyebrow?: string;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * Landing Page dialog. Same behaviour as the app's Modal (shared focus trap and scroll lock: Escape,
 * backdrop click, focus kept inside and returned to the trigger), in the Landing theme. It opens with a
 * CSS animation and closes with a short Web Animations exit, skipped with reduced motion.
 */
export function LandingDialog({ open, onClose, eyebrow, title, children, footer }: LandingDialogProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef(false);
  const portal = useLandingPortal();

  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    const panel = panelRef.current;
    const backdrop = backdropRef.current;
    if (!panel || !backdrop || typeof panel.animate !== 'function' || prefersReducedMotion()) {
      onClose();
      return;
    }
    closingRef.current = true;
    const timing: KeyframeAnimationOptions = { duration: 160, easing: 'ease-in', fill: 'forwards' };
    backdrop.animate([{ opacity: 1 }, { opacity: 0 }], timing);
    panel
      .animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translate3d(0, 12px, 0) scale(0.985)' }], timing)
      .finished.catch(() => undefined)
      .finally(() => {
        closingRef.current = false;
        onClose();
      });
  }, [onClose]);

  useFocusTrap(panelRef, open, { onEscape: requestClose });
  useScrollLock(open);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div ref={backdropRef} className="lp-dialog-backdrop absolute inset-0 bg-lp-overlay" aria-hidden="true" onClick={requestClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="lp-dialog-panel relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-lp-border bg-lp-surface text-lp-fg shadow-[var(--lp-shadow)] focus:outline-none sm:max-h-[85vh] sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-lp-border px-5 py-4 sm:px-7 sm:py-5">
          <div className="min-w-0 pt-1">
            {eyebrow && <p className="text-sm font-semibold text-lp-fg">{eyebrow}</p>}
            <h2 id={titleId} className="mt-1 font-display text-2xl font-semibold tracking-tight text-balance">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={requestClose}
            aria-label="Close"
            className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-lp-fg-muted transition-colors hover:bg-lp-surface-2 hover:text-lp-fg"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">{children}</div>
        {footer && (
          <div className="flex flex-col-reverse gap-2 border-t border-lp-border px-5 py-4 sm:flex-row sm:items-center sm:justify-end sm:px-7">{footer}</div>
        )}
      </div>
    </div>,
    portal ?? document.body,
  );
}
