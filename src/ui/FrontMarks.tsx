/**
 * What the map draws across cells (`DESIGN.md`, the map):
 * on an edge of the front struck across with places free, the soldiers
 * striking against its places, on a disc of the sheet just inside the shell's cell; the shell's
 * husks in flight, each a dart in its hue on a dotted path from its heart,
 * and a ring in its hue round the cell it flies at. The count is one of the
 * map's two numbers.
 * Each carries data attributes for tests and the measure script.
 */
import { heartOf, type Shell } from '../engine/engine';
import { centreOf, R } from './geometry';
import { f2, hexAt } from './mapArt';
import { counted, type HuskReading, type MapReading } from './mapReading';

/** Where an edge's count stands, from the edge's middle: this far into the shell's cell, its rim on the seam, and this far along to the edge's end clockwise round that cell. */
export const COUNT_AT = { in: 1.6, along: 3.65 };
/** The disc's radius, in map units. */
const COUNT_R = 2.4;

/**
 * Where an edge's count is written: just inside the shell's cell, since the edge
 * itself is the soldiers', who line it (ADR 0025), in the corner at its
 * clockwise end. Each edge of a cell has a corner of its own, so two counts never
 * meet, and none covers the time left in the middle (#388,
 * #552).
 */
function edgePoint(from: string, to: string): { x: number; y: number } {
  const [a, b] = [centreOf(from), centreOf(to)];
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const [ux, uy] = [(b.x - a.x) / d, (b.y - a.y) / d];
  return { x: (a.x + b.x) / 2 + ux * COUNT_AT.in + uy * COUNT_AT.along, y: (a.y + b.y) / 2 + uy * COUNT_AT.in - ux * COUNT_AT.along };
}

/**
 * A husk's flight from `from` to its cell: a shallow curve, the point on it at `along`, and the way it heads there.
 * `d` is what is left of it, drawn back from the cell, so its dots stay where they are as the husk comes on.
 */
function flight(from: { x: number; y: number }, to: { x: number; y: number }, along: number) {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const d = Math.hypot(dx, dy) || 1;
  // The control point stands off the straight way, to the left of the flight, so the path bows.
  const c = { x: (from.x + to.x) / 2 + (dy / d) * d * 0.16, y: (from.y + to.y) / 2 - (dx / d) * d * 0.16 };
  const t = along;
  const at = { x: (1 - t) ** 2 * from.x + 2 * (1 - t) * t * c.x + t ** 2 * to.x, y: (1 - t) ** 2 * from.y + 2 * (1 - t) * t * c.y + t ** 2 * to.y };
  const ahead = { x: (1 - t) * c.x + t * to.x, y: (1 - t) * c.y + t * to.y };
  const heading = { x: 2 * (1 - t) * (c.x - from.x) + 2 * t * (to.x - c.x), y: 2 * (1 - t) * (c.y - from.y) + 2 * t * (to.y - c.y) };
  // Turned from the straight way, never by the compass, which would spin a husk flying left as it passes due west.
  const off = Math.atan2(dx * heading.y - dy * heading.x, dx * heading.x + dy * heading.y);
  return { d: `M${f2(to.x)} ${f2(to.y)}Q${f2(ahead.x)} ${f2(ahead.y)} ${f2(at.x)} ${f2(at.y)}`, at, turn: ((Math.atan2(dy, dx) + off) * 180) / Math.PI };
}

const RING = hexAt(0, 0, R * 0.985);

/**
 * A husk in flight from `from` to `to` (map units), `along` its way (0–1):
 * the ring round the cell it flies at, its dotted path and its dart. The
 * map draws each husk through this whenever it draws, so the dart moves between
 * steps (`huskAlong`), and the stylesheet glides it from one drawing to the
 * next, which are a dozen a second (`frames.ts`); the Grimoire draws its figure of one.
 */
export function HuskFlight({ from, to, along, target, left }: { from: { x: number; y: number }; to: { x: number; y: number }; along: number; target?: string; left?: number }) {
  const f = flight(from, to, along);
  return (
    <g class="husk" data-husk={target} data-left={left} data-along={target === undefined ? undefined : along.toFixed(3)}>
      <g transform={`translate(${f2(to.x)} ${f2(to.y)})`}>
        <polygon class="case" points={RING} />
        <polygon class="target" points={RING} />
      </g>
      <path class="case" d={f.d} />
      <path class="path" d={f.d} />
      <polygon class="dart" points="-2,-2.4 3.1,0 -2,2.4" style={{ transform: `translate(${f2(f.at.x)}px, ${f2(f.at.y)}px) rotate(${f.turn.toFixed(1)}deg)` }} />
    </g>
  );
}

/** A husk in flight, from the shell's heart (`from`) or from the demon that sent it (spec 02, The shells' demons). */
function Husk({ husk, from }: { husk: HuskReading; from: { x: number; y: number } }) {
  return <HuskFlight from={husk.from === undefined ? from : centreOf(husk.from)} to={centreOf(husk.target)} along={husk.along} target={husk.target} left={husk.left} />;
}

/** An edge's count at (`x`, `y`): the soldiers striking across it against its places, on a disc of the sheet. `edge` names it on the map. */
export function EdgeCount({ x, y, soldiers, places, edge }: { x: number; y: number; soldiers: number; places: number; edge?: string }) {
  return (
    <g class="edge" data-edge={edge} data-soldiers={edge === undefined ? undefined : soldiers} data-places={edge === undefined ? undefined : places} transform={`translate(${f2(x)} ${f2(y)})`}>
      <circle r={COUNT_R} />
      <text class="number" y={0.1}>{`${soldiers}/${places}`}</text>
    </g>
  );
}

/** The marks across cells of `map`'s reading, on `shell`'s ground. An edge of `arrowed` (`from>to`) has an arrow drawn across it, which takes its count's place: the count is the Inspector's while it reads that cell. */
export function FrontMarks({ map, shell, arrowed = [] }: { map: MapReading; shell: Shell; arrowed?: readonly string[] }) {
  const heart = centreOf(heartOf(shell));
  return (
    <g class="front-marks" aria-hidden="true">
      {map.husks.map((h) => (
        <Husk key={h.id} husk={h} from={heart} />
      ))}
      {map.edges.filter((e) => counted(e) && !arrowed.includes(`${e.from}>${e.to}`)).map((e) => {
        const p = edgePoint(e.from, e.to);
        return <EdgeCount key={`${e.from}>${e.to}`} x={p.x} y={p.y} soldiers={e.soldiers} places={e.places} edge={`${e.from}>${e.to}`} />;
      })}
    </g>
  );
}
