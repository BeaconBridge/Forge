import type { Session, WorkoutSet, DateString, Load } from '../models/types';
import { eligibleSessions } from './eligibility';
import { gt } from '../units';
import { inRange, type DateRange } from '../dates';

/** Epley estimate in kg, or null where not applicable (05 §3). */
export function estimate1RmKg(set: Pick<WorkoutSet, 'load' | 'reps'>): number | null {
  if (!set.load || set.reps === null || set.load.kg <= 0) return null;
  if (set.reps === 1) return set.load.kg;
  if (set.reps >= 2 && set.reps <= 10) return set.load.kg * (1 + set.reps / 30);
  return null;
}

export interface ExerciseSessionStats {
  sessionId: string;
  sessionName: string;
  date: DateString;
  /** Order among all qualifying sessions (for same-day disambiguation). */
  order: number;
  workingSets: number;
  totalReps: number;
  /** Max explicit load incl. an explicit 0 kg; null if no weighted sets. */
  heaviestKg: number | null;
  /** The set that produced the heaviest load. */
  heaviestReps: number | null;
  volumeKg: number | null;
  estimated1RmKg: number | null;
  maxSingleSetReps: number | null;
}

/** Completed sets for one exercise ID inside one session, repeated entries included, in order. */
export function setsForExercise(session: Session, exerciseId: string): WorkoutSet[] {
  return (session.workoutExercises ?? [])
    .filter((we) => we.exerciseId === exerciseId)
    .flatMap((we) => we.sets.filter((s) => s.completed));
}

export function statsForSession(session: Session, exerciseId: string, order = 0): ExerciseSessionStats | null {
  const sets = setsForExercise(session, exerciseId);
  if (sets.length === 0) return null;
  let heaviest: number | null = null;
  let heaviestReps: number | null = null;
  let volume: number | null = null;
  let e1: number | null = null;
  let totalReps = 0;
  let maxReps: number | null = null;
  for (const s of sets) {
    const reps = s.reps ?? 0;
    totalReps += reps;
    if (maxReps === null || reps > maxReps) maxReps = reps;
    if (s.load !== null) {
      if (heaviest === null || gt(s.load.kg, heaviest)) { heaviest = s.load.kg; heaviestReps = s.reps; }
      volume = (volume ?? 0) + s.load.kg * reps;
      const est = estimate1RmKg(s);
      if (est !== null && (e1 === null || est > e1)) e1 = est;
    }
  }
  return {
    sessionId: session.id, sessionName: session.name, date: session.date, order,
    workingSets: sets.length, totalReps, heaviestKg: heaviest, heaviestReps,
    volumeKg: volume, estimated1RmKg: e1, maxSingleSetReps: maxReps,
  };
}

export type Metric = 'heaviest' | 'volume' | 'e1rm' | 'reps' | 'sets';

export function metricValue(st: ExerciseSessionStats, metric: Metric): number | null {
  switch (metric) {
    case 'heaviest': return st.heaviestKg;
    case 'volume': return st.volumeKg;
    case 'e1rm': return st.estimated1RmKg;
    case 'reps': return st.totalReps;
    case 'sets': return st.workingSets;
  }
}

/** One point per qualifying session (same-day sessions stay distinct). */
export function exerciseTimeline(
  sessions: readonly Session[], userId: string, exerciseId: string, range?: DateRange | null,
): ExerciseSessionStats[] {
  const out: ExerciseSessionStats[] = [];
  for (const s of eligibleSessions(sessions, userId)) {
    if (s.type !== 'strength') continue;
    if (range && !inRange(s.date, range)) continue;
    const st = statsForSession(s, exerciseId, out.length);
    if (st) out.push(st);
  }
  return out;
}

export interface TimelineSummary {
  points: { stats: ExerciseSessionStats; value: number }[];
  latest: number | null;
  first: number | null;
  /** latest − first, null with fewer than two observations. */
  change: number | null;
  samples: number;
}

export function summarizeTimeline(tl: ExerciseSessionStats[], metric: Metric): TimelineSummary {
  const points = tl.flatMap((stats) => {
    const value = metricValue(stats, metric);
    return value === null ? [] : [{ stats, value }];
  });
  const first = points[0]?.value ?? null;
  const latest = points[points.length - 1]?.value ?? null;
  return { points, first, latest, change: points.length >= 2 && first !== null && latest !== null ? latest - first : null, samples: points.length };
}

export interface RecordEntry { value: number; sessionId: string; date: DateString; reps: number | null; loadKg: number | null }
export interface PersonalRecords {
  heaviest: RecordEntry | null;
  bestE1Rm: RecordEntry | null;
  highestVolume: RecordEntry | null;
  highestSingleSetReps: RecordEntry | null;
}

/** Strictly-greater (beyond tolerance) replaces, so the earliest occurrence wins ties. */
export function personalRecords(sessions: readonly Session[], userId: string, exerciseId: string): PersonalRecords {
  const pr: PersonalRecords = { heaviest: null, bestE1Rm: null, highestVolume: null, highestSingleSetReps: null };
  for (const s of eligibleSessions(sessions, userId)) {
    if (s.type !== 'strength') continue;
    const sets = setsForExercise(s, exerciseId);
    if (sets.length === 0) continue;
    let sessionVolume: number | null = null;
    for (const set of sets) {
      if (set.load !== null) {
        if (!pr.heaviest || gt(set.load.kg, pr.heaviest.value))
          pr.heaviest = { value: set.load.kg, sessionId: s.id, date: s.date, reps: set.reps, loadKg: set.load.kg };
        const est = estimate1RmKg(set);
        if (est !== null && (!pr.bestE1Rm || gt(est, pr.bestE1Rm.value)))
          pr.bestE1Rm = { value: est, sessionId: s.id, date: s.date, reps: set.reps, loadKg: set.load.kg };
        sessionVolume = (sessionVolume ?? 0) + set.load.kg * (set.reps ?? 0);
      } else if (set.reps !== null) {
        if (!pr.highestSingleSetReps || set.reps > pr.highestSingleSetReps.value)
          pr.highestSingleSetReps = { value: set.reps, sessionId: s.id, date: s.date, reps: set.reps, loadKg: null };
      }
    }
    if (sessionVolume !== null && (!pr.highestVolume || gt(sessionVolume, pr.highestVolume.value)))
      pr.highestVolume = { value: sessionVolume, sessionId: s.id, date: s.date, reps: null, loadKg: null };
  }
  return pr;
}

/** Working sets by primary-muscle snapshot (Should: PRG-11). */
export function workingSetsByMuscle(sessions: readonly Session[], userId: string, range?: DateRange | null): Record<string, number> {
  const out: Record<string, number> = {};
  for (const s of eligibleSessions(sessions, userId)) {
    if (s.type !== 'strength' || (range && !inRange(s.date, range))) continue;
    for (const we of s.workoutExercises ?? [])
      out[we.muscleGroupSnapshot] = (out[we.muscleGroupSnapshot] ?? 0) + we.sets.filter((x) => x.completed).length;
  }
  return out;
}

/** Strength sessions that include this exercise ID – drives which exercises appear in Progress. */
export function exercisesWithHistory(sessions: readonly Session[], userId: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const s of eligibleSessions(sessions, userId))
    for (const we of s.workoutExercises ?? []) out.set(we.exerciseId, we.nameSnapshot);
  return out;
}

export type { Load };
