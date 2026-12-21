import type { DateString } from './models/types';

/**
 * Pure calendar-date arithmetic on `YYYY-MM-DD` strings. Never uses the wall clock,
 * the local time zone or UTC day slicing: all maths is done on y/m/d components.
 */
const RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate(); // m is 1-based; day 0 of next month
}

export function isValidDate(s: string): boolean {
  const mt = RE.exec(s);
  if (!mt) return false;
  const y = Number(mt[1]);
  const m = Number(mt[2]);
  const d = Number(mt[3]);
  return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m) && y >= 1900 && y <= 9999;
}

export interface YMD { y: number; m: number; d: number }

export function parseDate(s: DateString): YMD {
  if (!isValidDate(s)) throw new RangeError(`Invalid date: ${s}`);
  const mt = RE.exec(s)!;
  return { y: Number(mt[1]), m: Number(mt[2]), d: Number(mt[3]) };
}

const p2 = (n: number) => String(n).padStart(2, '0');
export function formatDate({ y, m, d }: YMD): DateString {
  return `${String(y).padStart(4, '0')}-${p2(m)}-${p2(d)}`;
}

function toUtc(s: DateString): number {
  const { y, m, d } = parseDate(s);
  return Date.UTC(y, m - 1, d);
}
function fromUtc(ms: number): DateString {
  const dt = new Date(ms);
  return formatDate({ y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() });
}

export function addDays(s: DateString, n: number): DateString {
  return fromUtc(toUtc(s) + n * 86_400_000); // UTC has no DST, so this is calendar-safe
}

/** Subtract/add calendar months, clamping the day to the target month's last day. */
export function addMonths(s: DateString, n: number): DateString {
  const { y, m, d } = parseDate(s);
  const idx = y * 12 + (m - 1) + n;
  const ny = Math.floor(idx / 12);
  const nm = (idx % 12) + 1;
  return formatDate({ y: ny, m: nm, d: Math.min(d, daysInMonth(ny, nm)) });
}

/** 0 = Monday … 6 = Sunday. */
export function weekdayMon0(s: DateString): number {
  const dow = new Date(toUtc(s)).getUTCDay(); // 0 = Sunday
  return (dow + 6) % 7;
}

export function compareDates(a: DateString, b: DateString): number {
  return a < b ? -1 : a > b ? 1 : 0; // zero-padded ISO strings sort lexicographically
}

export interface DateRange { start: DateString; end: DateString }

/** Monday–Sunday inclusive. */
export function weekRange(s: DateString): DateRange {
  const start = addDays(s, -weekdayMon0(s));
  return { start, end: addDays(start, 6) };
}

export function monthRange(s: DateString): DateRange {
  const { y, m } = parseDate(s);
  return { start: formatDate({ y, m, d: 1 }), end: formatDate({ y, m, d: daysInMonth(y, m) }) };
}

export function inRange(s: DateString, r: DateRange): boolean {
  return s >= r.start && s <= r.end;
}

/** First day of the month `n` months from `s`'s month. */
export function firstOfMonthOffset(s: DateString, n: number): DateString {
  return monthRange(addMonths(monthRange(s).start, n)).start;
}

/** Monday-first grid of whole weeks (4–6 rows × 7) covering the month of `s`. */
export function monthGrid(s: DateString): DateString[][] {
  const { start, end } = monthRange(s);
  const gridStart = addDays(start, -weekdayMon0(start));
  const rows: DateString[][] = [];
  let cur = gridStart;
  while (cur <= end) {
    rows.push(Array.from({ length: 7 }, (_, i) => addDays(cur, i)));
    cur = addDays(cur, 7);
  }
  return rows;
}

/** Start date for a relative range ending today: N calendar months/years back, inclusive. */
export function rangeStartFor(range: '1M' | '3M' | '6M' | '1Y' | 'All', today: DateString): DateString | null {
  switch (range) {
    case '1M': return addMonths(today, -1);
    case '3M': return addMonths(today, -3);
    case '6M': return addMonths(today, -6);
    case '1Y': return addMonths(today, -12);
    default: return null;
  }
}

/** Local calendar date for an instant in the *device's* local zone (only used at the app edge). */
export function localDateOf(d: Date): DateString {
  return formatDate({ y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() });
}

export function formatDuration(minutes: number): string {
  const m = Math.round(minutes);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r === 0 ? `${h}h` : `${h}h ${r}m`;
}
