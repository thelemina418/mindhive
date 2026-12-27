/** Version 53 of the save (#563): the orders say whether the two arms stop at the thorns. No older hive did. */
import { isPlain } from './shape';

export const withHalt = (state: unknown): unknown => (isPlain(state) && isPlain(state.orders) ? { ...state, orders: { ...state.orders, halt: false } } : state);
