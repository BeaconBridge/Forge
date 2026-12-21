import type { Goal, GoalBody, Measurement, Load } from '../domain/models/types';
import { isValidDate } from '../domain/dates';
import { validateNotes } from '../domain/validation';
import { ForgeError, toForgeError } from '../domain/errors';
import { assertOwned, assertValid } from './guard';
import { type Env, iso } from './env';

export type GoalInput = GoalBody & { startsOn: string; endsOn: string };

export function goalService(env: Env, userId: string) {
  const { db } = env;

  async function validate(g: GoalInput): Promise<void> {
    if (!isValidDate(g.startsOn) || !isValidDate(g.endsOn)) throw new ForgeError('Validation', 'Enter valid start and end dates.');
    if (g.endsOn < g.startsOn) throw new ForgeError('Validation', 'The end date cannot be before the start date.');
    const positive = (l: Load) => Number.isFinite(l.kg) && l.kg > 0;
    if (g.type === 'strength' || g.type === 'reps') {
      const ex = await db.exercises.get(g.exerciseId);
      if (!ex || ex.userId !== userId) throw new ForgeError('Validation', 'Choose an exercise from your library.');
      if (g.type === 'strength') {
        if (ex.loggingType !== 'weighted') throw new ForgeError('Validation', 'Weight goals need a weighted exercise.');
        if (!positive(g.targetLoad)) throw new ForgeError('Validation', 'Enter a target weight above 0.');
      } else {
        if (ex.loggingType !== 'repsOnly') throw new ForgeError('Validation', 'Repetition goals need a reps-only exercise.');
        if (!Number.isInteger(g.targetReps) || g.targetReps < 1) throw new ForgeError('Validation', 'Enter a whole-number repetition target of 1 or more.');
      }
    } else if (g.type === 'activity') {
      if (g.activityTypeId !== null) {
        const a = await db.activityTypes.get(g.activityTypeId);
        if (!a || a.userId !== userId) throw new ForgeError('Validation', 'Choose an activity from your library.');
      }
      if (!Number.isInteger(g.targetValue) || g.targetValue < 1) throw new ForgeError('Validation', 'Enter a whole-number target of 1 or more.');
      if (g.metric !== 'sessions' && g.metric !== 'minutes' && g.metric !== 'weeklySessions') throw new ForgeError('Validation', 'Choose sessions, minutes or weekly sessions.');
    } else if (!positive(g.targetLoad)) {
      throw new ForgeError('Validation', 'Enter a target weight above 0.');
    }
  }

  return {
    async list(): Promise<Goal[]> {
      return (await db.goals.where('userId').equals(userId).toArray()).sort((a, b) => (a.endsOn < b.endsOn ? -1 : 1));
    },
    async create(input: GoalInput): Promise<Goal> {
      try {
        return await db.transaction('rw', db.goals, db.exercises, db.activityTypes, async () => {
          await validate(input);
          const t = iso(env);
          const rec = { ...input, id: env.uuid(), userId, createdAt: t, updatedAt: t, revision: 1 } as Goal;
          await db.goals.add(rec);
          return rec;
        });
      } catch (e) { throw toForgeError(e); }
    },
    async update(id: string, rev: number, input: GoalInput): Promise<Goal> {
      try {
        return await db.transaction('rw', db.goals, db.exercises, db.activityTypes, async () => {
          const cur = assertOwned(await db.goals.get(id), userId, rev);
          await validate(input);
          const next = { ...input, id, userId, createdAt: cur.createdAt, updatedAt: iso(env), revision: cur.revision + 1 } as Goal;
          await db.goals.put(next);
          return next;
        });
      } catch (e) { throw toForgeError(e); }
    },
    /** Deleting a goal never deletes the sessions or measurements it was derived from. */
    async remove(id: string): Promise<void> {
      try {
        await db.transaction('rw', db.goals, async () => {
          assertOwned(await db.goals.get(id), userId);
          await db.goals.delete(id);
        });
      } catch (e) { throw toForgeError(e); }
    },
  };
}

export function measurementService(env: Env, userId: string) {
  const { db } = env;
  const check = (date: string, load: Load, notes: string) => {
    if (!isValidDate(date)) throw new ForgeError('Validation', 'Enter a valid date.');
    if (date > env.today()) throw new ForgeError('Validation', 'Measurements cannot be dated in the future.');
    if (!Number.isFinite(load.kg) || load.kg <= 0) throw new ForgeError('Validation', 'Enter a weight above 0.');
    assertValid(validateNotes(notes));
  };
  return {
    async list(): Promise<Measurement[]> {
      return db.measurements.where('userId').equals(userId).toArray();
    },
    async record(input: { id?: string; date: string; load: Load; notes?: string }): Promise<Measurement> {
      try {
        check(input.date, input.load, input.notes ?? '');
        const t = iso(env);
        const rec: Measurement = {
          id: input.id ?? env.uuid(), userId, type: 'bodyWeight', date: input.date, measuredAt: t, load: input.load,
          notes: input.notes ?? '', createdAt: t, updatedAt: t, revision: 1,
        };
        return await db.transaction('rw', db.measurements, async () => {
          const ex = await db.measurements.get(rec.id);
          if (ex) { if (ex.userId === userId) return ex; throw new ForgeError('Conflict', 'That entry ID is already in use.'); }
          await db.measurements.add(rec);
          return rec;
        });
      } catch (e) { throw toForgeError(e); }
    },
    async edit(id: string, rev: number, patch: { date?: string; load?: Load; notes?: string }): Promise<Measurement> {
      try {
        return await db.transaction('rw', db.measurements, async () => {
          const cur = assertOwned(await db.measurements.get(id), userId, rev);
          const next: Measurement = { ...cur, ...patch, updatedAt: iso(env), revision: cur.revision + 1 };
          check(next.date, next.load, next.notes);
          await db.measurements.put(next); // measuredAt is retained unless explicitly edited
          return next;
        });
      } catch (e) { throw toForgeError(e); }
    },
    async remove(id: string): Promise<void> {
      try {
        await db.transaction('rw', db.measurements, async () => {
          assertOwned(await db.measurements.get(id), userId);
          await db.measurements.delete(id);
        });
      } catch (e) { throw toForgeError(e); }
    },
  };
}
