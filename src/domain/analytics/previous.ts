import type { Load, Session } from '../models/types';
import { eligibleSessions } from './eligibility';

export interface PreviousSet { load: Load | null; reps: number | null }

/**
 * Previous comparable performance (BR-09): latest saved strength session with the same
 * exercise ID strictly before the new session's date/time. Earlier same-day sessions count;
 * later dates (for backdated drafts) are excluded.
 */
export function previousPerformance(
  sessions: readonly Session[], userId: string, exerciseId: string,
  before: { date: string; instant: string }, excludeSessionId?: string,
): PreviousSet[] {
  let best: Session | null = null;
  for (const s of eligibleSessions(sessions, userId)) {
    if (s.type !== 'strength' || s.id === excludeSessionId) continue;
    const earlier = s.date < before.date || (s.date === before.date && (s.completedAt ?? '') < before.instant);
    if (!earlier) continue;
    const has = (s.workoutExercises ?? []).some((we) => we.exerciseId === exerciseId && we.sets.some((x) => x.completed));
    if (has) best = s; // eligibleSessions is chronological, so the last match is the latest
  }
  if (!best) return [];
  return (best.workoutExercises ?? [])
    .filter((we) => we.exerciseId === exerciseId)
    .flatMap((we) => we.sets.filter((x) => x.completed))
    .map((x) => ({ load: x.load, reps: x.reps }));
}
