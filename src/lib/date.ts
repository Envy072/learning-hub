/** Date helpers. All calendar dates are handled as local yyyy-mm-dd strings. */

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Parses yyyy-mm-dd as a local date (avoids the UTC shift of `new Date('yyyy-mm-dd')`). */
export function parseISODate(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function daysBetween(from: Date, to: Date): number {
  const ms = startOfDay(to).getTime() - startOfDay(from).getTime();
  return Math.round(ms / 86_400_000);
}

export function isoDaysFromToday(days: number, today: Date = new Date()): string {
  return toISODate(addDays(startOfDay(today), days));
}

export function isoTimestampDaysAgo(days: number, hours = 0, today: Date = new Date()): string {
  const d = new Date(today);
  d.setDate(d.getDate() - days);
  d.setHours(d.getHours() - hours);
  return d.toISOString();
}

export function formatDate(value: string | Date, options?: Intl.DateTimeFormatOptions): string {
  const date = typeof value === 'string' ? (value.length === 10 ? parseISODate(value) : new Date(value)) : value;
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  return date.toLocaleDateString('en-GB', options ?? { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatRelative(value: string, now: Date = new Date()): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown time';
  // Earlier calendar days are described by calendar day (so 23:59 yesterday is "Yesterday" at 00:01),
  // not by rounding elapsed hours; minutes/hours are only used within the current day.
  const calendarDays = daysBetween(date, now);
  if (calendarDays === 1) return 'Yesterday';
  if (calendarDays > 1) return calendarDays < 7 ? `${calendarDays} days ago` : formatDate(date);
  const diffMinutes = Math.round((now.getTime() - date.getTime()) / 60_000);
  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes} min ago`;
  return `${Math.min(23, Math.round(diffMinutes / 60))} h ago`;
}

export function describeDueIn(days: number): string {
  if (days < 0) return `Overdue by ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'}`;
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  return `Due in ${days} days`;
}

export function greetingFor(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}
