/**
 * Planet levels: real-life progress earned by credited focus time, ☉ from
 * all of it and every other planet from its habit's sessions. Levels never
 * reset (ADR 0002). A level gives nothing yet (spec 09). Pure.
 */
import { TUNING } from './tuning';
import { activeHabits } from './habit-lookups';
import { PLANETS, type Planet } from './planets';
import type { GameState } from './state';

/**
 * The hours of credited time planet level `level` needs (`level` ≥ 1) on
 * `planet`: the tuning table (☉'s own, `sunLevels`), then each gap one hour
 * longer than the last.
 */
export const levelThreshold = (level: number, planet: Planet): number => onTable(level, planet === 'Sun' ? TUNING.sunLevels : TUNING.planetLevels);

/** The hours level `level` needs on `table`, then each gap one hour longer than the last. */
function onTable(level: number, table: readonly number[]): number {
  if (level <= table.length) return table[level - 1]!;
  let hours = table[table.length - 1]!;
  let gap = hours - table[table.length - 2]!;
  for (let n = table.length; n < level; n++) hours += ++gap;
  return hours;
}

/** The planet level `seconds` of credited time on `planet` reaches (☉ by its own table, so `planet` is always given). */
export function planetLevel(seconds: number, planet: Planet): number {
  let level = 0;
  while (seconds >= levelThreshold(level + 1, planet) * 3600) level++;
  return level;
}

/** `planet`'s level now, from its credited time: the one lookup the readouts and the pace report share. */
export const levelOf = (state: Pick<GameState, 'planetTime'>, planet: Planet): number => planetLevel(state.planetTime[planet] ?? 0, planet);

/** Where a planet stands: its level, its credited hours, the hours its next level needs, and the share of the way there. */
export interface LevelProgress {
  readonly planet: Planet;
  readonly level: number;
  readonly hours: number;
  readonly next: number;
  readonly share: number;
}

export function levelProgress(state: Pick<GameState, 'planetTime'>, planet: Planet): LevelProgress {
  const seconds = state.planetTime[planet] ?? 0;
  const level = planetLevel(seconds, planet);
  const hours = seconds / 3600;
  const from = level === 0 ? 0 : levelThreshold(level, planet);
  const next = levelThreshold(level + 1, planet);
  return { planet, level, hours, next, share: (hours - from) / (next - from) };
}

/** Whether the planet row is disclosed (spec 07, Disclosure): any planet has reached a level. Derived: no flag. */
export const showsPlanets = (state: Pick<GameState, 'planetTime'>): boolean => PLANETS.some((p) => levelOf(state, p) > 0);

/** One planet as the planet row and its Inspector read it. */
export interface PlanetReadout {
  readonly planet: Planet;
  readonly level: number;
  /** Its credited hours. */
  readonly hours: number;
  /** The credited hours its next level still needs. */
  readonly toNext: number;
  /** The id of the active habit attuned to it, or null with none. */
  readonly habit: string | null;
}

/** Each planet in Tree order, as `PlanetReadout` reads it. */
export const planetReadout = (state: Pick<GameState, 'planetTime' | 'habits'>): PlanetReadout[] =>
  PLANETS.map((planet) => {
    const { level, hours, next } = levelProgress(state, planet);
    return { planet, level, hours, toNext: next - hours, habit: activeHabits(state).find((h) => h.planet === planet)?.id ?? null };
  });
