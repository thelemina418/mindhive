/**
 * What the bees are seen doing (ADR 0025, Motion: every motion is something
 * happening). The simulation plays in whole one-second steps, and each
 * motion on the map is a step's work landing, found by comparing the state
 * with the last step seen, never by a clock of the map's own:
 *
 *   a soldier jabs   her cell across its edge lost hold in the step
 *   a builder taps   work was done on its cell, or on the building there
 *   a worker pulses  its cell made another coin of honey
 *   a nurse pulses   another coin of bees hatched
 *
 * Each is a count that goes up by one when it happens (`beatOf`); the map
 * plays one short motion each time a mark's count changes (map-motion.css),
 * and none under reduced motion. Slowed to a beat that can be read: a step
 * beats no sooner than `BEAT_MS` of wall time after the last (the hive
 * played faster than the clock skips steps, it never queues them), and
 * honey and bees are counted in coins of 1, 10, 100…, the smallest a cell
 * (or the brood) takes `COIN_SECONDS` or longer to make. In tending the hive
 * is still, and so is the map. Pure: the map keeps the last answer.
 */
import { harvestOrderOf, hatchingNow, honeyPerWorker, posts, shellOf, type GameState } from '../engine/engine';

/** The least wall time between two beats, ms: the simulation's own step, a little under, so a frame's jitter never drops one. */
export const BEAT_MS = 900;
/** The least seconds of play a coin of honey or of bees takes to make. */
export const COIN_SECONDS = 2;

/** A coin's count: how far toward the next (0–1), and how many were made. */
interface Coins {
  readonly phase: number;
  readonly n: number;
}

export interface Beats {
  readonly shell: string;
  /** The step last seen, and the wall ms it was seen at. */
  readonly played: number;
  readonly at: number;
  /** Her cells' holds, and the work done on each cell and building, at that step. */
  readonly holds: Readonly<Record<string, number>>;
  readonly work: Readonly<Record<string, number>>;
  readonly hatchedBy: number;
  /** The counts: strikes landed on each cell of hers, work landed on each held cell, coins of honey made by each, and coins of bees hatched. */
  readonly struck: ReadonlyMap<string, number>;
  readonly built: ReadonlyMap<string, number>;
  readonly made: ReadonlyMap<string, Coins>;
  readonly hatched: Coins;
}

/** The coin a rate (a second) is counted in: 1, or the least power of ten that takes `COIN_SECONDS` to make. */
export const coinOf = (rate: number): number => Math.max(1, 10 ** Math.ceil(Math.log10(Math.max(rate, 1e-9) * COIN_SECONDS)));

const holdsOf = (state: GameState): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const [key, cell] of Object.entries(state.map.cells)) if (cell.side === 'shell') out[key] = cell.hold.toNumber();
  return out;
};

/** The work done on each cell and on the building there, as one number that only rises as work lands. */
const workOf = (state: GameState): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const levels of [state.levels, state.buildingLevels]) for (const [key, l] of Object.entries(levels)) out[key] = (out[key] ?? 0) + l.level * 1e9 + l.work;
  return out;
};

const coined = (was: Coins | undefined, more: number): Coins => {
  const phase = (was?.phase ?? 0) + more;
  return phase >= 1 ? { phase: phase % 1, n: (was?.n ?? 0) + 1 } : { phase, n: was?.n ?? 0 };
};

/** The beats at wall time `now` (ms), after `last` (null at the first frame). */
export function beat(last: Beats | null, state: GameState, now: number): Beats {
  const { played, tally } = state.hive;
  const shell = shellOf(state).id;
  if (last === null || last.shell !== shell || played < last.played)
    return { shell, played, at: now - BEAT_MS, holds: holdsOf(state), work: workOf(state), hatchedBy: tally.hatched, struck: new Map(), built: new Map(), made: new Map(), hatched: { phase: 0, n: 0 } };
  if (played === last.played || now - last.at < BEAT_MS) return last;
  const steps = played - last.played;
  const holds = holdsOf(state);
  const struck = new Map(last.struck);
  for (const [key, hold] of Object.entries(holds)) if (hold < (last.holds[key] ?? hold)) struck.set(key, (struck.get(key) ?? 0) + 1);
  const work = workOf(state);
  const built = new Map(last.built);
  for (const [key, w] of Object.entries(work)) if (w > (last.work[key] ?? 0)) built.set(key, (built.get(key) ?? 0) + 1);
  const made = new Map<string, Coins>();
  const at = posts(state);
  const each = honeyPerWorker(state.strength);
  for (const { key, worth } of harvestOrderOf(state)) {
    // A cell's honey a second, as `cellHoneyRate` has it, the harvest read once for them all.
    const rate = (at[key]?.workers ?? 0) * worth * each;
    if (rate > 0) made.set(key, coined(last.made.get(key), (rate * steps) / coinOf(rate)));
  }
  const hatched = coined(last.hatched, Math.max(0, tally.hatched - last.hatchedBy) / coinOf(hatchingNow(state)));
  return { shell, played, at: now, holds, work, hatchedBy: tally.hatched, struck, built, made, hatched };
}

/** How many times the bees of a mark have been seen at their work: 0 before the first, and while the mark travels. */
export function beatOf(b: Beats, m: { readonly caste: string; readonly post: string; readonly edge: string | null; readonly path: readonly string[] }): number {
  if (m.path.length > 0) return 0;
  if (m.caste === 'soldier' || m.caste === 'champion') return m.edge === null ? 0 : (b.struck.get(m.edge) ?? 0);
  if (m.caste === 'builder') return b.built.get(m.post) ?? 0;
  if (m.caste === 'worker') return b.made.get(m.post)?.n ?? 0;
  if (m.caste === 'nurse') return b.hatched.n;
  return 0;
}
