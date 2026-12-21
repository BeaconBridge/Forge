import type { DateString } from '../domain/models/types';
import { localDateOf } from '../domain/dates';
import type { ForgeDB } from '../data/db';

/** Injectable environment so services are deterministic under test. */
export interface Env {
  db: ForgeDB;
  now: () => Date;
  uuid: () => string;
  today: () => DateString;
}

export function makeEnv(db: ForgeDB, over: Partial<Omit<Env, 'db'>> = {}): Env {
  const now = over.now ?? (() => new Date());
  return {
    db,
    now,
    uuid: over.uuid ?? (() => globalThis.crypto.randomUUID()),
    today: over.today ?? (() => localDateOf(now())),
  };
}

export const iso = (e: Env) => e.now().toISOString();
