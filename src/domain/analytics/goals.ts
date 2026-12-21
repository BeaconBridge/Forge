import type { DateString, Goal, Load, Measurement, Session } from '../models/types';
import { eligibleSessions, ownerMeasurements } from './eligibility';
import { geq } from '../units';

export type GoalStatus = 'scheduled' | 'active' | 'achieved' | 'expired';

export interface GoalProgress {
  status: GoalStatus;
  achievedOn: DateString | null;
  /** Best load (kg) for strength, count/minutes for activity, latest kg for body weight; null = no data. */
  current: number | null;
  target: number;
  samples: number;
  /** Body-weight only: latest − target in kg (signed). */
  differenceKg: number | null;
  /** 0–1, capped. Null for body-weight goals (no fabricated percentage). */
  fraction: number | null;
}

function finalize(
  g: Goal, asOf: DateString, achievedOn: DateString | null,
  extra: Omit<GoalProgress, 'status' | 'achievedOn'>,
): GoalProgress {
  const status: GoalStatus = asOf < g.startsOn ? 'scheduled' : achievedOn ? 'achieved' : asOf <= g.endsOn ? 'active' : 'expired';
  return { status, achievedOn, ...extra };
}

/** Round kg to 0.1 for body-weight equality, independent of display unit (05 §4). */
const tenth = (kg: number) => Math.round(kg * 10 + 1e-9);

export function goalProgress(
  goal: Goal, sessions: readonly Session[], measurements: readonly Measurement[], asOf: DateString,
): GoalProgress {
  const userId = goal.userId;
  const hi = asOf < goal.endsOn ? asOf : goal.endsOn;
  const lo = goal.startsOn;
  const windowed = (d: DateString) => d >= lo && d <= hi;

  if (goal.type === 'strength') {
    const target = goal.targetLoad.kg;
    let best: number | null = null, achievedOn: DateString | null = null, samples = 0;
    for (const s of eligibleSessions(sessions, userId)) {
      if (s.type !== 'strength' || !windowed(s.date)) continue;
      for (const we of s.workoutExercises ?? []) {
        if (we.exerciseId !== goal.exerciseId) continue;
        for (const set of we.sets) {
          if (!set.completed || set.load === null) continue;
          samples++;
          if (best === null || set.load.kg > best) best = set.load.kg;
          if (!achievedOn && geq(set.load.kg, target)) achievedOn = s.date;
        }
      }
    }
    return finalize(goal, asOf, achievedOn, {
      current: best, target, samples, differenceKg: null,
      fraction: best === null ? null : Math.min(1, best / target),
    });
  }

  if (goal.type === 'activity') {
    let total = 0, achievedOn: DateString | null = null, samples = 0;
    for (const s of eligibleSessions(sessions, userId)) {
      if (s.type !== 'recreation' || !s.recreation || !windowed(s.date)) continue;
      if (goal.activityTypeId !== null && s.recreation.activityTypeId !== goal.activityTypeId) continue;
      samples++;
      total += goal.metric === 'sessions' ? 1 : (s.durationMinutes ?? 0);
      if (!achievedOn && total >= goal.targetValue) achievedOn = s.date;
    }
    return finalize(goal, asOf, achievedOn, {
      current: total, target: goal.targetValue, samples, differenceKg: null, fraction: Math.min(1, total / goal.targetValue),
    });
  }

  // bodyWeight
  const target = goal.targetLoad.kg;
  const inWin = ownerMeasurements(measurements, userId).filter((m) => windowed(m.date));
  const hit = inWin.find((m) => tenth(m.load.kg) === tenth(target));
  const latest = inWin[inWin.length - 1] ?? null;
  return finalize(goal, asOf, hit ? hit.date : null, {
    current: latest ? latest.load.kg : null, target, samples: inWin.length,
    differenceKg: latest ? latest.load.kg - target : null, fraction: null,
  });
}

export type { Load };
