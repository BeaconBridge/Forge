import { describe, expect, it } from 'vitest';
import { addDays, addMonths, formatDuration, isValidDate, monthGrid, monthRange, rangeStartFor, weekRange, weekdayMon0, firstOfMonthOffset } from './dates';

describe('dates (TST-02)', () => {
  it('validates calendar dates incl. leap years', () => {
    expect(isValidDate('2028-02-29')).toBe(true);
    expect(isValidDate('2027-02-29')).toBe(false);
    expect(isValidDate('2026-13-01')).toBe(false);
    expect(isValidDate('2026-1-1')).toBe(false);
  });
  it('weeks run Monday–Sunday inclusive', () => {
    expect(weekdayMon0('2026-12-14')).toBe(0); // Monday
    expect(weekRange('2026-12-20')).toEqual({ start: '2026-12-14', end: '2026-12-20' });
    expect(weekRange('2026-12-14')).toEqual({ start: '2026-12-14', end: '2026-12-20' });
  });
  it('week spanning a year boundary', () => {
    expect(weekRange('2027-01-01')).toEqual({ start: '2026-12-28', end: '2027-01-03' });
  });
  it('months, incl. leap February and year transitions', () => {
    expect(monthRange('2028-02-10')).toEqual({ start: '2028-02-01', end: '2028-02-29' });
    expect(monthRange('2027-02-10').end).toBe('2027-02-28');
    expect(firstOfMonthOffset('2026-12-20', 1)).toBe('2027-01-01');
    expect(firstOfMonthOffset('2027-01-15', -1)).toBe('2026-12-01');
  });
  it('addDays is calendar-safe across DST-like and month ends', () => {
    expect(addDays('2026-03-08', 1)).toBe('2026-03-09');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });
  it('addMonths clamps to month end', () => {
    expect(addMonths('2026-03-31', -1)).toBe('2026-02-28');
    expect(addMonths('2028-03-31', -1)).toBe('2028-02-29');
    expect(rangeStartFor('1Y', '2028-02-29')).toBe('2027-02-28');
    expect(rangeStartFor('All', '2026-12-20')).toBeNull();
  });
  it('month grid is Monday-first whole weeks', () => {
    const g = monthGrid('2026-12-20');
    expect(g[0]![0]).toBe('2026-11-30');
    expect(g.at(-1)![6]).toBe('2027-01-03');
    expect(g.every((r) => r.length === 7)).toBe(true);
    expect(monthGrid('2027-02-01')).toHaveLength(4);
  });
  it('rejects invalid input', () => {
    expect(() => addDays('nope', 1)).toThrow();
  });
  it('formats durations', () => {
    expect(formatDuration(365)).toBe('6h 5m');
    expect(formatDuration(405)).toBe('6h 45m');
    expect(formatDuration(140)).toBe('2h 20m');
    expect(formatDuration(0)).toBe('0m');
    expect(formatDuration(120)).toBe('2h');
  });
});
