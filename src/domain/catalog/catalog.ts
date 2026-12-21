import type { ActivityCategory, LoggingType, MuscleGroup } from '../models/types';

/** Synthetic starter definitions copied into each new profile (03 §1). */
export const STARTER_EXERCISES: { seedKey: string; name: string; muscleGroup: MuscleGroup; loggingType: LoggingType }[] = [
  ['barbell-bench-press', 'Barbell Bench Press', 'chest', 'weighted'],
  ['incline-dumbbell-press', 'Incline Dumbbell Press', 'chest', 'weighted'],
  ['dumbbell-fly', 'Dumbbell Fly', 'chest', 'weighted'],
  ['push-up', 'Push-up', 'chest', 'repsOnly'],
  ['dip', 'Dip', 'chest', 'repsOnly'],
  ['pull-up', 'Pull-up', 'back', 'repsOnly'],
  ['chin-up', 'Chin-up', 'back', 'repsOnly'],
  ['lat-pulldown', 'Lat Pulldown', 'back', 'weighted'],
  ['barbell-row', 'Barbell Row', 'back', 'weighted'],
  ['seated-cable-row', 'Seated Cable Row', 'back', 'weighted'],
  ['deadlift', 'Deadlift', 'back', 'weighted'],
  ['overhead-press', 'Overhead Press', 'shoulders', 'weighted'],
  ['dumbbell-shoulder-press', 'Dumbbell Shoulder Press', 'shoulders', 'weighted'],
  ['lateral-raise', 'Lateral Raise', 'shoulders', 'weighted'],
  ['face-pull', 'Face Pull', 'shoulders', 'weighted'],
  ['back-squat', 'Back Squat', 'legs', 'weighted'],
  ['front-squat', 'Front Squat', 'legs', 'weighted'],
  ['leg-press', 'Leg Press', 'legs', 'weighted'],
  ['romanian-deadlift', 'Romanian Deadlift', 'legs', 'weighted'],
  ['walking-lunge', 'Walking Lunge', 'legs', 'weighted'],
  ['leg-curl', 'Leg Curl', 'legs', 'weighted'],
  ['leg-extension', 'Leg Extension', 'legs', 'weighted'],
  ['calf-raise', 'Calf Raise', 'legs', 'weighted'],
  ['barbell-curl', 'Barbell Curl', 'arms', 'weighted'],
  ['hammer-curl', 'Hammer Curl', 'arms', 'weighted'],
  ['triceps-pushdown', 'Triceps Pushdown', 'arms', 'weighted'],
  ['skull-crusher', 'Skull Crusher', 'arms', 'weighted'],
  ['plank', 'Plank (reps)', 'core', 'repsOnly'],
  ['hanging-leg-raise', 'Hanging Leg Raise', 'core', 'repsOnly'],
  ['cable-crunch', 'Cable Crunch', 'core', 'weighted'],
  ['sit-up', 'Sit-up', 'core', 'repsOnly'],
].map(([seedKey, name, muscleGroup, loggingType]) => ({ seedKey, name, muscleGroup, loggingType }) as never);

export const STARTER_ACTIVITIES: { seedKey: string; name: string; category: ActivityCategory }[] = [
  ['walking', 'Walking', 'endurance'], ['running', 'Running', 'endurance'], ['cycling', 'Cycling', 'endurance'],
  ['swimming', 'Swimming', 'endurance'], ['hiking', 'Hiking', 'endurance'],
  ['golf', 'Golf', 'other'], ['snowboarding', 'Snowboarding', 'other'], ['skiing', 'Skiing', 'other'],
  ['basketball', 'Basketball', 'other'], ['soccer', 'Soccer', 'other'], ['tennis', 'Tennis', 'other'],
  ['yoga', 'Yoga', 'other'],
].map(([seedKey, name, category]) => ({ seedKey, name, category }) as never);

export const SEED_VERSION = 1;
