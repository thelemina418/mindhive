/**
 * What the map draws across cells (`DESIGN.md`, the map):
 * on an edge of the front struck across with places free, the soldiers
 * striking against its places, on a disc of the sheet just inside her cell; her
 * husks in flight, each a dart in her hue on a dotted path from her heart,
 * and a ring in her hue round the cell it flies at; and in her heart the
 * time to her next raid. Two of the map's three numbers are written here.
 * Each carries data attributes for tests and the measure script.
 */
import { heartOf, type Shell } from '../engine/engine';
import { timer } from './format';
import { centreOf, R } from './geometry';
import { f2, hexAt } from './mapArt';
import { counted, type HuskReading, type MapReading } from './mapReading';

/** How far past the edge, into her cell, an edge's count stands: behind the middle of an edge at her cell's side; on a slanted edge, less far in and this far along it, toward her cell's side. */
export const COUNT_IN = 2.9;
/** On a slanted edge the disc stands in her cell's corner, its rim on the seam, so the widest time a cell is written (`99:59`) is clear of it (#388). */
const COUNT_SLANT = { in: 1.6, along: 3.65 };
/** The disc's radius, in map units. */
const COUNT_R = 2.4;

/**
 * Where an edge's count is written: just inside her cell, since the edge
 * itself is the soldiers', who line it (ADR 0025). Her cell keeps its
 * number below its middle and a small row of darts at its head, so across a
 * slanted edge, which enters by one or the other, the count stands toward
 * her cell's side, clear of both.
 */
function edgePoint(from: string, to: string): { x: number; y: number } {
  const [a, b] = [centreOf(from), centreOf(to)];
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const [ux, uy] = [(b.x - a.x) / d, (b.y - a.y) / d];
  const [mx, my] = [(a.x + b.x) / 2, (a.y + b.y) / 2];
  if (Math.abs(uy) < 0.1) return { x: mx + ux * COUNT_IN, y: my + uy * COUNT_IN };
  // Along the edge, the way that leads to her cell's side: toward her middle's height.
  const side = Math.sign(ux) * Math.sign(uy);
  return { x: mx + ux * COUNT_SLANT.in - side * uy * COUNT_SLANT.along, y: my + uy * COUNT_SLANT.in + side * ux * COUNT_SLANT.along };
}

/** A husk's flight from `from` to its cell: a shallow curve, the point on it at `along`, and the way it heads there. */
function flight(from: { x: number; y: number }, to: { x: number; y: number }, along: number) {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const d = Math.hypot(dx, dy) || 1;
  // The control point stands off the straight way, to the left of the flight, so the path bows.
  const c = { x: (from.x + to.x) / 2 + (dy / d) * d * 0.16, y: (from.y + to.y) / 2 - (dx / d) * d * 0.16 };
  const t = along;
  const at = { x: (1 - t) ** 2 * from.x + 2 * (1 - t) * t * c.x + t ** 2 * to.x, y: (1 - t) ** 2 * from.y + 2 * (1 - t) * t * c.y + t ** 2 * to.y };
  const heading = { x: 2 * (1 - t) * (c.x - from.x) + 2 * t * (to.x - c.x), y: 2 * (1 - t) * (c.y - from.y) + 2 * t * (to.y - c.y) };
  return { d: `M${f2(from.x)} ${f2(from.y)}Q${f2(c.x)} ${f2(c.y)} ${f2(to.x)} ${f2(to.y)}`, at, turn: (Math.atan2(heading.y, heading.x) * 180) / Math.PI };
}

const RING = hexAt(0, 0, R * 0.985);

/**
 * A husk in flight from `from` to `to` (map units), `along` its way (0–1):
 * the ring round the cell it flies at, its dotted path and its dart. The
 * map draws each husk through this, every frame, so the dart glides between
 * steps (`huskAlong`); the Grimoire draws its figure of one.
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
      <polygon class="dart" points="-1.5,-1.75 2.3,0 -1.5,1.75" transform={`translate(${f2(f.at.x)} ${f2(f.at.y)}) rotate(${f.turn.toFixed(1)})`} />
    </g>
  );
}

/** A husk in flight, from her heart (`from`) or from the demon that sent it (spec 02, The shells' demons). */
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

/** The time to her next raid, written at the foot of her heart at (`x`, `y`) in her hue, a husk's dart before it (#418): told from the time her heart has left to fall, written above it in the mark colour as on every struck cell. `named` off for the Grimoire's figure. */
export function Due({ x, y, due, named = true }: { x: number; y: number; due: number; named?: boolean }) {
  const [at, foot] = [x + DUE_SHIFT, y + DUE_Y];
  return (
    <g class="due" data-due={named ? due : undefined}>
      <polygon class="due-dart" points="-0.9,-1 1.3,0 -0.9,1" transform={`translate(${f2(at - DUE_DART)} ${f2(foot)})`} />
      <text class="number due" x={f2(at)} y={f2(foot)}>
        {timer(due)}
      </text>
    </g>
  );
}

/** Where her next raid's time stands under her heart's middle, how far right of it, and how far left of the time its dart stands. */
const DUE_Y = 6.5;
const DUE_SHIFT = 1.2;
const DUE_DART = 3.6;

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
      {map.alarm && <Due x={heart.x} y={heart.y} due={map.alarm.due} />}
    </g>
  );
}
