/**
 * Planet levels: real-life progress earned by credited flow time on habits
 * attuned to a planet (spec 03). Pure. Levels never reset (ADR-0002).
 */
import { TUNING } from './catalogue';
import { OPENING_ALLOWANCE, type Planet } from './hive';
import type { GameState } from './engine';

/**
 * A planet's glyph allowance at `seconds` of credited time: its opening base
 * plus one per level. In Nigredo the milestone levels 3, 7 and 12 grant +1
 * allowance like any other, since each planet has only one variety yet (their
 * Grimoire entries come later).
 */
export const planetAllowance = (planet: Planet, seconds: number): number =>
  (OPENING_ALLOWANCE[planet] ?? 0) + planetLevel(seconds);

/**
 * The hours of credited time planet level `level` needs (`level` ≥ 1): the
 * tuning table, then each gap one hour longer than the last.
 */
export function levelThreshold(level: number): number {
  const table = TUNING.planetLevels;
  if (level <= table.length) return table[level - 1]!;
  let hours = table[table.length - 1]!;
  let gap = hours - table[table.length - 2]!;
  for (let n = table.length; n < level; n++) hours += ++gap;
  return hours;
}

/** The planet level `seconds` of credited time on a planet reaches. */
export function planetLevel(seconds: number): number {
  let level = 0;
  while (seconds >= levelThreshold(level + 1) * 3600) level++;
  return level;
}

/** Where a planet stands: what the flow screen's level bar shows. */
export interface LevelProgress {
  readonly planet: Planet;
  readonly level: number;
  /** Credited hours on the planet. */
  readonly hours: number;
  /** The hours the next level needs. */
  readonly next: number;
  /** The share of the way from this level's threshold to the next, 0 to 1. */
  readonly share: number;
}

export function levelProgress(state: GameState, planet: Planet): LevelProgress {
  const seconds = state.planetTime[planet] ?? 0;
  const level = planetLevel(seconds);
  const hours = seconds / 3600;
  const from = level === 0 ? 0 : levelThreshold(level);
  const next = levelThreshold(level + 1);
  return { planet, level, hours, next, share: (hours - from) / (next - from) };
}
