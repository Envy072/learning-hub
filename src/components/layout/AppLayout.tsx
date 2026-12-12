import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useAppState } from '../../hooks/useAppState';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useToast } from '../../hooks/useToast';
import { cn } from '../../lib/cn';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { PageSkeleton } from '../ui/Skeleton';
import { FeedbackForm } from '../feedback/FeedbackForm';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { RouteErrorBoundary } from './RouteErrorBoundary';

const COLLAPSE_KEY = 'learning-hub:sidebar-collapsed';

export interface LayoutOutletContext {
  openFeedback: () => void;
}

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === '1';
  } catch {
    return false;
  }
}

export function AppLayout() {
  const { state, resetDemo, persistence } = useAppState();
  // The Landing Page preview must not write anything to browser storage, including this preference.
  const storePreference = persistence === 'local';
  const { notify } = useToast();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(() => storePreference && readCollapsed());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const unread = state.notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!storePreference) return;
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
    } catch {
      /* non-essential preference */
    }
  }, [collapsed, storePreference]);

  // Move focus to the main region on route change so screen-reader and keyboard users start at the new content.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (!location.hash) {
      mainRef.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    }
  }, [location.pathname, location.hash]);

  // Drawer: focus moves inside and stays there, Escape closes, focus returns to the menu button on close.
  const drawerRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  useFocusTrap(drawerRef, drawerOpen, { onEscape: closeDrawer, returnFocusRef: menuButtonRef });

  // Drawer: background scroll locked while open.
  useEffect(() => {
    if (!drawerOpen) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [drawerOpen]);

  const outletContext: LayoutOutletContext = { openFeedback: () => setFeedbackOpen(true) };

  return (
    <div className="min-h-screen">
      <a
        href="#main-content"
        className="sr-only z-[70] rounded-lg bg-navy-900 px-4 py-2 font-medium text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to main content
      </a>

      {/* Desktop sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 hidden transition-[width] duration-200 lg:block',
          collapsed ? 'w-[4.5rem]' : 'w-64',
        )}
      >
        <Sidebar
          collapsed={collapsed}
          onToggleCollapsed={() => setCollapsed((c) => !c)}
          unreadCount={unread}
          onOpenFeedback={() => setFeedbackOpen(true)}
        />
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div ref={drawerRef} tabIndex={-1} className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div className="animate-fade-in absolute inset-0 bg-slate-900/50" onClick={closeDrawer} aria-hidden="true" />
          <div className="animate-slide-in-left absolute inset-y-0 left-0 w-[min(18rem,85vw)] shadow-overlay">
            <Sidebar collapsed={false} unreadCount={unread} onOpenFeedback={() => setFeedbackOpen(true)} onClose={closeDrawer} />
          </div>
        </div>
      )}

      <div className={cn('flex min-h-screen flex-col transition-[padding] duration-200', collapsed ? 'lg:pl-[4.5rem]' : 'lg:pl-64')}>
        <TopBar menuButtonRef={menuButtonRef} onOpenMenu={() => setDrawerOpen(true)} onOpenFeedback={() => setFeedbackOpen(true)} onResetDemo={() => setResetOpen(true)} />
        <main id="main-content" ref={mainRef} tabIndex={-1} className="flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-7xl">
            <RouteErrorBoundary resetKey={location.pathname} onResetDemo={() => setResetOpen(true)}>
              <Suspense fallback={<PageSkeleton />}>
                <Outlet context={outletContext} />
              </Suspense>
            </RouteErrorBoundary>
          </div>
        </main>
        <footer className="border-t border-slate-200 px-4 py-4 text-xs text-slate-500 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-col gap-1 sm:flex-row sm:justify-between">
            <p>Learning Hub · Independent portfolio prototype. All data is fictional and stored only in this browser.</p>
            <button type="button" onClick={() => setResetOpen(true)} className="self-start font-medium text-navy-700 hover:underline">
              Reset demo data
            </button>
          </div>
        </footer>
      </div>

      <Modal
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        title="Share your feedback"
        description="Help improve Learning Hub. Feedback is stored locally in this demo."
      >
        <FeedbackForm page={location.pathname} onCancel={() => setFeedbackOpen(false)} onDone={() => setFeedbackOpen(false)} />
      </Modal>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset demo data?"
        description="This restores the original demo enrolments, progress, notifications and profile."
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setResetOpen(false)} data-autofocus>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                resetDemo();
                setResetOpen(false);
                notify({ tone: 'success', title: 'Demo data reset', description: 'Everything is back to the starting state.' });
              }}
            >
              Reset data
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">Any changes you’ve made, including submitted feedback and access requests, will be removed from this browser.</p>
      </Modal>
    </div>
  );
}
