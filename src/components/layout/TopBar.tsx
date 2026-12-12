import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Bell, ChevronDown, LogOut, Menu, MessageSquarePlus, RotateCcw, Search, UserRound, X } from 'lucide-react';
import { useAppState } from '../../hooks/useAppState';
import { Avatar } from '../ui/Avatar';
import { DropdownMenu } from '../ui/DropdownMenu';
import { menuItemClasses } from '../ui/styles';
import { formatRelative } from '../../lib/date';
import { cn } from '../../lib/cn';

interface TopBarProps {
  /** Lets the layout return focus to the menu button when the mobile drawer closes. */
  menuButtonRef?: RefObject<HTMLButtonElement | null>;
  onOpenMenu: () => void;
  onOpenFeedback: () => void;
  onResetDemo: () => void;
}

export function TopBar({ menuButtonRef, onOpenMenu, onOpenFeedback, onResetDemo }: TopBarProps) {
  const { state } = useAppState();
  const { profile, notifications } = state;
  const unread = notifications.filter((n) => !n.read).length;
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="flex h-16 items-center gap-2 px-4 sm:gap-3 sm:px-6">
        <button
          ref={menuButtonRef}
          type="button"
          onClick={onOpenMenu}
          className="-ml-1 rounded-lg p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <Link to="/dashboard" className="font-semibold text-navy-900 sm:hidden">
          Learning Hub
        </Link>

        <GlobalSearch className="hidden max-w-md flex-1 sm:block" />

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => setMobileSearchOpen((o) => !o)}
            className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 sm:hidden"
            aria-label={mobileSearchOpen ? 'Close search' : 'Search courses'}
            aria-expanded={mobileSearchOpen}
            aria-controls={mobileSearchOpen ? 'mobile-search' : undefined}
          >
            {mobileSearchOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Search className="h-5 w-5" aria-hidden="true" />}
          </button>

          <NotificationMenu unread={unread} />

          <DropdownMenu
            trigger={(props) => (
              <button
                type="button"
                {...props}
                className="flex items-center gap-2 rounded-lg py-1 pr-1 pl-1 hover:bg-slate-100 sm:pr-2"
                aria-label={`User menu for ${profile.firstName} ${profile.lastName}`}
              >
                <Avatar firstName={profile.firstName} lastName={profile.lastName} size="sm" />
                <span className="hidden text-left leading-tight md:block">
                  <span className="block text-sm font-medium text-slate-900">
                    {profile.firstName} {profile.lastName}
                  </span>
                  <span className="block text-xs text-slate-500">{profile.jobTitle}</span>
                </span>
                <ChevronDown className="hidden h-4 w-4 text-slate-500 md:block" aria-hidden="true" />
              </button>
            )}
          >
            {(close) => (
              <>
                <div className="border-b border-slate-100 px-3.5 pt-1.5 pb-3">
                  <p className="text-sm font-semibold text-slate-900">
                    {profile.firstName} {profile.lastName}
                  </p>
                  <p className="truncate text-xs text-slate-500">{profile.email}</p>
                  <p className="mt-2 inline-block rounded bg-amber-50 px-1.5 py-0.5 text-[0.6875rem] font-medium text-amber-800">
                    Demo account
                  </p>
                </div>
                <div className="py-1">
                  <Link to="/profile" role="menuitem" className={menuItemClasses} onClick={close}>
                    <UserRound className="h-4 w-4 text-slate-500" aria-hidden="true" /> My profile
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    className={menuItemClasses}
                    onClick={() => {
                      close();
                      onOpenFeedback();
                    }}
                  >
                    <MessageSquarePlus className="h-4 w-4 text-slate-500" aria-hidden="true" /> Send feedback
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className={menuItemClasses}
                    onClick={() => {
                      close();
                      onResetDemo();
                    }}
                  >
                    <RotateCcw className="h-4 w-4 text-slate-500" aria-hidden="true" /> Reset demo data
                  </button>
                </div>
                <div className="border-t border-slate-100 pt-1">
                  <button type="button" role="menuitem" className={cn(menuItemClasses, 'text-slate-400')} aria-disabled="true" onClick={close}>
                    <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
                    <span className="ml-auto text-[0.6875rem]">Disabled in demo</span>
                  </button>
                </div>
              </>
            )}
          </DropdownMenu>
        </div>
      </div>
      {mobileSearchOpen && (
        <div id="mobile-search" className="border-t border-slate-100 px-4 py-3 sm:hidden">
          <GlobalSearch autoFocus onSubmitted={() => setMobileSearchOpen(false)} />
        </div>
      )}
    </header>
  );
}

function GlobalSearch({ className, autoFocus, onSubmitted }: { className?: string; autoFocus?: boolean; onSubmitted?: () => void }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const currentQuery = location.pathname === '/catalogue' ? (params.get('q') ?? '') : '';
  const [value, setValue] = useState(currentQuery);
  const inputRef = useRef<HTMLInputElement>(null);

  // Keep the field in sync when the catalogue query changes elsewhere.
  const [lastSynced, setLastSynced] = useState(currentQuery);
  if (currentQuery !== lastSynced) {
    setLastSynced(currentQuery);
    setValue(currentQuery);
  }

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const q = value.trim();
    navigate(q ? `/catalogue?q=${encodeURIComponent(q)}` : '/catalogue');
    onSubmitted?.();
  }

  return (
    <form role="search" onSubmit={handleSubmit} className={className}>
      <label htmlFor={autoFocus ? 'global-search-mobile' : 'global-search'} className="sr-only">
        Search courses
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
        <input
          ref={inputRef}
          id={autoFocus ? 'global-search-mobile' : 'global-search'}
          type="search"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Search courses, skills or instructors"
          className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pr-3 pl-9 text-sm placeholder:text-slate-500 hover:border-slate-300 focus:border-navy-500 focus:bg-white focus:ring-2 focus:ring-navy-500/25 focus:outline-none"
        />
      </div>
    </form>
  );
}

function NotificationMenu({ unread }: { unread: number }) {
  const { state, markRead } = useAppState();
  const navigate = useNavigate();
  const latest = state.notifications.slice(0, 4);

  return (
    <DropdownMenu
      // On phones the bell is not at the screen edge, so a menu right-aligned to it would run off the
      // left side. Below `sm` anchor the menu to the header's right edge instead (the header's
      // backdrop blur makes it the containing block, and it spans the full width at the top).
      className="w-[min(22rem,calc(100vw-2rem))] max-sm:fixed max-sm:top-12 max-sm:right-4"
      trigger={(props) => (
        <button
          type="button"
          {...props}
          className="relative rounded-lg p-2 text-slate-700 hover:bg-slate-100"
          aria-label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        >
          <Bell className="h-5 w-5" aria-hidden="true" />
          {unread > 0 && (
            <span
              className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-500 px-1 text-[0.625rem] font-bold text-navy-950 ring-2 ring-white"
              aria-hidden="true"
            >
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </button>
      )}
    >
      {(close) => (
        <>
          <div className="flex items-center justify-between border-b border-slate-100 px-3.5 pt-1 pb-2.5">
            <p className="text-sm font-semibold text-slate-900">Notifications</p>
            {unread > 0 && <span className="text-xs text-slate-500">{unread} unread</span>}
          </div>
          {latest.length === 0 ? (
            <p className="px-3.5 py-6 text-center text-sm text-slate-500">You’re all caught up.</p>
          ) : (
            <div className="max-h-80 overflow-y-auto py-1">
              {latest.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    markRead(n.id);
                    close();
                    navigate(n.link ?? '/notifications');
                  }}
                  className="flex w-full gap-3 px-3.5 py-2.5 text-left hover:bg-slate-50 focus:bg-slate-100 focus:outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-navy-500"
                >
                  <span
                    className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-navy-600')}
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className={cn('block text-sm', n.read ? 'text-slate-700' : 'font-semibold text-slate-900')}>
                      {n.title}
                      {!n.read && <span className="sr-only"> (unread)</span>}
                    </span>
                    <span className="line-clamp-2 block text-xs text-slate-600">{n.message}</span>
                    <span className="mt-0.5 block text-[0.6875rem] text-slate-500">{formatRelative(n.createdAt)}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
          <div className="border-t border-slate-100 pt-1">
            <Link to="/notifications" role="menuitem" onClick={close} className={cn(menuItemClasses, 'justify-center font-medium text-navy-700')}>
              View all notifications
            </Link>
          </div>
        </>
      )}
    </DropdownMenu>
  );
}
