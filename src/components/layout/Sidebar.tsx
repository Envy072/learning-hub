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
          title={collapsed ? 'Send feedback' : undefined}
        >
          <MessageSquarePlus className="h-5 w-5 shrink-0" aria-hidden="true" />
          {!collapsed && 'Send feedback'}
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
          >
            {collapsed ? (
              <PanelLeftOpen className="h-5 w-5 shrink-0" aria-hidden="true" />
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

function SidebarLink({ item, collapsed, count, onNavigate }: SidebarLinkProps) {
  const Icon = item.icon;
  const accessibleLabel = [item.label, count > 0 ? `${count} unread` : '', item.restricted ? 'restricted access' : '']
    .filter(Boolean)
    .join(', ');
  return (
    <li>
      <NavLink
        to={item.to}
        end={item.end}
        onClick={onNavigate}
        title={collapsed ? item.label : undefined}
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
