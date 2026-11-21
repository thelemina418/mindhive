/**
 * Planet levels: real-life progress earned by credited flow time on habits
 * attuned to a planet (spec 03). Pure. Levels never reset (ADR-0002).
 */
import { TUNING } from './catalogue';
import type { Planet } from './hive';
import type { GameState } from './state';

/** What allowance is judged from: the hive's base allowance, the unsealed planets and the planets' credited time. */
export type AllowanceJudged = Pick<GameState, 'hive' | 'planetTime' | 'unsealed'>;
type Judged = AllowanceJudged;

/**
 * A planet's glyph allowance: the hive's base for it (the opening ☉ 1 and ☽ 1),
 * 1 for a planet whose sanctum is conquered, plus one per level of that planet. Derived, never stored, so it can never
 * drift from level. In Nigredo the variety levels (3, 7, 12) grant +1
 * allowance like any other, since each planet has only one variety yet.
 */
export const planetAllowance = (state: Judged, planet: Planet): number =>
  (state.hive.allowance.planets[planet] ?? 0) + (state.unsealed.includes(planet) ? 1 : 0) + planetLevel(state.planetTime[planet] ?? 0);

/** The planets with any glyph allowance, base or earned by level. */
export function allowedPlanets(state: Judged): readonly Planet[] {
  const planets = new Set([...(Object.keys(state.hive.allowance.planets) as Planet[]), ...state.unsealed, ...(Object.keys(state.planetTime) as Planet[])]);
  return [...planets].filter((p) => planetAllowance(state, p) > 0);
}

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
