import type { Milestone, Player } from './run';
import { CHECKS, type PaceCheck } from './checks';
import type { PlayerId } from './args';
import { cheapestOpenSigns, hiveRates, planetLevel, abyssReached, pointLit, ringFallMovedGoal, sanctumReached, spiritForms, type CellKey, type GameState, type Hive, type Planet } from '../engine/engine';
import { add, gt, gte, type Num } from '../engine/num';
import { PLAIN } from './plain';
import { SEARCHING } from './searching';

/**
 * The pace runner's registries. Each chunk adds its milestones (with targets
 * from progression-map.md) here, and the players' tending moves live in
 * `plain.ts` and `searching.ts`; the runner loop never changes.
 */

/** Chunk 01 has no progression yet: one placeholder so the timeline has a row. */
const foundationMilestones: Milestone[] = [
  {
    id: 'first-flow-session',
    label: 'First flow session (placeholder)',
    target: '—',
    reached: (s) => s.credited >= 50 * 60,
  },
];

/**
 * A planet level reached. Its target is the hours on that planet that
 * progression-map.md sets for the level, written in here (not read from the
 * tuning), so the report shows the map beside what the engine does.
 */
function levelMilestone(planet: Planet, symbol: string, level: number, mapHours: string): Milestone {
  return {
    id: `level-${planet.toLowerCase()}-${level}`,
    label: `${symbol} level ${level}`,
    target: `${mapHours}h on ${symbol}`,
    reached: (s) => planetLevel(s.planetTime[planet] ?? 0) >= level,
  };
}

/** Chunk 03: planet levels from credited flow time (thresholds 0.5, 1.5, 3… hours). */
const cadenceMilestones: Milestone[] = [
  levelMilestone('Sun', '☉', 1, '0.5'),
  levelMilestone('Sun', '☉', 3, '3'),
  levelMilestone('Moon', '☽', 1, '0.5'),
];

/**
 * Chunk 04: conquest (04-conquest.md). First conquest is any qliphah
 * conquered; a sanctum's milestone is its planet unsealed.
 */
const conquestMilestones: Milestone[] = [
  { id: 'first-conquest', label: 'First conquest', target: '≤1h', reached: (s) => s.hive.conquered.length > 0 },
  { id: 'unseal-mercury', label: '☿ unsealed', target: '3–5h', reached: (s) => s.unsealed.includes('Mercury') },
  { id: 'unseal-venus', label: '♀ unsealed', target: '6–9h', reached: (s) => s.unsealed.includes('Venus') },
];

/**
 * The honey the last whole cycle made, its flow session's and its breather's,
 * or null before a cycle has ended with its breather.
 */
function lastCycleHoney(state: GameState): Num | null {
  const [session, breather] = state.history.slice(-2);
  if (session?.kind !== 'session' || breather?.kind !== 'breather') return null;
  return add(session.honey, breather.honey);
}

/**
 * Chunk 05: the zodiac (05-zodiac.md). Zodiac outpaces production is the
 * first tending where, once the player has bought all it can, the cheapest
 * open sign's next level costs more than the last cycle made: one cycle no
 * longer pays for a level. It is checked on a state with a whole cycle just
 * ended and no sign affordable, which is the same before and after the buy
 * move (nothing would be bought), so the check after the breather and the one
 * after tending agree. The runner tends only between sessions, so Leo bought
 * is first seen at the tending after session 1; its target names that, with
 * the map's ≤25 min of flow beside it. Spec 05 no longer sets an hour for
 * the crossover; the report records it (#55 review fixes).
 */
const zodiacMilestones: Milestone[] = [
  { id: 'leo-bought', label: 'Leo bought', target: 'tending after session 1 (map: ≤25 min)', reached: (s) => (s.zodiac.Leo ?? 0) > 0 },
  {
    id: 'zodiac-outpaces-production',
    label: 'Zodiac outpaces production',
    target: 'recorded, not tuned',
    reached: (s) => {
      const made = lastCycleHoney(s);
      const cheapest = cheapestOpenSigns(s)[0];
      return made !== null && cheapest !== undefined && !gte(s.honey, cheapest.cost) && gt(cheapest.cost, made);
    },
  },
];

/**
 * Chunk 06: Albedo (06-albedo.md, #60 Pace runner). First swarm is the
 * first tending at which the player swarmed (#63); ♂ and ♃ unsealed fall
 * within the arc (15–60h), recorded with the hive they fell in. Their hours
 * are recorded, not tuned, until the jelly, Queen row and table tickets tune
 * them. ♄ sanctum reached is the arc's
 * target (50–60h): the ♄ sanctum, mapped once ♂ and ♃ are unsealed, borders
 * an open cell (#68).
 */
const albedoMilestones: Milestone[] = [
  { id: 'first-swarm', label: 'First swarm', target: '8–10h', reached: (s) => s.swarms > 0 },
  { id: 'unseal-mars', label: '♂ unsealed', target: '15–60h', inHive: true, reached: (s) => s.unsealed.includes('Mars') },
  { id: 'unseal-jupiter', label: '♃ unsealed', target: '15–60h', inHive: true, reached: (s) => s.unsealed.includes('Jupiter') },
  { id: 'reach-saturn-sanctum', label: '♄ sanctum reached', target: '50–60h', reached: (s) => sanctumReached(s, 'Saturn') },
];

/**
 * Chunk 07: Citrinitas (07-citrinitas.md). ♄ unsealed begins the arc, at
 * about 60h on the progression map, recorded with the hive it fell in (#18).
 * First Spirit is the first tending at which Spirit forms in the hive,
 * recorded, not tuned, with its hive (#30).
 * Abyss reached is the Supernals sanctum bordering the hive (the Goal's
 * `Reach the Abyss`), recorded, not tuned; Abyss crossed ends the arc, its
 * target 130–140h, recorded with the hive it fell in (#22). #30 pins them.
 * Binah lit and Chokmah lit are the Supernals' first two points lighting as
 * the sanctum absorbs Spirit (the Goal's `Light Binah`, `Light Chokmah`),
 * recorded, not tuned, with their hive (#36); #37 derives their thresholds.
 * Kether lit is the crossing itself.
 */
const citrinitasMilestones: Milestone[] = [
  { id: 'unseal-saturn', label: '♄ unsealed', target: '~60h', inHive: true, reached: (s) => s.unsealed.includes('Saturn') },
  { id: 'first-spirit', label: 'First Spirit', target: 'recorded, not tuned', inHive: true, reached: (s) => spiritForms(hiveRates(s)) },
  { id: 'abyss-reached', label: 'Abyss reached', target: 'recorded, not tuned', reached: abyssReached },
  { id: 'binah-lit', label: 'Binah lit', target: 'recorded, not tuned', inHive: true, reached: (s) => pointLit(s, 'Binah') },
  { id: 'chokmah-lit', label: 'Chokmah lit', target: 'recorded, not tuned', inHive: true, reached: (s) => pointLit(s, 'Chokmah') },
  { id: 'abyss-crossed', label: 'Abyss crossed', target: '130–140h', inHive: true, reached: (s) => s.abyssCrossed },
];

/**
 * Chunk 07's recurring milestones (#34; spec 07, Milestones inside the
 * hive): each ring falling, recorded in every hive where its fall moves the
 * Goal line on (`ringFallMovedGoal`), so a hive founded in Citrinitas
 * conquering out to ring 4 has four of them.
 */
const ringMilestones: Milestone[] = [1, 2, 3, 4].map((n) => ({
  id: `ring-${n}-falls`,
  label: `Ring ${n} falls`,
  target: 'each Citrinitas hive',
  recurs: true,
  reached: (s: GameState) => ringFallMovedGoal(s, n),
}));

/** The averse shells (GLOSSARY: Averse shell), in the order their resistance rises: the order of the spheres outward. */
const AVERSE_SHELLS: readonly { planet: Planet; name: string; symbol: string }[] = [
  { planet: 'Moon', name: 'Gamaliel', symbol: '☽' },
  { planet: 'Mercury', name: 'Samael', symbol: '☿' },
  { planet: 'Venus', name: 'A’arab Zaraq', symbol: '♀' },
  { planet: 'Sun', name: 'Thagirion', symbol: '☉' },
  { planet: 'Mars', name: 'Golachab', symbol: '♂' },
  { planet: 'Jupiter', name: 'Gamchicoth', symbol: '♃' },
];

/**
 * The cell `planet`'s averse shell was laid on in this hive, undefined when
 * the hive has none. SEAM for #35, which lays the shells on ring 4's
 * corners: no hive holds one yet, so this finds none and the averse-shell
 * milestones are never reached. #35 reads the hive's marker for the shell here.
 */
const averseShellCell = (_hive: Hive, _planet: Planet): CellKey | undefined => undefined;

/**
 * Each averse shell falling (#33, #35), recurring in every hive: reached
 * once its cell is conquered, before the Abyss is crossed.
 */
const averseShellMilestones: Milestone[] = AVERSE_SHELLS.map(({ planet, name, symbol }) => ({
  id: `averse-${planet.toLowerCase()}-falls`,
  label: `${name} ${symbol} falls`,
  target: 'each Citrinitas hive',
  recurs: true,
  reached: (s: GameState) => {
    const cell = averseShellCell(s.hive, planet);
    return cell !== undefined && !s.abyssCrossed && s.hive.cells[cell]?.kind === 'open';
  },
}));

export const MILESTONES: readonly Milestone[] = [
  ...foundationMilestones,
  ...cadenceMilestones,
  ...conquestMilestones,
  ...zodiacMilestones,
  ...albedoMilestones,
  ...citrinitasMilestones,
  ...ringMilestones,
  ...averseShellMilestones,
];

/** Each scripted player's tending moves (#55): plain is binding, searching the guard. */
export const PLAYERS: Readonly<Record<PlayerId, Player>> = { plain: PLAIN, searching: SEARCHING };

/**
 * The report's checks for each player (#55, #63, #64): both are held to
 * allowance, buying, the swarm interval (Albedo hives), a worthwhile first
 * swarm and Citrinitas's flat stretches (#30; 3h since #34); only
 * the searching player, the guard, to ☿ not arriving early.
 */
export const PLAYER_CHECKS: Readonly<Record<PlayerId, readonly PaceCheck[]>> = {
  plain: [CHECKS.allowance, CHECKS.buying, CHECKS.swarmInterval, CHECKS.worthwhileSwarm, CHECKS.citrinitasGap],
  searching: [CHECKS.allowance, CHECKS.buying, CHECKS.swarmInterval, CHECKS.worthwhileSwarm, CHECKS.citrinitasGap, CHECKS.earlyMercury],
};
