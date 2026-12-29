/**
 * The second hive's versions of the save. 57 (#602): auto-swarm is gone, and with it its setting; the slot for a second hive, which takes its place, is not
 * bought. 58 (#611): each hive keeps its slot. Which of two began first was
 * not kept, so they are put in the Heroes' order, one with none last.
 */
import { HERO_IDS } from '../engine/engine';
import { isPlain } from './shape';

export function withSecondSlot(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const { autoSwarm: _, ...kept } = state;
  return { ...kept, second: null };
}

/** Where a hive led by `hero` comes in the Heroes' order. */
const place = (hero: unknown): number => {
  const at = (HERO_IDS as readonly unknown[]).indexOf(isPlain(hero) ? hero.id : null);
  return at < 0 ? HERO_IDS.length : at;
};

export function withKeptSlots(state: unknown): unknown {
  if (!isPlain(state) || !isPlain(state.second)) return state;
  const { hive } = state.second;
  return { ...state, second: { ...state.second, slot: isPlain(hive) && place(hive.hero) < place(state.hero) ? 1 : 0 } };
}
