/**
 * Auto-swarm (08-rubedo.md, Automation): in an arc whose rules have
 * `autoSwarm`, the hive swarms by itself when honey is credited and the royal
 * jelly a swarm would pay has reached the player's threshold. Granted by the
 * arc, never bought. Pure.
 */
import { eq, floor, gte, type Num } from './num';
import { arcOf, arcRules } from './arc';
import { canSwarm, found, jellyGain, swarm } from './swarm';
import { buyQueenCheapest } from './queen';
import type { AutoSwarm, GameState } from './state';

/** Whether `threshold` is one auto-swarm can be set to: a non-negative whole number of royal jelly. */
export const isThreshold = (threshold: Num): boolean => gte(threshold, 0) && eq(floor(threshold), threshold);

/** The jelly the last swarm paid, or null before the first: what the Inspector suggests as the threshold. */
export function lastSwarmJelly(state: Pick<GameState, 'history'>): Num | null {
  for (let i = state.history.length - 1; i >= 0; i--) {
    const e = state.history[i]!;
    if (e.kind === 'swarm') return e.jelly;
  }
  return null;
}

/** Whether `setting` is one auto-swarm may take: any threshold one of the offered, and on only with a threshold. */
export const validAutoSwarm = (setting: AutoSwarm): boolean =>
  (setting.threshold === null || isThreshold(setting.threshold)) && !(setting.on && setting.threshold === null);

/**
 * Sets auto-swarm (when, `permits` says: tending with no report owed, or the
 * bivouac). Refused (the very same state) with a threshold that is neither
 * null nor `isThreshold` (`validAutoSwarm`), or turned on with no threshold.
 * It swarms nothing itself.
 */
export function setAutoSwarm(state: GameState, setting: AutoSwarm): GameState {
  if (!validAutoSwarm(setting)) return state;
  const { on, threshold } = state.autoSwarm;
  const same = on === setting.on && (threshold === null ? setting.threshold === null : setting.threshold !== null && eq(threshold, setting.threshold));
  return same ? state : { ...state, autoSwarm: setting };
}

/**
 * Auto-swarm, run where honey is credited (a visible session's end, a
 * breather's end, a report answered Working), before auto-buy: in an arc
 * whose rules have `autoSwarm`, with it on, the same swarm as the player's
 * (`swarm`, so refused with a report owed or outside tending) once
 * `jellyGain` reaches the threshold. It passes through the bivouac (spec 13):
 * buys Queen levels one at a time, the cheapest affordable first
 * (`buyQueenCheapest`), then founds the next hive. The report just made is
 * kept, recording the jelly paid as `swarmed`. Otherwise the very same state.
 */
export function autoSwarm(state: GameState, at: number): GameState {
  const { on, threshold } = state.autoSwarm;
  if (!arcRules(arcOf(state)).autoSwarm || !on || threshold === null || !canSwarm(state)) return state;
  const jelly = jellyGain(state);
  if (!gte(jelly, threshold)) return state;
  return { ...found(buyQueenCheapest(swarm(state, at))), report: state.report && { ...state.report, swarmed: jelly } };
}
