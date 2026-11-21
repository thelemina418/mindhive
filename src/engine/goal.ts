/**
 * The Goal line (03-cadence.md): the first not-done item on the arc's fixed
 * priority list. Re-evaluated from the state alone, so undoing a condition
 * brings an earlier Goal back.
 */
import { hexOf, keyOf, neighbours, ring, type Hive, type Planet } from './hive';
import { hiveRates } from './routing';

/** What a Goal is judged from: the layout and the unsealed planets. */
type Judged = { readonly hive: Hive; readonly unsealed: readonly Planet[] };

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

/** Whether `planet` is unsealed: its sanctum conquered. */
const unsealed =
  (planet: Planet) =>
  (state: Judged): boolean =>
    state.unsealed.includes(planet);

/**
 * Whether `planet`'s sanctum is reached: its cell borders an open cell or the
 * Heart, so it can be targeted. Done for good once the planet is unsealed.
 */
const sanctumReached =
  (planet: Planet) =>
  (state: Judged): boolean =>
    unsealed(planet)(state) ||
    Object.entries(state.hive.cells).some(
      ([k, c]) =>
        c.kind === 'sealed' &&
        c.sanctum === planet &&
        neighbours(hexOf(k)).some((n) => {
          const kind = state.hive.cells[keyOf(n)]?.kind;
          return kind === 'open' || kind === 'heart';
        }),
    );

/** Not yet reachable: Swarm arrives with spec 06. */
const later = (): boolean => false;

/**
 * Nigredo's priority list. `Swarm` cannot be completed until spec 06, but is
 * listed so the line never runs out.
 */
export const NIGREDO_GOALS: readonly GoalItem[] = [
  { text: 'Place Sol where its qi reaches the Heart', done: solReachesHeart },
  { text: 'Conquer the shell beside the Heart', done: shellConquered },
  { text: 'Reach the ☿ sanctum', done: sanctumReached('Mercury') },
  { text: 'Unseal ☿', done: unsealed('Mercury') },
  { text: 'Reach the ♀ sanctum', done: sanctumReached('Venus') },
  { text: 'Unseal ♀', done: unsealed('Venus') },
  { text: 'Swarm', done: later },
];

/** The one Goal to show now: the first not-done item, or the last when all are done. */
export function goal(state: Judged): string {
  return (NIGREDO_GOALS.find((g) => !g.done(state)) ?? NIGREDO_GOALS[NIGREDO_GOALS.length - 1]!).text;
}
