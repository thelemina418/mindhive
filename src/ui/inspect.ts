/** The Inspector's lines for a clicked cell (spec 02, Ledger and Inspector). */
import { bees, cellHoneyRate, depthOf, fallsIn, fullShellHold, HEART, honeyRate, LILITH_HEART, posts, shellRecovery, strikes, type GameState } from '../engine/engine';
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

/** A small rate per second to the tenth, truncated, with no `.0`: `6.8/s`, `21/s`. */
function perSecond(n: number): string {
  const tenths = Math.floor(n * 10 + 1e-6);
  return `${tenths % 10 === 0 ? tenths / 10 : (tenths / 10).toFixed(1)}/s`;
}

/** A count of seconds as `m:ss`, or `h:mm:ss` from an hour. */
function clock(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const ss = String(seconds % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** A shell cell's hold against its full hold, and its recovery: `Hold 2 211 / 3 417 · recovers 6.8/s`. Null for the hive's cells. */
export function holdLine(state: GameState, key: string): string | null {
  const cell = state.map.cells[key];
  if (cell?.side !== 'shell') return null;
  return `Hold ${fmt(cell.hold)} / ${fmt(fullShellHold(key))} · recovers ${perSecond(shellRecovery(key))}`;
}

/** The strike on a shell cell and when it falls: `Struck 21/s · falls in 4:10`, or `· won’t fall`. Null if it isn't struck. */
export function strikeLine(state: GameState, key: string): string | null {
  const strike = strikes(state)[key];
  const cell = state.map.cells[key];
  if (strike === undefined || !cell) return null;
  const steps = fallsIn(cell.hold.toNumber(), strike, shellRecovery(key));
  return `Struck ${perSecond(strike)} · ${steps === null ? 'won’t fall' : `falls in ${clock(steps)}`}`;
}

/** The Inspector's lines for a cell, at most five: who and where, then its workers, or its hold and the strike on it. */
export const inspectorLines = (state: GameState, key: string): string[] =>
  [cellLine(state, key), workerLine(state, key), holdLine(state, key), strikeLine(state, key)].filter((l): l is string => l !== null);

/** The ledger's lines: honey and its rate, then the bees by caste. */
export function ledgerLines(state: GameState): { honey: string; bees: string } {
  const b = bees(state);
  return {
    honey: `${fmt(state.honey)} · +${fmtRate(honeyRate(state))}/s`,
    bees: `${b.total} · ${count(b.workers, 'worker')} · ${count(b.soldiers, 'soldier')}`,
  };
}
