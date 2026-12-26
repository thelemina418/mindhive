/**
 * The next bee a building trains, in words (#503): read in its caste's
 * settings (`Buildings.tsx`). Pure.
 */
import { nextTrained, type BuildingKind, type GameState } from '../engine/engine';
import { D, fmt } from '../engine/num';
import { timer } from './format';

/** Below this many seconds a bee, a building's training is read as a rate: a clock would only flicker. */
const STEADY = 4;

/** `next in 0:12`; `one every 2 s` where they come too quickly to count down; or why none is coming. */
export function nextWords(state: GameState, kind: Exclude<BuildingKind, 'heart'>): string {
  const next = nextTrained(state, kind);
  if ('seconds' in next) return next.each < STEADY ? `one every ${fmt(D(Math.max(0.1, next.each)))} s` : `next in ${timer(next.seconds)}`;
  if (next.waits === 'queue') return `after the ${next.after}`;
  return { room: 'no room for more', wanted: 'no more wanted', worker: 'waits for a worker' }[next.waits];
}
