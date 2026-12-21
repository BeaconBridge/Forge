import type { DateString, Load, WeightUnit } from '../domain/models/types';
import { parseDate } from '../domain/dates';
import { formatNumber, loadIn } from '../domain/units';

export function fmtDate(d: DateString, opts: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' }): string {
  const { y, m, d: dd } = parseDate(d);
  return new Date(Date.UTC(y, m - 1, dd)).toLocaleDateString('en-CA', { ...opts, timeZone: 'UTC' });
}
export const fmtLoad = (l: Load, unit: WeightUnit) => `${formatNumber(loadIn(l, unit), 1)} ${unit}`;
export function fmtClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const p = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${p(m)}:${p(r)}` : `${p(m)}:${p(r)}`;
}
export function parseNumber(s: string): number | null {
  const t = s.trim().replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}
