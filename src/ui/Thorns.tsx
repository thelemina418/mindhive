/**
 * The thorns (#550; `DESIGN.md`, the map): the line whose crossing stirs the
 * shell. A slim stem in the sheet's pale, in a hairline of ink, along each
 * edge between the nearest ground the hive has reached and the cells a step
 * nearer the heart (`thornsOf`), three thorns an edge toward the hive. An
 * edge the next surge strikes keeps its notch in the middle one's place.
 * Drawn over the cells, so a thorn is told where it crosses a wall, and under
 * the bees and what lies across cells.
 * As the line moves, the old one snaps, a short mark that ends, and the new one
 * grows; under reduced motion it is a swap (map-heart.css).
 */
import { useRef } from 'preact/hooks';
import { edgeTo, FLOURISH_MS } from './flourish';
import { centreOf, R } from './geometry';
import { f2 } from './mapArt';
import type { MapReading } from './mapReading';

/** Three thorns an edge, as far apart round a corner as along a side. */
const ALONG = [-R / 3, 0, R / 3];
/** A thorn's half width at the stem, how far it stands off it, and how far its point leans along it. */
const THORN = { half: 0.4, out: 2.1, lean: 0.35 };
const STEM = `M${-R / 2} 0H${R / 2}`;
const spikes = (at: readonly number[]): string => at.map((x) => `M${f2(x - THORN.half)} 0L${f2(x + THORN.lean)} ${-THORN.out}L${f2(x + THORN.half)} 0Z`).join('');
const WHOLE = spikes(ALONG);
const NOTCHED = spikes(ALONG.filter((x) => x !== 0));

/** One edge of the line: where it lies on the map, and whether the next surge's notch stands in its middle. */
export interface Briar {
  readonly at: string;
  readonly notched: boolean;
}

/** Where the edge between two cells lies, turned so the ground past it is below the stem and its thorns point up, at the hive. */
function placed(from: string, to: string): string {
  const [a, b] = [centreOf(from), centreOf(to)];
  return `translate(${f2((a.x + b.x) / 2)} ${f2((a.y + b.y) / 2)}) rotate(${f2((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI - 90)})`;
}

/** The line along `edges`, its ink case all under its pale, so no edge's covers the next one's stem. `ghost`: the Grimoire's, naming nothing for the tests. */
export function ThornLine({ edges, state = 'still', ghost = false }: { edges: readonly Briar[]; state?: 'still' | 'grown' | 'snapped'; ghost?: boolean }) {
  return (
    <g class={`thorns ${state}`} data-thorns={ghost || state === 'snapped' ? undefined : edges.length} aria-hidden="true">
      {(['case', 'line'] as const).map((pass) => (
        <g key={pass} class={pass}>
          {edges.map((e) => (
            <g key={e.at} transform={e.at}>
              <path class="stem" d={STEM} />
              <path class="spikes" d={e.notched ? NOTCHED : WHOLE} />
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

/** The map's thorns at `now`, on the ground `ground` (its seed): a line met standing, or on other ground, stands already. */
export function Thorns({ map, ground, now }: { map: MapReading; ground: number; now: number }) {
  const last = useRef<Grown | null>(null);
  const id = map.thorns.map((e) => `${e.from}>${e.to}`).join(' ');
  const edges = map.thorns.map((e): Briar => ({ at: placed(e.from, e.to), notched: map.cells.get(e.from)?.bite === edgeTo(e.from, e.to) }));
  const was = last.current;
  if (was === null || was.ground !== ground) last.current = { ground, id, edges, was: [], at: null };
  else if (was.id !== id) last.current = { ground, id, edges, was: was.edges, at: now };
  else last.current = { ...was, edges };
  const line = last.current;
  return (
    <>
      {line.at !== null && now - line.at < FLOURISH_MS && line.was.length > 0 && <ThornLine key={`snapped ${line.at}`} edges={line.was} state="snapped" />}
      {edges.length > 0 && <ThornLine key={id} edges={edges} state={line.at === null ? 'still' : 'grown'} />}
    </>
  );
}
