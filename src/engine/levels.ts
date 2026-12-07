/**
 * Planet levels: real-life progress earned by credited focus time, ☉ from
 * all of it and every other planet from its habit's sessions. Levels never
 * reset (ADR 0002). What a level grants comes with the planets (spec 07). Pure.
 */
import { TUNING } from './tuning';
import type { Planet } from './planets';
import type { GameState } from './state';

/**
 * The hours of credited time planet level `level` needs (`level` ≥ 1) on
 * `planet`: the tuning table (☉'s own, `sunLevels`), then each gap one hour
 * longer than the last.
 */
export function levelThreshold(level: number, planet: Planet): number {
  const table = planet === 'Sun' ? TUNING.sunLevels : TUNING.planetLevels;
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

/** `planet`'s level now, from its credited time: the one lookup the options, the blessings and the pace report share. */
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
