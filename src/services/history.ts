import type { Intensity, Session } from '../domain/models/types';
import { eligibleSessions } from '../domain/analytics/eligibility';
import { completedOnly, validateCompletedDate, validateDuration, validateIntensity, validateName, validateNotes, validateFinish, cleanName } from '../domain/validation';
import { ForgeError, toForgeError } from '../domain/errors';
import { assertOwned, assertValid } from './guard';
import { type Env, iso } from './env';

export function historyService(env: Env, userId: string) {
  const { db } = env;
  return {
    async listCompleted(filter: 'all' | 'strength' | 'recreation' = 'all'): Promise<Session[]> {
      const all = await db.sessions.where('userId').equals(userId).toArray();
      return eligibleSessions(all, userId).filter((s) => filter === 'all' || s.type === filter).reverse();
    },
    async get(id: string): Promise<Session> {
      return assertOwned(await db.sessions.get(id), userId);
    },

    /** Save recreation. The ID is generated once per form, so a retry is idempotent. */
    async createRecreation(input: {
      id: string; date: string; durationMinutes: number; activityTypeId: string; intensity: Intensity | null; notes: string;
    }): Promise<Session> {
      try {
        return await db.transaction('rw', db.sessions, db.activityTypes, async () => {
          const existing = await db.sessions.get(input.id);
          if (existing) {
            if (existing.userId === userId && existing.type === 'recreation') return existing;
            throw new ForgeError('Conflict', 'That entry ID is already in use.');
          }
          const act = await db.activityTypes.get(input.activityTypeId);
          if (!act || act.userId !== userId) throw new ForgeError('Validation', 'Choose an activity type from your library.');
          if (!validateIntensity(input.intensity)) throw new ForgeError('Validation', 'Choose a valid intensity.');
          assertValid([...validateDuration(input.durationMinutes), ...validateCompletedDate(input.date, env.today()), ...validateNotes(input.notes)]);
          const t = iso(env);
          const rec: Session = {
            id: input.id, userId, type: 'recreation', status: 'completed', name: act.name, date: input.date,
            completedAt: t, durationMinutes: input.durationMinutes, notes: input.notes,
            recreation: { activityTypeId: act.id, nameSnapshot: act.name, categorySnapshot: act.category, intensity: input.intensity },
            createdAt: t, updatedAt: t, revision: 1,
          };
          await db.sessions.add(rec);
          return rec;
        });
      } catch (e) { throw toForgeError(e); }
    },

    /** Edit a completed session. Strength edits replace set content and are re-validated. */
    async edit(id: string, expectedRevision: number, patch: Partial<Pick<Session, 'name' | 'date' | 'durationMinutes' | 'notes' | 'workoutExercises'>> & { intensity?: Intensity | null }): Promise<Session> {
      try {
        return await db.transaction('rw', db.sessions, async () => {
          const cur = assertOwned(await db.sessions.get(id), userId, expectedRevision);
          if (cur.status !== 'completed') throw new ForgeError('Conflict', 'Finish the workout from Train to edit it.');
          const next: Session = { ...cur, updatedAt: iso(env), revision: cur.revision + 1 };
          const problems = [];
          if (patch.name !== undefined) { next.name = cleanName(patch.name); problems.push(...validateName(next.name)); }
          if (patch.date !== undefined) { next.date = patch.date; problems.push(...validateCompletedDate(patch.date, env.today())); }
          if (patch.durationMinutes !== undefined) { next.durationMinutes = patch.durationMinutes; problems.push(...validateDuration(patch.durationMinutes)); }
          if (patch.notes !== undefined) { next.notes = patch.notes; problems.push(...validateNotes(patch.notes)); }
          if (patch.workoutExercises !== undefined) {
            if (cur.type !== 'strength') throw new ForgeError('Validation', 'Only workouts have sets.');
            next.workoutExercises = completedOnly(patch.workoutExercises);
            problems.push(...validateFinish(next.workoutExercises));
          }
          if (patch.intensity !== undefined && cur.recreation) next.recreation = { ...cur.recreation, intensity: patch.intensity };
          assertValid(problems);
          await db.sessions.put(next);
          return next;
        });
      } catch (e) { throw toForgeError(e); }
    },

    async remove(id: string): Promise<void> {
      try {
        await db.transaction('rw', db.sessions, async () => {
          assertOwned(await db.sessions.get(id), userId);
          await db.sessions.delete(id);
        });
      } catch (e) { throw toForgeError(e); }
    },
  };
}
