import type { HabitRotation, HourRule, Milestone, Player } from './run';
import { CHECKS, type PaceCheck } from './checks';
import type { PlayerId } from './args';
import { cheapestElementLevels, hasSwarmed, planetLevel, abyssReached, PLANET_SYMBOL, fallenShells, fallenSignShells, pointLitMovedGoal, ringFallMovedGoal, rubedoHive, sanctumReached, SHELLS, STAGES, GOALS, SIGN_SHELLS, signInfo, spiritFormsIn, stoneMade, type GameState, type Planet } from '../engine/engine';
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
    id: 'first-focus-session',
    label: 'First focus session (placeholder)',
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
    reached: (s) => planetLevel(s.planetTime[planet] ?? 0, planet) >= level,
  };
}

/**
 * Chunk 03: planet levels from credited focus time (thresholds 0.5, 1.5, 3…
 * hours). ☉ levels from all credited focus on its own table (spec 14): 0.5,
 * 2, 5.5… hours of all focus.
 */
const cadenceMilestones: Milestone[] = [
  levelMilestone('Sun', '☉', 1, '0.5'),
  levelMilestone('Sun', '☉', 3, '5.5'),
  levelMilestone('Moon', '☽', 1, '0.5'),
];

/**
 * Chunk 04: conquest (04-conquest.md). First conquest is any qliphah
 * conquered; a sanctum's milestone is its planet unsealed.
 */
const conquestMilestones: Milestone[] = [
  { id: 'first-conquest', label: 'First conquest', target: '≤1h', window: { max: 1 }, reached: (s) => s.hive.conquered.length > 0 },
  { id: 'unseal-mercury', label: '☿ unsealed', target: '3–5h', window: { min: 3, max: 5 }, reached: (s) => s.unsealed.includes('Mercury') },
  { id: 'unseal-venus', label: '♀ unsealed', target: '6–9h', window: { min: 6, max: 9 }, reached: (s) => s.unsealed.includes('Venus') },
];

/**
 * The honey the last whole cycle made, its focus session's and its breather's,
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
 * element level's next level costs more than the last cycle made: one cycle no
 * longer pays for a level. It is checked on a state with a whole cycle just
 * ended and no element level affordable, which is the same before and after the buy
 * move (nothing would be bought), so the check after the breather and the one
 * after tending agree. The runner tends only between sessions, so the first element level
 * is first seen at the tending after session 1; its target names that, with
 * the map's ≤25 min of focus beside it. Spec 05 no longer sets an hour for
 * the crossover; the report records it (#55 review fixes).
 */
const zodiacMilestones: Milestone[] = [
  { id: 'first-element-level', label: 'First element level bought', target: 'tending after session 1 (map: ≤25 min)', reached: (s) => Object.values(s.elements).some((n) => (n ?? 0) > 0) },
  {
    id: 'zodiac-outpaces-production',
    label: 'Zodiac outpaces production',
    target: 'recorded, not tuned',
    reached: (s) => {
      const made = lastCycleHoney(s);
      const cheapest = cheapestElementLevels(s)[0];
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
  { id: 'first-swarm', label: 'First swarm', target: '8–10h', window: { min: 8, max: 10 }, reached: hasSwarmed },
  { id: 'unseal-mars', label: '♂ unsealed', target: '15–60h', window: { min: 15, max: 60 }, inHive: true, reached: (s) => s.unsealed.includes('Mars') },
  { id: 'unseal-jupiter', label: '♃ unsealed', target: '15–60h', window: { min: 15, max: 60 }, inHive: true, reached: (s) => s.unsealed.includes('Jupiter') },
  { id: 'reach-saturn-sanctum', label: '♄ sanctum reached', target: '50–60h', window: { min: 50, max: 60 }, reached: (s) => sanctumReached(s, 'Saturn') },
];

/**
 * Chunk 07: Citrinitas (07-citrinitas.md). ♄ unsealed begins the arc, at
 * about 60h on the progression map, recorded with the hive it fell in (#18);
 * its window is the 60h ± 3h the tables are derived to (ADR 0005).
 * First Spirit is the first tending at which Spirit forms in the hive,
 * recorded, not tuned, with its hive (#30).
 * Abyss reached is the Supernals sanctum bordering the hive (the Goal's
 * `Reach the Abyss`), recorded, not tuned; Abyss crossed ends the arc, its
 * target 125–145h (#48), recorded with the hive it fell in (#22). #30 pins them.
 * Binah lit and Chokmah lit are the Supernals' first two points lighting as
 * the sanctum absorbs Spirit (the Goal's `Light Binah`, `Light Chokmah`),
 * recorded, not tuned, with their hive (#36), once the Goal line has moved
 * past them (`pointLitMovedGoal`, #33); #37 derives their thresholds.
 * Kether lit is the crossing itself.
 */
const citrinitasMilestones: Milestone[] = [
  { id: 'unseal-saturn', label: '♄ unsealed', target: '~60h', window: { min: 57, max: 63 }, inHive: true, reached: (s) => s.unsealed.includes('Saturn') },
  { id: 'first-spirit', label: 'First Spirit', target: 'recorded, not tuned', inHive: true, reached: spiritFormsIn },
  { id: 'abyss-reached', label: 'Abyss reached', target: 'recorded, not tuned', reached: abyssReached },
  { id: 'binah-lit', label: 'Binah lit', target: 'recorded, not tuned', inHive: true, reached: (s) => pointLitMovedGoal(s, 'Binah') },
  { id: 'chokmah-lit', label: 'Chokmah lit', target: 'recorded, not tuned', inHive: true, reached: (s) => pointLitMovedGoal(s, 'Chokmah') },
  { id: 'abyss-crossed', label: 'Abyss crossed', target: '125–145h', window: { min: 125, max: 145 }, inHive: true, reached: (s) => s.abyssCrossed },
];

/** Ring `n` falling (#34), recorded in every hive where its fall moves the Goal line on (`ringFallMovedGoal`). */
const ringMilestone = (n: number): Milestone => ({
  id: `ring-${n}-falls`,
  label: `Ring ${n} falls`,
  target: 'each Citrinitas hive',
  recurs: true,
  reached: (s) => ringFallMovedGoal(s, n),
});

/**
 * Chunk 07's recurring milestones (#34; spec 07, Milestones inside the
 * hive): rings 1–3, the planetary shells (#35), ring 4, then the twelve
 * zodiacal shells (#45). A ring is
 * recorded in every hive where its fall moves the Goal line on; a shell in
 * every hive it falls in, at the tending it falls, in whatever order the
 * hive reaches them (#44).
 */
const recurringCitrinitasMilestones: Milestone[] = [
  ...[1, 2, 3].map(ringMilestone),
  ...SHELLS.map(({ planet, name }) => ({
    id: `averse-${planet.toLowerCase()}-falls`,
    label: `${name} ${PLANET_SYMBOL[planet]} falls`,
    target: 'each Citrinitas hive',
    recurs: true,
    reached: (s: GameState) => fallenShells(s.hive).includes(planet),
  })),
  ringMilestone(4),
  ...SIGN_SHELLS.map(({ sign, name }) => ({
    id: `averse-${sign.toLowerCase()}-falls`,
    label: `${name} ${signInfo(sign).symbol} falls`,
    target: 'each Citrinitas hive',
    recurs: true,
    reached: (s: GameState) => fallenSignShells(s.hive).includes(sign),
  })),
];

/** A Rubedo Goal item's `done`, by id (#62): the milestones read the Goal line as the player sees it. */
const rubedoDone = (id: string) => GOALS.Rubedo.find((g) => g.id === id)!.done;

/**
 * Chunk 08: Rubedo (08-rubedo.md, #62). First Rubedo hive is the first hive
 * founded with the Abyss crossed; Ring 5 reached is the Goal's `Reach ring
 * 5`, a ring-5 qliphah bordering the grown hive; the four stages are the
 * Goal's `Fill the Stone`, each done for good once filled; The Stone is made
 * is the first Stone, the arc's target (about 250h, its window read as
 * 235–265h, docs/build-log.md #63). Each is recorded with its
 * hive. #63 derived the tables: the stages are recorded, not tuned (White,
 * Yellow and Red each fill in the hive that pays their royal jelly), and
 * the Stone is made at 237.5–240.0h on seeds 1, 4, 5, 7 and 42.
 */
const rubedoMilestones: Milestone[] = [
  { id: 'first-rubedo-hive', label: 'First Rubedo hive', target: 'recorded, not tuned', inHive: true, reached: rubedoHive },
  { id: 'ring-5-reached', label: 'Ring 5 reached', target: 'recorded, not tuned', inHive: true, reached: rubedoDone('reach-ring-5') },
  ...STAGES.map((stage) => ({
    id: `stone-${stage.toLowerCase()}`,
    label: `Stone · ${stage}`,
    target: 'recorded, not tuned',
    inHive: true,
    reached: rubedoDone(`fill-${stage.toLowerCase()}`),
  })),
  { id: 'the-stone-is-made', label: 'The Stone is made', target: '~250h', window: { min: 235, max: 265 }, inHive: true, reached: stoneMade },
];

/**
 * Multiplicatio's Stones (#62): Stone 2 on, each recorded once with the hive
 * it was made in and shown among the recurring milestones, so the report
 * shows each Stone's hours. The Stone is kept by every swarm, so #34's rule
 * (once per hive it is reached in) would repeat each Stone in every later
 * hive: each is counted once instead. Not judged for flat stretches.
 */
const multiplicatioMilestones: Milestone[] = [
  { id: 'stone', label: 'Stone', target: 'recorded, not tuned', reached: () => false, counted: { from: 2, count: (s) => s.stonesMade ?? 0 } },
];

export const MILESTONES: readonly Milestone[] = [
  ...foundationMilestones,
  ...cadenceMilestones,
  ...conquestMilestones,
  ...zodiacMilestones,
  ...albedoMilestones,
  ...citrinitasMilestones,
  ...recurringCitrinitasMilestones,
  ...rubedoMilestones,
  ...multiplicatioMilestones,
];

/** Each scripted player's tending moves (#55): plain is binding, searching the guard. */
export const PLAYERS: Readonly<Record<PlayerId, Player>> = { plain: PLAIN, searching: SEARCHING };

/**
 * Which habits each player works (spec 14): plain rotates evenly across its
 * habits, as before; searching works one habit only, its runs reported and
 * nothing tuned to them.
 */
export const PLAYER_ROTATION: Readonly<Record<PlayerId, HabitRotation>> = { plain: 'rotate', searching: 'one' };

/**
 * How each player picks its Hour (spec 15, ADR 0012): plain takes its habit's
 * planet, so its runs and the level tables don't move; searching takes
 * greedily the planet nearest its next level, its runs reported only.
 */
export const PLAYER_HOUR: Readonly<Record<PlayerId, HourRule>> = { plain: 'habit', searching: 'nearest' };

/**
 * The report's checks for each player (#55, #63, #64): both are held to
 * allowance, buying, the swarm interval (Albedo hives), a worthwhile first
 * swarm, Citrinitas's flat stretches (#30; 3h since #34) and Rubedo's
 * (2h, from the crossing to the Stone, #62); only
 * the searching player, the guard, to ☿ not arriving early.
 */
export const PLAYER_CHECKS: Readonly<Record<PlayerId, readonly PaceCheck[]>> = {
  plain: [CHECKS.allowance, CHECKS.buying, CHECKS.swarmInterval, CHECKS.worthwhileSwarm, CHECKS.citrinitasGap, CHECKS.rubedoGap],
  searching: [CHECKS.allowance, CHECKS.buying, CHECKS.swarmInterval, CHECKS.worthwhileSwarm, CHECKS.citrinitasGap, CHECKS.rubedoGap, CHECKS.earlyMercury],
};
