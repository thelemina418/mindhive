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
import { TUNING } from './tuning';
import type { Num } from './num';
import type { BuildingKind, BuildingLevels, Buildings, GameState } from './state';

/** The entries the build-up order holds for the building on `cell`. */
const entries = (state: GameState, cell: string): number => state.orders.buildUp.filter((k) => k === cell).length;

/** Whether `orderLevel` may add an entry for `cell`: a building stands there short of its top level, counting the entries it has. */
export function mayOrderLevel(state: GameState, cell: string): boolean {
  const kind = state.buildings[cell];
  return kind !== undefined && buildingLevel(state.buildingLevels, cell) + entries(state, cell) < topLevel(kind);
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

/** The building the order's first entry builds up this second: its cell, the builders on it, their work and the honey it takes; `paid` whether they work on it. */
export interface Stint {
  readonly cell: string;
  readonly builders: number;
  readonly rate: number;
  readonly need: number;
  readonly paid: boolean;
}

/**
 * This second's stint on the first entry of `order`, by the fastest of the
 * builders' `rates` (fastest first), with `honey` in hand, `raising` whether
 * they were at it the last second: null with no entry, no builder, or its
 * building at the top.
 */
export function stintOn(order: readonly string[], buildings: Buildings, levels: BuildingLevels, rates: readonly number[], honey: Num, raising: boolean): Stint | null {
  const cell = order[0];
  const kind = cell === undefined ? undefined : buildings[cell];
  if (cell === undefined || kind === undefined || rates.length === 0) return null;
  const level = buildingLevel(levels, cell);
  if (level >= topLevel(kind)) return null;
  const builders = Math.min(TUNING.raising.builders, rates.length);
  const rate = rates.slice(0, builders).reduce((n, r) => n + r, 0);
  const need = (rate * TUNING.raising.honey[level - 1]!) / TUNING.raising.work[level - 1]!;
  return { cell, builders, rate, need, paid: gte(honey, need * (raising ? 1 : TUNING.raising.stretch)) };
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

/** What the level after `level` costs: the builders' work and the honey it takes (`TUNING.raising`), or null at the top. */
export function nextLevelCost(kind: BuildingKind, level: number): { work: number; honey: number } | null {
  if (level >= topLevel(kind)) return null;
  return { work: TUNING.raising.work[level - 1]!, honey: TUNING.raising.honey[level - 1]! };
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
    const next = nextLevelCost(kind, at.level);
    if (next === null) return [{ cell, kind, value, effect: 'top' }];
    const ordered = entries(state, cell);
    const effect = [ordered > 0 ? `${ordered} ordered` : null, `work ${Math.floor(at.work)}/${next.work}`, `${next.honey} honey`].filter((x) => x !== null).join(' · ');
    return [{ cell, kind, value, effect }];
  });
}
