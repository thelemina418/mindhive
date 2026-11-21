/**
 * The Goal line (03-cadence.md): the first not-done item on the arc's fixed
 * priority list. Re-evaluated from the state alone, so undoing a condition
 * brings an earlier Goal back.
 */
import { hexOf, keyOf, ring, type Hive } from './hive';
import { hiveRates } from './routing';

/** What a Goal is judged from: the layout, for now. */
type Judged = { readonly hive: Hive };

export interface GoalItem {
  /** The Goal line's copy, naming a thing the player can see. */
  readonly text: string;
  readonly done: (state: Judged) => boolean;
}

/** Whether some Sol has a route to the Heart. */
const solReachesHeart = (state: Judged): boolean =>
  hiveRates(state).routes.some((r) => {
    const content = state.hive.contents[keyOf(r.source)];
    return r.cells !== null && content?.kind === 'glyph' && content.variety === 'Sol';
  });

/** Whether a ring-1 cell, a shell beside the Heart, has been conquered. */
const shellConquered = (state: Judged): boolean => state.hive.conquered.some((k) => ring(hexOf(k)) === 1);

/** Not yet reachable: its condition arrives with a later spec (04 conquest onward). */
const later = (): boolean => false;

/**
 * Nigredo's priority list. Items after the first cannot be completed until
 * spec 04 and later, but are listed so the line never runs out.
 */
export const NIGREDO_GOALS: readonly GoalItem[] = [
  { text: 'Place Sol where its qi reaches the Heart', done: solReachesHeart },
  { text: 'Conquer the shell beside the Heart', done: shellConquered },
  { text: 'Reach the ☿ sanctum', done: later },
  { text: 'Unseal ☿', done: later },
  { text: 'Reach the ♀ sanctum', done: later },
  { text: 'Unseal ♀', done: later },
  { text: 'Swarm', done: later },
];

/** The one Goal to show now: the first not-done item, or the last when all are done. */
export function goal(state: Judged): string {
  return (NIGREDO_GOALS.find((g) => !g.done(state)) ?? NIGREDO_GOALS[NIGREDO_GOALS.length - 1]!).text;
}
