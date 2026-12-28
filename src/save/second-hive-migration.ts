/** Version 57 of the save (#602): auto-swarm is gone, and with it its setting; the slot for a second hive, which takes its place, is not bought. */
import { isPlain } from './shape';

export function withSecondSlot(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const { autoSwarm: _, ...kept } = state;
  return { ...kept, second: null };
}
