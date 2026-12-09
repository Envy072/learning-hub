import { useEffect, useState, type SyntheticEvent } from 'react';
import { NavLink } from 'react-router-dom';
import { GraduationCap, Lock, MessageSquarePlus, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { PRIMARY_NAV, SECONDARY_NAV, type NavItem } from './navigation';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapsed?: () => void;
  unreadCount: number;
  onOpenFeedback: () => void;
  /** Present when rendered inside the mobile drawer. */
  onClose?: () => void;
}

export function Sidebar({ collapsed, onToggleCollapsed, unreadCount, onOpenFeedback, onClose }: SidebarProps) {
  const isDrawer = Boolean(onClose);
  const feedbackLabel = useCollapsedLabel(collapsed);
  const expandLabel = useCollapsedLabel(collapsed);

  return (
    <div className="dark-surface flex h-full flex-col bg-navy-900 text-navy-100">
      <div className={cn('flex h-16 shrink-0 items-center gap-3 border-b border-white/10', collapsed ? 'justify-center px-2' : 'px-5')}>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-500 text-navy-950">
          <GraduationCap className="h-5 w-5" aria-hidden="true" />
        </span>
        {!collapsed && (
          <div className="min-w-0 flex-1 leading-tight">
            <p className="text-[0.9375rem] font-semibold text-white">Learning Hub</p>
            <p className="text-xs text-navy-300">Learning &amp; Development</p>
          </div>
        )}
        {isDrawer && (
          <button
            type="button"
            data-autofocus
            onClick={onClose}
            className="rounded-lg p-2 text-navy-200 hover:bg-white/10 hover:text-white"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {PRIMARY_NAV.map((item) => (
            <SidebarLink key={item.to} item={item} collapsed={collapsed} count={item.badge === 'unread' ? unreadCount : 0} onNavigate={onClose} />
          ))}
        </ul>

        <div className={cn('mt-6 mb-2 border-t border-white/10 pt-4', collapsed ? 'px-0' : 'px-3')}>
          {!collapsed && <p className="text-[0.6875rem] font-semibold tracking-wider text-navy-300 uppercase">Manager tools</p>}
        </div>
        <ul className="space-y-1">
          {SECONDARY_NAV.map((item) => (
            <SidebarLink key={item.to} item={item} collapsed={collapsed} count={0} onNavigate={onClose} />
          ))}
        </ul>
      </nav>

      <div className="shrink-0 space-y-1 border-t border-white/10 p-3">
        <button
          type="button"
          onClick={() => {
            onClose?.();
            onOpenFeedback();
          }}
          className={cn(
            'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-navy-100 hover:bg-white/10 hover:text-white',
            collapsed && 'justify-center px-0',
          )}
          aria-label={collapsed ? 'Send feedback' : undefined}
          {...feedbackLabel.triggerProps}
        >
          <MessageSquarePlus className="h-5 w-5 shrink-0" aria-hidden="true" />
          {!collapsed && 'Send feedback'}
          {collapsed && <CollapsedLabel rect={feedbackLabel.rect} text="Send feedback" />}
        </button>
        {onToggleCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            className={cn(
              'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-navy-200 hover:bg-white/10 hover:text-white',
              collapsed && 'justify-center px-0',
            )}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            {...expandLabel.triggerProps}
          >
            {collapsed ? (
              <>
                <PanelLeftOpen className="h-5 w-5 shrink-0" aria-hidden="true" />
                <CollapsedLabel rect={expandLabel.rect} text="Expand sidebar" />
              </>
            ) : (
              <>
                <PanelLeftClose className="h-5 w-5 shrink-0" aria-hidden="true" />
                Collapse
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}

interface SidebarLinkProps {
  item: NavItem;
  collapsed: boolean;
  count: number;
  onNavigate?: () => void;
}

/**
 * Visible label for icon-only (collapsed) sidebar controls, shown on hover AND keyboard focus.
 * Uses fixed positioning from the trigger's rect so the nav's overflow-y-auto can't clip it.
 * It is rendered inside the trigger and starts flush at its right edge, so moving the pointer
 * onto the label keeps it open (WCAG 1.4.13 hoverable); Escape dismisses it and scrolling hides it.
 * Decorative only (aria-hidden): the trigger's accessible name already carries the label.
 */
function useCollapsedLabel(enabled: boolean) {
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (!rect) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setRect(null);
    };
    const onScroll = () => setRect(null);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('scroll', onScroll, true);
    };
  }, [rect]);

  const open = (event: SyntheticEvent<HTMLElement>) => setRect(event.currentTarget.getBoundingClientRect());
  const close = () => setRect(null);
  return {
    rect: enabled ? rect : null,
    triggerProps: enabled ? { onPointerEnter: open, onPointerLeave: close, onFocus: open, onBlur: close } : {},
  };
}

function CollapsedLabel({ rect, text }: { rect: DOMRect | null; text: string }) {
  if (!rect) return null;
  return (
    <span
      aria-hidden="true"
      data-testid="collapsed-label"
      className="fixed z-50 pl-2"
      style={{ left: rect.right, top: rect.top + rect.height / 2, transform: 'translateY(-50%)' }}
    >
      <span className="block rounded-md bg-navy-950 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-white shadow-overlay ring-1 ring-white/15">
        {text}
      </span>
    </span>
  );
}

function SidebarLink({ item, collapsed, count, onNavigate }: SidebarLinkProps) {
  const Icon = item.icon;
  const { rect, triggerProps } = useCollapsedLabel(collapsed);
  const accessibleLabel = [item.label, count > 0 ? `${count} unread` : '', item.restricted ? 'restricted access' : '']
    .filter(Boolean)
    .join(', ');
  return (
    <li>
      <NavLink
        to={item.to}
        end={item.end}
        onClick={onNavigate}
        {...triggerProps}
        aria-label={collapsed || count > 0 || item.restricted ? accessibleLabel : undefined}
        className={({ isActive }) =>
          cn(
            'relative flex items-center gap-3 rounded-lg py-2 text-sm font-medium transition-colors',
            collapsed ? 'justify-center px-0' : 'px-3',
            isActive ? 'bg-white/12 text-white' : 'text-navy-200 hover:bg-white/8 hover:text-white',
          )
        }
      >
        {({ isActive }) => (
          <>
            {isActive && <span className="absolute top-1.5 bottom-1.5 left-0 w-1 rounded-r bg-accent-500" aria-hidden="true" />}
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
            {!collapsed && item.restricted && <Lock className="h-3.5 w-3.5 text-navy-300" aria-hidden="true" />}
            {collapsed && item.restricted && (
              // Keeps the restricted state visible when labels are hidden (the accessible name already says it).
              <span
                className="absolute top-0.5 right-2.5 flex h-4 w-4 items-center justify-center rounded-full bg-navy-700 ring-2 ring-navy-900"
                aria-hidden="true"
                data-testid="collapsed-lock"
              >
                <Lock className="h-2.5 w-2.5 text-navy-100" />
              </span>
            )}
            {collapsed && <CollapsedLabel rect={rect} text={item.restricted ? `${item.label} (restricted)` : item.label} />}
            {count > 0 &&
              (collapsed ? (
                <span className="absolute top-1 right-2 h-2 w-2 rounded-full bg-accent-500" aria-hidden="true" />
              ) : (
                <span className="rounded-full bg-accent-500 px-1.5 text-xs font-semibold text-navy-950 tabular-nums" aria-hidden="true">
                  {count}
                </span>
              ))}
          </>
        )}
      </NavLink>
    </li>
  );
}
