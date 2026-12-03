/**
 * Swarm (06-albedo.md, Swarm): the hive is refounded from
 * a seed derived from the current one and royal jelly is paid out; real-life
 * progress is never touched (ADR 0002). Pure.
 */
import { add, floor, gt, log10, mul, pow, sub, ZERO, type Num } from './num';
import { TUNING } from './catalogue';
import { generateHive, nextSeed } from './generate';
import { DIRECTIONS, keyOf, OPENING_DIRECTION, type Hive, type Planet } from './hive';
import { queenEffect, withConduit } from './queen';
import { activeHabits } from './habit-lookups';
import { jellyPaid, type GameState, type SwarmEntry } from './state';

/** One line of the swarm's ledger: its copy, and the part of the state it names. */
export interface SwarmItem {
  /** The confirmation's words for it (progression-map.md, Swarm). */
  readonly label: string;
  /** Reads that part from a state, so a test can check a swarm resets or keeps it. */
  readonly part: (state: GameState) => unknown;
}

/**
 * What a swarm resets and what it keeps, in the words of progression-map.md.
 * The one table the confirmation renders and the swarm tests check the action
 * against, so the two cannot disagree. Every reset item is back to a fresh
 * game's value after a swarm with nothing bought on the Queen row; every kept
 * item is unchanged, but royal jelly, which the swarm adds to.
 */
export const SWARM: { readonly resets: readonly SwarmItem[]; readonly keeps: readonly SwarmItem[] } = {
  resets: [
    { label: 'Honey', part: (s) => s.honey },
    { label: 'Tide', part: (s) => s.tide },
    { label: 'Placement', part: (s) => s.hive.contents },
    { label: 'Conquests, except sanctums', part: (s) => s.hive.conquered },
    { label: 'Zodiac and decan purchases', part: (s) => ({ zodiac: s.zodiac, decans: s.decans }) },
    { label: 'Crystals', part: (s) => s.hive.crystals },
    { label: 'Dignity', part: (s) => s.dignity },
  ],
  keeps: [
    { label: 'Planet levels', part: (s) => s.planetTime },
    { label: 'Attunements', part: (s) => s.habits },
    { label: 'Lifetime focus time', part: (s) => s.credited },
    { label: 'Unsealed planets', part: (s) => s.unsealed },
    { label: 'Royal jelly', part: (s) => s.royalJelly },
    { label: 'Queen row purchases', part: (s) => s.queen },
    { label: 'Revealed decans', part: (s) => s.revealedDecans },
    { label: 'The Abyss crossed', part: (s) => s.abyssCrossed },
    { label: 'The Stone', part: (s) => s.stone },
    { label: 'Stones made', part: (s) => s.stonesMade },
  ],
};

/** Whether the planets a swarm waits on, ☿ and ♀, are unsealed. Permanent once true. */
export const swarmUnsealed = (unsealed: readonly Planet[]): boolean => unsealed.includes('Mercury') && unsealed.includes('Venus');

/** Whether the player can swarm now: ☿ and ♀ unsealed, in tending outside the bivouac, with no honesty report owed. */
export const canSwarm = (state: GameState): boolean =>
  swarmUnsealed(state.unsealed) && state.session.mode === 'tending' && !state.honesty && !state.bivouac;

/** The conquests a swarm pays for: each conquest, and five more for a sanctum's. */
function jellyWeight({ conquered, sanctums }: Hive): number {
  const sites = new Set(Object.values(sanctums));
  return conquered.length * TUNING.jelly.conquest + conquered.filter((k) => sites.has(k)).length * TUNING.jelly.sanctum;
}

/**
 * The jelly sum before rounding down: (conquests + 5 × sanctums) × (1 +
 * log10(hive honey) / 10). Conquests are the cells conquered in this hive;
 * sanctums are those on a sanctum's cell, an already-unsealed planet's
 * included. Hive honey below 1 counts as none.
 */
function jellySum(state: Pick<GameState, 'hive' | 'hiveHoney'>): Num {
  const weights = TUNING.jelly;
  const weight = jellyWeight(state.hive);
  const log = gt(state.hiveHoney, 1) ? log10(state.hiveHoney) : ZERO;
  return mul(weight, add(1, log.div(weights.logDivisor)));
}

/** The royal jelly a swarm now would pay: the jelly sum (`jellySum`), rounded down. */
export function jellyGain(state: Pick<GameState, 'hive' | 'hiveHoney'>): Num {
  // A hair added before rounding down, so a whole product the float arithmetic just misses still counts.
  return floor(add(jellySum(state), 1e-9));
}

/**
 * How far the swarm is toward its next whole jelly (spec 16), from 0 to below
 * 1: the part of the jelly sum above `jellyGain`. 0 with no conquests.
 */
export function jellyProgress(state: Pick<GameState, 'hive' | 'hiveHoney'>): number {
  const part = sub(jellySum(state), jellyGain(state)).toNumber();
  return Math.min(Math.max(part, 0), 1);
}

/**
 * The hive honey at which a swarm next pays one jelly more (spec 16, the
 * royal jelly readout): where weight × (1 + log10(honey) / 10) reaches the
 * jelly it pays now plus one, rounded up to whole honey (a hair taken off
 * first, so a power of ten the float arithmetic just overshoots stays
 * itself). Null with no conquests, when only a conquest raises it.
 */
export function nextJellyHoney(state: Pick<GameState, 'hive' | 'hiveHoney'>): Num | null {
  const weight = jellyWeight(state.hive);
  if (weight === 0) return null;
  const next = add(jellyGain(state), 1);
  return pow(10, mul(TUNING.jelly.logDivisor, next.div(weight).sub(1))).mul(1 - 1e-12).ceil();
}

/**
 * `hive` with the Queen row's starting kit and the permanent Conduits applied:
 * the first `kit` ring-1 cells in DIRECTIONS order, skipping the opening cell
 * and any sanctum's, opened empty and left out of `conquered` (so of jelly),
 * and the Conduit allowance set to ☿'s one plus the Queen level (`withConduit`).
 */
function furnish(hive: Hive, { queen, unsealed }: Pick<GameState, 'queen' | 'unsealed'>): Hive {
  const kit = queenEffect(queen, 'kit').toNumber();
  const sites = new Set(Object.values(hive.sanctums));
  const cells = { ...hive.cells };
  DIRECTIONS.map(keyOf)
    .filter((k) => k !== keyOf(OPENING_DIRECTION) && !sites.has(k) && cells[k]?.kind === 'sealed')
    .slice(0, kit)
    .forEach((k) => (cells[k] = { kind: 'open' }));
  return { ...hive, cells, allowance: withConduit(hive.allowance, unsealed, queen) };
}

/** The hive the bivouac waits to found: laid out from the seed, in the arc the swarm count gives, with nothing from the Queen row applied. */
const unfurnishedHive = (state: GameState): Hive => generateHive(state.seed, state.swarms, state.unsealed, jellyPaid(state), state.abyssCrossed);

/**
 * The hive founding would deploy now: `unfurnishedHive` furnished from the Queen row
 * bought so far (its starting kit) and the permanent Conduits. What the bivouac's
 * map shows, each purchase at once.
 */
export const foundedHive = (state: GameState): Hive => furnish(unfurnishedHive(state), state);

/**
 * Swarms at `at`, into the bivouac (ADR 0010): refused (the very same state)
 * unless `canSwarm`. Pays `jellyGain` into royal jelly, counts the swarm and
 * fixes the next hive's seed, derived from this one (`nextSeed`). The hive is
 * the next one's arrangement, laid out from that seed in the arc the new count
 * gives, with every unsealed planet's sanctum an ordinary qliphah and the ♄
 * sanctum mapped once the jelly paid in all, this swarm's included, reaches
 * `saturnJelly`, its Supernals cell open once the Abyss is crossed; it is
 * furnished only when founded (`found`). Honey, hive honey, Tide, absorbed
 * qi, sign and decan levels, Dignity and the report are cleared, and the swarm joins
 * the history. Everything else, real-life progress and the Queen row above
 * all, is kept.
 */
export function swarm(state: GameState, at: number): GameState {
  if (!canSwarm(state)) return state;
  const jelly = jellyGain(state);
  const swarms = state.swarms + 1;
  const seed = nextSeed(state.seed, swarms);
  const entry: SwarmEntry = { kind: 'swarm', at, jelly, swarms };
  const paid: GameState = { ...state, seed, swarms, royalJelly: add(state.royalJelly, jelly), history: [...state.history, entry] };
  return {
    ...paid,
    bivouac: true,
    hive: unfurnishedHive(paid),
    honey: ZERO,
    hiveHoney: ZERO,
    tide: ZERO,
    absorbed: {},
    zodiac: {},
    decans: {},
    dignity: {},
    report: null,
  };
}

/**
 * Founds the hive the bivouac waited on, ending it: the next hive generated
 * from the seed the swarm fixed, furnished from the Queen row (`foundedHive`),
 * with the starting honey it buys. Refused (the very same state) outside the bivouac.
 */
export function found(state: GameState): GameState {
  if (!state.bivouac) return state;
  // The bivouac ends: from here a planet takes a new habit only if it holds none and has held none since.
  const heldSinceBivouac = activeHabits(state).map((h) => h.planet);
  return { ...state, bivouac: false, heldSinceBivouac, hive: foundedHive(state), honey: queenEffect(state.queen, 'startingHoney') };
}
