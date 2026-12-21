import type { Routine, RoutineEntry } from '../domain/models/types';
import { cleanName, validateName } from '../domain/validation';
import { ForgeError, toForgeError } from '../domain/errors';
import { assertOwned, assertValid } from './guard';
import { type Env, iso } from './env';

export interface RoutineInput {
  name: string;
  entries: { id?: string; exerciseId: string; plannedSets: RoutineEntry['plannedSets'] }[];
}

export function routineService(env: Env, userId: string) {
  const { db } = env;

  async function validate(input: RoutineInput): Promise<{ name: string; entries: RoutineEntry[] }> {
    const name = cleanName(input.name);
    assertValid(validateName(name));
    if (input.entries.length < 1) throw new ForgeError('Validation', 'Add at least one exercise.');
    const entries: RoutineEntry[] = [];
    for (const e of input.entries) {
      const ex = await db.exercises.get(e.exerciseId);
      if (!ex || ex.userId !== userId) throw new ForgeError('Validation', 'An exercise in this routine is not in your library.');
      if (e.plannedSets.length < 1) throw new ForgeError('Validation', `Add at least one set to ${ex.name}.`);
      for (const s of e.plannedSets) {
        if (!Number.isInteger(s.reps) || s.reps < 1) throw new ForgeError('Validation', `Enter whole-number target reps for ${ex.name}.`);
        if (s.load && (!Number.isFinite(s.load.kg) || s.load.kg < 0)) throw new ForgeError('Validation', `Enter a valid weight for ${ex.name}.`);
        if (ex.loggingType === 'repsOnly' && s.load) throw new ForgeError('Validation', `${ex.name} is reps-only.`);
      }
      entries.push({ id: e.id ?? env.uuid(), exerciseId: e.exerciseId, plannedSets: e.plannedSets });
    }
    return { name, entries };
  }

  return {
    async list(includeArchived = false): Promise<Routine[]> {
      const all = await db.routines.where('userId').equals(userId).toArray();
      return all.filter((r) => includeArchived || r.archivedFlag === 0).sort((a, b) => a.sortOrder - b.sortOrder);
    },
    async get(id: string): Promise<Routine> {
      return assertOwned(await db.routines.get(id), userId);
    },
    async create(input: RoutineInput): Promise<Routine> {
      try {
        return await db.transaction('rw', db.routines, db.exercises, async () => {
          const v = await validate(input);
          const max = (await db.routines.where('userId').equals(userId).toArray()).reduce((m, r) => Math.max(m, r.sortOrder), -1);
          const t = iso(env);
          const rec: Routine = { id: env.uuid(), userId, name: v.name, archivedFlag: 0, sortOrder: max + 1, entries: v.entries, createdAt: t, updatedAt: t, revision: 1 };
          await db.routines.add(rec);
          return rec;
        });
      } catch (e) { throw toForgeError(e); }
    },
    async update(id: string, rev: number, input: RoutineInput): Promise<Routine> {
      try {
        return await db.transaction('rw', db.routines, db.exercises, async () => {
          const cur = assertOwned(await db.routines.get(id), userId, rev);
          const v = await validate(input);
          const next: Routine = { ...cur, name: v.name, entries: v.entries, updatedAt: iso(env), revision: cur.revision + 1 };
          await db.routines.put(next);
          return next;
        });
      } catch (e) { throw toForgeError(e); }
    },
    async duplicate(id: string): Promise<Routine> {
      try {
        return await db.transaction('rw', db.routines, async () => {
          const src = assertOwned(await db.routines.get(id), userId);
          const max = (await db.routines.where('userId').equals(userId).toArray()).reduce((m, r) => Math.max(m, r.sortOrder), -1);
          const t = iso(env);
          const copy: Routine = {
            ...src, id: env.uuid(), name: `${src.name} (copy)`, archivedFlag: 0, sortOrder: max + 1, createdAt: t, updatedAt: t, revision: 1,
            entries: src.entries.map((e) => ({ ...e, id: env.uuid(), plannedSets: e.plannedSets.map((s) => ({ ...s })) })),
          };
          await db.routines.add(copy);
          return copy;
        });
      } catch (e) { throw toForgeError(e); }
    },
    async setArchived(id: string, rev: number, archived: boolean): Promise<Routine> {
      try {
        return await db.transaction('rw', db.routines, async () => {
          const cur = assertOwned(await db.routines.get(id), userId, rev);
          const next: Routine = { ...cur, archivedFlag: archived ? 1 : 0, updatedAt: iso(env), revision: cur.revision + 1 };
          await db.routines.put(next);
          return next;
        });
      } catch (e) { throw toForgeError(e); }
    },
    async move(id: string, direction: -1 | 1): Promise<void> {
      try {
        await db.transaction('rw', db.routines, async () => {
          const list = (await db.routines.where('userId').equals(userId).toArray()).filter((r) => r.archivedFlag === 0).sort((a, b) => a.sortOrder - b.sortOrder);
          const i = list.findIndex((r) => r.id === id);
          const j = i + direction;
          if (i < 0 || j < 0 || j >= list.length) return;
          [list[i], list[j]] = [list[j]!, list[i]!];
          const t = iso(env);
          await db.routines.bulkPut(list.map((r, k) => ({ ...r, sortOrder: k, updatedAt: t, revision: r.revision + (r.sortOrder === k ? 0 : 1) })));
        });
      } catch (e) { throw toForgeError(e); }
    },
  };
}
