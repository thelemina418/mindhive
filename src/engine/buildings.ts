/**
 * Raising buildings (spec 09, Buildings), in tending: a level bought with
 * honey works at once, without end. A building is the Heart's and stands on
 * no cell (ADR 0036). Pure.
 */
import { hasMagic } from './classes';
import { levelPrice } from './levers';
import { gte, sub } from './num';
import { hasPollen } from './pollen';
import { shellOf, type Shell } from './shells';
import { BUILDING_KINDS, type BuildingKind, type Buildings, type GameState } from './state';

/** Whether `kind` has work on `shell`: the Chandlery only where it sends surges, so it is first met on Lilith (spec 09, Push back), the Shrine only where magic is met, from Gamaliel on, and the Dance floor only where pollen is, from Samael on; any other everywhere. */
export const hasWork = (shell: Shell, kind: BuildingKind): boolean => (kind === 'chandlery' ? shell.surges !== null : kind === 'shrine' ? hasMagic(shell) : kind === 'dance floor' ? hasPollen(shell) : true);

/** The buildings the hive may raise on the shell it attempts, in the panel's order. */
export const buildingsHere = (state: Pick<GameState, 'map' | 'ladder' | 'vow'>): readonly BuildingKind[] => BUILDING_KINDS.filter((k) => hasWork(shellOf(state), k));

/** `buildings` with `kind`'s next level raised. */
export const withLevel = (buildings: Buildings, kind: BuildingKind): Buildings => ({ ...buildings, [kind]: { level: buildings[kind].level + 1 } });

/** Whether `kind` may be raised a level: it has work here and the honey covers it. */
export const mayRaise = (state: GameState, kind: BuildingKind): boolean => {
  const building = state.buildings[kind];
  return building !== undefined && hasWork(shellOf(state), kind) && gte(state.honey, levelPrice(building.level));
};

/** `state` with `kind` a level higher, its honey paid. */
export const raise = (state: GameState, kind: BuildingKind): GameState =>
  mayRaise(state, kind) ? { ...state, honey: sub(state.honey, levelPrice(state.buildings[kind].level)), buildings: withLevel(state.buildings, kind) } : state;
