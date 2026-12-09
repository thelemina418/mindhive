/**
 * What a cell acts on, for the map's pointing previews (philosophy, Look:
 * pointing previews; DESIGN.md, The Pointing Rule): the cells a building of a
 * kind acts on from a cell (`affects`), and the cells a front cell's contest
 * comes from (`attackers`). Each reads the rule the engine plays by, so the
 * marks never say more or less than the play does. Pure.
 */
import { neighbours } from './map';
import { fortCovers, frontOf, hiveFrontOf, spurStrike } from './front';
import { nectaryHoney, strikerPost, strikes } from './hive';
import { shellOf } from './shells';
import type { BuildingKind, GameState } from './state';

/**
 * The cells a building of `kind` on `key` acts on now: a fort its own cell
 * and the held cells beside it, which recover faster (`fortCovers`); a spur
 * her cells beside it, struck harder (`spurStrike`); a nectary the held
 * deposits beside it, which yield more honey (`nectaryHoney`); a comb its own
 * cell. It asks only the ground, not whether a building stands there, so it
 * also says what a kind would act on from a cell it isn't on.
 */
export function affects(state: GameState, kind: BuildingKind, key: string): string[] {
  const shell = shellOf(state);
  const cells = state.map.cells;
  const beside = neighbours(shell, key).filter((n) => cells[n] !== undefined);
  const side = (k: string) => cells[k]!.side;
  const one = { [key]: kind };
  switch (kind) {
    case 'comb':
      return [key];
    case 'fort':
      return [key, ...beside].filter((k) => cells[k] !== undefined && side(k) === 'hive' && fortCovers(shell, one, k));
    case 'spur':
      return beside.filter((k) => side(k) === 'shell' && spurStrike(shell, one, k) > 1);
    case 'nectary':
      return beside.filter((k) => side(k) === 'hive' && cells[k]!.yield > 1 && nectaryHoney(shell, one, k) > 1);
  }
}

/**
 * The cells a front cell's contest comes from: on the hive's front, her cells
 * beside it pressing it (`pushedOn`); on hers, the post the soldiers strike it
 * from, while they strike it. None off the front.
 */
export function attackers(state: GameState, key: string): string[] {
  const shell = shellOf(state);
  const cells = state.map.cells;
  if (hiveFrontOf(shell, cells).includes(key)) return neighbours(shell, key).filter((n) => cells[n]?.side === 'shell');
  if (frontOf(shell, cells).includes(key) && (strikes(state)[key] ?? 0) > 0) return [strikerPost(shell, cells, key)];
  return [];
}

/** The cells the map lightly marks for the cell `key` pointed at: its building's (`affects`) and, on the front, its attackers; never `key` itself, which is lifted. */
export function related(state: GameState, key: string): string[] {
  if (state.map.cells[key] === undefined) return [];
  const kind = state.buildings[key];
  const marked = new Set([...(kind === undefined ? [] : affects(state, kind, key)), ...attackers(state, key)]);
  marked.delete(key);
  return [...marked];
}
