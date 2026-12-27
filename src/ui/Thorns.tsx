/**
 * The thorns (#550, #553; `DESIGN.md`, the map): the line whose crossing stirs
 * the shell. Along each edge between the nearest ground the hive has reached
 * and the cells a step nearer the heart (`thornsOf`) the shell's cell grows
 * three barbs toward the hive: cut from its own edge, flush with it, in its
 * hue on honey and in its hue lit where both sides are the shell's, the
 * sheet's seam running round them as round any cell. There is no line but the
 * cell's edge. An edge the next surge strikes has a short barb at each side of
 * its notch. Every barb keeps within its own edge, so none crosses a corner.
 * On honey they are drawn over the cells, so one is told where it crosses a wall,
 * and under the bees and what lies across cells; on the shell's ground under
 * its cells' marks, so none cuts through a hold or a crosshair.
 * As the line moves, the old one snaps, a short mark that ends, and the new one
 * grows; under reduced motion it is a swap (map-heart.css).
 */
import { useRef } from 'preact/hooks';
import { edgeTo, FLOURISH_MS } from './flourish';
import { centreOf, R } from './geometry';
import { f2 } from './mapArt';
import type { MapReading } from './mapReading';

/** A barb: where it stands along its edge from the middle, its half width at the root, how far its point stands off the edge, and how far it leans along it. */
interface Barb {
  readonly x: number;
  readonly half: number;
  readonly out: number;
  readonly lean: number;
}
const LONG = { half: 0.95, out: 2.7, lean: 0.3 };
const SHORT = { half: 0.75, out: 1.75, lean: 0 };
const WHOLE: readonly Barb[] = [-0.29 * R, 0, 0.29 * R].map((x) => ({ x, ...LONG }));
/** Clear of the notch, which is as wide as half the edge. */
const NOTCHED: readonly Barb[] = [-0.38 * R, 0.38 * R].map((x) => ({ x, ...SHORT }));

/** Where the shell's cell begins, past the middle of the seam: a barb on honey is rooted in it, across the seam. */
const ROOT = 0.4;
/** On the shell's own ground the barbs stand on the seam. */
const SEAM = -0.12;
/** The seam round a barb: how much wider it is cut at the root, and how much longer at its point, so it is as wide along the flanks. */
const CASE = { side: 0.38, point: 0.8, root: -0.2 };

/** Barbs as one path, their flanks hollow, each to a true point; `cased`, the seam round them. */
const barbs = (all: readonly Barb[], root: number, cased = false): string => {
  const [side, point] = cased ? [CASE.side, CASE.point] : [0, 0];
  return all
    .map(({ x, half, out, lean }) => {
      const waist = f2(-out * 0.4);
      return `M${f2(x - half - side)} ${root}Q${f2(x - half * 0.2 - side * 0.8)} ${waist} ${f2(x + lean)} ${f2(-out - point)}Q${f2(x + half * 0.45 + side * 0.8)} ${waist} ${f2(x + half + side)} ${root}Z`;
    })
    .join('');
};
const cutOf = (all: readonly Barb[]) => ({ case: barbs(all, CASE.root, true), honey: barbs(all, ROOT), shell: barbs(all, SEAM) });
const CUT = { whole: cutOf(WHOLE), notched: cutOf(NOTCHED) };

/** One edge of the line: where it lies on the map, whose ground its barbs stand over, and whether the next surge's notch stands in its middle. */
export interface Briar {
  readonly at: string;
  readonly over: 'honey' | 'shell';
  readonly notched: boolean;
}

/** Where the edge between two cells lies, turned so the ground past it is below and its barbs point up, at the hive. */
function placed(from: string, to: string): string {
  const [a, b] = [centreOf(from), centreOf(to)];
  return `translate(${f2((a.x + b.x) / 2)} ${f2((a.y + b.y) / 2)}) rotate(${f2((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI - 90)})`;
}

/** The line along `edges`, the seams all under the barbs, so no edge's cuts into the next one's. `ghost`: the Grimoire's, naming nothing for the tests. */
export function ThornLine({ edges, state = 'still', ghost = false }: { edges: readonly Briar[]; state?: 'still' | 'grown' | 'snapped'; ghost?: boolean }) {
  return (
    <g class={`thorns ${state}`} data-thorns={ghost || state === 'snapped' ? undefined : edges.length} aria-hidden="true">
      {(['case', 'line'] as const).map((pass) => (
        <g key={pass} class={pass}>
          {edges.map((e) => (
            <g key={e.at} transform={e.at}>
              <path class={`spikes over-${e.over}`} d={CUT[e.notched ? 'notched' : 'whole'][pass === 'case' ? 'case' : e.over]} />
            </g>
          ))}
        </g>
      ))}
    </g>
  );
}

/** The line drawn, the one before it, when it moved (wall ms), and the ground both are on. */
interface Grown {
  readonly ground: number;
  readonly id: string;
  readonly edges: readonly Briar[];
  readonly was: readonly Briar[];
  readonly at: number | null;
}

/** The map's thorns at `now` that stand over `over`, on the ground `ground` (its seed): a line met standing, or on other ground, stands already. */
export function Thorns({ map, ground, now, over }: { map: MapReading; ground: number; now: number; over: Briar['over'] }) {
  const last = useRef<Grown | null>(null);
  const id = map.thorns.map((e) => `${e.from}>${e.to}`).join(' ');
  const edges = map.thorns.map((e): Briar => ({ at: placed(e.from, e.to), over: map.cells.get(e.from)?.side === 'hive' ? 'honey' : 'shell', notched: map.cells.get(e.from)?.bite === edgeTo(e.from, e.to) }));
  const was = last.current;
  if (was === null || was.ground !== ground) last.current = { ground, id, edges, was: [], at: null };
  else if (was.id !== id) last.current = { ground, id, edges, was: was.edges, at: now };
  else last.current = { ...was, edges };
  const line = last.current;
  // The line is one: both parts snap and grow as any of it moves.
  const here = (all: readonly Briar[]) => all.filter((e) => e.over === over);
  const [stands, stood] = [here(line.edges), here(line.was)];
  return (
    <>
      {line.at !== null && now - line.at < FLOURISH_MS && stood.length > 0 && <ThornLine key={`snapped ${line.at}`} edges={stood} state="snapped" />}
      {stands.length > 0 && <ThornLine key={id} edges={stands} state={line.at === null ? 'still' : 'grown'} />}
    </>
  );
}
