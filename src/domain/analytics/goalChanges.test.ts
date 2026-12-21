import { describe, expect, it } from 'vitest';
import { A, B, PULLUP, GOLF, SNOW, goal, vectors, strengthSession, recreationSession } from '../../test/fixtures';
import { goalProgress, weeklyActivityProgress } from './goals';
import { summarizePeriod } from './calendar';

describe('FRG-002 reps-only goals', () => {
  const g = goal({ type: 'reps', exerciseId: PULLUP, targetReps: 10 }, '2026-12-14', '2026-12-31');
  const pull = (id: string, date: string, reps: number, userId = A, status: 'draft' | 'completed' = 'completed', completed = true) =>
    strengthSession({ id, date, minutes: 25, status, userId, exercises: [{ exerciseId: PULLUP, name: 'Pull-up', reps: true, sets: [[null, reps, completed]] }] });
  it('uses best single completed set, not total, ignores wrong dates/owners/drafts/unchecked sets', () => {
    const sessions = [...vectors(), pull('old', '2026-12-13', 99), pull('future', '2026-12-25', 99), pull('foreign', '2026-12-20', 99, B), pull('draft', '2026-12-20', 99, A, 'draft'), pull('unchecked', '2026-12-20', 99, A, 'completed', false), pull('second', '2026-12-20', 6)];
    expect(goalProgress(g, sessions, [], '2026-12-20')).toMatchObject({ current: 8, target: 10, status: 'active', fraction: 0.8 });
    const hit = pull('hit', '2026-12-20', 12);
    expect(goalProgress(g, [...sessions, hit], [], '2026-12-20')).toMatchObject({ current: 12, achievedOn: '2026-12-20', status: 'achieved', fraction: 1 });
    expect(goalProgress(g, sessions, [], '2026-12-20').status).toBe('active');
  });
  it('has no result before the start or without qualifying history', () => {
    expect(goalProgress(g, [], [], '2026-12-20')).toMatchObject({ current: null, status: 'active' });
    expect(goalProgress(g, vectors(), [], '2026-12-13')).toMatchObject({ current: null, status: 'scheduled' });
  });
});

describe('FRG-003 recurring weekly recreation goals', () => {
  const g = goal({ type: 'activity', activityTypeId: null, targetValue: 3, metric: 'weeklySessions' }, '2026-12-14', '2027-01-05');
  if (g.type !== 'activity') throw new Error('Wrong fixture');
  const rec = (id: string, date: string, userId = A) => recreationSession({ id, date, activityTypeId: GOLF, name: 'Golf', category: 'other', minutes: 20, userId });
  const sessions = [...vectors(), rec('foreign-rec', '2026-12-19', B), rec('next-week', '2026-12-21'), rec('second-same-day', '2026-12-21'), rec('future-rec', '2026-12-27')];

  it('agrees with Calendar totals, resets Monday, counts multiple sessions on a day, never counts future entries', () => {
    const p = goalProgress(g, sessions, [], '2026-12-20');
    expect(p).toMatchObject({ current: 3, status: 'achieved', week: { start: '2026-12-14', end: '2026-12-20' } });
    expect(p.current).toBe(summarizePeriod(sessions, A, p.week!).recreation);
    expect(goalProgress(g, sessions, [], '2026-12-21')).toMatchObject({ current: 2, status: 'active', week: { start: '2026-12-21', end: '2026-12-27' } });
    expect(weeklyActivityProgress(g, sessions, '2026-12-14', '2026-12-21')).toMatchObject({ current: 3, status: 'achieved' });
  });

  it('respects specific activity ID, start/end boundaries, future weeks and expired final weeks', () => {
    const onlySnow = { ...g, activityTypeId: SNOW, targetValue: 2, startsOn: '2026-12-18', endsOn: '2026-12-23' };
    expect(weeklyActivityProgress(onlySnow, sessions, '2026-12-18', '2026-12-21')).toMatchObject({ current: 1, status: 'expired', week: { start: '2026-12-18', end: '2026-12-20' } });
    expect(weeklyActivityProgress(onlySnow, sessions, '2026-12-21', '2026-12-20')).toMatchObject({ current: 0, status: 'scheduled' });
    expect(weeklyActivityProgress(onlySnow, sessions, '2026-12-28', '2026-12-24')).toBeNull();
    expect(goalProgress(onlySnow, sessions, [], '2026-12-24')).toMatchObject({ current: 0, status: 'expired', week: { start: '2026-12-21', end: '2026-12-23' } });
    expect(weeklyActivityProgress({ ...g, startsOn: '2026-12-18' }, sessions, '2026-12-18', '2026-12-20')?.current).toBe(2);
  });

  it('recalculates after deletion or re-dating a completed entry', () => {
    const oneDeleted = sessions.filter((s) => s.id !== 'S2');
    expect(goalProgress(g, oneDeleted, [], '2026-12-20')).toMatchObject({ current: 2, status: 'active' });
    const moved = sessions.map((s) => s.id === 'S2' ? { ...s, date: '2026-12-21' } : s);
    expect(goalProgress(g, moved, [], '2026-12-21')).toMatchObject({ current: 3, status: 'achieved' });
  });
});
