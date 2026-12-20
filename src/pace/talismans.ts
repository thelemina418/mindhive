/**
 * The plain player's talismans (spec 07, Talismans, The plain player): each
 * tending it lifts every talisman and puts all of each planet's points, as
 * 1-point talismans, on one cell its planet's rule chooses: ☉ on the Heart;
 * ♂ on the cell the champions stand on; ♄ and ☽ on the front cell with the
 * least wax; ☿ on the front cell beside the most of her cells; ♃ on its
 * warmest nursery; ♀ on the held cell beside the most deposits (the rule
 * spec 07 gives ♀'s 2-point talisman, #428). Ties by key. A planet whose
 * rule finds no cell keeps its points in hand.
 */
import { buildingLevel, byKey, championPostNow, frontWalls, HEART, hiveFront, neighbours, PLANETS, shellOf, talismansInHand, warmth, warmthAt, type GameState, type Planet } from '../engine/engine';
import { act } from './cycle';

/** The held cells of the front a talisman may stand on, but the Heart. */
const frontCells = (state: GameState): string[] => hiveFront(state).filter((k) => k !== HEART);

/** `keys` best first by `score`, ties by key; null with none. */
const best = (keys: readonly string[], score: (key: string) => number): string | null => [...keys].sort((a, b) => score(b) - score(a) || byKey(a, b))[0] ?? null;

/** The cell `planet`'s talismans go on by its rule, or null where it finds none. */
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

/** `state` with every talisman lifted and each planet's points placed by its rule (`talismanCell`). */
export function placeTalismans(state: GameState, at: number): GameState {
  for (const t of [...state.talismans]) state = act(state, { type: 'liftTalisman', planet: t.planet, cell: t.cell, at });
  for (const planet of PLANETS) {
    const cell = talismanCell(state, planet);
    if (cell === null) continue;
    for (let n = talismansInHand(state, planet); n > 0; n--) state = act(state, { type: 'placeTalisman', planet, cell, at });
  }
  return state;
}
