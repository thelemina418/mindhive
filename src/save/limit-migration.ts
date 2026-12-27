/** Version 55 of the save (#580): how far the two arms may raise unrest, in place of whether they stop at the thorns. A hive that stopped at them still does; any other has no limit. */
import { isPlain } from './shape';

export function withLimit(state: unknown): unknown {
  if (!isPlain(state) || !isPlain(state.orders)) return state;
  const { halt, ...orders } = state.orders;
  return { ...state, orders: { ...orders, limit: halt === true ? 'thorns' : null } };
}
