import type { Goal, GoalBody, Load, Measurement, Session, WorkoutExercise } from '../domain/models/types';
import { makeLoad } from '../domain/units';

export const A = 'user-a';
export const B = 'user-b';
export const BENCH = 'ex-bench';
export const PULLUP = 'ex-pullup';
export const GOLF = 'act-golf';
export const SNOW = 'act-snow';
export const WALK = 'act-walk';
export const AS_OF = '2026-12-20';

const stamp = '2026-12-01T00:00:00.000Z';
let seq = 0;
const id = (p: string) => `${p}-${++seq}`;

const lb = (v: number): Load => makeLoad(v, 'lb');
type SetSpec = [load: number | null, reps: number, completed?: boolean];

export function strengthSession(o: {
  id: string; userId?: string; date: string; minutes: number | null; status?: 'draft' | 'completed';
  exercises: { exerciseId: string; name: string; reps?: boolean; sets: SetSpec[] }[];
}): Session {
  const workoutExercises: WorkoutExercise[] = o.exercises.map((e) => ({
    id: id('we'), exerciseId: e.exerciseId, nameSnapshot: e.name, muscleGroupSnapshot: e.reps ? 'back' : 'chest',
    loggingTypeSnapshot: e.reps ? 'repsOnly' : 'weighted',
    sets: e.sets.map(([load, reps, completed = true]) => ({ id: id('set'), load: load === null ? null : lb(load), reps, completed })),
  }));
  const status = o.status ?? 'completed';
  return {
    id: o.id, userId: o.userId ?? A, type: 'strength', status, name: 'Workout', date: o.date,
    completedAt: status === 'completed' ? `${o.date}T18:00:00.000Z` : undefined,
    durationMinutes: o.minutes, notes: '', workoutExercises, createdAt: stamp, updatedAt: stamp, revision: 1,
  };
}

export function recreationSession(o: { id: string; userId?: string; date: string; minutes: number; activityTypeId: string; name: string; category: 'endurance' | 'other' }): Session {
  return {
    id: o.id, userId: o.userId ?? A, type: 'recreation', status: 'completed', name: o.name, date: o.date,
    completedAt: `${o.date}T19:00:00.000Z`, durationMinutes: o.minutes, notes: '',
    recreation: { activityTypeId: o.activityTypeId, nameSnapshot: o.name, categorySnapshot: o.category, intensity: null },
    createdAt: stamp, updatedAt: stamp, revision: 1,
  };
}

/** Synthetic vectors from 05 §6. */
export function vectors(): Session[] {
  return [
    strengthSession({ id: 'S1', date: '2026-12-14', minutes: 50, exercises: [
      { exerciseId: BENCH, name: 'Bench Press', sets: [[100, 8], [110, 5]] },
      { exerciseId: PULLUP, name: 'Pull-up', reps: true, sets: [[null, 8]] },
    ] }),
    recreationSession({ id: 'S2', date: '2026-12-14', minutes: 90, activityTypeId: GOLF, name: 'Golf', category: 'other' }),
    strengthSession({ id: 'S3', date: '2026-12-17', minutes: 45, exercises: [{ exerciseId: BENCH, name: 'Bench Press', sets: [[120, 1], [110, 12]] }] }),
    recreationSession({ id: 'S4', date: '2026-12-19', minutes: 150, activityTypeId: SNOW, name: 'Snowboarding', category: 'other' }),
    recreationSession({ id: 'S5', date: '2026-12-20', minutes: 30, activityTypeId: WALK, name: 'Walking', category: 'endurance' }),
    strengthSession({ id: 'S6', date: '2026-12-13', minutes: 40, exercises: [{ exerciseId: BENCH, name: 'Bench Press', sets: [[95, 8]] }] }),
    strengthSession({ id: 'Draft', date: '2026-12-20', minutes: null, status: 'draft', exercises: [{ exerciseId: BENCH, name: 'Bench Press', sets: [[500, 1]] }] }),
    strengthSession({ id: 'Foreign', userId: B, date: '2026-12-20', minutes: 60, exercises: [{ exerciseId: BENCH, name: 'Bench Press', sets: [[600, 1]] }] }),
  ];
}

export function goal(body: GoalBody, startsOn: string, endsOn: string, userId = A): Goal {
  return { id: id('goal'), userId, createdAt: stamp, updatedAt: stamp, revision: 1, startsOn, endsOn, ...body } as Goal;
}

export function weight(date: string, value: number, unit: 'lb' | 'kg' = 'kg', userId = A, measuredAt?: string): Measurement {
  return {
    id: id('m'), userId, type: 'bodyWeight', date, measuredAt: measuredAt ?? `${date}T08:00:00.000Z`,
    load: makeLoad(value, unit), notes: '', createdAt: stamp, updatedAt: stamp, revision: 1,
  };
}

export { lb };
