/**
 * The plain player's talismans (spec 07, Talismans, The plain player; The
 * 2-point talismans; The 3-point talismans): each tending it buys each
 * planet's 3-point talisman as soon as the planet has three points, then its
 * 2-point with the next two, then 1-point ones, and places them by its
 * planet's rules. The 2-point and the 1-point ones go on one cell: ☉ on the
 * Heart; ♂ on the cell the champions stand on; ♄ and ☽ on the front cell
 * her husks strike first; ☿ on the front cell beside the most of her cells;
 * ♃ on its warmest nursery; ♀ on the held cell beside the most deposits.
 * The 3-point one: ☉ on the held cell furthest from the Heart that has a
 * building; ☽ on the cell holding the most other talismans (placed last);
 * ☿ on the front cell with the most wax, ♄ on the front cell beside it with
 * the most wax; ♀ on the held deposit with the highest comb; ♂ on the front
 * cell beside the rally marker's cell (the beeline's next cell, as built),
 * or the front cell nearest her heart without one; ♃ under its dearest
 * building. Ties by key. A talisman whose rule finds no cell stays in hand.
 * A talisman already where its rule puts it stays, so ♃'s 3-point one is
 * never lifted from under a building it keeps standing.
 */
import {
  buildingLevel,
  byKey,
  championPostNow,
  combOf,
  depthOf,
  distance,
  frontWalls,
  HEART,
  heartOf,
  heldDeposit,
  hiveFront,
  neighbours,
  PLANETS,
  heldBy,
  rallyInEffect,
  shellOf,
  talismanPoints,
  warmth,
  warmthAt,
  type GameState,
  type Planet,
  type Talisman,
  type TalismanPoints,
} from '../engine/engine';
import { act } from './cycle';

/** The held cells of the front a talisman may stand on, but the Heart. */
const frontCells = (state: GameState): string[] => hiveFront(state).filter((k) => k !== HEART);

/** `keys` best first by `score`, ties by key; null with none. */
const best = (keys: readonly string[], score: (key: string) => number): string | null => [...keys].sort((a, b) => score(b) - score(a) || byKey(a, b))[0] ?? null;

/** The wax on `key`. */
const waxOn = (state: GameState, key: string): number => state.walls[key]?.wax ?? 0;

/** The cell `planet`'s 1-point and 2-point talismans go on by its rule, or null where it finds none. */
export function talismanCell(state: GameState, planet: Planet): string | null {
  const shell = shellOf(state);
  const cells = state.map.cells;
  const beside = (key: string, of: (k: string) => boolean): number => neighbours(shell, key).filter((n) => cells[n] !== undefined && of(n)).length;
  switch (planet) {
    case 'Sun':
      return HEART;
    case 'Mars':
      return championPostNow(state);
    case 'Saturn':
    case 'Moon':
      // The front cell her husks strike first: the least wax (`byWax`).
      return frontWalls(state)[0]?.key ?? frontCells(state).sort(byKey)[0] ?? null;
    case 'Mercury':
      return best(frontCells(state), (k) => beside(k, (n) => cells[n]!.side === 'shell'));
    case 'Jupiter': {
      const heat = warmth(state);
      const nurseries = Object.keys(state.buildings).filter((k) => state.buildings[k] === 'nursery' && buildingLevel(state.buildingLevels, k) > 0);
      return best(nurseries, (k) => warmthAt(heat, k));
    }
    case 'Venus': {
      const held = Object.keys(cells).filter((k) => cells[k]!.side === 'hive');
      const deposits = (k: string): number => beside(k, (n) => cells[n]!.side === 'hive' && cells[n]!.yield > 1);
      const cell = best(held, deposits);
      return cell !== null && deposits(cell) > 0 ? cell : null;
    }
  }
}

/** The cell `planet`'s 3-point talisman goes on by its rule, `placed` the talismans already chosen this tending; null where it finds none. */
export function landmarkCell(state: GameState, planet: Planet, placed: readonly Talisman[]): string | null {
  const shell = shellOf(state);
  const cells = state.map.cells;
  const held = Object.keys(cells).filter((k) => cells[k]!.side === 'hive');
  const front = frontCells(state);
  switch (planet) {
    case 'Sun':
      return best(Object.keys(state.buildings), (k) => depthOf(shell, k));
    case 'Moon': {
      const others = (k: string): number => placed.filter((t) => t.cell === k && t.planet !== 'Moon').length;
      const cell = best(held, others);
      return cell !== null && others(cell) > 0 ? cell : null;
    }
    case 'Mercury':
      return best(front, (k) => waxOn(state, k));
    case 'Saturn': {
      const lure = placed.find((t) => t.planet === 'Mercury' && t.points === 3)?.cell;
      return best(lure === undefined ? front : front.filter((k) => neighbours(shell, lure).includes(k)), (k) => waxOn(state, k));
    }
    case 'Venus':
      return best(
        held.filter((k) => heldDeposit({ ...state, talismans: placed }, k)),
        (k) => combOf(state, k),
      );
    case 'Mars': {
      const rally = rallyInEffect(state);
      if (rally !== null) return [...front].sort(byKey).find((k) => neighbours(shell, rally).includes(k)) ?? null;
      const heart = heartOf(shell);
      return best(front, (k) => -distance(shell, k, heart));
    }
    case 'Jupiter':
      return best(Object.keys(state.buildings), (k) => heldBy(state.propolisHeld, k, state.buildings[k]!));
  }
}

/** How `points` talisman points are bought (spec 07, #433): a 3-point talisman at three, then a 2-point with the next two, then 1-point ones. */
export function bought(points: number): TalismanPoints[] {
  const three = points >= 3 ? 1 : 0;
  const two = points - 3 * three >= 2 ? 1 : 0;
  return [...Array<TalismanPoints>(three).fill(3), ...Array<TalismanPoints>(two).fill(2), ...Array<TalismanPoints>(points - 3 * three - 2 * two).fill(1)];
}

/** The 3-point talismans chosen after the rest, in this order: ♄'s stands beside ☿'s, and ☽'s where the most others stand. */
const LAST: readonly Planet[] = ['Saturn', 'Moon'];

/** The talismans the plain player wants on the map now: each planet's bought, on its rules' cells, ♄'s and then ☽'s 3-point ones chosen last. */
export function wanted(state: GameState): Talisman[] {
  const out: Talisman[] = [];
  const bare = { ...state, talismans: [] };
  const landmark = (planet: Planet): void => {
    const at = landmarkCell(bare, planet, out);
    if (at !== null) out.push({ planet, cell: at, points: 3 });
  };
  const later: Planet[] = [];
  for (const planet of PLANETS) {
    const cell = talismanCell(bare, planet);
    for (const points of bought(talismanPoints(state, planet))) {
      if (points === 3) {
        if (LAST.includes(planet)) later.push(planet);
        else landmark(planet);
      } else if (cell !== null) out.push({ planet, cell, points });
    }
  }
  for (const planet of LAST) if (later.includes(planet)) landmark(planet);
  return out;
}

/** The talismans of `of` not matched one for one in `against`. */
function unmatched(of: readonly Talisman[], against: readonly Talisman[]): Talisman[] {
  const left = [...against];
  return of.filter((t) => {
    const i = left.findIndex((u) => u.planet === t.planet && u.cell === t.cell && u.points === t.points);
    if (i < 0) return true;
    left.splice(i, 1);
    return false;
  });
}

/** `state` with its talismans where the plain player wants them (`wanted`): those elsewhere lifted, then those missing placed. */
export function placeTalismans(state: GameState, at: number): GameState {
  const want = wanted(state);
  for (const t of unmatched(state.talismans, want)) state = act(state, { type: 'liftTalisman', planet: t.planet, cell: t.cell, points: t.points, at });
  for (const t of unmatched(want, state.talismans)) state = act(state, { type: 'placeTalisman', planet: t.planet, cell: t.cell, points: t.points, at });
  return state;
}
