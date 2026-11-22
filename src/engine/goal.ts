/**
 * The Goal line (03-cadence.md): the first not-done item on the arc's fixed
 * priority list. Re-evaluated from the state alone, so undoing a condition
 * brings an earlier Goal back.
 */
import { arcOf } from './arc';
import type { BuiltArc } from './catalogue';
import { hexOf, keyOf, OPENING_DIRECTION, ring, type Hive, type Planet } from './hive';
import { isTargetable } from './target';
import { hiveRates } from './routing';

/** What a Goal is judged from: the layout, the unsealed planets and the swarm count (which gives the arc). */
type Judged = { readonly hive: Hive; readonly unsealed: readonly Planet[]; readonly swarms: number };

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

/**
 * Whether a ring-1 cell, a shell beside the Heart, has been conquered, or
 * opened by the Queen row's starting kit: any open ring-1 cell but the
 * opening one.
 */
const shellConquered = (state: Judged): boolean =>
  Object.entries(state.hive.cells).some(([k, c]) => c.kind === 'open' && ring(hexOf(k)) === 1 && k !== keyOf(OPENING_DIRECTION));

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
    Object.entries(state.hive.cells).some(([k, c]) => c.kind === 'sealed' && c.sanctum === planet && isTargetable(state.hive, hexOf(k)));

/** Whether the hive has swarmed at least once. */
const swarmed = (state: Judged): boolean => state.swarms >= 1;

/** Nigredo's priority list. Its last item, `Swarm`, is done once the hive has swarmed. */
const NIGREDO_GOALS: readonly GoalItem[] = [
  { text: 'Place Sol where its qi reaches the Heart', done: solReachesHeart },
  { text: 'Conquer the shell beside the Heart', done: shellConquered },
  { text: 'Reach the ☿ sanctum', done: sanctumReached('Mercury') },
  { text: 'Unseal ☿', done: unsealed('Mercury') },
  { text: 'Reach the ♀ sanctum', done: sanctumReached('Venus') },
  { text: 'Unseal ♀', done: unsealed('Venus') },
  { text: 'Swarm', done: swarmed },
];

/** Each arc's priority list. Albedo holds Nigredo's until spec 06 gives it its own. */
export const GOALS: Readonly<Record<BuiltArc, readonly GoalItem[]>> = {
  Nigredo: NIGREDO_GOALS,
  Albedo: NIGREDO_GOALS,
};

/** The one Goal to show now: the first not-done item of the arc's list, or the last when all are done. */
export function goal(state: Judged): string {
  const list = GOALS[arcOf(state)];
  return (list.find((g) => !g.done(state)) ?? list[list.length - 1]!).text;
}
