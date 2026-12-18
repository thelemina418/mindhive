/**
 * The front (spec 02, The simulation, steps 3–5): the shell's cells beside
 * the hive's, the soldiers' strike on the best of them, and how a struck
 * cell reads against its recovery, on the shell attempted. Pure.
 */
import { distance, fullShellHold, heartOf, depthOf, neighbours, type Cell } from './map';
import { shellOf, type Shell } from './shells';
import { TUNING } from './tuning';
import { vowRecovery } from './vows';
import type { Buildings, GameState, Push, VowId } from './state';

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

/** A front cell as the strike ranks it: by depth, then by hold, a plain number. */
export interface FrontCell {
  readonly key: string;
  readonly depth: number;
  hold: number;
}

/** A front cell's key under a push: the strike goes to the lowest first (spec 04, Orders). */
export type PushKey = (key: string) => number;

/**
 * The push's key for each front cell of `cells` (spec 04, Orders): `wide`
 * its depth; `deposits` the least, over the shell's deposits, of the distance
 * to one less its yield ÷ 4 (the depth with no deposit left in the shell);
 * `heart` its distance to the shell's heart. With a rally marker, `rally.pull`
 * × the cell's distance to it is added. Every depth and distance is along
 * the ground, never across a gap (spec 02, Formations).
 */
export function pushKey(shell: Shell, cells: Cells, push: Push, rally: string | null = null): PushKey {
  const key = pushAlone(shell, cells, push);
  if (rally === null) return key;
  return (at) => key(at) + TUNING.rally.pull * distance(shell, at, rally);
}

/** The push's key with no rally marker. */
function pushAlone(shell: Shell, cells: Cells, push: Push): PushKey {
  const depth: PushKey = (key) => depthOf(shell, key);
  if (push === 'wide') return depth;
  const heart = heartOf(shell);
  if (push === 'heart') return (key) => distance(shell, key, heart);
  const deposits = Object.entries(cells).filter(([, c]) => c.side === 'shell' && c.yield > 1);
  if (deposits.length === 0) return depth;
  return (key) => Math.min(...deposits.map(([at, c]) => distance(shell, key, at) - c.yield / 4));
}

/**
 * The strike on `front` by `soldiers`, ranked by the push's key (`by`;
 * `depthOf` for `wide`), then shallowest first, then the cell
 * nearest to falling, then by key, the best three taking `shares` of it. With
 * fewer than three, the first takes the shares of the cells missing, so the
 * whole strike always lands. Each soldier strikes `each` per second
 * (`strikePerSoldier`, with the hive's stingers), and a cell's strike is ×
 * `spurred` of it (`spurStrike`: a spur beside it).
 */
export function strikeOn(front: readonly FrontCell[], soldiers: number, by: PushKey, each: number, spurred: (key: string) => number): { key: string; strike: number }[] {
  if (soldiers <= 0 || front.length === 0) return [];
  const ranked = rank(front, by);
  const shares = TUNING.strike.shares;
  const n = Math.min(shares.length, ranked.length);
  const total = soldiers * each;
  const missing = shares.slice(n).reduce((s, x) => s + x, 0);
  return ranked.slice(0, n).map((c, i) => ({ key: c.key, strike: total * (shares[i]! + (i === 0 ? missing : 0)) * spurred(c.key) }));
}

/** What a spur among `buildings` makes of the soldiers' strike on the shell cell `key`: × `spur.strike` where one stands beside it, else × 1. */
export const spurStrike = (shell: Shell, buildings: Buildings, key: string): number => (neighbours(shell, key).some((n) => buildings[n] === 'spur') ? TUNING.spur.strike : 1);

/** `front` in the strike's order: by the push's key, then depth, hold and key. */
function rank<C extends FrontCell>(front: readonly C[], by: PushKey): C[] {
  const keys = new Map(front.map((c) => [c.key, by(c.key)]));
  return [...front].sort((a, b) => keys.get(a.key)! - keys.get(b.key)! || a.depth - b.depth || a.hold - b.hold || byKey(a.key, b.key));
}

/** A front cell of `cells` as the strike ranks it. */
const frontCell = (shell: Shell, cells: Cells, key: string): FrontCell => ({ key, depth: depthOf(shell, key), hold: cells[key]!.hold.toNumber() });

/**
 * The front cells the soldiers may strike in `cells`, each as `as` gives it:
 * every one, since the hive's ground no longer recovers or is pushed back
 * (spec 02, The tended hive, Push back). The one source of what is struck,
 * for `strikesBy` and for `play`'s steps.
 */
export function strikableFront<C extends FrontCell>(shell: Shell, cells: Cells, as: (key: string) => C, front: readonly string[] = frontOf(shell, cells)): C[] {
  return front.map(as);
}

/** What the soldiers strike with, besides the ground: the orders' `push` and `rally`, the `buildings` standing and each soldier's strike (`each`, with the stingers and ♂'s blessing). Every field is required, so no caller leaves out strength. */
export interface Striking {
  readonly push: Push;
  readonly rally: string | null;
  readonly buildings: Buildings;
  readonly each: number;
}

/** The soldiers' strike per second on each cell they strike now on `shell`, by `soldiers` of the hive's bees, as `striking` gives. */
export function strikesBy(shell: Shell, cells: Cells, soldiers: number, { push, rally, buildings, each }: Striking): Record<string, number> {
  const struck = strikeOn(strikableFront(shell, cells, (key) => frontCell(shell, cells, key)), soldiers, pushKey(shell, cells, push, rally), each, (key) => spurStrike(shell, buildings, key));
  return Object.fromEntries(struck.map(({ key, strike }) => [key, strike]));
}

/** Where the soldiers would strike, as a building's site reads it: the orders' `push` and `rally`. */
export type Aim = Omit<Striking, 'buildings' | 'each'>;

/** The front cells of `cells` the soldiers may strike, in the strike's order (the push, the rally marker, then depth, hold and key): the first is struck first. */
export const strikeOrder = (shell: Shell, cells: Cells, { push, rally }: Aim): string[] =>
  rank(strikableFront(shell, cells, (key) => frontCell(shell, cells, key)), pushKey(shell, cells, push, rally)).map((c) => c.key);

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

/** A cell of `shell`'s recovery per second under `vows`: `recovery.shell` of its full hold, × Adamant's factor, ÷ ☿'s blessing (`expansion`). */
export const shellRecovery = (shell: Shell, key: string, vows: readonly VowId[], expansion: number): number =>
  (TUNING.recovery.shell * fullShellHold(shell, key).toNumber() * vowRecovery(vows)) / expansion;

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
