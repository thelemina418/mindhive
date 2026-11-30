/** The map's hex geometry, in SVG units, and how a cell is drawn: shared by the map and its lattice. */
import { cellsWithin, HIVE_RADIUS, inTheAbyss, isMapped, keyOf, type CellState, type Hex, type Hive } from '../engine/engine';
import type { Frame } from './viewport';

/** Centre-to-corner size of one hex, in SVG units. */
export const SIZE = 10;
const SQRT3 = Math.sqrt(3);

/** The centre of a flat-top hex in SVG units, the Heart at the origin. */
export const centre = (c: Hex): [number, number] => [SIZE * 1.5 * c.q, SIZE * SQRT3 * (c.r + c.q / 2)];

/** The six corners of a flat-top hex of `size` around (x, y), as an SVG points list. */
export function corners(x: number, y: number, size: number): string {
  return [0, 1, 2, 3, 4, 5]
    .map((i) => {
      const a = (Math.PI / 3) * i;
      return `${(x + size * Math.cos(a)).toFixed(2)},${(y + size * Math.sin(a)).toFixed(2)}`;
    })
    .join(' ');
}

/**
 * How a cell is drawn: its state, or unmapped when it lies beyond the arc's
 * max radius; once ♄ is unsealed, unmapped ring 5 is the Abyss.
 */
export type Drawn = CellState['kind'] | 'abyss';

/** How `cell` is drawn on `hive` (`Drawn`). */
export function drawnAs(hive: Hive, cell: Hex): Drawn {
  const kind = isMapped(hive, cell) ? hive.cells[keyOf(cell)]!.kind : 'unmapped';
  return inTheAbyss(hive, cell) ? 'abyss' : kind;
}

/** Half the side of the map's square base view: the whole hive, with a cell's margin. */
const EXTENT = SIZE * (1.5 * HIVE_RADIUS + 1);

/** What the map's viewport frames: the base view at fit, and every cell's centre, which pan and zoom keep in frame. */
export const MAP_FRAME: Frame = {
  bounds: { x: -EXTENT, y: -EXTENT, width: 2 * EXTENT, height: 2 * EXTENT },
  hive: cellsWithin(HIVE_RADIUS).map(centre),
};
