import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ActivityType, Exercise, Goal, Measurement, Preferences, Profile, Routine, Session, DateString } from '../domain/models/types';
import { createServices, type Env, type Services } from '../services';

export interface Owner {
  env: Env;
  services: Services;
  profile: Profile;
  prefs: Preferences;
  unit: Preferences['weightUnit'];
  today: DateString;
  selectedDate: DateString;
  setSelectedDate: (d: DateString) => void;
  sessions: Session[];
  goals: Goal[];
  measurements: Measurement[];
  exercises: Exercise[];
  activities: ActivityType[];
  routines: Routine[];
  draft: Session | undefined;
}

const Ctx = createContext<Owner | null>(null);
export const useOwner = (): Owner => {
  const v = useContext(Ctx);
  if (!v) throw new Error('useOwner outside OwnerProvider');
  return v;
};

/** Live, owner-scoped views of persistent data. Returns null until the first query results arrive. */
export function OwnerProvider({ env, profile, children }: { env: Env; profile: Profile; children: (ready: boolean) => ReactNode }) {
  const userId = profile.id;
  const { db } = env;
  const prof = useLiveQuery(() => db.profiles.get(userId), [userId]);
  const prefs = useLiveQuery(() => db.preferences.get(userId), [userId]);
  const all = useLiveQuery(async () => ({
    sessions: await db.sessions.where('userId').equals(userId).toArray(),
    goals: await db.goals.where('userId').equals(userId).toArray(),
    measurements: await db.measurements.where('userId').equals(userId).toArray(),
    exercises: await db.exercises.where('userId').equals(userId).toArray(),
    activities: await db.activityTypes.where('userId').equals(userId).toArray(),
    routines: await db.routines.where('userId').equals(userId).toArray(),
  }), [userId]);
  const today = env.today();
  const [selectedDate, setSelectedDate] = useState<DateString>(today);
  const services = useMemo(() => createServices(env, userId), [env, userId]);

  const value = useMemo<Owner | null>(() => {
    if (!prof || !prefs || !all) return null;
    return {
      env, services, profile: prof, prefs, unit: prefs.weightUnit, today, selectedDate, setSelectedDate,
      sessions: all.sessions, goals: all.goals, measurements: all.measurements, exercises: all.exercises,
      activities: all.activities, routines: all.routines.sort((a, b) => a.sortOrder - b.sortOrder),
      draft: all.sessions.find((s) => s.status === 'draft'),
    };
  }, [env, services, prof, prefs, all, today, selectedDate]);

  if (!value) return <>{children(false)}</>;
  return <Ctx.Provider value={value}>{children(true)}</Ctx.Provider>;
}
