/** The Inspector's lines for a clicked cell (spec 02, Ledger and Inspector). */
import { bees, cellHoneyRate, depthOf, HEART, honeyRate, LILITH_HEART, posts, type GameState } from '../engine/engine';
import { fmt, fmtRate } from '../engine/num';

/** Whose a cell is: the hive's, Lilith's, or one of the two hearts. */
function sideName(state: GameState, key: string): string {
  if (key === HEART) return 'The Heart';
  if (key === LILITH_HEART) return 'Lilith’s heart';
  return state.map.cells[key]?.side === 'hive' ? 'The hive' : 'Lilith';
}

/** A cell's first line: side · depth · deposit, the deposit left out of a ×1 cell. */
export function cellLine(state: GameState, key: string): string {
  const y = state.map.cells[key]?.yield ?? 1;
  return [sideName(state, key), `depth ${depthOf(key)}`, ...(y > 1 ? [`deposit ×${y}`] : [])].join(' · ');
}

/** `n` and a noun, plural unless `n` is 1. */
const count = (n: number, noun: string): string => `${n} ${noun}${n === 1 ? '' : 's'}`;

/** Honey per second to the hundredth, truncated, for one cell's small rate: `0.48`. */
const cellRate = (perSecond: number): string => (Math.floor(perSecond * 100 + 1e-6) / 100).toFixed(2);

/**
 * A held cell's workers line: its posted workers and the honey they make,
 * and at the Heart the workers waiting for a post. Null for the shell's cells.
 */
export function workerLine(state: GameState, key: string): string | null {
  if (state.map.cells[key]?.side !== 'hive') return null;
  const post = posts(state)[key];
  const parts = [count(post?.workers ?? 0, 'worker'), `${cellRate(cellHoneyRate(state, key).toNumber())} honey/s`];
  if (post?.waiting) parts.push(`${post.waiting} waiting`);
  return parts.join(' · ');
}

/** The ledger's lines: honey and its rate, then the bees by caste. */
export function ledgerLines(state: GameState): { honey: string; bees: string } {
  const b = bees(state);
  return {
    honey: `${fmt(state.honey)} · +${fmtRate(honeyRate(state))}/s`,
    bees: `${b.total} · ${count(b.workers, 'worker')} · ${count(b.soldiers, 'soldier')}`,
  };
}
