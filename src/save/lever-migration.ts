/**
 * Version 37 of the save (spec 09, Saves; #475): the seven levers replace
 * the hive's core, and the hive starts afresh on the shell it was attacking.
 * Apart from `migrations.ts` for its length. A state whose shell, seed,
 * Queen powers or orders don't fit is passed on for the shape check to
 * reject.
 */
import { AIMS, begin, begunWithRegnum, CONCEPTS, FLAGGED, isShellId, NO_VOWS, QUEEN_POWERS, type GameState, type Orders } from '../engine/engine';
import { decode, encode } from './codec';
import { isPlain } from './shape';

/** What the orders keep: the aim, the beeline to clear with it, and the walls kept. What was wanted of each caste is a new game's. */
function kept(orders: unknown): (Pick<Orders, 'aim' | 'beeline'> & Partial<Orders>) | null {
  if (!isPlain(orders) || !(AIMS as readonly unknown[]).includes(orders.aim)) return null;
  const was = isPlain(orders.beeline) ? orders.beeline : null;
  if (was !== null && !(AIMS as readonly unknown[]).includes(was.was)) return null;
  const { keep } = orders;
  return { aim: orders.aim, beeline: was, ...(keep === 'all' || typeof keep === 'number' ? { keep } : {}) } as Pick<Orders, 'aim' | 'beeline'> & Partial<Orders>;
}

/** `list` with only the concepts there still are. */
const known = (list: unknown, among: readonly string[]): unknown => (Array.isArray(list) ? list.filter((c) => among.includes(c)) : list);

/**
 * A version 36 state at version 37. What the attempt held goes (honey,
 * ground, bees, buildings, strength, combs, propolis), and the engine begins
 * it again on the same shell from the same seed, bound to no vow, with the
 * Queen's brood and honey and Regnum's cells; the plate of an attempt begun
 * again is owed. A session, breather or report under way goes on, without
 * the start it kept, which counted a hive that is no more. Everything real
 * time earned, the ladder, the jelly and the Queen powers are not touched.
 */
export function withLevers(state: unknown): unknown {
  if (!isPlain(state) || !isPlain(state.ladder) || !isPlain(state.map) || !isPlain(state.queen) || !isPlain(state.planetTime)) return state;
  const { shell, defeats } = state.ladder;
  const { seed } = state.map;
  const { queen } = state;
  const orders = kept(state.orders);
  if (!isShellId(shell) || !Array.isArray(defeats) || !defeats.every(isPlain) || typeof seed !== 'number' || orders === null || !QUEEN_POWERS.every((p) => typeof queen[p] === 'number')) return state;
  const { strength: _strength, sites: _sites, buildingLevels: _levels, propolisHeld: _held, ...rest } = state;
  const begun = begin({ map: { seed }, queen: queen as unknown as GameState['queen'], orders }, shell, NO_VOWS);
  const afresh = begunWithRegnum({ ...(decode(rest) as GameState), ...begun, vows: NO_VOWS });
  const unstarted = (holder: unknown): unknown => (isPlain(holder) ? (({ half: _half, from: _from, ...others }) => others)(holder) : holder);
  const { grimoire } = state;
  return {
    ...(encode(afresh) as object),
    session: isPlain(state.session) ? { ...(unstarted(state.session) as object), from: null } : state.session,
    report: unstarted(state.report),
    grimoire: isPlain(grimoire) ? { ...grimoire, seen: known(grimoire.seen, CONCEPTS), flagged: known(grimoire.flagged, FLAGGED) } : grimoire,
    beganAgain: 'owed',
  };
}
