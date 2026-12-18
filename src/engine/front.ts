/**
 * The front (spec 02, The simulation, steps 3–5): the shell's cells beside
 * the hive's, what they recover, and how a struck cell reads against its
 * recovery, on the shell attempted (the strike itself is strike.ts's). Pure.
 */
import { fullShellHold, heartOf, neighbours, type Cell } from './map';
import { mendingOf } from './elites';
import { shellOf, type Shell } from './shells';
import { TUNING } from './tuning';
import { vowRecovery } from './vows';
import type { Buildings, GameState, VowId } from './state';

type Cells = Readonly<Record<string, Cell>>;

/** The front in `cells` on `shell`: every shell cell beside a hive cell, by key. */
export function frontOf(shell: Shell, cells: Cells): string[] {
  const out = new Set<string>();
  for (const [key, cell] of Object.entries(cells)) {
    if (cell.side !== 'hive') continue;
    for (const n of neighbours(shell, key)) if (cells[n]?.side === 'shell') out.add(n);
  }
  return [...out].sort(byKey);
}

/** The front now. */
export const front = (state: GameState): string[] => frontOf(shellOf(state), state.map.cells);

/** Cell keys in order, as a sort's comparison: the tie-break every ranking ends on. */
export const byKey = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** What a spur among `buildings` makes of the soldiers' strike on the shell cell `key`: × `spur.strike` where one stands beside it, else × 1. */
export const spurStrike = (shell: Shell, buildings: Buildings, key: string): number => (neighbours(shell, key).some((n) => buildings[n] === 'spur') ? TUNING.spur.strike : 1);

/** The hive's cells on the front in `cells` on `shell`: every hive cell beside a shell cell, by key. */
export function hiveFrontOf(shell: Shell, cells: Cells): string[] {
  return Object.keys(cells)
    .filter((key) => cells[key]!.side === 'hive' && neighbours(shell, key).some((n) => cells[n]?.side === 'shell'))
    .sort(byKey);
}

/** The hive's cells on the front now. */
export const hiveFront = (state: GameState): string[] => hiveFrontOf(shellOf(state), state.map.cells);

/** Whether a fort among `buildings` stands on `key` or beside it: the cells it covered (it no longer quickens anything; #342 retires it). */
export const fortCovers = (shell: Shell, buildings: Buildings, key: string): boolean => buildings[key] === 'fort' || neighbours(shell, key).some((n) => buildings[n] === 'fort');

/** A cell of `shell`'s recovery per second in `cells` under `vows`, before any harrying: `recovery.shell` of its full hold, × a mending elite's beside it, × Adamant's factor, ÷ ☿'s blessing (`expansion`). */
export const shellRecovery = (shell: Shell, cells: Cells, key: string, vows: readonly VowId[], expansion: number): number =>
  (TUNING.recovery.shell * fullShellHold(shell, key).toNumber() * mendingOf(shell, cells, key) * vowRecovery(vows)) / expansion;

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

/** The front's word (spec 02, Drawing it). */
export type FrontWord = 'Advancing' | 'Pushed back' | 'Holding' | 'Stalled';

/**
 * The front read as one word over simulated time: `Advancing` while ground
 * was gained within `advancing`, else `Pushed back` while lost within
 * `pushedBack`, else `Stalled` once nothing changed hands (nor the game
 * began) within `stalled`, else `Holding`.
 */
export function frontWord(state: GameState): FrontWord {
  const { played, gained, lost } = state.hive;
  const w = TUNING.frontWord;
  if (gained !== null && played - gained < w.advancing) return 'Advancing';
  if (lost !== null && played - lost < w.pushedBack) return 'Pushed back';
  return played - Math.max(gained ?? 0, lost ?? 0) >= w.stalled ? 'Stalled' : 'Holding';
}

/** True once the hive has taken the heart of the shell it attempts: the simulation stops there. */
export const fallen = (state: GameState): boolean => state.map.cells[heartOf(shellOf(state))]?.side === 'hive';
