/**
 * The map by keyboard (#369): the map is one stop in the tab order, on the
 * cell last focused (else the selected one, else the Heart), and the arrow
 * keys walk from it. Left and right go along the row. Up and down go to the
 * row above or below, to the cell nearest the column the walk began in, so
 * a walk straight up a hexagonal grid does not drift. Enter or Space does
 * what a click on the cell does. Focus on a cell points at it
 * (`pointing.ts`). Pure, but for `focusCell`.
 */
import { centre } from './geometry';
import type { Place } from '../engine/engine';

export type Arrow = 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown';

export const isArrow = (key: string): key is Arrow => key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'ArrowDown';

const EPS = 0.01;

/**
 * The cell an arrow goes to from `from` among `places`, or null at the
 * map's edge. `column` is the x the walk up or down began at, or null.
 */
export function step(places: readonly Place[], from: string, arrow: Arrow, column: number | null): string | null {
  const here = places.find((p) => p.key === from);
  if (!here) return null;
  const at = centre(here);
  const spots = places.filter((p) => p.key !== from).map((p) => ({ key: p.key, ...centre(p) }));
  if (arrow === 'ArrowLeft' || arrow === 'ArrowRight') {
    const way = arrow === 'ArrowLeft' ? -1 : 1;
    const row = spots.filter((s) => Math.abs(s.y - at.y) < EPS && (s.x - at.x) * way > EPS);
    return row.sort((a, b) => (a.x - b.x) * way)[0]?.key ?? null;
  }
  const way = arrow === 'ArrowUp' ? -1 : 1;
  const beyond = spots.filter((s) => (s.y - at.y) * way > EPS);
  if (beyond.length === 0) return null;
  const next = Math.min(...beyond.map((s) => (s.y - at.y) * way));
  const x = column ?? at.x;
  return beyond.filter((s) => (s.y - at.y) * way - next < EPS).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x) || a.x - b.x)[0]!.key;
}

/** Moves keyboard focus to the map's cell `key` under `root`. */
export function focusCell(root: ParentNode, key: string): void {
  const el = root.querySelector(`[data-cell="${key}"]`);
  if (el instanceof HTMLElement || el instanceof SVGElement) el.focus();
}

/** The walk up or down in hand: the cell it has reached, and the column it began in. */
export type Walk = { readonly key: string; readonly column: number } | null;

/**
 * A key pressed on the map's cell `key`: Enter or Space acts on it
 * (`onCell`), an arrow moves focus to the cell that way. Returns the walk
 * to keep for the next key.
 */
export function keyOnCell(e: KeyboardEvent, key: string, places: readonly Place[], walk: Walk, onCell: (key: string) => void): Walk {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    onCell(key);
    return walk;
  }
  if (!isArrow(e.key)) return walk;
  e.preventDefault();
  const column = walk?.key === key ? walk.column : null;
  const to = step(places, key, e.key, column);
  if (to === null) return walk;
  const map = e.currentTarget instanceof Element ? e.currentTarget.closest('svg') : null;
  if (map) focusCell(map, to);
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') return null;
  return { key: to, column: column ?? centre(places.find((p) => p.key === key)!).x };
}
