import type { Load, Session, WorkoutExercise, WorkoutSet } from '../domain/models/types';
import { previousPerformance } from '../domain/analytics/previous';
import { eligibleSessions } from '../domain/analytics/eligibility';
import { completedOnly, validateCompletedDate, validateDuration, validateFinish, validateNotes, validateName, cleanName } from '../domain/validation';
import { ForgeError, toForgeError } from '../domain/errors';
import { assertOwned, assertValid } from './guard';
import { type Env, iso } from './env';

type Snapshot = NonNullable<Session['previousSnapshot']>;

export interface DraftPatch {
  name?: string;
  notes?: string;
  date?: string;
  restEndsAt?: string | null;
  workoutExercises?: WorkoutExercise[];
}

export function workoutService(env: Env, userId: string) {
  const { db } = env;

  async function completedStrength(): Promise<Session[]> {
    const all = await db.sessions.where('userId').equals(userId).toArray();
    return eligibleSessions(all, userId).filter((s) => s.type === 'strength');
  }

  async function buildExercise(exerciseId: string, completed: Session[], before: { date: string; instant: string }, planned?: { reps: number; load?: Load }[]): Promise<{ we: WorkoutExercise; prev: Snapshot[string] }> {
    const ex = await db.exercises.get(exerciseId);
    if (!ex || ex.userId !== userId) throw new ForgeError('Validation', 'That exercise is not in your library.');
    const prev = previousPerformance(completed, userId, exerciseId, before);
    const count = Math.max(planned?.length ?? 0, 1);
    const sets: WorkoutSet[] = Array.from({ length: count }, (_, i) => {
      const p = planned?.[i];
      const pv = prev[i];
      // 03: explicit routine load overrides previous; planned reps override previous reps.
      const load: Load | null = ex.loggingType === 'repsOnly' ? null : p?.load ?? pv?.load ?? null;
      return { id: env.uuid(), load, reps: p?.reps ?? pv?.reps ?? null, completed: false };
    });
    return {
      we: { id: env.uuid(), exerciseId, nameSnapshot: ex.name, muscleGroupSnapshot: ex.muscleGroup, loggingTypeSnapshot: ex.loggingType, sets },
      prev: prev.map((p) => ({ load: p.load, reps: p.reps })),
    };
  }

  return {
    async getDraft(): Promise<Session | undefined> {
      return db.sessions.where('[userId+status]').equals([userId, 'draft']).first();
    },

    /** Start workout: one draft per owner, snapshot created in the same transaction. */
    async startDraft(opts: { routineId?: string; date?: string } = {}): Promise<Session> {
      try {
        return await db.transaction('rw', db.sessions, db.routines, db.exercises, async () => {
          if (await db.sessions.where('[userId+status]').equals([userId, 'draft']).first()) {
            throw new ForgeError('DraftExists', 'You already have a workout in progress. Resume it or discard it first.');
          }
          const now = env.now();
          const date = opts.date ?? env.today();
          assertValid(validateCompletedDate(date, env.today()));
          const instant = now.toISOString();
          const completed = await completedStrength();
          const before = { date, instant };
          const exercises: WorkoutExercise[] = [];
          const snapshot: Snapshot = {};
          let name = 'Workout';
          let routineId: string | undefined;
          if (opts.routineId) {
            const r = assertOwned(await db.routines.get(opts.routineId), userId);
            name = r.name; routineId = r.id;
            for (const entry of r.entries) {
              const { we, prev } = await buildExercise(entry.exerciseId, completed, before, entry.plannedSets);
              exercises.push(we);
              snapshot[we.id] = prev;
            }
          }
          const t = instant;
          const draft: Session = {
            id: env.uuid(), userId, type: 'strength', status: 'draft', name, date, startedAt: t, durationMinutes: null,
            routineId, notes: '', workoutExercises: exercises, previousSnapshot: snapshot, createdAt: t, updatedAt: t, revision: 1,
          };
          await db.sessions.add(draft);
          return draft;
        });
      } catch (e) { throw toForgeError(e); }
    },

    /** Replace draft content. Serialized by revision; a stale write is rejected, never merged silently. */
    async saveDraft(id: string, expectedRevision: number, patch: DraftPatch): Promise<Session> {
      try {
        return await db.transaction('rw', db.sessions, async () => {
          const cur = assertOwned(await db.sessions.get(id), userId, expectedRevision);
          if (cur.status !== 'draft') throw new ForgeError('Conflict', 'This workout was already finished.');
          if (patch.notes !== undefined) assertValid(validateNotes(patch.notes));
          const next: Session = {
            ...cur, updatedAt: iso(env), revision: cur.revision + 1,
            ...(patch.name !== undefined && { name: patch.name }),
            ...(patch.notes !== undefined && { notes: patch.notes }),
            ...(patch.date !== undefined && { date: patch.date }),
            ...(patch.workoutExercises !== undefined && { workoutExercises: patch.workoutExercises }),
          };
          if (patch.restEndsAt !== undefined) {
            if (patch.restEndsAt === null) delete next.restEndsAt; else next.restEndsAt = patch.restEndsAt;
          }
          await db.sessions.put(next);
          return next;
        });
      } catch (e) { throw toForgeError(e); }
    },

    /** Add an exercise to the draft, capturing its previous performance in the same transaction. */
    async addExerciseToDraft(id: string, expectedRevision: number, exerciseId: string): Promise<Session> {
      try {
        return await db.transaction('rw', db.sessions, db.exercises, async () => {
          const cur = assertOwned(await db.sessions.get(id), userId, expectedRevision);
          if (cur.status !== 'draft') throw new ForgeError('Conflict', 'This workout was already finished.');
          const completed = await completedStrength();
          const { we, prev } = await buildExercise(exerciseId, completed, { date: cur.date, instant: cur.startedAt ?? iso(env) });
          const next: Session = {
            ...cur, workoutExercises: [...(cur.workoutExercises ?? []), we],
            previousSnapshot: { ...(cur.previousSnapshot ?? {}), [we.id]: prev },
            updatedAt: iso(env), revision: cur.revision + 1,
          };
          await db.sessions.put(next);
          return next;
        });
      } catch (e) { throw toForgeError(e); }
    },

    /** Idempotent by session ID: finishing twice yields one completed session. */
    async finish(id: string, expectedRevision: number, meta: { name: string; date: string; durationMinutes: number; notes: string }): Promise<Session> {
      try {
        return await db.transaction('rw', db.sessions, async () => {
          const cur = assertOwned(await db.sessions.get(id), userId);
          if (cur.status === 'completed') return cur;
          if (cur.revision !== expectedRevision) throw new ForgeError('Conflict', 'This workout changed in another window. Reload to see the latest version.');
          const name = cleanName(meta.name);
          assertValid([
            ...validateName(name, 'name'), ...validateDuration(meta.durationMinutes),
            ...validateCompletedDate(meta.date, env.today()), ...validateNotes(meta.notes),
            ...validateFinish(cur.workoutExercises ?? []),
          ]);
          const done = completedOnly(cur.workoutExercises ?? []);
          const t = iso(env);
          const next: Session = {
            ...cur, status: 'completed', name, date: meta.date, durationMinutes: meta.durationMinutes, notes: meta.notes,
            workoutExercises: done, completedAt: t, updatedAt: t, revision: cur.revision + 1,
          };
          delete next.restEndsAt;
          delete next.previousSnapshot;
          await db.sessions.put(next);
          return next;
        });
      } catch (e) { throw toForgeError(e); }
    },

    async discard(id: string): Promise<void> {
      try {
        await db.transaction('rw', db.sessions, async () => {
          const cur = assertOwned(await db.sessions.get(id), userId);
          if (cur.status !== 'draft') throw new ForgeError('Conflict', 'Only an unfinished workout can be discarded.');
          await db.sessions.delete(id);
        });
      } catch (e) { throw toForgeError(e); }
    },
  };
}
