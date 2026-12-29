/**
 * Version 62 of the save (spec 09, Made exact: one vow, in rising levels;
 * #623). The three vows become one. A defeat keeps the levels of the vows it
 * fell under added up, no higher than the last level: three taken at I are
 * the vow at III, so what a shell was taken under still counts and an
 * achievement won stays won. A hive under way plays on with none, as its
 * ground was laid without one, and a vow chosen for the next stands taken.
 * What an older migration wrote with today's engine has one vow already, and
 * what doesn't fit is passed on for the shape check to reject.
 */
import { VOW_LEVELS } from '../engine/engine';
import { isPlain, type Plain } from './shape';
import { isLeveled } from './vigil-migration';

/** The levels of `vows` added up; vows that aren't as they were. */
const level = (vows: unknown): unknown => (isLeveled(vows) ? Math.min(VOW_LEVELS, Object.values(vows).reduce((n, x) => n + x, 0)) : vows);

/** A defeat or a completion with one vow. */
export const fell = (d: unknown): unknown => {
  if (!isPlain(d)) return d;
  const { vows, ...rest } = d;
  return vows === undefined ? rest : { ...rest, vow: level(vows) };
};
const each = (list: unknown): unknown => (Array.isArray(list) ? list.map(fell) : list);

/** What a hive keeps of its own, at work or at rest: bound to none, the next as it was chosen, and no demon on its way back. */
const hiveOf = ({ vows, nextVows, ...own }: Plain): Plain => ({ ...own, ...(vows === undefined ? {} : { vow: isLeveled(vows) ? 0 : vows }), ...(nextVows === undefined ? {} : { nextVow: isLeveled(nextVows) ? Object.keys(nextVows).length > 0 : nextVows }), hive: isPlain(own.hive) ? { ...own.hive, returning: {} } : own.hive });

export function withOneVow(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const { ladder, second } = state;
  return {
    ...hiveOf(state),
    ...(isPlain(ladder) ? { ladder: { ...ladder, defeats: each(ladder.defeats), completions: each(ladder.completions) } } : {}),
    ...(isPlain(second) && isPlain(second.hive) ? { second: { ...second, hive: hiveOf(second.hive) } } : {}),
  };
}
