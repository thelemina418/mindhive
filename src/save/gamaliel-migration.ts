/**
 * Version 42 of the save (spec 09, Demons; #483): Gamaliel's own holds and
 * surges, and a Vepar with no clock of its own, since it sends
 * with her surges. Apart from `migrations.ts` for its length. What doesn't
 * fit is passed on for the shape check to reject.
 */
import { vigilSteps } from './vigil-migration';
import { unrestOf, demonsOf, huskTakes, isShellId, regnumReach, shellById } from '../engine/engine';
import { MAGIC_HOLDS } from './magic-migration';
import { attemptOn, reheld, sending } from './reheld';
import { isPlain, type Plain } from './shape';

/** The wax one of Gamaliel's husks took before version 42, at no unrest and × a step. */
const TOOK = { takes: 40, harder: 1.13 };

/** Gamaliel's wax as many walls as it was, at her unrest on the ground it stands on: a husk of hers takes more now, and three walls laid by hand would else be none. */
function rewalled(state: Plain): unknown {
  const on = attemptOn(state, 'gamaliel');
  if (on === null || !isPlain(state.wax) || !isPlain(state.vows) || on.shell.surges === null) return state.wax;
  const regnum = Array.isArray(state.regnum) ? state.regnum.filter((k): k is string => typeof k === 'string' && k in on.cells) : [];
  const unrest = unrestOf(on.shell, on.cells, regnumReach(on.shell, regnum)) + vigilSteps(state.vows);
  const by = huskTakes(on.shell.surges, unrest) / Math.round(TOOK.takes * TOOK.harder ** unrest);
  return Object.fromEntries(Object.entries(state.wax).map(([key, wax]) => [key, typeof wax === 'number' ? wax * by : wax]));
}

/** `husks` with the clocks of demons that still keep one: a Halphas's. */
function clocked(state: Plain, husks: unknown): unknown {
  if (!isPlain(husks) || !isPlain(husks.demons) || !isPlain(state.ladder) || !isShellId(state.ladder.shell)) return husks;
  const kinds = demonsOf(shellById(state.ladder.shell));
  return { ...husks, demons: Object.fromEntries(Object.entries(husks.demons).filter(([key]) => kinds[key] === 'halphas')) };
}

/**
 * A version 41 state at version 42. The hive plays on where it stood, on the
 * honey and bees it has; on Gamaliel each cell of hers keeps the share of its
 * hold it had, each of the hive's the walls it had, and her next surge comes
 * no later than her surges come now. Her demons stand on their new sites.
 */
export function withDemonRules(state: unknown): unknown {
  if (!isPlain(state)) return state;
  return { ...state, map: reheld(state, 'gamaliel', MAGIC_HOLDS), wax: rewalled(state), husks: clocked(state, sending(state, 'gamaliel')) };
}
