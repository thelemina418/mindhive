/**
 * Pollen (spec 09, Pollen and abilities; GLOSSARY.md, Pollen, Pollen cell,
 * Scout; #485): the hive's second resource, which lies only on the shell's
 * ground. Some of the shell's cells hold it, seen from the first tending.
 * Scouts bring it from those near the hive's ground, without end;
 * taking one wins a lump, and it gives a third from then on. Which cells hold
 * it is derived, never stored, so an attempt under way when pollen came has
 * it too. Pure.
 */
import type { Acting } from './acting';
import type { Cell, ShellMap } from './map';
import { add, D, type Num } from './num';
import { depthOf, flight, heartOf, mapCells } from './map';
import { demonsOf } from './demons';
import { offRoad, reliquariesOf } from './reliquaries';
import { rolls, toSeed } from './rng';
import { shellById, shellOf, type Shell } from './shells';
import { TUNING } from './tuning';
import type { GameState } from './state';

/** Whether pollen is met on `shell`: from Samael on (spec 09, The shape), where the Dance floor may be raised. */
export const hasPollen = (shell: Shell): boolean => shell.place >= shellById('samael').place;

/** What each pollen cell of a shell holds, by key. */
export type PollenCells = ReadonlyMap<string, number>;

const NONE: PollenCells = new Map();

/** Each shell's pollen cells as laid out, by seed: worked out once a seed. */
const LAID = new WeakMap<Shell, Map<number, PollenCells>>();

/**
 * `shell`'s pollen cells on `map`, and what each holds: `store × growth^depth`,
 * × `off` two cells or more off the straight road to its heart, so what lies
 * out of the way pays. They are those the formation draws, or else a `share`
 * of the shell's cells, drawn by the map's seed in a roll of their own; never
 * beside the Heart, nor the shell's heart, a demon's cell, a deposit or a
 * reliquary, so a cell says one thing.
 */
export function pollenOf(shell: Shell, map: Pick<ShellMap, 'seed' | 'cells'>): PollenCells {
  if (!hasPollen(shell)) return NONE;
  let bySeed = LAID.get(shell);
  if (!bySeed) LAID.set(shell, (bySeed = new Map()));
  let laid = bySeed.get(map.seed);
  if (!laid) bySeed.set(map.seed, (laid = lay(shell, map)));
  return laid;
}

function lay(shell: Shell, map: Pick<ShellMap, 'seed' | 'cells'>): PollenCells {
  const { store, growth, share, off } = TUNING.pollen;
  const demons = demonsOf(shell);
  const relics = new Set(reliquariesOf(shell, map));
  const road = offRoad(shell);
  const roll = rolls(toSeed(map.seed ^ 0x504f4c4c));
  const drawn = shell.formation.pollen && new Set(shell.formation.pollen);
  const out = new Map<string, number>();
  for (const { key } of mapCells(shell)) {
    const rolled = roll() < share;
    const depth = depthOf(shell, key);
    if (!(drawn?.has(key) ?? rolled) || depth < 2 || key === heartOf(shell) || demons[key] !== undefined || relics.has(key) || map.cells[key]?.yield !== 1) continue;
    out.set(key, store * growth ** depth * ((road.get(key) ?? 0) >= 2 ? off : 1));
  }
  return out;
}

/** A pollen cell scouts can reach, and what it holds. */
export interface Flower {
  readonly key: string;
  readonly holds: number;
}

/** The pollen cells within `reach` cells of the hive's ground, over gaps, the richest first, then by key: where scouts fly. One the hive holds goes on giving `TUNING.research.held` of its pollen (#716). */
export function flowersOn(shell: Shell, cells: Readonly<Record<string, Cell>>, pollen: PollenCells): readonly Flower[] {
  if (pollen.size === 0) return [];
  const held = Object.keys(cells).filter((k) => cells[k]!.side === 'hive');
  return [...pollen]
    .flatMap(([key, holds]) => (cells[key]?.side === 'hive' ? [{ key, holds: holds * TUNING.research.held }] : held.some((k) => flight(shell, k, key) <= TUNING.pollen.reach) ? [{ key, holds }] : []))
    .sort((a, b) => b.holds - a.holds || (a.key < b.key ? -1 : 1));
}

/** The scouts `flowers` have places for: what `All` of them is. */
export const scoutsFor = (flowers: readonly Flower[]): number => flowers.length * TUNING.places.scouts;

/** Scouts at a pollen cell: how many, those crowding it among them, and the pollen they bring a second. */
export interface Gathering extends Flower {
  readonly scouts: number;
  readonly brings: number;
}

/** Where `scouts` fly (spec 09, Pollen): they fill the places of the richest cells first, and the rest crowd them all alike. Each brings `each` (its lever's) × what the cell holds. Cells with none are left out. */
export function gatheringOn(flowers: readonly Flower[], scouts: number, each: number): readonly Gathering[] {
  const over = Math.max(0, scouts - scoutsFor(flowers)) / Math.max(1, flowers.length);
  let left = scouts;
  return flowers.flatMap((f): Gathering[] => {
    const full = Math.min(left, TUNING.places.scouts);
    left -= full;
    return full <= 0 ? [] : [{ ...f, scouts: full + over, brings: (full + over * TUNING.crowd.does) * each * f.holds }];
  });
}

/** The pollen `at` brings a second in all. */
export const broughtBy = (at: readonly Gathering[]): number => at.reduce((n, g) => n + g.brings, 0);

const NOWHERE: ReadonlySet<string> = new Set();

/** The cells soldiers and melissae work harder on, each with a scout there, under a Waggle dance; none without one. */
export const dancedOn = ({ waggle }: Pick<Acting, 'waggle'>, at: readonly Gathering[]): ReadonlySet<string> => (waggle === 1 ? NOWHERE : new Set(at.map((g) => g.key)));

/** The pollen the cells of `taken` give up as the hive takes them, × `baskets` with Full baskets. */
export const lumpOf = (pollen: PollenCells, taken: Iterable<string>, baskets = 1): number => baskets * [...taken].reduce((n, key) => n + (pollen.get(key) ?? 0), 0);

/** The pollen cells of the shell `state` attempts, held by either side. */
export const pollenHere = (state: Pick<GameState, 'ladder' | 'vow' | 'map'>): PollenCells => pollenOf(shellOf(state), state.map);

/** Where scouts may fly now. */
export const flowersNow = (state: Pick<GameState, 'ladder' | 'vow' | 'map'>): readonly Flower[] => flowersOn(shellOf(state), state.map.cells, pollenHere(state));

/** `pollen` with `more` brought or won. */
export const withMore = (pollen: Num, more: number): Num => (more > 0 ? add(pollen, D(more)) : pollen);
