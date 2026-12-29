/**
 * Version 41 of the save (spec 09, What lasts; Saves; #480): a Queen power a
 * lever in place of Fecund, Viaticum and Quickening, whose royal jelly is
 * paid back, and the shell the next swarm goes to marked, where it was
 * scouted; and Lilith's own holds and surges. Apart from `migrations.ts` for its length. What doesn't fit is
 * passed on for the shape check to reject.
 */
import { completionPays, isShellId, paid, reliquaryJelly, shellById, type Defeat, type GameState } from '../engine/engine';
import { add, D, max } from '../engine/num';
import { encode, numOf } from './codec';
import { fell } from './one-vow-migration';
import { reheld, sending, type Holds } from './reheld';
import { defeatFits, isPlain, reliquariesFit, renamedEntry, type Plain } from './shape';

/** What each power version 41 takes out cost, at every version that sold it: 5 royal jelly the first level, and `price × 2^level` after. */
const OLD_PRICES: Readonly<Record<string, number>> = { fecund: 5, viaticum: 8, quickening: 12 };
const OLD_FIRST = 5;

/** What Lilith's cells held in full before version 41. */
const LILITH_WAS: Holds = { base: 1000, growth: 1.055, heart: 1.5 };

/** The Grimoire's entry for the mark before version 41. */
const OLD_MARK_ENTRY = 'Scout';

/** The royal jelly `level` levels of an old power at `price` cost. */
const spentOn = (price: number, level: number): number => Array.from({ length: level }, (_, held) => (held === 0 ? OLD_FIRST : price * 2 ** held)).reduce((n, x) => n + x, 0);

/** The levels held of the old powers, or null where `queen` does not hold each at a whole level (a state an older migration wrote with the engine's own Queen, or a malformed one). */
function oldLevels(queen: unknown): readonly (readonly [number, number])[] | null {
  if (!isPlain(queen)) return null;
  const held = Object.entries(OLD_PRICES).map(([power, price]) => [price, queen[power]] as const);
  return held.every(([, level]) => Number.isInteger(level) && (level as number) >= 0) ? (held as readonly (readonly [number, number])[]) : null;
}

/** The royal jelly everything in `ladder` would pay now: every defeat's bounty, each reliquary's first taking and each shell's first completion. Null for a ladder that doesn't fit. */
function wouldPay(ladder: unknown): number | null {
  if (!isPlain(ladder)) return null;
  const { reliquaries } = ladder;
  const [defeats, completions] = [ladder.defeats, ladder.completions].map((list) => (Array.isArray(list) ? list.map(fell) : null)) as [unknown[] | null, unknown[] | null];
  if (!defeats?.every(defeatFits) || !completions?.every(defeatFits) || !reliquariesFit(reliquaries)) return null;
  const bounties = (defeats as Defeat[]).reduce((n, _, i) => n + paid(defeats as Defeat[], i), 0);
  const completed = [...new Set((completions as Defeat[]).map((c) => c.shell))].reduce((n, shell) => n + completionPays(shellById(shell)), 0);
  const relics = Object.entries(reliquaries as Record<string, readonly number[]>).reduce((n, [id, taken]) => n + (isShellId(id) ? taken.length * reliquaryJelly(shellById(id)) : 0), 0);
  return bounties + completed + relics;
}

/** `state`'s Queen with a power a lever, none held, and the jelly every old power cost in hand, made up to what the shells beaten would pay now where that is more. */
function repaid(state: Plain): Plain {
  const held = oldLevels(state.queen);
  const now = wouldPay(state.ladder);
  if (held === null || now === null) return {};
  const back = add(numOf(state.jelly), held.reduce((n, [price, level]) => n + spentOn(price, level), 0));
  return { queen: { Sun: 0, Venus: 0, Mercury: 0, Moon: 0, Mars: 0, Jupiter: 0, Saturn: 0 }, jelly: encode(max(back, D(now)) as unknown as GameState) };
}

/**
 * A version 40 state at version 41. The hive plays on where it stood, on the
 * bees and honey it has; on Lilith each cell of hers keeps the share of its
 * hold it had. An attempt bound to a vow stays bound to it until
 * the next swarm, on a shell beaten before or not, and the vows taken for
 * the next stay taken.
 */
export function withPowers(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const { scout, ...rest } = state;
  return { ...rest, mark: state.mark ?? scout, map: reheld(state, 'lilith', LILITH_WAS), husks: sending(state, 'lilith'), ...repaid(state), grimoire: renamedEntry(state.grimoire, OLD_MARK_ENTRY, 'Mark') };
}
