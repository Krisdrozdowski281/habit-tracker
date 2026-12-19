/** Date helpers. Every date in the app is a local "YYYY-MM-DD" key. */

const pad = (n: number) => String(n).padStart(2, '0');

export function dateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayKey(): string {
  return dateKey(new Date());
}

export function isDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return dateKey(parseKey(value)) === value;
}

export function parseKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key: string, n: number): string {
  const d = parseKey(key);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}

/** Whole days from a to b (positive when b is later). */
export function daysBetween(a: string, b: string): number {
  const ms = Date.UTC(...ymd(b)) - Date.UTC(...ymd(a));
  return Math.round(ms / 86_400_000);
}

function ymd(key: string): [number, number, number] {
  const [y, m, d] = key.split('-').map(Number);
  return [y, m - 1, d];
}

/** 0 = Monday ... 6 = Sunday. */
export function weekdayIndex(key: string): number {
  return (parseKey(key).getDay() + 6) % 7;
}

export function startOfWeek(key: string, weekStart: 'mon' | 'sun'): string {
  const idx = weekdayIndex(key);
  const back = weekStart === 'mon' ? idx : (idx + 1) % 7;
  return addDays(key, -back);
}

export function weekKeys(key: string, weekStart: 'mon' | 'sun'): string[] {
  const start = startOfWeek(key, weekStart);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function startOfMonth(key: string): string {
  return `${key.slice(0, 8)}01`;
}

export function addMonths(key: string, n: number): string {
  const d = parseKey(startOfMonth(key));
  d.setMonth(d.getMonth() + n);
  return dateKey(d);
}

export function daysInMonth(key: string): number {
  const d = parseKey(key);
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
}

export const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
export const DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const DAY_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** Weekday indexes in display order for the chosen week start. */
export function dayOrder(weekStart: 'mon' | 'sun'): number[] {
  return weekStart === 'mon' ? [0, 1, 2, 3, 4, 5, 6] : [6, 0, 1, 2, 3, 4, 5];
}

export function formatLong(key: string): string {
  return parseKey(key).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'long' });
}

export function formatFull(key: string): string {
  return parseKey(key).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export function formatMonth(key: string): string {
  return parseKey(key).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

export function formatMonthShort(key: string): string {
  return parseKey(key).toLocaleDateString(undefined, { month: 'short' });
}

/** "Mon, Wed, Sat", "Every day", "Weekdays" or "Weekends". */
export function describeDays(days: number[]): string {
  const set = [...new Set(days)].sort((a, b) => a - b);
  if (set.length === 7) return 'Every day';
  if (set.length === 0) return 'No days';
  if (set.join() === '0,1,2,3,4') return 'Weekdays';
  if (set.join() === '5,6') return 'Weekends';
  return set.map((d) => DAY_SHORT[d]).join(', ');
}
