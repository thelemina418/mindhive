/**
 * The JSON `npm run measure` prints for one viewport (#147), from what the
 * page reported: its regions, its map cells and its scroll sizes. The shape is
 * documented in `scripts/measure.ts`.
 */
import type { Viewport } from './measure-args';

/** A box in CSS pixels from the viewport's top left, as `getBoundingClientRect` gives it. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** What the page reports, before any sum. */
export interface Raw {
  readonly viewport: Viewport;
  /** The scrolling element's sizes. */
  readonly scroll: { readonly scrollWidth: number; readonly clientWidth: number; readonly scrollHeight: number; readonly clientHeight: number };
  /** Each named region's box, or null when it is not on the page. `map` clips the cells and `mapToolbar` is what they may overlap. */
  readonly regions: Readonly<Record<string, Box | null>>;
  /** Each map cell's outline, by its key (`q,r`). */
  readonly cells: readonly { readonly cell: string; readonly box: Box }[];
}

export interface Overlap {
  readonly a: 'map-toolbar';
  readonly b: string;
  /** Square CSS pixels shared. */
  readonly area: number;
}

export interface Report {
  readonly viewport: Viewport;
  readonly scrolls: { readonly x: boolean; readonly y: boolean };
  readonly regions: Readonly<Record<string, Box | null>>;
  readonly overlaps: readonly Overlap[];
}

/** Where `a` and `b` meet, or null if they only touch or are apart. */
function intersect(a: Box, b: Box): Box | null {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const width = Math.min(a.x + a.width, b.x + b.width) - x;
  const height = Math.min(a.y + a.height, b.y + b.height) - y;
  return width > 0 && height > 0 ? { x, y, width, height } : null;
}

/** The report for `raw`: every cell, as much of it as the map shows, that crosses the toolbar is an overlap. */
export function report(raw: Raw): Report {
  const { map, mapToolbar } = raw.regions;
  const overlaps: Overlap[] = [];
  if (map && mapToolbar)
    for (const { cell, box } of raw.cells) {
      const shown = intersect(box, map);
      const shared = shown && intersect(shown, mapToolbar);
      if (shared) overlaps.push({ a: 'map-toolbar', b: cell, area: Math.round(shared.width * shared.height * 100) / 100 });
    }
  const { scrollWidth, clientWidth, scrollHeight, clientHeight } = raw.scroll;
  return { viewport: raw.viewport, scrolls: { x: scrollWidth > clientWidth, y: scrollHeight > clientHeight }, regions: raw.regions, overlaps };
}
