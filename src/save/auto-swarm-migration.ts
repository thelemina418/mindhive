/** Version 54 of the save (#577): auto-swarm is a setting of its own, off until the player turns it on, and a shell is always marked. A save with none marked marks the highest open. */
import { isPlain } from './shape';

export const withAutoSwarm = (state: unknown): unknown => (isPlain(state) ? { ...state, autoSwarm: false, mark: state.mark === 'none' ? 'highest' : state.mark } : state);
