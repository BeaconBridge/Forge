import { z } from 'zod';
import { OWNED_TABLES } from '../data/db';
import { isValidDate } from '../domain/dates';
import { ForgeError, toForgeError } from '../domain/errors';
import type { Env } from './env';
import { iso } from './env';

export const APP_VERSION = '1.1.0';
/** Backup payload version (independent of the unchanged IndexedDB stores/indexes). */
export const BACKUP_SCHEMA_VERSION = 2;
export const MAX_BACKUP_BYTES = 25 * 1024 * 1024;

const id = z.string().min(1).max(100);
const instant = z.string().refine((s) => !Number.isNaN(Date.parse(s)) && /^\d{4}-\d{2}-\d{2}T/.test(s), 'bad instant');
const date = z.string().refine(isValidDate, 'bad date');
const name = z.string().min(1).max(100);
const notes = z.string().max(4000);
const unit = z.enum(['lb', 'kg']);
const rev = z.number().int().min(1);
const archived = z.union([z.literal(0), z.literal(1)]);
const load = z.object({ kg: z.number().finite().min(0), enteredValue: z.number().finite().min(0), enteredUnit: unit });
const owned = { id, userId: id, createdAt: instant, updatedAt: instant, revision: rev };
const muscle = z.enum(['chest', 'back', 'shoulders', 'legs', 'arms', 'core', 'other']);
const logging = z.enum(['weighted', 'repsOnly']);
const category = z.enum(['endurance', 'other']);

const set = z.object({ id, load: load.nullable(), reps: z.number().int().min(1).nullable(), completed: z.boolean(), completedAt: instant.optional() });
const workoutExercise = z.object({
  id, exerciseId: id, nameSnapshot: name, muscleGroupSnapshot: muscle, loggingTypeSnapshot: logging, sets: z.array(set).max(1000),
});

const session = z.object({
  ...owned,
  type: z.enum(['strength', 'recreation']),
  status: z.enum(['draft', 'completed']),
  name: z.string().min(1).max(100), date,
  startedAt: instant.optional(), completedAt: instant.optional(),
  durationMinutes: z.number().int().min(1).max(1440).nullable(),
  routineId: id.optional(), notes, restEndsAt: instant.optional(),
  previousSnapshot: z.record(z.string(), z.array(z.object({ load: load.nullable(), reps: z.number().int().nullable() }))).optional(),
  workoutExercises: z.array(workoutExercise).max(500).optional(),
  recreation: z.object({
    activityTypeId: id, nameSnapshot: name, categorySnapshot: category, intensity: z.enum(['light', 'moderate', 'vigorous']).nullable(),
  }).optional(),
});

const goalCommon = { ...owned, startsOn: date, endsOn: date };
const goal = z.discriminatedUnion('type', [
  z.object({ ...goalCommon, type: z.literal('strength'), exerciseId: id, targetLoad: load }),
  z.object({ ...goalCommon, type: z.literal('reps'), exerciseId: id, targetReps: z.number().int().min(1) }),
  z.object({ ...goalCommon, type: z.literal('activity'), activityTypeId: id.nullable(), targetValue: z.number().int().min(1), metric: z.enum(['sessions', 'minutes', 'weeklySessions']) }),
  z.object({ ...goalCommon, type: z.literal('bodyWeight'), targetLoad: load }),
]);

export const backupSchema = z.object({
  format: z.literal('forge-backup'),
  schemaVersion: z.number().int(),
  appVersion: z.string().max(40),
  exportedAt: instant,
  ownerId: id,
  data: z.object({
    profile: z.object({ id, displayName: z.string().min(1).max(80), createdAt: instant, updatedAt: instant, revision: rev }),
    preferences: z.object({ userId: id, weightUnit: unit, restSeconds: z.number().int().min(0).max(600), autoRest: z.boolean(), revision: rev, updatedAt: instant }),
    exercises: z.array(z.object({ ...owned, name, normalizedName: z.string().min(1), muscleGroup: muscle, loggingType: logging, archivedFlag: archived, seedKey: z.string().optional() })),
    activityTypes: z.array(z.object({ ...owned, name, normalizedName: z.string().min(1), category, archivedFlag: archived, seedKey: z.string().optional() })),
    routines: z.array(z.object({
      ...owned, name, archivedFlag: archived, sortOrder: z.number().int(),
      entries: z.array(z.object({ id, exerciseId: id, plannedSets: z.array(z.object({ reps: z.number().int().min(1), load: load.optional() })).min(1) })).min(1),
    })),
    sessions: z.array(session),
    goals: z.array(goal),
    measurements: z.array(z.object({ ...owned, type: z.literal('bodyWeight'), date, measuredAt: instant, load, notes })),
  }),
});

export type BackupEnvelope = z.infer<typeof backupSchema>;

export interface RestorePreview {
  ownerId: string;
  displayName: string;
  exportedAt: string;
  appVersion: string;
  counts: { exercises: number; activityTypes: number; routines: number; sessions: number; goals: number; measurements: number };
  hasDraft: boolean;
  isForeignOwner: boolean;
  hasExistingProfile: boolean;
}

const bad = (m: string, d?: unknown) => new ForgeError('ImportInvalid', m, d);

/** Parse + validate untrusted text. Throws before any database mutation. */
export function parseBackup(text: string): BackupEnvelope {
  if (text.length > MAX_BACKUP_BYTES) throw bad('That file is too large to be a Forge backup.');
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { throw bad('That file is not valid JSON.'); }
  if (typeof raw !== 'object' || raw === null || (raw as { format?: unknown }).format !== 'forge-backup') {
    throw bad('That file is not a Forge backup.');
  }
  const sv = (raw as { schemaVersion?: unknown }).schemaVersion;
  if (typeof sv !== 'number' || !Number.isInteger(sv)) throw bad('That backup has no valid version.');
  if (sv > BACKUP_SCHEMA_VERSION) throw new ForgeError('UnsupportedSchema', 'That backup was made by a newer version of Forge. Update the app and try again.');
  if (sv < 1) throw bad('That backup version is not supported.');
  // v1 goal records are unchanged and validate directly against the v2 superset.
  const parsed = backupSchema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw bad(`That backup has invalid data (${first?.path.join('.') ?? 'unknown'}).`, parsed.error.issues.slice(0, 5));
  }
  checkIntegrity(parsed.data);
  return parsed.data;
}

function checkIntegrity(b: BackupEnvelope): void {
  const { data } = b;
  if (data.profile.id !== b.ownerId || data.preferences.userId !== b.ownerId) throw bad('Backup owner does not match its profile.');
  const owner = b.ownerId;
  const seen = new Set<string>();
  const uniq = (kind: string, ids: string[]) => {
    for (const x of ids) {
      if (seen.has(x)) throw bad(`Duplicate ID in backup (${kind}).`);
      seen.add(x);
    }
  };
  const all = [...data.exercises, ...data.activityTypes, ...data.routines, ...data.sessions, ...data.goals, ...data.measurements];
  if (all.some((r) => r.userId !== owner)) throw bad('Backup contains records from another profile.');
  uniq('records', all.map((r) => r.id));
  const names = (kind: string, xs: { normalizedName: string }[]) => {
    const n = new Set<string>();
    for (const x of xs) { if (n.has(x.normalizedName)) throw bad(`Duplicate ${kind} name in backup.`); n.add(x.normalizedName); }
  };
  names('exercise', data.exercises);
  names('activity', data.activityTypes);
  const ex = new Set(data.exercises.map((e) => e.id));
  const act = new Set(data.activityTypes.map((a) => a.id));
  const routines = new Set(data.routines.map((r) => r.id));
  for (const r of data.routines) for (const e of r.entries) if (!ex.has(e.exerciseId)) throw bad('A routine refers to a missing exercise.');
  let drafts = 0;
  for (const s of data.sessions) {
    if (s.routineId && !routines.has(s.routineId)) { /* provenance only; routine may have been removed */ }
    if (s.type === 'strength') {
      if (!s.workoutExercises || s.recreation) throw bad('A workout is malformed.');
      for (const we of s.workoutExercises) {
        if (!ex.has(we.exerciseId)) throw bad('A workout refers to a missing exercise.');
        for (const st of we.sets) {
          if (s.status === 'completed' && !st.completed) throw bad('A completed workout contains an unchecked set.');
          if (st.completed && st.reps === null) throw bad('A completed set has no reps.');
          if (we.loggingTypeSnapshot === 'repsOnly' && st.load !== null) throw bad('A reps-only set has a load.');
          if (we.loggingTypeSnapshot === 'weighted' && st.completed && st.load === null) throw bad('A weighted set has no load.');
        }
      }
    } else {
      if (!s.recreation || s.workoutExercises || s.status !== 'completed') throw bad('A recreation entry is malformed.');
      if (!act.has(s.recreation.activityTypeId)) throw bad('A recreation entry refers to a missing activity.');
    }
    if (s.status === 'completed' && (s.durationMinutes === null || !s.completedAt)) throw bad('A completed session is missing its duration or completion time.');
    if (s.status === 'draft') drafts++;
  }
  if (drafts > 1) throw bad('Backup contains more than one workout in progress.');
  for (const g of data.goals) {
    if (g.endsOn < g.startsOn) throw bad('A goal ends before it starts.');
    if (g.type === 'strength' || g.type === 'reps') {
      const exercise = data.exercises.find((e) => e.id === g.exerciseId);
      if (!exercise) throw bad('A goal refers to a missing exercise.');
      if (g.type === 'reps' && exercise.loggingType !== 'repsOnly') throw bad('A repetition goal refers to a weighted exercise.');
      if (g.type === 'strength' && exercise.loggingType !== 'weighted') throw bad('A weight goal refers to a reps-only exercise.');
    }
    if (g.type === 'activity' && g.activityTypeId && !act.has(g.activityTypeId)) throw bad('A goal refers to a missing activity.');
  }
}

export function backupService(env: Env) {
  const { db } = env;

  async function exportOwner(userId: string): Promise<BackupEnvelope> {
    return db.transaction('r', [db.profiles, db.preferences, ...OWNED_TABLES.map((t) => db[t])], async () => {
      const profile = await db.profiles.get(userId);
      const preferences = await db.preferences.get(userId);
      if (!profile || !preferences) throw new ForgeError('NotFound', 'Profile not found.');
      const q = <T>(t: { where(k: string): { equals(v: string): { toArray(): Promise<T[]> } } }) => t.where('userId').equals(userId).toArray();
      return {
        format: 'forge-backup' as const,
        schemaVersion: BACKUP_SCHEMA_VERSION,
        appVersion: APP_VERSION,
        exportedAt: iso(env),
        ownerId: userId,
        data: {
          profile, preferences,
          exercises: await q(db.exercises), activityTypes: await q(db.activityTypes), routines: await q(db.routines),
          sessions: await q(db.sessions), goals: await q(db.goals), measurements: await q(db.measurements),
        },
      } as BackupEnvelope;
    });
  }

  return {
    exportOwner,
    exportText: async (userId: string) => JSON.stringify(await exportOwner(userId), null, 2),
    filename: () => `forge-backup-${env.today()}.json`,
    parse: parseBackup,

    async preview(b: BackupEnvelope): Promise<RestorePreview> {
      const active = await db.meta.get('activeUserId');
      return {
        ownerId: b.ownerId, displayName: b.data.profile.displayName, exportedAt: b.exportedAt, appVersion: b.appVersion,
        counts: {
          exercises: b.data.exercises.length, activityTypes: b.data.activityTypes.length, routines: b.data.routines.length,
          sessions: b.data.sessions.filter((s) => s.status === 'completed').length, goals: b.data.goals.length, measurements: b.data.measurements.length,
        },
        hasDraft: b.data.sessions.some((s) => s.status === 'draft'),
        isForeignOwner: !!active && active.value !== b.ownerId,
        hasExistingProfile: !!active,
      };
    },

    /**
     * Replace this device's profile with the backup in ONE transaction; any failure rolls back.
     * The caller must have shown the preview and obtained explicit replace confirmation.
     */
    async restore(b: BackupEnvelope): Promise<void> {
      try {
        await db.transaction('rw', [db.meta, db.profiles, db.preferences, ...OWNED_TABLES.map((t) => db[t])], async () => {
          const active = await db.meta.get('activeUserId');
          const old = active?.value as string | undefined;
          for (const owner of new Set([old, b.ownerId])) {
            if (!owner) continue;
            for (const t of OWNED_TABLES) await db[t].where('userId').equals(owner).delete();
            await db.profiles.delete(owner);
            await db.preferences.delete(owner);
          }
          const d = b.data;
          await db.profiles.put(d.profile);
          await db.preferences.put(d.preferences);
          await db.exercises.bulkAdd(d.exercises as never);
          await db.activityTypes.bulkAdd(d.activityTypes as never);
          await db.routines.bulkAdd(d.routines as never);
          await db.sessions.bulkAdd(d.sessions as never);
          await db.goals.bulkAdd(d.goals as never);
          await db.measurements.bulkAdd(d.measurements as never);
          await db.meta.put({ key: 'activeUserId', value: b.ownerId });
        });
      } catch (e) { throw toForgeError(e); }
    },

    /** Delete only this owner's Forge data (not other browser storage). */
    async clearOwner(userId: string): Promise<void> {
      try {
        await db.transaction('rw', [db.meta, db.profiles, db.preferences, ...OWNED_TABLES.map((t) => db[t])], async () => {
          for (const t of OWNED_TABLES) await db[t].where('userId').equals(userId).delete();
          await db.profiles.delete(userId);
          await db.preferences.delete(userId);
          await db.meta.delete('activeUserId');
        });
      } catch (e) { throw toForgeError(e); }
    },
  };
}
