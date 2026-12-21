import type { Intensity, WorkoutExercise, WorkoutSet, LoggingType } from '../models/types';
import { isValidDate } from '../dates';

export type Problem = { field: string; message: string };

export const MAX_NAME = 100;
export const MAX_NOTES = 4000;

export function validateName(name: string, field = 'name'): Problem[] {
  const t = name.trim();
  if (t.length < 1) return [{ field, message: 'Enter a name.' }];
  if (t.length > MAX_NAME) return [{ field, message: `Use ${MAX_NAME} characters or fewer.` }];
  return [];
}

export function validateNotes(notes: string): Problem[] {
  return notes.length > MAX_NOTES ? [{ field: 'notes', message: `Notes can be up to ${MAX_NOTES} characters.` }] : [];
}

/** A set may be marked complete only with valid reps and (for weighted exercises) a load ≥ 0. */
export function validateSetForCompletion(set: Pick<WorkoutSet, 'load' | 'reps'>, logging: LoggingType): Problem[] {
  const out: Problem[] = [];
  if (set.reps === null || !Number.isInteger(set.reps) || set.reps < 1) {
    out.push({ field: 'reps', message: 'Enter whole-number reps of 1 or more.' });
  }
  if (logging === 'weighted') {
    if (set.load === null || !Number.isFinite(set.load.kg) || set.load.kg < 0) {
      out.push({ field: 'load', message: 'Enter a weight of 0 or more.' });
    }
  } else if (set.load !== null) {
    out.push({ field: 'load', message: 'Reps-only exercises have no external load.' });
  }
  return out;
}

export function validateDuration(minutes: number | null): Problem[] {
  if (minutes === null || !Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
    return [{ field: 'durationMinutes', message: 'Enter a duration between 1 and 1,440 minutes.' }];
  }
  return [];
}

export function validateCompletedDate(date: string, today: string): Problem[] {
  if (!isValidDate(date)) return [{ field: 'date', message: 'Enter a valid date.' }];
  if (date > today) return [{ field: 'date', message: 'Completed sessions cannot be dated in the future.' }];
  return [];
}

export function validateIntensity(i: string | null): i is Intensity | null {
  return i === null || i === 'light' || i === 'moderate' || i === 'vigorous';
}

/** Keep only completed sets; drop exercises left with none. Pure. */
export function completedOnly(exercises: WorkoutExercise[]): WorkoutExercise[] {
  return exercises
    .map((e) => ({ ...e, sets: e.sets.filter((s) => s.completed) }))
    .filter((e) => e.sets.length > 0);
}

export function validateFinish(exercises: WorkoutExercise[]): Problem[] {
  const done = completedOnly(exercises);
  if (done.length === 0) return [{ field: 'sets', message: 'Complete at least one set before finishing.' }];
  const out: Problem[] = [];
  for (const e of done) {
    for (const s of e.sets) {
      out.push(...validateSetForCompletion(s, e.loggingTypeSnapshot).map((p) => ({ ...p, field: `${e.nameSnapshot}.${p.field}` })));
    }
  }
  return out;
}
