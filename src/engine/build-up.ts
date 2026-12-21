/**
 * The build-up order (spec 04, The tended hive, Orders and Levels): the
 * buildings the builders build up, one level an entry, first first. Up to
 * `raising.builders` of the fastest builders work on its first entry, in
 * whole stretches: they go to it when the honey in hand covers
 * `raising.stretch` seconds of its work at their rate, and stay while it
 * covers the next second; the honey is spent evenly as the work is done.
 * Pure.
 */
import { gte } from './num';
import { buildingLevel, topLevel } from './buildings';
import { neighbours } from './map';
import { shellOf, type Shell } from './shells';
import { levelIn, TOP_LEVEL } from './warmth';
import { TUNING } from './tuning';
import type { Num } from './num';
import type { BuildingKind, BuildingLevels, Buildings, CellLevels, GameState } from './state';

/** The entries the build-up order holds for the building on `cell`. */
const entries = (state: GameState, cell: string): number => state.orders.buildUp.filter((k) => k === cell).length;

/** What the map lacks that level `level` of the building on `cell` asks (spec 04, Late buildings): level 4 its cell at the top level, level 5 a building of another kind beside it at level `raising.beside` or more, each read at the levels they stand at. Null when met or asking nothing. */
export function unmetNeed(shell: Shell, buildings: Buildings, levels: BuildingLevels, cells: CellLevels, cell: string, level: number): string | null {
  const kind = buildings[cell];
  if (level === 4 && levelIn(cells, cell) < TOP_LEVEL) return `needs its cell at level ${TOP_LEVEL}`;
  const other = (k: string): boolean => buildings[k] !== undefined && buildings[k] !== kind && buildingLevel(levels, k) >= TUNING.raising.beside;
  if (level === 5 && !neighbours(shell, cell).some(other)) return `needs a building of another kind at level ${TUNING.raising.beside} beside it`;
  return null;
}

/** The level of the building on `cell` that will not rise for want of the map, and what it lacks (`Level 4 · needs its cell at level 3`): the next level, else the next to order; null when neither lacks anything, or no building stands there. */
export function levelNeed(state: GameState, cell: string): { level: number; need: string } | null {
  const kind = state.buildings[cell];
  if (kind === undefined) return null;
  const at = buildingLevel(state.buildingLevels, cell);
  for (const level of [at + 1, at + entries(state, cell) + 1]) {
    const need = level > topLevel(kind) ? null : unmetNeed(shellOf(state), state.buildings, state.buildingLevels, state.levels, cell, level);
    if (need !== null) return { level, need };
  }
  return null;
}

/** Whether `orderLevel` may add an entry for `cell`: a building stands there short of its top level, counting the entries it has, and the map has what that level asks. */
export function mayOrderLevel(state: GameState, cell: string): boolean {
  const kind = state.buildings[cell];
  if (kind === undefined) return false;
  const level = buildingLevel(state.buildingLevels, cell) + entries(state, cell) + 1;
  return level <= topLevel(kind) && unmetNeed(shellOf(state), state.buildings, state.buildingLevels, state.levels, cell, level) === null;
}

/** `state` with one more entry for `cell` at the end of the build-up order: the honey for it is not needed yet. */
export const orderLevel = (state: GameState, cell: string): GameState => ({ ...state, orders: { ...state.orders, buildUp: [...state.orders.buildUp, cell] } });

/** Whether `unorderLevel` may take an entry for `cell` out. */
export const mayUnorderLevel = (state: GameState, cell: string): boolean => entries(state, cell) > 0;

/** `state` with the last entry for `cell` out of the build-up order, at no cost: the work done on the building stays. */
export function unorderLevel(state: GameState, cell: string): GameState {
  const at = state.orders.buildUp.lastIndexOf(cell);
  return { ...state, orders: { ...state.orders, buildUp: state.orders.buildUp.filter((_, i) => i !== at) } };
}

/** The building the order's first entry it can work builds up this second: the entry's place in the order, its cell, the builders on it, their work and the honey it takes; `paid` whether they work on it. */
export interface Stint {
  readonly index: number;
  readonly cell: string;
  readonly builders: number;
  readonly rate: number;
  readonly need: number;
  readonly paid: boolean;
}

/** The ground a stint reads: the shell, the cells' levels, and the buildings standing with their levels. */
export interface BuildGround {
  readonly shell: Shell;
  readonly cells: CellLevels;
  readonly buildings: Buildings;
  readonly levels: BuildingLevels;
}

/**
 * This second's stint on the first entry of `order` whose building is short
 * of its top and whose next level the map has what it asks (spec 04, Late
 * buildings: an entry whose need has gone since is passed over, and waits),
 * by the fastest of the builders' `rates` (fastest first), with `honey` in
 * hand, `raising` whether they were at it the last second: null with no such
 * entry or no builder.
 */
export function stintOn(order: readonly string[], ground: BuildGround, rates: readonly number[], honey: Num, raising: boolean): Stint | null {
  const { buildings, levels } = ground;
  if (rates.length === 0) return null;
  const workable = (cell: string): boolean => {
    const kind = buildings[cell];
    const level = buildingLevel(levels, cell);
    return kind !== undefined && level < topLevel(kind) && unmetNeed(ground.shell, buildings, levels, ground.cells, cell, level + 1) === null;
  };
  const index = order.findIndex(workable);
  if (index < 0) return null;
  const cell = order[index]!;
  const level = buildingLevel(levels, cell);
  const builders = Math.min(TUNING.raising.builders, rates.length);
  const rate = rates.slice(0, builders).reduce((n, r) => n + r, 0);
  const cost = raisingCost(ground.shell, level);
  const need = (rate * cost.honey) / cost.work;
  return { index, cell, builders, rate, need, paid: gte(honey, need * (raising ? 1 : TUNING.raising.stretch)) };
}

/** `levels` once `stint` is worked a second, and whether its building rose a level (its entry then done). */
export function worked(levels: BuildingLevels, stint: Stint): { levels: BuildingLevels; rose: boolean } {
  const was = levels[stint.cell] ?? { level: 1, work: 0 };
  const work = was.work + stint.rate;
  if (work >= TUNING.raising.work[was.level - 1]! - 1e-9) return { levels: { ...levels, [stint.cell]: { level: was.level + 1, work: 0 } }, rose: true };
  return { levels: { ...levels, [stint.cell]: { level: was.level, work } }, rose: false };
}

/** A standing building's row in the buildings panel: `nursery · level 1 of 3 · 2 ordered · work 120/300 · 600 honey`, or `nursery · level 3 of 3 · top`. */
export interface LevelRow {
  readonly cell: string;
  readonly kind: string;
  readonly value: string;
  readonly effect: string | null;
}

/** The levels past 3, whose honey takes the shell's prices (spec 04, Late buildings); levels 2 and 3 cost the same on every shell. */
const PRICED_FROM = 4;

/** What raising a building from `level` to the next costs on `shell`: the builders' work and the honey (`TUNING.raising`), the honey × her prices from level 4. */
const raisingCost = (shell: Shell, level: number): { work: number; honey: number } => {
  const honey = TUNING.raising.honey[level - 1]!;
  return { work: TUNING.raising.work[level - 1]!, honey: level + 1 >= PRICED_FROM ? Math.round(honey * shell.prices) : honey };
};

/** What the level after `level` costs on `shell`: the builders' work and the honey it takes (`raisingCost`), or null at the top. */
export function nextLevelCost(kind: BuildingKind, level: number, shell: Shell): { work: number; honey: number } | null {
  if (level >= topLevel(kind)) return null;
  return raisingCost(shell, level);
}

/**
 * One row for each standing building that has levels to build up, in the
 * order they stand (spec 04, The tended hive, Levels): the next level's
 * price, its work and honey, before any is ordered (#407), and a building at
 * its top level keeps its row, read as at its top.
 */
export function levelRows(state: GameState): readonly LevelRow[] {
  return Object.entries(state.buildings).flatMap(([cell, kind]) => {
    const top = topLevel(kind);
    if (top <= 1) return [];
    const at = state.buildingLevels[cell] ?? { level: 1, work: 0 };
    const value = `level ${at.level} of ${top}`;
    const next = nextLevelCost(kind, at.level, shellOf(state));
    if (next === null) return [{ cell, kind, value, effect: 'top' }];
    const ordered = entries(state, cell);
    const effect = [ordered > 0 ? `${ordered} ordered` : null, `work ${Math.floor(at.work)}/${next.work}`, `${next.honey} honey`].filter((x) => x !== null).join(' · ');
    return [{ cell, kind, value, effect }];
  });
}
