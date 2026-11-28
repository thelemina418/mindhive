/**
 * The arc (progression-map.md): which of the four macro stages the game is in.
 * Derived from state, never stored (ADR 0006), so it cannot drift from the
 * facts that define it. Every value that differs by arc is looked up by it.
 */
import { TUNING, type BuiltArc, type Element, type ResistanceTable } from './catalogue';
import { HIVE_RADIUS, keyOf, ring, type Hex, type Hive, type Planet, type SanctumHolder } from './hive';

/** The state facts `arcOf` reads (ADR 0006). */
export interface ArcFacts {
  readonly swarms: number;
  readonly unsealed: readonly Planet[];
  /** Whether the Abyss is crossed; absent reads as not crossed. */
  readonly abyssCrossed?: boolean;
}

/**
 * Whether the game is in Rubedo, that is the Abyss is crossed (the Supernals
 * sanctum conquered, a permanent fact): the one test of "crossed" that
 * `arcOf` and every other module share.
 */
export const inRubedo = (state: Pick<ArcFacts, 'abyssCrossed'>): boolean => !!state.abyssCrossed;

/**
 * The arc the game is in: Nigredo until the first swarm, Albedo from it while
 * ♄ is sealed, Citrinitas once ♄ is unsealed, and Rubedo from the moment the
 * Abyss is crossed (spec 08). It reads only the swarm count, the unsealed
 * planets and whether the Abyss is crossed (ADR 0006).
 */
export function arcOf(state: ArcFacts): BuiltArc {
  if (inRubedo(state)) return 'Rubedo';
  if (state.swarms === 0) return 'Nigredo';
  return state.unsealed.includes('Saturn') ? 'Citrinitas' : 'Albedo';
}

/** The arcs in the order the game passes through them. */
const ARC_ORDER: readonly BuiltArc[] = ['Nigredo', 'Albedo', 'Citrinitas', 'Rubedo'];

/** Whether `arc` is `from` or a later arc: content that opens in `from` is there from then on. */
export const arcReached = (arc: BuiltArc, from: BuiltArc): boolean => ARC_ORDER.indexOf(arc) >= ARC_ORDER.indexOf(from);

/**
 * What an arc decides about the hive. The Goal list is keyed by arc in
 * `goal.ts`; the lock elements depend on the unsealed planets too, so they
 * come from `lockElements(arc, unsealed)` below.
 */
export interface ArcRules {
  /** The hive's max radius: rings 1 to this are mapped, the rest unmapped. */
  readonly radius: number;
  readonly resistance: ResistanceTable;
  /** Whether the hive targets the next qliphah itself when a conquest completes. */
  readonly automatedTargeting: boolean;
  /** Whether the engine buys zodiac levels as honey is credited (spec 07): automation is a property of the arc. */
  readonly autoBuy: boolean;
  /**
   * Whether Spirit forms (spec 07): meetings, and Shemesh's walks arriving at
   * the Heart as Spirit. Citrinitas content, so it forms only once ♄ is unsealed.
   */
  readonly spirit: boolean;
  /** Whether a sign at `TUNING.decanRevealLevel` reveals its three decans (spec 07). */
  readonly revealsDecans: boolean;
  /**
   * How many of each planet's varieties can be placed: its first, then each
   * later one from its variety level (`TUNING.varietyLevels`). Nigredo has the
   * first only, Albedo adds the second, Citrinitas the third.
   */
  readonly varieties: number;
  /**
   * Whether the arc grants auto-swarm (spec 08): the hive swarms by itself
   * once the jelly a swarm would pay reaches the player's threshold. Rubedo only.
   */
  readonly autoSwarm: boolean;
  /**
   * Whether Spirit that reaches the Heart fills the Philosopher's Stone
   * instead of making honey (spec 08, #52). Rubedo only.
   */
  readonly fillsStone: boolean;
}

/**
 * Each arc's fixed rules (progression-map.md). Albedo reaches ring 3, where
 * the ♂ and ♃ sanctums sit, and targets automatically (06-albedo.md).
 * Citrinitas reaches ring 4 and buys zodiac levels itself (07-citrinitas.md).
 * Rubedo keeps Citrinitas's rules, adds auto-swarm and reaches ring 5, the
 * lifetime maximum (08-rubedo.md, #51): a hive founded in Rubedo maps all 91
 * cells, its Supernals cell open within the radius.
 */
const RULES: Readonly<Record<BuiltArc, Omit<ArcRules, 'resistance'>>> = {
  Nigredo: { radius: 2, automatedTargeting: false, autoBuy: false, spirit: false, revealsDecans: false, varieties: 1, autoSwarm: false, fillsStone: false },
  Albedo: { radius: 3, automatedTargeting: true, autoBuy: false, spirit: false, revealsDecans: false, varieties: 2, autoSwarm: false, fillsStone: false },
  Citrinitas: { radius: 4, automatedTargeting: true, autoBuy: true, spirit: true, revealsDecans: true, varieties: 3, autoSwarm: false, fillsStone: false },
  Rubedo: { radius: 5, automatedTargeting: true, autoBuy: true, spirit: true, revealsDecans: true, varieties: 3, autoSwarm: true, fillsStone: true },
};

/** `arc`'s rules: its radius and targeting, and its tuned resistance table. */
export function arcRules(arc: BuiltArc): ArcRules {
  return { ...RULES[arc], resistance: TUNING.resistance[arc] };
}

/** Whether the state's arc fills the Philosopher's Stone (`ArcRules.fillsStone`): Rubedo, from the crossing. */
export const fillsStone = (state: ArcFacts): boolean => arcRules(arcOf(state)).fillsStone;

/**
 * The sanctums mapped beyond the arc's radius: ♄'s, the one cell spec 06
 * maps past Albedo's ring 3, and the Supernals', in ring 5 (spec 07). Each is
 * targetable once it borders the hive (`isTargetable`).
 */
const MAPPED_BEYOND_RADIUS: readonly SanctumHolder[] = ['Saturn', 'Supernals'];

/**
 * Whether the Abyss is drawn on `hive`: once ♄ is unsealed, that is once its
 * cell no longer holds the sealed ♄ sanctum (in Citrinitas an ordinary
 * qliphah; in the Albedo hive ♄ fell in, open). Every hive generated with ♄
 * unsealed lays ♄'s cell, so this is the one test of "♄ is unsealed" the map,
 * the Inspector, the disclosure and the Grimoire share.
 */
export function abyssDrawn(hive: Hive): boolean {
  const saturn = hive.sanctums.Saturn;
  const at = saturn && hive.cells[saturn];
  return !!at && !(at.kind === 'sealed' && at.sanctum === 'Saturn');
}

/** Whether `cell` lies in the Abyss as drawn: the unmapped outer ring, once the Abyss is drawn. */
export const inTheAbyss = (hive: Hive, cell: Hex): boolean => ring(cell) === HIVE_RADIUS && abyssDrawn(hive) && !isMapped(hive, cell);

/**
 * Whether `cell` is mapped: within the arc's radius, or the cell of a sanctum
 * mapped beyond it, sealed or, once conquered, open. The hive in which ♄
 * falls keeps its radius, and its ♄ cell stays drawn (ADR 0006). The
 * Supernals' cell is mapped only once the Abyss is drawn (`abyssDrawn`).
 */
export function isMapped(hive: Hive, cell: Hex): boolean {
  if (ring(cell) <= hive.maxRadius) return true;
  const k = keyOf(cell);
  const kind = hive.cells[k]?.kind;
  if (kind !== 'sealed' && kind !== 'open') return false;
  const holder = MAPPED_BEYOND_RADIUS.find((p) => hive.sanctums[p] === k);
  return holder === 'Saturn' || (holder === 'Supernals' && abyssDrawn(hive));
}

/**
 * The lock elements an unsealed planet adds, for any arc: the tint its first
 * variety makes, which no earlier glyph can (spec 06: Fire once ♂ is
 * unsealed). ☿ and ♀ add none, since every arc's own list already holds Air
 * and Earth.
 */
const UNSEALED_LOCKS: Readonly<Partial<Record<Planet, Element>>> = { Mars: 'Fire' };

/**
 * The elements a new hive's qliphoth may be locked to: `arc`'s own, then each
 * one a planet in `unsealed` adds. Read when a hive is generated, so a lock
 * never asks for a tint the player could not make when the hive was founded.
 */
export function lockElements(arc: BuiltArc, unsealed: readonly Planet[]): readonly Element[] {
  const own = TUNING.lockElements[arc];
  const added = unsealed.flatMap((p) => UNSEALED_LOCKS[p] ?? []);
  return [...own, ...added.filter((e) => !own.includes(e))];
}
