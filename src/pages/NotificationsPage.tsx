import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, Bell, BellOff, BookOpen, CalendarClock, CheckCheck, Info, Mail, MailOpen, Trash2 } from 'lucide-react';
import type { AppNotification, NotificationCategory } from '../types';
import { useAppState } from '../hooks/useAppState';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useToast } from '../hooks/useToast';
import { useFocusRecovery } from '../hooks/useFocusRecovery';
import { formatRelative } from '../lib/date';
import { cn } from '../lib/cn';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Tabs } from '../components/ui/Tabs';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { SelectField } from '../components/ui/Field';

type ReadFilter = 'all' | 'unread' | 'read';

const CATEGORY_META: Record<NotificationCategory, { label: string; icon: typeof Bell; className: string }> = {
  course: { label: 'Courses', icon: BookOpen, className: 'bg-navy-50 text-navy-700' },
  deadline: { label: 'Deadlines', icon: CalendarClock, className: 'bg-amber-50 text-amber-700' },
  achievement: { label: 'Achievements', icon: Award, className: 'bg-emerald-50 text-emerald-700' },
  system: { label: 'System', icon: Info, className: 'bg-slate-100 text-slate-600' },
};

export default function NotificationsPage() {
  useDocumentTitle('Notifications');
  const { state, markRead, markAllRead, deleteNotification, clearReadNotifications } = useAppState();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<ReadFilter>('all');
  const [category, setCategory] = useState<NotificationCategory | ''>('');
  const recoverFocus = useFocusRecovery();
  const markAllRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const all = state.notifications;
  const unreadCount = all.filter((n) => !n.read).length;
  const readCount = all.length - unreadCount;
  const visible = all
    .filter((n) => (filter === 'unread' ? !n.read : filter === 'read' ? n.read : true))
    .filter((n) => !category || n.category === category);

  /**
   * When an action removes a notification from the visible list, keep keyboard focus on the same
   * action of the neighbouring item (next, else previous), else on the list panel itself.
   */
  function keepFocusNear(n: AppNotification, action: 'toggle-read' | 'delete') {
    const index = visible.findIndex((v) => v.id === n.id);
    const neighbour = visible[index + 1] ?? visible[index - 1];
    recoverFocus(
      () =>
        (neighbour && panelRef.current?.querySelector<HTMLElement>(`[data-notification-id="${neighbour.id}"] [data-action="${action}"]`)) ||
        panelRef.current,
    );
  }

  function handleDelete(n: AppNotification) {
    keepFocusNear(n, 'delete');
    deleteNotification(n.id);
    notify({ tone: 'info', title: 'Notification deleted', description: n.title });
  }

  function handleToggleRead(n: AppNotification) {
    // On the Unread / Read tabs the item leaves the list once its state changes.
    if (filter !== 'all') keepFocusNear(n, 'toggle-read');
    markRead(n.id, !n.read);
  }

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Course updates, upcoming deadlines and achievements."
        actions={
          <>
            {/* aria-disabled (not disabled) so keyboard focus stays on the button after it has done its job. */}
            <Button
              ref={markAllRef}
              variant="secondary"
              aria-disabled={unreadCount === 0 || undefined}
              className="aria-disabled:cursor-not-allowed aria-disabled:text-slate-400 aria-disabled:hover:border-slate-300 aria-disabled:hover:bg-white"
              onClick={() => {
                if (unreadCount > 0) markAllRead();
              }}
            >
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              Mark all as read
            </Button>
            {readCount > 0 && (
              <Button
                variant="ghost"
                onClick={() => {
                  // This button disappears once there is nothing read left to clear.
                  recoverFocus(() => markAllRef.current);
                  clearReadNotifications();
                  notify({ tone: 'info', title: `Cleared ${readCount} read notification${readCount === 1 ? '' : 's'}` });
                }}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Clear read
              </Button>
            )}
          </>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          idPrefix="notifications"
          label="Filter notifications"
          value={filter}
          onChange={setFilter}
          items={[
            { value: 'all', label: 'All', count: all.length },
            { value: 'unread', label: 'Unread', count: unreadCount },
            { value: 'read', label: 'Read', count: readCount },
          ]}
        />
        <SelectField
          label="Category"
          hideLabel
          value={category}
          onChange={(e) => setCategory(e.target.value as NotificationCategory | '')}
          wrapperClassName="sm:w-52"
        >
          <option value="">All categories</option>
          {(Object.keys(CATEGORY_META) as NotificationCategory[]).map((c) => (
            <option key={c} value={c}>
              {CATEGORY_META[c].label}
            </option>
          ))}
        </SelectField>
      </div>

      <Card ref={panelRef} tabIndex={-1} padded={false} id="notifications-panel" role="tabpanel" aria-labelledby={`notifications-tab-${filter}`}>
        {visible.length === 0 ? (
          <EmptyState
            className="border-0"
            icon={all.length === 0 ? BellOff : Bell}
            title={all.length === 0 ? 'No notifications' : filter === 'unread' ? 'You’re all caught up' : 'Nothing to show'}
            description={
              all.length === 0
                ? 'New course updates and reminders will appear here.'
                : 'No notifications match the selected filters.'
            }
            action={
              filter !== 'all' || category ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    recoverFocus(() => document.getElementById('notifications-tab-all'));
                    setFilter('all');
                    setCategory('');
                  }}
                >
                  Show all notifications
                </Button>
              ) : undefined
            }
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {visible.map((n) => {
              const meta = CATEGORY_META[n.category];
              const Icon = meta.icon;
              return (
                <li key={n.id} data-notification-id={n.id} className={cn('flex gap-3 p-4 sm:gap-4 sm:px-5', !n.read && 'bg-navy-50/40')}>
                  <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full', meta.className)} aria-hidden="true">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <h2 className={cn('text-sm', n.read ? 'font-medium text-slate-800' : 'font-semibold text-slate-900')}>{n.title}</h2>
                      {!n.read && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-navy-700">
                          <span className="h-2 w-2 rounded-full bg-navy-600" aria-hidden="true" />
                          Unread
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-sm text-slate-600">{n.message}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {meta.label} · <time dateTime={n.createdAt}>{formatRelative(n.createdAt)}</time>
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {n.link && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            markRead(n.id);
                            navigate(n.link!);
                          }}
                        >
                          View
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" data-action="toggle-read" onClick={() => handleToggleRead(n)} aria-label={`Mark “${n.title}” as ${n.read ? 'unread' : 'read'}`}>
                        {n.read ? <Mail className="h-4 w-4" aria-hidden="true" /> : <MailOpen className="h-4 w-4" aria-hidden="true" />}
                        {/* Icon-only on phones so all actions fit one row; the aria-label keeps the full name. */}
                        <span className="sr-only sm:not-sr-only">{n.read ? 'Mark as unread' : 'Mark as read'}</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-700 hover:bg-red-50"
                        data-action="delete"
                        onClick={() => handleDelete(n)}
                        aria-label={`Delete notification “${n.title}”`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        <span className="sr-only sm:not-sr-only">Delete</span>
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
