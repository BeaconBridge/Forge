import Dexie, { type Table } from 'dexie';
import type { ActivityType, Exercise, Goal, Measurement, Preferences, Profile, Routine, Session } from '../domain/models/types';

export interface MetaRecord { key: string; value: unknown }

/** Stable, product-specific database name (04 §5). Do not change. */
export const DB_NAME = 'forge-training-journal';
export const SCHEMA_VERSION = 1;

export class ForgeDB extends Dexie {
  meta!: Table<MetaRecord, string>;
  profiles!: Table<Profile, string>;
  preferences!: Table<Preferences, string>;
  exercises!: Table<Exercise, string>;
  activityTypes!: Table<ActivityType, string>;
  routines!: Table<Routine, string>;
  sessions!: Table<Session, string>;
  goals!: Table<Goal, string>;
  measurements!: Table<Measurement, string>;

  constructor(name: string = DB_NAME) {
    super(name);
    // Sequential, non-destructive upgrades only. Never delete the database to fix a mismatch.
    this.version(1).stores({
      meta: 'key',
      profiles: 'id',
      preferences: 'userId',
      exercises: 'id, userId, &[userId+normalizedName], [userId+archivedFlag]',
      activityTypes: 'id, userId, &[userId+normalizedName], [userId+archivedFlag]',
      routines: 'id, userId, [userId+archivedFlag]',
      sessions: 'id, userId, [userId+date], [userId+status], [userId+type+date]',
      goals: 'id, userId, [userId+type]',
      measurements: 'id, userId, [userId+date], [userId+type+date]',
    });
  }
}

export const OWNED_TABLES = ['exercises', 'activityTypes', 'routines', 'sessions', 'goals', 'measurements'] as const;
