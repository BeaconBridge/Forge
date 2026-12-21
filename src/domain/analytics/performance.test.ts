import { describe, expect, it } from 'vitest';
import { addDays } from '../dates';
import { A, BENCH, strengthSession, recreationSession, GOLF } from '../../test/fixtures';
import { computeProgression, dayMarkers, exerciseTimeline, personalRecords, summarizePeriod, summarizeTimeline } from '.';

/** TST-32 (domain layer only). Deterministic data; measured in Node, NOT on an iPhone. */
describe('1,000-session synthetic fixture', () => {
  const sessions = Array.from({ length: 1000 }, (_, i) => {
    const date = addDays('2024-01-01', Math.floor(i / 1.5));
    return i % 3 === 2
      ? recreationSession({ id: `r${i}`, date, minutes: 30 + (i % 90), activityTypeId: GOLF, name: 'Golf', category: 'other' })
      : strengthSession({ id: `s${i}`, date, minutes: 45, exercises: [
          { exerciseId: BENCH, name: 'Bench Press', sets: [[100 + (i % 40), 8], [105 + (i % 40), 5], [110, 3]] },
          ...Array.from({ length: 4 }, (_, k) => ({ exerciseId: `ex-${k}`, name: `Ex ${k}`, sets: [[50 + k, 10], [55 + k, 8], [60 + k, 6]] as [number, number][] })),
        ] });
  });
  it('computes every projection well under the 1 s refresh target', () => {
    const t0 = performance.now();
    const prog = computeProgression(sessions, A);
    const markers = dayMarkers(sessions, A);
    const sum = summarizePeriod(sessions, A, { start: '2024-01-01', end: '2030-01-01' });
    const tl = summarizeTimeline(exerciseTimeline(sessions, A, BENCH), 'e1rm');
    const pr = personalRecords(sessions, A, BENCH);
    const ms = performance.now() - t0;
    console.info(`1,000-session projections: ${ms.toFixed(1)} ms (Node, not a device measurement)`);
    expect(prog.counts.total).toBe(1000);
    expect(markers.size).toBeGreaterThan(500);
    expect(sum.workouts + sum.recreation).toBe(1000);
    expect(tl.samples).toBeGreaterThan(600);
    expect(pr.heaviest).not.toBeNull();
    expect(ms).toBeLessThan(1000);
  });
});
