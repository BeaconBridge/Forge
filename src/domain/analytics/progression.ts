import type { Session } from '../models/types';
import { eligibleSessions } from './eligibility';

/** Configurable constants, rulesVersion = 1 (05 §5, BR-16). */
export const RULES = {
  version: 1,
  strengthSessionXp: 80,
  recreationSessionXp: 50,
  levelXp: 250,
  attributeLevelXp: 200,
  attr: { strength: 80, endurance: 70, athleticism: 60, discipline: 35 },
} as const;

export interface Level { level: number; xp: number; intoLevel: number; toNext: number; size: number }

function levelOf(xp: number, size: number): Level {
  const level = 1 + Math.floor(xp / size);
  const intoLevel = xp % size;
  return { level, xp, intoLevel, toNext: size - intoLevel, size };
}

export interface AchievementDef { id: string; title: string; description: string; target: number; measure: (c: Counts) => number }
export interface Counts { strength: number; recreation: number; total: number; distinctDates: number; enduranceRecreation: number }

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'journal-first', title: 'Journal Initiate', description: 'Save your first completed session.', target: 1, measure: (c) => c.total },
  { id: 'iron-initiate', title: 'Iron Initiate', description: 'Complete 10 strength sessions.', target: 10, measure: (c) => c.strength },
  { id: 'explorer', title: 'Explorer', description: 'Log 5 recreation sessions.', target: 5, measure: (c) => c.recreation },
];

export interface Progression {
  rulesVersion: number;
  counts: Counts;
  character: Level;
  attributes: { strength: Level; endurance: Level; athleticism: Level; discipline: Level };
  achievements: { id: string; title: string; description: string; unlocked: boolean; current: number; target: number }[];
  title: string;
}

/** Pure projection of completed saved sessions. No stored counters. */
export function computeProgression(sessions: readonly Session[], userId: string): Progression {
  const done = eligibleSessions(sessions, userId);
  const dates = new Set<string>();
  const counts: Counts = { strength: 0, recreation: 0, total: done.length, distinctDates: 0, enduranceRecreation: 0 };
  for (const s of done) {
    dates.add(s.date);
    if (s.type === 'strength') counts.strength++;
    else {
      counts.recreation++;
      if (s.recreation?.categorySnapshot === 'endurance') counts.enduranceRecreation++;
    }
  }
  counts.distinctDates = dates.size;
  const xp = counts.strength * RULES.strengthSessionXp + counts.recreation * RULES.recreationSessionXp;
  const A = RULES.attributeLevelXp;
  return {
    rulesVersion: RULES.version,
    counts,
    character: levelOf(xp, RULES.levelXp),
    attributes: {
      strength: levelOf(counts.strength * RULES.attr.strength, A),
      endurance: levelOf(counts.enduranceRecreation * RULES.attr.endurance, A),
      athleticism: levelOf(counts.recreation * RULES.attr.athleticism, A),
      discipline: levelOf(counts.distinctDates * RULES.attr.discipline, A),
    },
    achievements: ACHIEVEMENTS.map((a) => {
      const current = a.measure(counts);
      return { id: a.id, title: a.title, description: a.description, unlocked: current >= a.target, current: Math.min(current, a.target), target: a.target };
    }),
    // Cosmetic label only: not a classification of health or ability.
    title: 'Hybrid Athlete',
  };
}
