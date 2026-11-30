/**
 * Swarm (06-albedo.md, Swarm): the hive is refounded from
 * a seed derived from the current one and royal jelly is paid out; real-life
 * progress is never touched (ADR 0002). Pure.
 */
import { add, floor, gt, log10, mul, ZERO, type Num } from './num';
import { TUNING } from './catalogue';
import { generateHive, nextSeed } from './generate';
import { DIRECTIONS, keyOf, OPENING_DIRECTION, type Hive, type Planet } from './hive';
import { queenEffect } from './queen';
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
    { label: 'Sigil allowance not bought with jelly', part: (s) => s.hive.allowance.sigils },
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

/** Whether the player can swarm now: ☿ and ♀ unsealed, in tending, with no honesty report owed. */
export const canSwarm = (state: GameState): boolean =>
  swarmUnsealed(state.unsealed) && state.session.mode === 'tending' && !state.honesty;

/**
 * The royal jelly a swarm now would pay: floor((conquests + 5 × sanctums) ×
 * (1 + log10(hive honey) / 10)). Conquests are the cells conquered in this
 * hive; sanctums are those on a sanctum's cell, an already-unsealed planet's
 * included. Hive honey below 1 counts as none.
 */
export function jellyGain(state: Pick<GameState, 'hive' | 'hiveHoney'>): Num {
  const { conquered, sanctums } = state.hive;
  const sites = new Set(Object.values(sanctums));
  const weights = TUNING.jelly;
  const weight = conquered.length * weights.conquest + conquered.filter((k) => sites.has(k)).length * weights.sanctum;
  const log = gt(state.hiveHoney, 1) ? log10(state.hiveHoney) : ZERO;
  // A hair added before rounding down, so a whole product the float arithmetic just misses still counts.
  return floor(add(mul(weight, add(1, log.div(weights.logDivisor))), 1e-9));
}

/**
 * `hive` with the Queen row's starting kit and permanent Conduit applied: the
 * first `kit` ring-1 cells in DIRECTIONS order, skipping the opening cell and
 * any sanctum's, opened empty and left out of `conquered` (so of jelly), and
 * the sigil allowance set to the permanent Conduit.
 */
function furnish(hive: Hive, queen: GameState['queen']): Hive {
  const kit = queenEffect(queen, 'kit').toNumber();
  const conduit = queenEffect(queen, 'conduit').toNumber();
  const sites = new Set(Object.values(hive.sanctums));
  const cells = { ...hive.cells };
  DIRECTIONS.map(keyOf)
    .filter((k) => k !== keyOf(OPENING_DIRECTION) && !sites.has(k) && cells[k]?.kind === 'sealed')
    .slice(0, kit)
    .forEach((k) => (cells[k] = { kind: 'open' }));
  const sigils = conduit > 0 ? { ...hive.allowance.sigils, Conduit: conduit } : hive.allowance.sigils;
  return { ...hive, cells, allowance: { ...hive.allowance, sigils } };
}

/**
 * Swarms at `at`: refused (the very same state) unless `canSwarm`. Pays
 * `jellyGain` into royal jelly, counts the swarm, founds the next hive from a
 * seed derived from this one (`nextSeed`), in the arc the new count gives,
 * with every unsealed planet's sanctum an ordinary qliphah and the ♄ sanctum
 * mapped once the jelly paid in all, this swarm's included, reaches
 * `saturnJelly`, its Supernals cell open once the Abyss is crossed, then furnishes it
 * from the Queen row: its starting kit, permanent Conduit and starting honey.
 * Hive honey, Tide, absorbed qi, sign and decan levels and the report are cleared, and
 * the swarm joins the history. Everything else, real-life progress and the
 * Queen row above all, is kept.
 */
export function swarm(state: GameState, at: number): GameState {
  if (!canSwarm(state)) return state;
  const jelly = jellyGain(state);
  const swarms = state.swarms + 1;
  const seed = nextSeed(state.seed, swarms);
  const entry: SwarmEntry = { kind: 'swarm', at, jelly, swarms };
  return {
    ...state,
    seed,
    swarms,
    royalJelly: add(state.royalJelly, jelly),
    hive: furnish(generateHive(seed, swarms, state.unsealed, add(jellyPaid(state), jelly), state.abyssCrossed), state.queen),
    honey: queenEffect(state.queen, 'startingHoney'),
    hiveHoney: ZERO,
    tide: ZERO,
    absorbed: {},
    zodiac: {},
    decans: {},
    report: null,
    history: [...state.history, entry],
  };
}
