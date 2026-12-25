/**
 * Raising and moving buildings (spec 09, Buildings), both in tending: a
 * level bought with honey stands at once, without end; the first puts the
 * building on the free held cell nearest the Heart; and any but the Heart
 * moves to another free held cell for nothing. Pure.
 */
import { hasMagic } from './classes';
import { byKey } from './front';
import { buildingOn, levelPrice } from './levers';
import { depthOf, HEART, heartOf } from './map';
import { gte, sub } from './num';
import { shellOf, type Shell } from './shells';
import { BUILDING_KINDS, type BuildingKind, type Buildings, type GameState } from './state';

/** Whether `kind` has work on `shell`: the Chandlery only where she sends raids, so it is first met on Lilith (spec 09, Push back), and the Shrine only where magic is met, from Gamaliel on; any other everywhere. */
export const hasWork = (shell: Shell, kind: BuildingKind): boolean => (kind === 'chandlery' ? shell.raids !== null : kind === 'shrine' ? hasMagic(shell) : true);

/** The buildings the hive may raise on the shell it attempts, in the panel's order. */
export const buildingsHere = (state: Pick<GameState, 'map' | 'ladder'>): readonly BuildingKind[] => BUILDING_KINDS.filter((k) => hasWork(shellOf(state), k));

/** Whether a building may stand on `cell`: ground the hive holds, no deposit, neither heart, and no building there. */
export function mayStand(state: Pick<GameState, 'map' | 'ladder' | 'buildings'>, cell: string): boolean {
  const at = state.map.cells[cell];
  return at?.side === 'hive' && at.yield === 1 && cell !== HEART && cell !== heartOf(shellOf(state)) && buildingOn(state.buildings, cell) === null;
}

/** The cell a building's first level stands on: the free held cell nearest the Heart, ties by the higher cell level, then by key; null with none free. */
export function freeCell(state: Pick<GameState, 'map' | 'ladder' | 'buildings' | 'levels'>): string | null {
  const shell = shellOf(state);
  const level = (k: string): number => state.levels[k]?.level ?? 0;
  return (
    Object.keys(state.map.cells)
      .filter((k) => mayStand(state, k))
      .sort((a, b) => depthOf(shell, a) - depthOf(shell, b) || level(b) - level(a) || byKey(a, b))[0] ?? null
  );
}

/** `buildings` with `kind`'s next level raised, on `cell` if it stands nowhere yet. */
export const withLevel = (buildings: Buildings, kind: BuildingKind, cell: string | null): Buildings => ({ ...buildings, [kind]: { level: buildings[kind].level + 1, cell: buildings[kind].cell ?? cell } });

/** Whether `kind` may be raised a level: it has work here, the honey covers it, and it stands somewhere or has a free cell to stand on. One on a cell she took may be raised too; it stays stopped. */
export const mayRaise = (state: GameState, kind: BuildingKind): boolean => {
  const building = state.buildings[kind];
  return building !== undefined && hasWork(shellOf(state), kind) && gte(state.honey, levelPrice(building.level)) && (building.cell !== null || freeCell(state) !== null);
};

/** `state` with `kind` a level higher, its honey paid. */
export function raise(state: GameState, kind: BuildingKind): GameState {
  if (!mayRaise(state, kind)) return state;
  return { ...state, honey: sub(state.honey, levelPrice(state.buildings[kind].level)), buildings: withLevel(state.buildings, kind, freeCell(state)) };
}

/** Whether `kind` may move to `cell`: raised, never the Heart, and a free held cell. */
export const mayMove = (state: GameState, kind: BuildingKind, cell: string): boolean => kind !== 'heart' && (state.buildings[kind]?.cell ?? null) !== null && mayStand(state, cell);

/** `state` with `kind` standing on `cell`, its level kept. */
export const moveBuilding = (state: GameState, kind: BuildingKind, cell: string): GameState =>
  mayMove(state, kind, cell) ? { ...state, buildings: { ...state.buildings, [kind]: { ...state.buildings[kind], cell } } } : state;
