import type { Measurement, Session } from '../models/types';

/** Deterministic chronological order: date, completedAt, id (05 §1). */
export function compareSessions(a: Session, b: Session): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  const ca = a.completedAt ?? '';
  const cb = b.completedAt ?? '';
  if (ca !== cb) return ca < cb ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/** Only saved, completed sessions of this owner qualify. Drafts and foreign records never do. */
export function eligibleSessions(sessions: readonly Session[], userId: string): Session[] {
  return sessions.filter((s) => s.userId === userId && s.status === 'completed').sort(compareSessions);
}

export function compareMeasurements(a: Measurement, b: Measurement): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  if (a.measuredAt !== b.measuredAt) return a.measuredAt < b.measuredAt ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export function ownerMeasurements(ms: readonly Measurement[], userId: string): Measurement[] {
  return ms.filter((m) => m.userId === userId && m.type === 'bodyWeight').sort(compareMeasurements);
}
