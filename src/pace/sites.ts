/**
 * The plain player's judgment of where each kind goes (spec 04, Placement and
 * sites, The plain player): the per-kind rules the build plan's deployment
 * used, moved out of the engine by ADR 0018. A comb on the richest free held
 * cell, a fort on the free hive front cell with the most push back, cells no
 * fort covers first, a spur beside the shell cell struck first, a nectary
 * beside the most held deposits; ties toward the rally marker, then by key;
 * never the Heart or the shell's heart, nor a cell a building stands or a
 * site is marked on.
 */
import { bees, byRally, fortCovers, HEART, heartOf, hiveFrontOf, holdingFactor, neighbours, pushedOn, rallyInEffect, shellOf, spurStrike, strikeOrder, type Aim, type BuildingKind, type Buildings, type Cell, type GameState, type Shell } from '../engine/engine';

type Cells = Readonly<Record<string, Cell>>;

/** A kind's rule for its site: which free held cells it may take (all when absent), ranked best first before the rally tie-break. */
interface Rule {
  readonly may?: (key: string) => boolean;
  readonly by: (a: string, b: string) => number;
}

/** Push back equal but for the float sums' last digits. */
const EVEN = 1e-9;

/** Each kind's rule on `cells` of `shell` with `buildings` standing (and marked), the soldiers aimed as `aim` says. */
export const RULES: Readonly<Record<BuildingKind, (shell: Shell, cells: Cells, buildings: Buildings, aim: Aim) => Rule>> = {
  // The richest free cell by yield: a deposit when one is free, else plain ground.
  comb: (_shell, cells) => ({ by: (a, b) => cells[b]!.yield - cells[a]!.yield }),
  // A front cell: one no fort covers first, then the hardest pressed.
  fort: (shell, cells, buildings) => {
    const onFront = new Set(hiveFrontOf(shell, cells));
    const pushed = (key: string): number => pushedOn(shell, cells, key);
    const covered = (key: string): number => (fortCovers(shell, buildings, key) ? 1 : 0);
    return {
      may: (key) => onFront.has(key),
      by: (a, b) => covered(a) - covered(b) || (Math.abs(pushed(b) - pushed(a)) > EVEN ? pushed(b) - pushed(a) : 0),
    };
  },
  // A front cell beside the shell cell struck first, by the push and the rally marker; a struck cell a spur already faces goes after every other.
  spur: (shell, cells, buildings, aim) => {
    const order = strikeOrder(shell, cells, buildings, aim);
    const place = new Map(order.map((key, i) => [key, spurStrike(shell, buildings, key) > 1 ? i + order.length : i]));
    const faces = (key: string): number => Math.min(...neighbours(shell, key).map((n) => place.get(n) ?? Infinity));
    return { may: (key) => faces(key) < Infinity, by: (a, b) => faces(a) - faces(b) };
  },
  // Ground between deposits, never one: the cell beside the most held deposits, ties by the richest; beside none, never.
  nectary: (shell, cells) => {
    const beside = (key: string): Cell[] => neighbours(shell, key).flatMap((n) => (cells[n]?.side === 'hive' && cells[n]!.yield > 1 ? [cells[n]!] : []));
    const rich = (key: string): number => beside(key).reduce((n, c) => n + c.yield, 0);
    return { may: (key) => cells[key]!.yield <= 1 && beside(key).length > 0, by: (a, b) => beside(b).length - beside(a).length || rich(b) - rich(a) };
  },
};

/**
 * Where `kind` goes by its rule on `cells` of `shell` with `taken` standing or
 * marked: the best free held cell, ties toward `aim`'s rally marker, then by
 * key; null with none.
 */
export function siteOn(shell: Shell, cells: Cells, taken: Buildings, kind: BuildingKind, aim: Aim): string | null {
  const { may = () => true, by } = RULES[kind](shell, cells, taken, aim);
  const tie = byRally(shell, aim.rally);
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

/** Where the plain player would place `kind` now, or null with no cell for it. */
export const siteFor = (state: GameState, kind: BuildingKind): string | null =>
  siteOn(shellOf(state), state.map.cells, taken(state), kind, { push: state.orders.push, rally: rallyInEffect(state), soldiers: bees(state).soldiers, holding: holdingFactor(state) });
