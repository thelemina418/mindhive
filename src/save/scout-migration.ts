/**
 * Version 27 of the save (spec 06, Between shells; ADR 0027; #443): the
 * pause between attempts retired, the next attempt planned in tending.
 * Apart from `migrations.ts` for its length. Each step passes on what it
 * does not recognise, for the shape check to reject.
 */
import { begin, isPlanet, isShellId, PLANETS, QUEEN_POWERS, type GameState, type Orders, type Queen } from '../engine/engine';
import { D } from '../engine/num';
import { encode } from './codec';
import { isPlain, type Plain } from './shape';
import { isOldVows, vowsOfOld } from './vigil-migration';

/** The field that held the pause between attempts before version 27: the shell chosen there and the vows taken. */
const OLD_PAUSE = 'bivouac';

/** The field that held the planets that had taken a habit since that pause. */
const OLD_HELD = 'heldSinceBivouac';

/** The Grimoire's entries for what version 27 retired: the pause itself and the jelly a fallen shell paid over time. */
const RETIRED_ENTRIES: readonly unknown[] = ['Bivouac', 'Tribute'];

/** The flags version 27 no longer keeps: the retired entries', and the vows', which the defeats now show. */
const RETIRED_FLAGS: readonly unknown[] = ['Tribute', 'Vow'];

/** Nothing of version 27's counted: written under a tally, never over it. */
const NEW_COUNTS = encode({ reliquaries: 0, reliquaryJelly: 0, reliquaryHoney: D(0), completionJelly: 0 } as unknown as GameState) as Plain;

/** `holder`'s tally with version 27's counts written under it. */
function counted(holder: unknown): unknown {
  if (!isPlain(holder) || !isPlain(holder.tally)) return holder;
  return { ...holder, tally: { ...NEW_COUNTS, ...holder.tally } };
}

/** The hive's life with its tally counted, and no reliquary taken in the attempt. */
const lived = (hive: unknown): unknown => (isPlain(hive) ? { reliquaries: [], ...(counted(hive) as Plain) } : hive);

/** A session or report with its start's tally counted, and no half (none was kept before version 27). */
function started(holder: unknown): unknown {
  if (!isPlain(holder) || !isPlain(holder.from)) return holder;
  return { ...holder, from: counted(holder.from) };
}

/** `list` without the entries of `gone`. */
const without = (list: unknown, gone: readonly unknown[]): unknown => (Array.isArray(list) ? list.filter((c) => !gone.includes(c)) : list);

/**
 * A version 26 state at version 27. A save in the pause between attempts
 * swarms at once, on load, to the shell it had chosen, with the vows taken
 * there (bound, and kept for the next) and its purchases, on the layout it
 * already showed; the planets held since the swarm are those holding a habit
 * now. A save in an attempt keeps it, its vows bound and none taken for the
 * next. Either way the scout follows the highest open shell, the kit is
 * empty, nothing is waiting to re-attune, no completion or reliquary is
 * recorded, and the Grimoire's retired entries go. The royal jelly already
 * paid is kept.
 */
export function withScout(state: unknown): unknown {
  if (!isPlain(state) || !isPlain(state.ladder)) return state;
  const { [OLD_PAUSE]: pause, [OLD_HELD]: held, ...rest } = state;
  const ladder = { completions: [], reliquaries: {}, ...state.ladder };
  const grimoire = isPlain(state.grimoire) ? { ...state.grimoire, seen: without(state.grimoire.seen, RETIRED_ENTRIES), flagged: without(state.grimoire.flagged, RETIRED_FLAGS) } : state.grimoire;
  // Each new field is written under what is there, never over it, as the migrations before do (`begunAgain`).
  const common = { attuning: {}, scout: 'highest', kit: [], nextVows: [], heldSinceSwarm: held, ...rest, ladder, grimoire, hive: lived(state.hive), session: started(state.session), report: started(state.report) };
  return isPlain(pause) ? swarmed(common, pause) : common;
}

/** `state` swarmed to the shell `pause` had chosen, with its vows and the Queen's purchases (`begin`); a shape that doesn't fit is passed on. */
function swarmed(state: Plain, pause: Plain): unknown {
  const { shell, vows } = pause;
  const { queen, map, orders, habits } = state;
  if (!isShellId(shell) || !isOldVows(vows) || !isPlain(queen) || !QUEEN_POWERS.every((p) => typeof queen[p] === 'number')) return state;
  if (!isPlain(map) || typeof map.seed !== 'number' || !isPlain(orders) || !Array.isArray(habits)) return state;
  const begun = begin({ map: { seed: map.seed }, queen: queen as unknown as Queen, orders: { aim: orders.aim, beeline: null } as Pick<Orders, 'aim' | 'beeline'> }, shell, vowsOfOld(vows));
  const holding = PLANETS.filter((p) => habits.some((h: unknown) => isPlain(h) && h.archived === false && isPlanet(h.planet) && h.planet === p));
  return { ...state, ...(encode(begun as unknown as GameState) as object), ladder: { ...(state.ladder as Plain), shell }, vows, nextVows: vows, heldSinceSwarm: holding };
}
