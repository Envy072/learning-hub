import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, ChevronLeft, ChevronRight, Clock, MapPin, UserRound } from 'lucide-react';
import type { TrainingEvent, TrainingEventType } from '../types';
import { useAppState } from '../hooks/useAppState';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useSearchParamsUpdater } from '../hooks/useSearchParamsUpdater';
import { EVENT_TYPE_LABEL, WEEKDAY_LABELS, getCalendarEvents, getMonthGrid, groupEventsByDate, isSameMonth } from '../lib/calendar';
import { formatDate, parseISODate, toISODate } from '../lib/date';
import { daysUntil } from '../lib/courses';
import { getCourse } from '../data/courses';
import { cn } from '../lib/cn';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Badge, type BadgeTone } from '../components/ui/Badge';
import { Button, ButtonLink } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';

const TYPE_STYLE: Record<TrainingEventType, { chip: string; dot: string; tone: BadgeTone }> = {
  'live-session': { chip: 'bg-navy-50 text-navy-800 hover:bg-navy-100 border-l-navy-600', dot: 'bg-navy-600', tone: 'navy' },
  workshop: { chip: 'bg-teal-50 text-teal-900 hover:bg-teal-100 border-l-teal-600', dot: 'bg-teal-600', tone: 'info' },
  webinar: { chip: 'bg-violet-50 text-violet-900 hover:bg-violet-100 border-l-violet-600', dot: 'bg-violet-600', tone: 'neutral' },
  deadline: { chip: 'bg-amber-50 text-amber-900 hover:bg-amber-100 border-l-amber-600', dot: 'bg-amber-600', tone: 'warning' },
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_MONTH = /^\d{4}-\d{2}$/;

/**
 * Resolves the selected day and visible month from calendar search params.
 * Invalid or missing values fall back to today (date) and the selected day's month (month).
 */
function resolveView(params: URLSearchParams, todayIso: string): { selectedIso: string; month: Date } {
  const dateParam = params.get('date');
  const validDate = dateParam !== null && ISO_DATE.test(dateParam) && toISODate(parseISODate(dateParam)) === dateParam;
  const selectedIso = validDate ? dateParam : todayIso;
  const monthParam = params.get('month');
  const month = monthParam && ISO_MONTH.test(monthParam) ? parseISODate(`${monthParam}-01`) : parseISODate(selectedIso);
  return { selectedIso, month };
}

export default function CalendarPage() {
  useDocumentTitle('Calendar');
  const { state } = useAppState();
  const [params, updateParams] = useSearchParamsUpdater();
  const todayIso = toISODate(new Date());

  // Selected date and month are URL-driven so events are linkable from elsewhere.
  const { selectedIso, month } = resolveView(params, todayIso);
  const openEventId = params.get('event');

  const events = useMemo(() => getCalendarEvents(state.seededAt, state.enrolments), [state.seededAt, state.enrolments]);
  const byDate = useMemo(() => groupEventsByDate(events), [events]);
  const grid = getMonthGrid(month);
  const monthEvents = events.filter((e) => isSameMonth(e.date, month));
  const selectedEvents = byDate.get(selectedIso) ?? [];
  const openEvent = events.find((e) => e.id === openEventId) ?? null;

  function setParam(updates: Record<string, string | null>) {
    updateParams((next) => {
      for (const [k, v] of Object.entries(updates)) {
        if (v === null) next.delete(k);
        else next.set(k, v);
      }
    });
  }

  function shiftMonth(delta: number) {
    // Compute from the latest intended month, not this render's, so rapid clicks each count.
    updateParams((next) => {
      const current = resolveView(next, todayIso).month;
      const target = new Date(current.getFullYear(), current.getMonth() + delta, 1);
      next.set('month', `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, '0')}`);
    });
  }

  function selectDate(iso: string) {
    setParam({ date: iso, month: iso.slice(0, 7) });
  }

  const monthLabel = month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

  return (
    <div>
      <PageHeader title="Training Calendar" description="Live sessions, workshops, webinars and mandatory deadlines in one place." />

      <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
        <Card padded={false} className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
            <h2 className="text-lg font-semibold text-slate-900" aria-live="polite">
              {monthLabel}
            </h2>
            <div className="flex items-center gap-1">
              <Button variant="secondary" size="sm" onClick={() => selectDate(todayIso)}>
                Today
              </Button>
              <Button variant="ghost" size="icon" onClick={() => shiftMonth(-1)} aria-label="Previous month">
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => shiftMonth(1)} aria-label="Next month">
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap gap-x-4 gap-y-1 border-b border-slate-100 px-4 py-2 text-xs text-slate-600 sm:px-5" aria-label="Legend">
            {(Object.keys(TYPE_STYLE) as TrainingEventType[]).map((t) => (
              <span key={t} className="inline-flex items-center gap-1.5">
                <span className={cn('h-2 w-2 rounded-full', TYPE_STYLE[t].dot)} aria-hidden="true" />
                {EVENT_TYPE_LABEL[t]}
              </span>
            ))}
          </div>

          <div className="select-none">
            <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50" aria-hidden="true">
              {WEEKDAY_LABELS.map((d) => (
                <div key={d} className="py-2 text-center text-xs font-semibold text-slate-500">
                  <span className="sm:hidden">{d.charAt(0)}</span>
                  <span className="hidden sm:inline">{d}</span>
                </div>
              ))}
            </div>
            {Array.from({ length: 6 }, (_, week) => (
              <div key={week} className="grid grid-cols-7">
                {grid.slice(week * 7, week * 7 + 7).map((day) => {
                  const dayEvents = byDate.get(day.iso) ?? [];
                  const isToday = day.iso === todayIso;
                  const isSelected = day.iso === selectedIso;
                  return (
                    <div
                      key={day.iso}
                      className={cn(
                        'relative min-h-14 border-r border-b border-slate-100 p-1 last:border-r-0 sm:min-h-28 sm:p-1.5',
                        !day.inMonth && 'bg-slate-50/70',
                        isSelected && 'bg-navy-50/70',
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => selectDate(day.iso)}
                        aria-label={`${formatDate(day.iso, { weekday: 'long', day: 'numeric', month: 'long' })}${
                          dayEvents.length ? `, ${dayEvents.length} event${dayEvents.length > 1 ? 's' : ''}` : ''
                        }${isToday ? ', today' : ''}`}
                        aria-pressed={isSelected}
                        className={cn(
                          'flex h-7 w-7 items-center justify-center rounded-full text-xs font-medium sm:text-sm',
                          !day.inMonth ? 'text-slate-400' : 'text-slate-800',
                          isToday && 'bg-navy-800 text-white',
                          !isToday && 'hover:bg-slate-200',
                          isSelected && !isToday && 'ring-2 ring-navy-500',
                        )}
                      >
                        {day.date.getDate()}
                      </button>
                      {/* Mobile: dots only. Desktop: event chips. */}
                      {dayEvents.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-0.5 px-1 sm:hidden" aria-hidden="true">
                          {dayEvents.slice(0, 3).map((e) => (
                            <span key={e.id} className={cn('h-1.5 w-1.5 rounded-full', TYPE_STYLE[e.type].dot)} />
                          ))}
                        </div>
                      )}
                      <ul className="mt-1 hidden space-y-1 sm:block">
                        {dayEvents.slice(0, 2).map((e) => (
                          <li key={e.id}>
                            <button
                              type="button"
                              onClick={() => setParam({ event: e.id, date: day.iso })}
                              // Chips truncate in narrow day cells; the native tooltip shows the full title on hover.
                              title={e.startTime ? `${e.startTime} ${e.title}` : e.title}
                              className={cn('block w-full truncate rounded border-l-2 px-1.5 py-0.5 text-left text-[0.6875rem] font-medium', TYPE_STYLE[e.type].chip)}
                            >
                              {e.startTime && <span className="tabular-nums">{e.startTime} </span>}
                              {e.title}
                            </button>
                          </li>
                        ))}
                        {dayEvents.length > 2 && (
                          <li>
                            <button type="button" onClick={() => selectDate(day.iso)} className="px-1.5 text-[0.6875rem] font-medium text-slate-600 hover:underline">
                              +{dayEvents.length - 2} more
                            </button>
                          </li>
                        )}
                      </ul>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-6">
          <Card as="section" aria-labelledby="selected-day-heading">
            <h2 id="selected-day-heading" className="text-base font-semibold text-slate-900">
              {formatDate(selectedIso, { weekday: 'long', day: 'numeric', month: 'long' })}
            </h2>
            <p className="text-xs text-slate-500">{selectedIso === todayIso ? 'Today' : `${selectedEvents.length} scheduled`}</p>
            {selectedEvents.length === 0 ? (
              <p className="mt-4 rounded-lg bg-slate-50 p-4 text-center text-sm text-slate-500">No training scheduled for this day.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {selectedEvents.map((e) => (
                  <EventListItem key={e.id} event={e} onOpen={() => setParam({ event: e.id })} />
                ))}
              </ul>
            )}
          </Card>

          <Card as="section" aria-labelledby="month-agenda-heading">
            <h2 id="month-agenda-heading" className="text-base font-semibold text-slate-900">
              This month
            </h2>
            <p className="text-xs text-slate-500">{monthEvents.length} events in {monthLabel}</p>
            {monthEvents.length === 0 ? (
              <EmptyState compact variant="inset" icon={CalendarDays} title="Nothing this month" description="Use the arrows to view other months." className="mt-3" />
            ) : (
              <ul className="mt-3 space-y-2">
                {monthEvents.map((e) => (
                  <EventListItem key={e.id} event={e} showDate onOpen={() => setParam({ event: e.id, date: e.date })} />
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <EventDetailsModal event={openEvent} onClose={() => setParam({ event: null })} />
    </div>
  );
}

function EventListItem({ event, onOpen, showDate }: { event: TrainingEvent; onOpen: () => void; showDate?: boolean }) {
  const past = daysUntil(event.date) < 0;
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className={cn('flex w-full gap-3 rounded-lg border border-slate-200 p-3 text-left hover:border-slate-300 hover:bg-slate-50', past && 'opacity-70')}
      >
        <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', TYPE_STYLE[event.type].dot)} aria-hidden="true" />
        <span className="min-w-0">
          <span className="block text-sm font-medium text-slate-900">{event.title}</span>
          <span className="block text-xs text-slate-600">
            {showDate && `${formatDate(event.date, { day: 'numeric', month: 'short' })} · `}
            {event.startTime ? `${event.startTime}–${event.endTime}` : 'All day'} · {EVENT_TYPE_LABEL[event.type]}
            {past && ' · Past'}
          </span>
        </span>
      </button>
    </li>
  );
}

function EventDetailsModal({ event, onClose }: { event: TrainingEvent | null; onClose: () => void }) {
  const course = event?.courseId ? getCourse(event.courseId) : undefined;
  const days = event ? daysUntil(event.date) : 0;
  return (
    <Modal
      open={Boolean(event)}
      onClose={onClose}
      title={event?.title ?? ''}
      description={event ? EVENT_TYPE_LABEL[event.type] : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {course && (
            <ButtonLink to={`/courses/${course.id}`} onClick={onClose}>
              View course
            </ButtonLink>
          )}
        </>
      }
    >
      {event && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Badge tone={TYPE_STYLE[event.type].tone}>{EVENT_TYPE_LABEL[event.type]}</Badge>
            <Badge tone={days < 0 ? 'neutral' : days <= 3 ? 'danger' : 'navy'}>
              {days < 0 ? 'Past event' : days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`}
            </Badge>
          </div>
          <dl className="space-y-3 text-sm">
            <DetailRow icon={CalendarDays} label="Date" value={formatDate(event.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} />
            <DetailRow icon={Clock} label="Time" value={event.startTime ? `${event.startTime} – ${event.endTime}` : 'All day / by end of day'} />
            <DetailRow icon={MapPin} label="Location" value={event.location} />
            {event.host && <DetailRow icon={UserRound} label="Host" value={event.host} />}
          </dl>
          <p className="text-sm text-slate-700">{event.description}</p>
          {course && (
            <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
              Related course:{' '}
              <Link to={`/courses/${course.id}`} onClick={onClose} className="font-medium text-navy-700 hover:underline">
                {course.title}
              </Link>
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}

function DetailRow({ icon: Icon, label, value }: { icon: typeof Clock; label: string; value: string }) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
      <div>
        <dt className="text-xs text-slate-500">{label}</dt>
        <dd className="font-medium text-slate-900">{value}</dd>
      </div>
    </div>
  );
}
