import { describe, expect, it } from 'vitest';
import { A, AS_OF, BENCH, GOLF, PULLUP, SNOW, WALK, goal, vectors, weight } from '../../test/fixtures';
import { dayMarkers, summarizePeriod, sessionsOnDate } from './calendar';
import { estimate1RmKg, exerciseTimeline, personalRecords, statsForSession, summarizeTimeline, workingSetsByMuscle } from './strength';
import { goalProgress } from './goals';
import { computeProgression } from './progression';
import { previousPerformance } from './previous';
import { monthRange, weekRange, formatDuration } from '../dates';
import { fromKg, makeLoad, toKg } from '../units';

const lbOf = (kg: number) => fromKg(kg, 'lb');

describe('calendar summaries (TST-03)', () => {
  const s = vectors();
  it('week Dec 14–20 → 2 workouts, 3 recreation, 365 min', () => {
    const w = summarizePeriod(s, A, weekRange(AS_OF));
    expect([w.workouts, w.recreation, w.activeMinutes]).toEqual([2, 3, 365]);
    expect(formatDuration(w.activeMinutes)).toBe('6h 5m');
  });
  it('December → 3 workouts, 3 recreation, 405 min', () => {
    const m = summarizePeriod(s, A, monthRange(AS_OF));
    expect([m.workouts, m.recreation, m.activeMinutes]).toEqual([3, 3, 405]);
    expect(formatDuration(m.activeMinutes)).toBe('6h 45m');
  });
  it('Dec 14 has both markers; draft/foreign are excluded', () => {
    const mk = dayMarkers(s, A);
    expect(mk.get('2026-12-14')).toEqual({ strength: 1, recreation: 1 });
    expect(mk.get('2026-12-20')).toEqual({ strength: 0, recreation: 1 });
    expect(sessionsOnDate(s, A, '2026-12-20').map((x) => x.id)).toEqual(['S5']);
  });
  it('empty period yields zeros, not null', () => {
    const e = summarizePeriod([], A, weekRange(AS_OF));
    expect([e.workouts, e.recreation, e.activeMinutes, e.strengthSets]).toEqual([0, 0, 0, 0]);
  });
  it('owner B only sees their own record', () => {
    const b = summarizePeriod(s, 'user-b', weekRange(AS_OF));
    expect([b.workouts, b.activeMinutes]).toEqual([1, 60]);
  });
  it('recreation breakdown groups by stable ID', () => {
    const w = summarizePeriod(s, A, weekRange(AS_OF));
    expect(w.recreationBreakdown.find((r) => r.activityTypeId === SNOW)).toMatchObject({ sessions: 1, minutes: 150 });
  });
  it('supports a deterministic overlap example: 50 + 90 = 140', () => {
    const only = s.filter((x) => x.id === 'S1' || x.id === 'S2');
    expect(summarizePeriod(only, A, weekRange('2026-12-14')).activeMinutes).toBe(140);
  });
});

describe('exercise analytics (TST-05)', () => {
  const s = vectors();
  const byId = (id: string) => s.find((x) => x.id === id)!;
  it('S1 bench: heaviest 110 lb, volume 1,350, e1RM from 110×5', () => {
    const st = statsForSession(byId('S1'), BENCH)!;
    expect(lbOf(st.heaviestKg!)).toBeCloseTo(110, 8);
    expect(lbOf(st.volumeKg!)).toBeCloseTo(1350, 6);
    expect(lbOf(st.estimated1RmKg!)).toBeCloseTo(128.3333333, 5);
    expect(st.workingSets).toBe(2);
  });
  it('S3 bench: heaviest 120, volume 1,440, e1RM 120 from single; 12-rep set excluded', () => {
    const st = statsForSession(byId('S3'), BENCH)!;
    expect(lbOf(st.heaviestKg!)).toBeCloseTo(120, 8);
    expect(lbOf(st.volumeKg!)).toBeCloseTo(1440, 6);
    expect(lbOf(st.estimated1RmKg!)).toBeCloseTo(120, 8);
  });
  it('estimator rules', () => {
    expect(estimate1RmKg({ load: makeLoad(100, 'lb'), reps: 11 })).toBeNull();
    expect(estimate1RmKg({ load: makeLoad(0, 'lb'), reps: 5 })).toBeNull();
    expect(estimate1RmKg({ load: null, reps: 8 })).toBeNull();
    expect(estimate1RmKg({ load: makeLoad(100, 'lb'), reps: 1 })).toBe(toKg(100, 'lb'));
  });
  it('reps-only exercises: reps metric, no weighted metrics', () => {
    const st = statsForSession(byId('S1'), PULLUP)!;
    expect([st.heaviestKg, st.volumeKg, st.estimated1RmKg]).toEqual([null, null, null]);
    expect(st.totalReps).toBe(8);
  });
  it('lifetime PRs exclude draft and foreign; earliest wins; recompute after delete', () => {
    const pr = personalRecords(s, A, BENCH);
    expect(lbOf(pr.heaviest!.value)).toBeCloseTo(120, 8);
    expect(pr.heaviest!.date).toBe('2026-12-17');
    expect(lbOf(pr.bestE1Rm!.value)).toBeCloseTo(128.3333333, 5);
    expect(lbOf(pr.highestVolume!.value)).toBeCloseTo(1440, 6);
    const after = personalRecords(s.filter((x) => x.id !== 'S3'), A, BENCH);
    expect(lbOf(after.heaviest!.value)).toBeCloseTo(110, 8);
    expect(lbOf(after.highestVolume!.value)).toBeCloseTo(1350, 6);
  });
  it('reps-only PR is highest single-set reps', () => {
    expect(personalRecords(s, A, PULLUP).highestSingleSetReps?.value).toBe(8);
  });
  it('no qualifying sets → null results and empty timeline', () => {
    const pr = personalRecords(s, A, 'ex-none');
    expect(pr).toEqual({ heaviest: null, bestE1Rm: null, highestVolume: null, highestSingleSetReps: null });
    expect(exerciseTimeline(s, A, 'ex-none')).toEqual([]);
  });
  it('timeline: one point per session in order; range filters; change = latest − first', () => {
    const tl = exerciseTimeline(s, A, BENCH);
    expect(tl.map((p) => p.sessionId)).toEqual(['S6', 'S1', 'S3']);
    const sum = summarizeTimeline(tl, 'heaviest');
    expect(lbOf(sum.change!)).toBeCloseTo(25, 8); // 95 → 120
    expect(summarizeTimeline(exerciseTimeline(s, A, BENCH, { start: '2026-12-14', end: '2026-12-20' }), 'heaviest').samples).toBe(2);
    expect(summarizeTimeline(tl.slice(0, 1), 'heaviest').change).toBeNull();
  });
  it('same-day sessions remain distinct points', () => {
    const two = [...s, { ...byId('S6'), id: 'S6b', completedAt: '2026-12-13T20:00:00.000Z' }];
    expect(exerciseTimeline(two, A, BENCH).filter((p) => p.date === '2026-12-13')).toHaveLength(2);
  });
  it('working sets by muscle uses snapshots', () => {
    expect(workingSetsByMuscle(s, A)).toEqual({ chest: 5, back: 1 });
  });
});

describe('previous performance (TST-06)', () => {
  const s = vectors();
  it('uses latest session strictly before; excludes later backdated', () => {
    const p = previousPerformance(s, A, BENCH, { date: '2026-12-20', instant: '2026-12-20T09:00:00.000Z' });
    expect(p).toHaveLength(2); // S3 (120×1, 110×12)
    expect(p[0]!.reps).toBe(1);
    const back = previousPerformance(s, A, BENCH, { date: '2026-12-15', instant: '2026-12-15T09:00:00.000Z' });
    expect(back).toHaveLength(2); // S1 (100×8, 110×5)
    expect(back[0]!.reps).toBe(8);
  });
  it('same-day earlier completion counts; later does not', () => {
    expect(previousPerformance(s, A, BENCH, { date: '2026-12-14', instant: '2026-12-14T19:00:00.000Z' })[0]!.reps).toBe(8);
    expect(previousPerformance(s, A, BENCH, { date: '2026-12-14', instant: '2026-12-14T10:00:00.000Z' })[0]!.reps).toBe(8); // falls back to S6 (Dec 13)
    expect(previousPerformance(s, A, BENCH, { date: '2026-12-14', instant: '2026-12-14T10:00:00.000Z' })).toHaveLength(1);
  });
  it('no match → empty (UI shows an em dash)', () => {
    expect(previousPerformance(s, A, BENCH, { date: '2026-12-01', instant: '2026-12-01T00:00:00.000Z' })).toEqual([]);
  });
});

describe('goals (TST-07)', () => {
  const s = vectors();
  const target = (v: number) => makeLoad(v, 'lb');
  it('strength 120 lb achieved on Dec 17', () => {
    const p = goalProgress(goal({ type: 'strength', exerciseId: BENCH, targetLoad: target(120) }, '2026-12-14', '2026-12-31'), s, [], AS_OF);
    expect(p.status).toBe('achieved');
    expect(p.achievedOn).toBe('2026-12-17');
  });
  it('window ending Dec 16 is expired and unachieved', () => {
    const p = goalProgress(goal({ type: 'strength', exerciseId: BENCH, targetLoad: target(120) }, '2026-12-14', '2026-12-16'), s, [], AS_OF);
    expect(p.status).toBe('expired');
    expect(p.achievedOn).toBeNull();
    expect(lbOf(p.current!)).toBeCloseTo(110, 8);
  });
  it('scheduled goals show no fabricated progress', () => {
    const p = goalProgress(goal({ type: 'strength', exerciseId: BENCH, targetLoad: target(120) }, '2027-01-05', '2027-02-01'), s, [], AS_OF);
    expect(p.status).toBe('scheduled');
    expect(p.current).toBeNull();
  });
  it('strength goals ignore draft/foreign loads and unrecorded exercises', () => {
    const p = goalProgress(goal({ type: 'strength', exerciseId: BENCH, targetLoad: target(300) }, '2026-12-01', '2026-12-31'), s, [], AS_OF);
    expect(p.status).toBe('active');
    expect(lbOf(p.current!)).toBeCloseTo(120, 8);
    const none = goalProgress(goal({ type: 'strength', exerciseId: 'x', targetLoad: target(1) }, '2026-12-01', '2026-12-31'), s, [], AS_OF);
    expect(none.current).toBeNull();
    expect(none.samples).toBe(0);
  });
  it('snowboarding 2 sessions → 1/2 active', () => {
    const p = goalProgress(goal({ type: 'activity', activityTypeId: SNOW, targetValue: 2, metric: 'sessions' }, '2026-12-14', '2026-12-31'), s, [], AS_OF);
    expect([p.current, p.target, p.status]).toEqual([1, 2, 'active']);
    expect(p.fraction).toBe(0.5);
  });
  it('all-recreation 200 minutes Dec 14–20 → 270/200 achieved, bar capped at 100%', () => {
    const p = goalProgress(goal({ type: 'activity', activityTypeId: null, targetValue: 200, metric: 'minutes' }, '2026-12-14', '2026-12-20'), s, [], AS_OF);
    expect([p.current, p.status, p.fraction]).toEqual([270, 'achieved', 1]);
    expect(p.achievedOn).toBe('2026-12-19');
  });
  it('activity goals match only the selected ID', () => {
    const p = goalProgress(goal({ type: 'activity', activityTypeId: GOLF, targetValue: 120, metric: 'minutes' }, '2026-12-01', '2026-12-31'), s, [], AS_OF);
    expect(p.current).toBe(90);
    expect(goalProgress(goal({ type: 'activity', activityTypeId: WALK, targetValue: 1, metric: 'sessions' }, '2026-12-01', '2026-12-31'), s, [], AS_OF).status).toBe('achieved');
  });
  it('removing evidence relocks an achievement', () => {
    const g = goal({ type: 'strength', exerciseId: BENCH, targetLoad: target(120) }, '2026-12-14', '2026-12-31');
    expect(goalProgress(g, s.filter((x) => x.id !== 'S3'), [], AS_OF).status).toBe('active');
  });
  it('body weight: latest value, signed difference, no percentage, ignores future/foreign', () => {
    const ms = [weight('2026-12-10', 82.0), weight('2026-12-18', 80.4), weight('2026-12-19', 500, 'kg', 'user-b'), weight('2026-12-25', 70)];
    const g = goal({ type: 'bodyWeight', targetLoad: makeLoad(80, 'kg') }, '2026-12-01', '2027-03-01');
    const p = goalProgress(g, [], ms, AS_OF);
    expect(p.status).toBe('active');
    expect(p.current).toBeCloseTo(80.4, 8);
    expect(p.differenceKg).toBeCloseTo(0.4, 8);
    expect(p.fraction).toBeNull();
  });
  it('body weight achieved when a record equals target at 0.1 kg; stays achieved after later change', () => {
    const ms = [weight('2026-12-10', 80.04), weight('2026-12-18', 81)];
    const p = goalProgress(goal({ type: 'bodyWeight', targetLoad: makeLoad(80, 'kg') }, '2026-12-01', '2027-03-01'), [], ms, AS_OF);
    expect(p.status).toBe('achieved');
    expect(p.achievedOn).toBe('2026-12-10');
  });
  it('body weight with no measurements → no data', () => {
    const p = goalProgress(goal({ type: 'bodyWeight', targetLoad: makeLoad(80, 'kg') }, '2026-12-01', '2027-03-01'), [], [], AS_OF);
    expect([p.current, p.samples, p.status]).toEqual([null, 0, 'active']);
  });
});

describe('progression (TST-08)', () => {
  const s = vectors();
  it('390 XP → level 2, 140/250, 110 to next', () => {
    const p = computeProgression(s, A);
    expect(p.character).toMatchObject({ xp: 390, level: 2, intoLevel: 140, toNext: 110 });
  });
  it('attributes follow the documented rules', () => {
    const { attributes: a } = computeProgression(s, A);
    expect([a.strength.xp, a.strength.level]).toEqual([240, 2]);
    expect([a.endurance.xp, a.endurance.level]).toEqual([70, 1]);
    expect([a.athleticism.xp, a.athleticism.level]).toEqual([180, 1]);
    expect([a.discipline.xp, a.discipline.level]).toEqual([175, 1]);
  });
  it('deleting S3 → 310 XP, 60/250, and one fewer distinct day', () => {
    const p = computeProgression(s.filter((x) => x.id !== 'S3'), A);
    expect(p.character).toMatchObject({ xp: 310, intoLevel: 60 });
    expect(p.attributes.discipline.xp).toBe(140);
  });
  it('foreign and draft records never contribute', () => {
    expect(computeProgression(s, 'user-b').character.xp).toBe(80);
    expect(computeProgression([], A).character).toMatchObject({ xp: 0, level: 1 });
  });
  it('achievements derive from data and relock', () => {
    const p = computeProgression(s, A);
    expect(p.achievements.find((x) => x.id === 'journal-first')!.unlocked).toBe(true);
    const iron = p.achievements.find((x) => x.id === 'iron-initiate')!;
    expect([iron.unlocked, iron.current, iron.target]).toEqual([false, 3, 10]);
    const ten = Array.from({ length: 10 }, (_, i) => ({ ...s[0]!, id: `x${i}` }));
    expect(computeProgression(ten, A).achievements.find((x) => x.id === 'iron-initiate')!.unlocked).toBe(true);
    expect(computeProgression(ten.slice(1), A).achievements.find((x) => x.id === 'iron-initiate')!.unlocked).toBe(false);
  });
});
