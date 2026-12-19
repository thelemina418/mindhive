/**
 * The plain player's judgment of where each kind goes (spec 04, The tended
 * hive, The plain player): a nursery, a lodge, an armoury or a chandlery on the warmest
 * free held cell that is no deposit when one is free (its bees work at its
 * cell's warmth, and it takes its cell from the workers); a comb on the
 * richest free held cell; a nectary beside the most held deposits; ties
 * toward the rally marker while the aim is rally (ADR 0025: under any other
 * aim the marker has no effect), then by key; never the Heart or the shell's
 * heart, nor a cell a building stands or a site is marked on.
 */
import { aimInEffect, byRally, HEART, heartOf, neighbours, rallyInEffect, shellOf, warmthAt, warmthOf, type BuildingKind, type Buildings, type Cell, type CellLevels, type GameState, type Shell, type Warmth } from '../engine/engine';

type Cells = Readonly<Record<string, Cell>>;

/** A kind's rule for its site: which free held cells it may take (all when absent), ranked best first before the rally tie-break. */
interface Rule {
  readonly may?: (key: string) => boolean;
  readonly by: (a: string, b: string) => number;
}

/** The poorest cell first, then the warmest: plain ground near the Heart. */
const warm = (_shell: Shell, cells: Cells, warmth: Warmth): Rule => ({ by: (a, b) => cells[a]!.yield - cells[b]!.yield || warmthAt(warmth, b) - warmthAt(warmth, a) });

/** Each kind's rule on `cells` of `shell`, its ground as warm as `warmth` says. */
export const RULES: Readonly<Record<BuildingKind, (shell: Shell, cells: Cells, warmth: Warmth) => Rule>> = {
  nursery: warm,
  lodge: warm,
  armoury: warm,
  chandlery: warm,
  // The richest free cell by yield: a deposit when one is free, else plain ground.
  comb: (_shell, cells) => ({ by: (a, b) => cells[b]!.yield - cells[a]!.yield }),
  // Ground between deposits, never one: the cell beside the most held deposits, ties by the richest; beside none, never.
  nectary: (shell, cells) => {
    const beside = (key: string): Cell[] => neighbours(shell, key).flatMap((n) => (cells[n]?.side === 'hive' && cells[n]!.yield > 1 ? [cells[n]!] : []));
    const rich = (key: string): number => beside(key).reduce((n, c) => n + c.yield, 0);
    return { may: (key) => cells[key]!.yield <= 1 && beside(key).length > 0, by: (a, b) => beside(b).length - beside(a).length || rich(b) - rich(a) };
  },
};

/**
 * Where `kind` goes by its rule on `cells` of `shell` at cell `levels`, with
 * `taken` standing or marked: the best free held cell, ties toward `rally`,
 * then by key; null with none.
 */
export function siteOn(shell: Shell, cells: Cells, levels: CellLevels, taken: Buildings, kind: BuildingKind, rally: string | null): string | null {
  const { may = () => true, by } = RULES[kind](shell, cells, warmthOf(shell, cells, levels));
  const tie = byRally(shell, rally);
  const heart = heartOf(shell);
  return (
    Object.keys(cells)
      .filter((key) => key !== HEART && key !== heart && cells[key]!.side === 'hive' && taken[key] === undefined)
      .filter(may)
      .sort((a, b) => by(a, b) || tie(a, b))[0] ?? null
  );
}

/** The buildings standing and the sites marked in `state`, as one map of cells taken. */
export const taken = (state: GameState): Buildings => ({ ...state.sites, ...state.buildings });

/** Where the plain player would place `kind` now, or null with no cell for it. Its ties go toward the rally marker only while the aim in effect is `rally`. */
export const siteFor = (state: GameState, kind: BuildingKind): string | null =>
  siteOn(shellOf(state), state.map.cells, state.levels, taken(state), kind, aimInEffect(state) === 'rally' ? rallyInEffect(state) : null);
