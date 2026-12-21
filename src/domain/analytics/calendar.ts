import type { DateRange } from '../dates';
import { inRange } from '../dates';
import type { DateString, Session } from '../models/types';
import { eligibleSessions } from './eligibility';

export interface DayMarkers { strength: number; recreation: number }

export interface PeriodSummary {
  workouts: number;
  recreation: number;
  activeMinutes: number;
  strengthSets: number;
  /** kg·reps of explicit external load. */
  strengthVolumeKg: number;
  recreationBreakdown: { activityTypeId: string; name: string; sessions: number; minutes: number }[];
}

export function summarizePeriod(sessions: readonly Session[], userId: string, range: DateRange): PeriodSummary {
  const inPeriod = eligibleSessions(sessions, userId).filter((s) => inRange(s.date, range));
  let workouts = 0, recreation = 0, activeMinutes = 0, strengthSets = 0, strengthVolumeKg = 0;
  const breakdown = new Map<string, { activityTypeId: string; name: string; sessions: number; minutes: number }>();
  for (const s of inPeriod) {
    activeMinutes += s.durationMinutes ?? 0;
    if (s.type === 'strength') {
      workouts++;
      for (const we of s.workoutExercises ?? []) {
        for (const set of we.sets) {
          if (!set.completed) continue;
          strengthSets++;
          if (set.load !== null && set.reps !== null) strengthVolumeKg += set.load.kg * set.reps;
        }
      }
    } else if (s.recreation) {
      recreation++;
      const b = breakdown.get(s.recreation.activityTypeId) ?? {
        activityTypeId: s.recreation.activityTypeId, name: s.recreation.nameSnapshot, sessions: 0, minutes: 0,
      };
      b.sessions++;
      b.minutes += s.durationMinutes ?? 0;
      breakdown.set(s.recreation.activityTypeId, b);
    }
  }
  return { workouts, recreation, activeMinutes, strengthSets, strengthVolumeKg, recreationBreakdown: [...breakdown.values()] };
}

/** Marker counts for every date that has at least one qualifying session. */
export function dayMarkers(sessions: readonly Session[], userId: string): Map<DateString, DayMarkers> {
  const out = new Map<DateString, DayMarkers>();
  for (const s of eligibleSessions(sessions, userId)) {
    const m = out.get(s.date) ?? { strength: 0, recreation: 0 };
    m[s.type]++;
    out.set(s.date, m);
  }
  return out;
}

export function sessionsOnDate(sessions: readonly Session[], userId: string, date: DateString): Session[] {
  return eligibleSessions(sessions, userId).filter((s) => s.date === date);
}
