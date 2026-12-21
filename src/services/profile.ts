import type { ActivityType, Exercise, Preferences, Profile, WeightUnit } from '../domain/models/types';
import { STARTER_ACTIVITIES, STARTER_EXERCISES, SEED_VERSION } from '../domain/catalog/catalog';
import { cleanName, normalizeName, validateName } from '../domain/validation';
import { ForgeError, toForgeError } from '../domain/errors';
import { assertOwned, assertValid } from './guard';
import { type Env, iso } from './env';

export async function getActiveProfile(env: Env): Promise<Profile | undefined> {
  const m = await env.db.meta.get('activeUserId');
  return m ? env.db.profiles.get(m.value as string) : undefined;
}

/** Onboarding: profile + preferences + seeded libraries + meta, all-or-nothing. */
export async function createProfile(env: Env, displayName: string, unit: WeightUnit): Promise<Profile> {
  const name = cleanName(displayName);
  assertValid(validateName(name, 'displayName'));
  if (name.length > 80) assertValid([{ field: 'displayName', message: 'Use 80 characters or fewer.' }]);
  const { db } = env;
  try {
    return await db.transaction('rw', [db.meta, db.profiles, db.preferences, db.exercises, db.activityTypes], async () => {
      if (await db.meta.get('activeUserId')) throw new ForgeError('Conflict', 'A profile already exists on this device.');
      const t = iso(env);
      const id = env.uuid();
      const profile: Profile = { id, displayName: name, createdAt: t, updatedAt: t, revision: 1 };
      const prefs: Preferences = { userId: id, weightUnit: unit, restSeconds: 90, autoRest: true, revision: 1, updatedAt: t };
      const exercises: Exercise[] = STARTER_EXERCISES.map((x) => ({
        id: env.uuid(), userId: id, name: x.name, normalizedName: normalizeName(x.name), muscleGroup: x.muscleGroup,
        loggingType: x.loggingType, archivedFlag: 0, seedKey: x.seedKey, createdAt: t, updatedAt: t, revision: 1,
      }));
      const activities: ActivityType[] = STARTER_ACTIVITIES.map((x) => ({
        id: env.uuid(), userId: id, name: x.name, normalizedName: normalizeName(x.name), category: x.category,
        archivedFlag: 0, seedKey: x.seedKey, createdAt: t, updatedAt: t, revision: 1,
      }));
      await db.profiles.add(profile);
      await db.preferences.add(prefs);
      await db.exercises.bulkAdd(exercises);
      await db.activityTypes.bulkAdd(activities);
      await db.meta.bulkPut([
        { key: 'activeUserId', value: id },
        { key: 'seedVersion', value: SEED_VERSION },
      ]);
      return profile;
    });
  } catch (e) { throw toForgeError(e); }
}

export async function updateProfileName(env: Env, userId: string, expectedRevision: number, displayName: string): Promise<Profile> {
  const name = cleanName(displayName);
  assertValid(validateName(name, 'displayName'));
  if (name.length > 80) assertValid([{ field: 'displayName', message: 'Use 80 characters or fewer.' }]);
  const { db } = env;
  try {
    return await db.transaction('rw', db.profiles, async () => {
      const p = await db.profiles.get(userId);
      if (!p) throw new ForgeError('NotFound', 'Profile not found.');
      if (p.revision !== expectedRevision) throw new ForgeError('Conflict', 'Profile changed elsewhere. Reload and retry.');
      const next = { ...p, displayName: name, updatedAt: iso(env), revision: p.revision + 1 };
      await db.profiles.put(next);
      return next;
    });
  } catch (e) { throw toForgeError(e); }
}

export async function updatePreferences(
  env: Env, userId: string, expectedRevision: number, patch: Partial<Pick<Preferences, 'weightUnit' | 'restSeconds' | 'autoRest'>>,
): Promise<Preferences> {
  if (patch.restSeconds !== undefined && (!Number.isInteger(patch.restSeconds) || patch.restSeconds < 0 || patch.restSeconds > 600)) {
    throw new ForgeError('Validation', 'Rest time must be 0–600 seconds.');
  }
  if (patch.weightUnit !== undefined && patch.weightUnit !== 'lb' && patch.weightUnit !== 'kg') {
    throw new ForgeError('Validation', 'Choose lb or kg.');
  }
  const { db } = env;
  try {
    return await db.transaction('rw', db.preferences, async () => {
      const p = await db.preferences.get(userId);
      if (!p) throw new ForgeError('NotFound', 'Preferences not found.');
      if (p.revision !== expectedRevision) throw new ForgeError('Conflict', 'Settings changed elsewhere. Reload and retry.');
      const next = { ...p, ...patch, revision: p.revision + 1, updatedAt: iso(env) };
      await db.preferences.put(next);
      return next;
    });
  } catch (e) { throw toForgeError(e); }
}

export { assertOwned };
