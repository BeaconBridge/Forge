export type WeightUnit = 'lb' | 'kg';
export type MuscleGroup = 'chest' | 'back' | 'shoulders' | 'legs' | 'arms' | 'core' | 'other';
export type LoggingType = 'weighted' | 'repsOnly';
export type ActivityCategory = 'endurance' | 'other';
export type Intensity = 'light' | 'moderate' | 'vigorous';
export type SessionType = 'strength' | 'recreation';
export type SessionStatus = 'draft' | 'completed';

/** ISO calendar date, local, `YYYY-MM-DD`. */
export type DateString = string;
/** ISO-8601 UTC instant. */
export type Instant = string;

export interface Load {
  /** Canonical kilograms, full precision. */
  kg: number;
  enteredValue: number;
  enteredUnit: WeightUnit;
}

interface Owned {
  id: string;
  userId: string;
  createdAt: Instant;
  updatedAt: Instant;
  revision: number;
}

export interface Profile {
  id: string;
  displayName: string;
  createdAt: Instant;
  updatedAt: Instant;
  revision: number;
}

export interface Preferences {
  userId: string;
  weightUnit: WeightUnit;
  restSeconds: number;
  autoRest: boolean;
  revision: number;
  updatedAt: Instant;
}

export interface Exercise extends Owned {
  name: string;
  normalizedName: string;
  muscleGroup: MuscleGroup;
  loggingType: LoggingType;
  archivedFlag: 0 | 1;
  seedKey?: string;
}

export interface ActivityType extends Owned {
  name: string;
  normalizedName: string;
  category: ActivityCategory;
  archivedFlag: 0 | 1;
  seedKey?: string;
}

export interface PlannedSet {
  reps: number;
  load?: Load;
}

export interface RoutineEntry {
  id: string;
  exerciseId: string;
  plannedSets: PlannedSet[];
}

export interface Routine extends Owned {
  name: string;
  archivedFlag: 0 | 1;
  sortOrder: number;
  entries: RoutineEntry[];
}

export interface WorkoutSet {
  id: string;
  load: Load | null;
  reps: number | null;
  completed: boolean;
  completedAt?: Instant;
}

export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  nameSnapshot: string;
  muscleGroupSnapshot: MuscleGroup;
  loggingTypeSnapshot: LoggingType;
  sets: WorkoutSet[];
}

export interface RecreationDetail {
  activityTypeId: string;
  nameSnapshot: string;
  categorySnapshot: ActivityCategory;
  intensity: Intensity | null;
}

export interface Session extends Owned {
  type: SessionType;
  status: SessionStatus;
  name: string;
  date: DateString;
  startedAt?: Instant;
  completedAt?: Instant;
  durationMinutes: number | null;
  routineId?: string;
  notes: string;
  restEndsAt?: Instant;
  /** Reference-only snapshot of the "previous performance" lookup, frozen at draft creation. */
  previousSnapshot?: Record<string, { load: Load | null; reps: number | null }[]>;
  workoutExercises?: WorkoutExercise[];
  recreation?: RecreationDetail;
}

export type Goal = Owned & GoalBody & { startsOn: DateString; endsOn: DateString };
export type GoalBody =
  | { type: 'strength'; exerciseId: string; targetLoad: Load }
  | { type: 'reps'; exerciseId: string; targetReps: number }
  | { type: 'activity'; activityTypeId: string | null; targetValue: number; metric: 'sessions' | 'minutes' | 'weeklySessions' }
  | { type: 'bodyWeight'; targetLoad: Load };

export interface Measurement extends Owned {
  type: 'bodyWeight';
  date: DateString;
  measuredAt: Instant;
  load: Load;
  notes: string;
}
