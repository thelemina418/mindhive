/**
 * Version 61 of the save (spec 09, Pollen and abilities; #486): the abilities
 * a hive has taken, none in any older one, the hive at rest among them. What
 * doesn't fit is passed on for the shape check to reject.
 */
import { isPlain } from './shape';

export function withAbilitiesTaken(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const { second } = state;
  return { ...state, abilities: [], second: isPlain(second) && isPlain(second.hive) ? { ...second, hive: { ...second.hive, abilities: [] } } : second };
}
