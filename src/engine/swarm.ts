/**
 * Swarm (06-albedo.md, Swarm): the prestige reset. The hive is refounded from
 * a seed derived from the current one and royal jelly is paid out; real-life
 * progress is never touched (ADR 0002). Pure.
 */
import { add, floor, gt, log10, mul, ZERO, type Num } from './num';
import { TUNING } from './catalogue';
import { generateHive, nextSeed } from './generate';
import type { Planet } from './hive';
import type { GameState, SwarmEntry } from './state';

/** One line of the swarm's ledger: its copy, and the part of the state it names. */
export interface SwarmItem {
  /** The confirmation's words for it (progression-map.md, Swarm). */
  readonly label: string;
  readonly of: (state: GameState) => unknown;
}

/**
 * What a swarm resets and what it keeps, in the words of progression-map.md.
 * The one table the confirmation renders and the swarm tests check the action
 * against, so the two cannot disagree. Every reset item is back to a fresh
 * game's value after a swarm; every kept item is unchanged, but royal jelly,
 * which the swarm adds to.
 */
export const SWARM: { readonly resets: readonly SwarmItem[]; readonly keeps: readonly SwarmItem[] } = {
  resets: [
    { label: 'Honey', of: (s) => s.honey },
    { label: 'Tide', of: (s) => s.tide },
    { label: 'Placement', of: (s) => s.hive.contents },
    { label: 'Conquests, except sanctums', of: (s) => s.hive.conquered },
    { label: 'Zodiac purchases', of: (s) => s.zodiac },
    { label: 'Sigil allowance', of: (s) => s.hive.allowance.sigils },
  ],
  keeps: [
    { label: 'Planet levels', of: (s) => s.planetTime },
    { label: 'Attunements', of: (s) => s.habits },
    { label: 'Lifetime flow time', of: (s) => s.credited },
    { label: 'Unsealed planets', of: (s) => s.unsealed },
    { label: 'Royal jelly', of: (s) => s.royalJelly },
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
  const j = TUNING.jelly;
  const weight = conquered.length * j.conquest + conquered.filter((k) => sites.has(k)).length * j.sanctum;
  const log = gt(state.hiveHoney, 1) ? log10(state.hiveHoney) : ZERO;
  // A hair added before rounding down, so a whole product the float arithmetic just misses still counts.
  return floor(add(mul(weight, add(1, log.div(j.logDivisor))), 1e-9));
}

/**
 * Swarms at `at`: refused (the very same state) unless `canSwarm`. Pays
 * `jellyGain` into royal jelly, counts the swarm, founds the next hive from a
 * seed derived from this one (`nextSeed`), in the arc the new count gives,
 * with every unsealed planet's sanctum an ordinary qliphah. Honey, hive honey,
 * Tide, absorbed qi, sign levels and the report are cleared, and the swarm
 * joins the history. Everything else, real-life progress above all, is kept.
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
    hive: generateHive(seed, swarms, state.unsealed),
    honey: ZERO,
    hiveHoney: ZERO,
    tide: ZERO,
    absorbed: {},
    zodiac: {},
    report: null,
    history: [...state.history, entry],
  };
}
