/**
 * Planet levels: real-life progress earned by credited focus time on habits
 * attuned to a planet (spec 03). Pure. Levels never reset (ADR-0002).
 */
import { TUNING } from './catalogue';
import { VARIETIES, VARIETY_FROM_ARC, type Planet, type Variety } from './hive';
import { ARC_ORDER, arcOf, arcReached, arcRules, CITRINITAS_PLANET } from './arc';
import type { BuiltArc } from './catalogue';
import type { GameState } from './state';

/**
 * What allowance is judged from: the hive's base allowance, the unsealed
 * planets and the planets' credited time, and the swarm count and whether
 * the Abyss is crossed, whose arc
 * decides which varieties that allowance can be spent on.
 */
export type AllowanceJudged = Pick<GameState, 'hive' | 'planetTime' | 'unsealed' | 'swarms'> & { readonly abyssCrossed?: boolean };
type Judged = AllowanceJudged;

/**
 * A planet's glyph allowance: the hive's base for it (the opening ☉ 1 and ☽ 1),
 * 1 for a planet whose sanctum is conquered, plus one per level of that planet. Derived, never stored, so it can never
 * drift from level. The variety levels (3, 7, 12) grant +1 allowance like any
 * other, in every arc: a variety comes alongside allowance, never in place of
 * it, so no placed glyph is ever orphaned (ADR 0002).
 */
export const planetAllowance = (state: Judged, planet: Planet): number =>
  (state.hive.allowance.planets[planet] ?? 0) + (state.unsealed.includes(planet) ? 1 : 0) + planetLevel(state.planetTime[planet] ?? 0, planet);

/**
 * The varieties a planet's allowance can be spent on, in the order granted:
 * its first while it has any allowance, then as many more as the arc grants
 * (`ArcRules.varieties`), each from its variety level: the second from
 * TUNING.varietyLevels[0], the third from TUNING.varietyLevels[1]. They share
 * the allowance. A variety held back to a later arc (`VARIETY_FROM_ARC`) is
 * granted only from that arc on.
 */
export function availableVarieties(state: Judged, planet: Planet): readonly Variety[] {
  if (planetAllowance(state, planet) <= 0) return [];
  const level = planetLevel(state.planetTime[planet] ?? 0, planet);
  const arc = arcOf(state);
  const reached = (v: Variety) => arcReached(arc, VARIETY_FROM_ARC[v] ?? 'Nigredo');
  return (VARIETIES[planet] ?? [])
    .slice(0, arcRules(arc).varieties)
    .filter((v, i) => (i === 0 || level >= TUNING.varietyLevels[i - 1]!) && reached(v));
}

/**
 * When a variety is granted: its planet, its place in `VARIETIES[planet]`
 * (`ordinal`, from 1), and the arc it comes in. A later variety (ordinal 2 or
 * 3) also has its variety level; a first has none, being granted with its
 * planet's first allowance.
 */
export type VarietyGrant = { readonly planet: Planet; readonly arc: BuiltArc } & ({ readonly ordinal: 1 } | { readonly ordinal: 2 | 3; readonly level: number });

/**
 * A variety's grant, derived from where `availableVarieties` reads it: its
 * place in `VARIETIES`, `TUNING.varietyLevels`, and the latest of the first arc
 * whose `ArcRules.varieties` reaches its place, its `VARIETY_FROM_ARC`, and
 * Citrinitas for ♄'s, since unsealing ♄ begins it.
 */
export function varietyGrant(variety: Variety): VarietyGrant {
  const [planet, varieties] = (Object.entries(VARIETIES) as [Planet, readonly Variety[]][]).find(([, vs]) => vs.includes(variety))!;
  const ordinal = (varieties.indexOf(variety) + 1) as 1 | 2 | 3;
  const from = [
    ARC_ORDER.find((a) => arcRules(a).varieties >= ordinal)!,
    VARIETY_FROM_ARC[variety] ?? 'Nigredo',
    planet === CITRINITAS_PLANET ? 'Citrinitas' : 'Nigredo',
  ] as const;
  const arc = from.reduce((a, b) => (arcReached(a, b) ? a : b));
  return ordinal === 1 ? { planet, ordinal, arc } : { planet, ordinal, level: TUNING.varietyLevels[ordinal - 2]!, arc };
}

/** The planets with any glyph allowance, base or earned by level. */
export function allowedPlanets(state: Judged): readonly Planet[] {
  const planets = new Set([...(Object.keys(state.hive.allowance.planets) as Planet[]), ...state.unsealed, ...(Object.keys(state.planetTime) as Planet[])]);
  return [...planets].filter((p) => planetAllowance(state, p) > 0);
}

/**
 * The hours of credited time planet level `level` needs (`level` ≥ 1) on
 * `planet`: the tuning table (☉'s own, `sunLevels`, since ☉ levels from all
 * focus), then each gap one hour longer than the last.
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

/** Where a planet stands: what the focus screen's level bar shows. */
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
  const level = planetLevel(seconds, planet);
  const hours = seconds / 3600;
  const from = level === 0 ? 0 : levelThreshold(level, planet);
  const next = levelThreshold(level + 1, planet);
  return { planet, level, hours, next, share: (hours - from) / (next - from) };
}
