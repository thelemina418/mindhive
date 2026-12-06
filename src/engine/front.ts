/**
 * The front (spec 02, The simulation, steps 3–5): the shell's cells beside
 * the hive's, the soldiers' strike on the best of them, and how a struck
 * cell reads against its recovery. Pure.
 */
import { fullShellHold, LILITH_HEART, depthOf, neighbours, type Cell } from './map';
import { TUNING } from './tuning';
import type { GameState } from './state';

type Cells = Readonly<Record<string, Cell>>;

/** The front in `cells`: every shell cell beside a hive cell, by key. */
export function frontOf(cells: Cells): string[] {
  const out = new Set<string>();
  for (const [key, cell] of Object.entries(cells)) {
    if (cell.side !== 'hive') continue;
    for (const n of neighbours(key)) if (cells[n]?.side === 'shell') out.add(n);
  }
  return [...out].sort(byKey);
}

/** The front now. */
export const front = (state: GameState): string[] => frontOf(state.map.cells);

const byKey = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** A front cell as the strike ranks it. */
export interface Target {
  readonly key: string;
  readonly depth: number;
  readonly hold: number;
}

/**
 * The strike on `targets` by `soldiers`: the default push, wide (shallowest
 * first, then the cell nearest to falling, then by key), the best three
 * taking `shares` of it. With fewer than three, the first takes the shares
 * of the cells missing, so the whole strike always lands.
 */
export function strikeOn(targets: readonly Target[], soldiers: number): { key: string; strike: number }[] {
  if (soldiers <= 0 || targets.length === 0) return [];
  const ranked = [...targets].sort((a, b) => a.depth - b.depth || a.hold - b.hold || byKey(a.key, b.key));
  const shares = TUNING.strike.shares;
  const n = Math.min(shares.length, ranked.length);
  const total = soldiers * TUNING.strike.perSoldier;
  const missing = shares.slice(n).reduce((s, x) => s + x, 0);
  return ranked.slice(0, n).map((t, i) => ({ key: t.key, strike: total * (shares[i]! + (i === 0 ? missing : 0)) }));
}

/** The soldiers' strike per second on each cell they strike now, by `soldiers` of the hive's bees. */
export function strikesBy(cells: Cells, soldiers: number): Record<string, number> {
  const targets = frontOf(cells).map((key) => ({ key, depth: depthOf(key), hold: cells[key]!.hold.toNumber() }));
  return Object.fromEntries(strikeOn(targets, soldiers).map(({ key, strike }) => [key, strike]));
}

/** A shell cell's recovery per second: `recovery.shell` of its full hold. */
export const shellRecovery = (key: string): number => TUNING.recovery.shell * fullShellHold(key).toNumber();

/** Notches cut into a struck cell's hold: 1 if it won't fall, 2 falling slowly, 3 falling; 0 if not struck. */
export function notches(strike: number, recovery: number): 0 | 1 | 2 | 3 {
  if (!(strike > 0)) return 0;
  const ratio = strike / recovery;
  return ratio <= TUNING.notches.held ? 1 : ratio <= TUNING.notches.slow ? 2 : 3;
}

/**
 * The whole steps until a cell of `hold` falls, struck by `strike` and
 * recovering `recovery` each step after the strike; null if it never falls.
 */
export function fallsIn(hold: number, strike: number, recovery: number): number | null {
  if (strike <= recovery) return hold <= strike ? 1 : null;
  return Math.max(1, Math.ceil((hold - recovery) / (strike - recovery)));
}

/** True once the hive has taken Lilith's heart: the simulation stops there. */
export const fallen = (state: GameState): boolean => state.map.cells[LILITH_HEART]?.side === 'hive';
