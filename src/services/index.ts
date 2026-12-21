import type { ForgeDB } from '../data/db';
import { type Env, makeEnv } from './env';
import { libraryService } from './library';
import { routineService } from './routines';
import { workoutService } from './workouts';
import { historyService } from './history';
import { goalService, measurementService } from './goals';

export * from './env';
export * from './profile';
export * from './backup';
export { libraryService, routineService, workoutService, historyService, goalService, measurementService };

/** Owner-bound service bundle. The owner ID comes from the initialized profile, never from UI input. */
export function createServices(env: Env, userId: string) {
  return {
    library: libraryService(env, userId),
    routines: routineService(env, userId),
    workouts: workoutService(env, userId),
    history: historyService(env, userId),
    goals: goalService(env, userId),
    measurements: measurementService(env, userId),
  };
}
export type Services = ReturnType<typeof createServices>;
export { makeEnv };
export type { ForgeDB };
