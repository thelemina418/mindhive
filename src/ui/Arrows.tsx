/**
 * The strike, drawn on pointing (ADR 0025, Pointing shows the strike): for
 * the cell the Inspector reads (pointed at, focused by keyboard, or
 * selected), an arrow across each edge the hive strikes over. A cell of
 * the shell's draws the arrows striking it; a cell of the hive's draws its arrows
 * out. An arrow is heavier for more soldiers, and writes no number: the
 * counts are the Inspector's. Ink, cased in the sheet's ground, so it reads
 * over either side on both sheets. It stands still.
 */
import { centreOf } from './geometry';
import { f2 } from './mapArt';
import type { EdgeReading, MapReading } from './mapReading';

/** The edges struck across now that touch `key`: into it when it is the shell's, out of it when it is the hive's. */
export function strikesAt(map: MapReading, key: string): EdgeReading[] {
  return map.edges.filter((e) => e.soldiers > 0 && (map.cells.get(e.to)?.strike ?? 0) > 0 && (e.to === key || e.from === key));
}

/** The soldiers at which an arrow is as heavy as it gets. */
const HEAVIEST = 6;

/** An arrow's weight, its shaft's width in map units: 0.75 for one soldier, 2 for `HEAVIEST` or more. */
export const weightOf = (soldiers: number): number => 0.5 + 0.25 * Math.max(1, Math.min(HEAVIEST, soldiers));

/** How far behind the edge an arrow starts, and how far past it its point stands. */
const TAIL = 1.7;
const POINT = 4.7;
/** From the middle of a cell to the middle of the next. */
const WIDE = Math.hypot(centreOf('1,0').x - centreOf('0,0').x, centreOf('1,0').y - centreOf('0,0').y);

/** One arrow across the edge between the centres `a` and `b`, toward `b`, `w` wide: its outline, round the middle of the edge. */
function outline(a: { x: number; y: number }, b: { x: number; y: number }, w: number): string {
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const [ux, uy] = [(b.x - a.x) / d, (b.y - a.y) / d];
  const [mx, my] = [(a.x + b.x) / 2, (a.y + b.y) / 2];
  const head = 2 + w * 0.8;
  const barb = 1.05 + w * 0.75;
  // A throw past the cells beside it goes the whole way: half of what is more than a cell's width, at either end.
  const more = Math.max(0, d - WIDE) / 2;
  const at = (along: number, across: number) => `${f2(mx + ux * along - uy * across)},${f2(my + uy * along + ux * across)}`;
  return [at(-TAIL - more, w / 2), at(POINT + more - head, w / 2), at(POINT + more - head, barb), at(POINT + more, 0), at(POINT + more - head, -barb), at(POINT + more - head, -w / 2), at(-TAIL - more, -w / 2)].join(' ');
}

/** One arrow across the edge between the centres `from` and `to`, as heavy as `soldiers` make it: the map's, and the Grimoire's figure of one. */
export function StrikeArrow({ from, to, soldiers, edge }: { from: { x: number; y: number }; to: { x: number; y: number }; soldiers: number; edge?: string }) {
  return <polygon class="arrow" data-arrow={edge} data-weight={edge === undefined ? undefined : weightOf(soldiers).toFixed(2)} points={outline(from, to, weightOf(soldiers))} />;
}

export function Arrows({ map, at }: { map: MapReading; at: string }) {
  const edges = strikesAt(map, at);
  if (edges.length === 0) return null;
  return (
    <g class="arrows" data-arrows={at} aria-hidden="true">
      {edges.map((e) => (
        <StrikeArrow key={`${e.from}>${e.to}`} from={centreOf(e.from)} to={centreOf(e.to)} soldiers={e.soldiers} edge={`${e.from}>${e.to}`} />
      ))}
    </g>
  );
}
