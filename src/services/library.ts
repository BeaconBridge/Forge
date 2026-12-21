import type { ActivityCategory, ActivityType, Exercise, LoggingType, MuscleGroup } from '../domain/models/types';
import { cleanName, normalizeName, validateName } from '../domain/validation';
import { ForgeError, toForgeError } from '../domain/errors';
import { assertOwned, assertValid } from './guard';
import { type Env, iso } from './env';

const MUSCLES: MuscleGroup[] = ['chest', 'back', 'shoulders', 'legs', 'arms', 'core', 'other'];

export function libraryService(env: Env, userId: string) {
  const { db } = env;
  const dup = (kind: string, existing: { name: string; archivedFlag: 0 | 1; id: string }) =>
    new ForgeError('DuplicateName', existing.archivedFlag
      ? `"${existing.name}" already exists but is archived. Unarchive it instead.`
      : `"${existing.name}" already exists in your ${kind} library.`, { existingId: existing.id });

  return {
    async listExercises(opts: { query?: string; includeArchived?: boolean } = {}): Promise<Exercise[]> {
      const q = normalizeName(opts.query ?? '');
      const all = await db.exercises.where('userId').equals(userId).toArray();
      return all
        .filter((e) => (opts.includeArchived || e.archivedFlag === 0) && (!q || e.normalizedName.includes(q)))
        .sort((a, b) => a.name.localeCompare(b.name));
    },
    async listActivityTypes(opts: { query?: string; includeArchived?: boolean } = {}): Promise<ActivityType[]> {
      const q = normalizeName(opts.query ?? '');
      const all = await db.activityTypes.where('userId').equals(userId).toArray();
      return all
        .filter((e) => (opts.includeArchived || e.archivedFlag === 0) && (!q || e.normalizedName.includes(q)))
        .sort((a, b) => a.name.localeCompare(b.name));
    },

    async createExercise(input: { name: string; muscleGroup: MuscleGroup; loggingType: LoggingType }): Promise<Exercise> {
      const name = cleanName(input.name);
      assertValid(validateName(name));
      if (!MUSCLES.includes(input.muscleGroup)) throw new ForgeError('Validation', 'Choose a muscle group.');
      if (input.loggingType !== 'weighted' && input.loggingType !== 'repsOnly') throw new ForgeError('Validation', 'Choose how this exercise is logged.');
      try {
        return await db.transaction('rw', db.exercises, async () => {
          const normalizedName = normalizeName(name);
          const existing = await db.exercises.where('[userId+normalizedName]').equals([userId, normalizedName]).first();
          if (existing) throw dup('exercise', existing);
          const t = iso(env);
          const rec: Exercise = { id: env.uuid(), userId, name, normalizedName, muscleGroup: input.muscleGroup, loggingType: input.loggingType, archivedFlag: 0, createdAt: t, updatedAt: t, revision: 1 };
          await db.exercises.add(rec);
          return rec;
        });
      } catch (e) { throw toForgeError(e); }
    },

    async updateExercise(id: string, rev: number, patch: { name?: string; muscleGroup?: MuscleGroup }): Promise<Exercise> {
      try {
        return await db.transaction('rw', db.exercises, async () => {
          const cur = assertOwned(await db.exercises.get(id), userId, rev);
          const next: Exercise = { ...cur, updatedAt: iso(env), revision: cur.revision + 1 };
          if (patch.name !== undefined) {
            const name = cleanName(patch.name);
            assertValid(validateName(name));
            const nn = normalizeName(name);
            const clash = await db.exercises.where('[userId+normalizedName]').equals([userId, nn]).first();
            if (clash && clash.id !== id) throw dup('exercise', clash);
            next.name = name; next.normalizedName = nn;
          }
          if (patch.muscleGroup !== undefined) {
            if (!MUSCLES.includes(patch.muscleGroup)) throw new ForgeError('Validation', 'Choose a muscle group.');
            next.muscleGroup = patch.muscleGroup;
          }
          await db.exercises.put(next); // logging type is intentionally immutable
          return next;
        });
      } catch (e) { throw toForgeError(e); }
    },

    async setExerciseArchived(id: string, rev: number, archived: boolean): Promise<Exercise> {
      try {
        return await db.transaction('rw', db.exercises, async () => {
          const cur = assertOwned(await db.exercises.get(id), userId, rev);
          const next: Exercise = { ...cur, archivedFlag: archived ? 1 : 0, updatedAt: iso(env), revision: cur.revision + 1 };
          await db.exercises.put(next);
          return next;
        });
      } catch (e) { throw toForgeError(e); }
    },

    async createActivityType(input: { name: string; category: ActivityCategory }): Promise<ActivityType> {
      const name = cleanName(input.name);
      assertValid(validateName(name));
      if (input.category !== 'endurance' && input.category !== 'other') throw new ForgeError('Validation', 'Choose a category.');
      try {
        return await db.transaction('rw', db.activityTypes, async () => {
          const normalizedName = normalizeName(name);
          const existing = await db.activityTypes.where('[userId+normalizedName]').equals([userId, normalizedName]).first();
          if (existing) throw dup('activity', existing);
          const t = iso(env);
          const rec: ActivityType = { id: env.uuid(), userId, name, normalizedName, category: input.category, archivedFlag: 0, createdAt: t, updatedAt: t, revision: 1 };
          await db.activityTypes.add(rec);
          return rec;
        });
      } catch (e) { throw toForgeError(e); }
    },

    async updateActivityType(id: string, rev: number, patch: { name?: string; category?: ActivityCategory }): Promise<ActivityType> {
      try {
        return await db.transaction('rw', db.activityTypes, async () => {
          const cur = assertOwned(await db.activityTypes.get(id), userId, rev);
          const next: ActivityType = { ...cur, updatedAt: iso(env), revision: cur.revision + 1 };
          if (patch.name !== undefined) {
            const name = cleanName(patch.name);
            assertValid(validateName(name));
            const nn = normalizeName(name);
            const clash = await db.activityTypes.where('[userId+normalizedName]').equals([userId, nn]).first();
            if (clash && clash.id !== id) throw dup('activity', clash);
            next.name = name; next.normalizedName = nn;
          }
          if (patch.category !== undefined) next.category = patch.category; // history keeps its categorySnapshot
          await db.activityTypes.put(next);
          return next;
        });
      } catch (e) { throw toForgeError(e); }
    },

    async setActivityArchived(id: string, rev: number, archived: boolean): Promise<ActivityType> {
      try {
        return await db.transaction('rw', db.activityTypes, async () => {
          const cur = assertOwned(await db.activityTypes.get(id), userId, rev);
          const next: ActivityType = { ...cur, archivedFlag: archived ? 1 : 0, updatedAt: iso(env), revision: cur.revision + 1 };
          await db.activityTypes.put(next);
          return next;
        });
      } catch (e) { throw toForgeError(e); }
    },
  };
}
