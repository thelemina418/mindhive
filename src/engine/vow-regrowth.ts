/**
 * The Regrowth vow (spec 17, #195; GLOSSARY: Vow): its definition for the
 * registry (`VOWS` in vows.ts), and the regrowth the engine's time loop runs.
 * Bound by it, every qliphah regrows `TUNING.vows.Regrowth.share` of its
 * resistance per hour the hive produces (focus, breathers), never past its
 * full resistance, so each conquest is a race. Fulfilled, qi beyond a
 * resistance carries into the next target (`carries`, read by `absorb` and
 * the hidden-focus hold). Imports only types from vows.ts, which imports this.
 */
import type { VowDef } from './vows';
import { keyOf, type CellKey } from './hive';
import { add, gt, max, mul, sub, ZERO, type Num } from './num';
import { TUNING } from './tuning';
import type { GameState } from './state';

export const REGROWTH: VowDef = {
  id: 'Regrowth',
  hardship: 'every qliphah regrows a share of its resistance while the hive produces',
  reward: 'qi beyond a resistance carries into the next target',
  effect: {},
  fulfilled: {},
};

/** Whether the hive is bound by Regrowth. */
const regrows = (state: Pick<GameState, 'vows'>): boolean => state.vows.taken.includes('Regrowth');

/** Whether Regrowth's fulfilled reward acts in this hive: qi beyond a resistance carries into the next target. */
export const carries = (state: Pick<GameState, 'vows'>): boolean => state.vows.rewards.includes('Regrowth');

/** The qi/s the qliphah at `cell` regrows while the hive produces: its resistance × the share per hour; none unbound or not a qliphah. */
export function regrowing(state: Pick<GameState, 'vows' | 'hive'>, cell: CellKey): Num {
  const at = state.hive.cells[cell];
  if (!regrows(state) || at?.kind !== 'sealed') return ZERO;
  return mul(at.resistance, TUNING.vows.Regrowth.share / 3600);
}

/**
 * `state` after `seconds` of production: every qliphah's absorbed qi falls by
 * what it regrows (`regrowing`), never below none, the target's after
 * `gained` (the qi diverted into it meanwhile) is added. Unbound, only the
 * target's `gained` is added, as before the vow.
 */
export function regrown(state: GameState, seconds: number, gained: Num = ZERO): GameState {
  const target = state.hive.target ? keyOf(state.hive.target) : null;
  if (!regrows(state)) {
    if (!target || !gt(gained, 0)) return state;
    return { ...state, absorbed: { ...state.absorbed, [target]: add(state.absorbed[target] ?? ZERO, gained) } };
  }
  const absorbed: Record<CellKey, Num> = { ...state.absorbed };
  const keys = new Set([...Object.keys(absorbed), ...(target ? [target] : [])]);
  for (const k of keys) {
    const at = state.hive.cells[k];
    if (at?.kind !== 'sealed') continue;
    const net = sub(k === target ? gained : ZERO, mul(regrowing(state, k), seconds));
    const now = max(ZERO, add(absorbed[k] ?? ZERO, net));
    if (gt(now, 0)) absorbed[k] = now;
    else delete absorbed[k];
  }
  return { ...state, absorbed };
}
