/** The ground events a run times (spec 05, Pace runner): what breaks a flat stretch. */
import { depthOf, shellOf, type GameState } from '../engine/engine';
import type { Point } from './gaps';

/** Buildings deployed in all, of every kind. */
export const deployments = (s: GameState): number => Object.values(s.hive.deployed).reduce((n, k) => n + k, 0);

/** The deepest depth the hive holds a cell of. */
export const deepestHeld = (s: GameState): number => {
  const shell = shellOf(s);
  return Math.max(...Object.entries(s.map.cells).flatMap(([key, c]) => (c.side === 'hive' ? [depthOf(shell, key)] : [])));
};

/**
 * The ground events from `before` to `after`, at credited hour `hours` (spec
 * 05, Pace runner): each deployment, each deposit taken, and each depth deeper
 * than `deepest` (by default the deepest `before` holds) the hive now holds a
 * cell of. Each is something new reached, a point on the timeline that breaks
 * a flat stretch. A strength level bought is none of these.
 */
export function groundEvents(before: GameState, after: GameState, hours: number, deepest = deepestHeld(before)): Point[] {
  const out: Point[] = [];
  for (let n = deployments(before); n < deployments(after); n++) out.push({ label: 'Deployment', hours });
  for (const [key, cell] of Object.entries(after.map.cells)) {
    if (cell.side === 'hive' && cell.yield > 1 && before.map.cells[key]?.side !== 'hive') out.push({ label: 'Deposit taken', hours });
  }
  for (let depth = deepest + 1; depth <= deepestHeld(after); depth++) out.push({ label: `Depth ${depth} reached`, hours });
  return out;
}
