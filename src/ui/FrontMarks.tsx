/**
 * What the map draws across cells (`docs/design/dance-floor.md`, The map):
 * on an edge of the front struck across and not full, the soldiers striking
 * against how many may, on a disc of the sheet between the two cells; her
 * husks in flight, each a dart in her hue on a dotted path from her heart,
 * and a ring in her hue round the cell it flies at; and in her heart the
 * time to her next husk. Two of the map's four numbers are written here.
 * Each carries data attributes for tests and the measure script.
 */
import { heartOf, type Shell } from '../engine/engine';
import { timer } from './format';
import { centreOf, R } from './geometry';
import { f2, hexAt } from './mapArt';
import { counted, type HuskReading, type MapReading } from './mapReading';

/** Where an edge's count is written: on the edge between its two cells. */
function edgePoint(from: string, to: string): { x: number; y: number } {
  const [a, b] = [centreOf(from), centreOf(to)];
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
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

function Husk({ husk, from }: { husk: HuskReading; from: { x: number; y: number } }) {
  const to = centreOf(husk.target);
  const f = flight(from, to, husk.along);
  return (
    <g class="husk" data-husk={husk.target} data-left={husk.left}>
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

/** The marks across cells of `map`'s reading, on `shell`'s ground. */
export function FrontMarks({ map, shell }: { map: MapReading; shell: Shell }) {
  const heart = centreOf(heartOf(shell));
  return (
    <g class="front-marks" aria-hidden="true">
      {map.husks.map((h, i) => (
        <Husk key={i} husk={h} from={heart} />
      ))}
      {map.edges.filter(counted).map((e) => {
        const p = edgePoint(e.from, e.to);
        return (
          <g key={`${e.from}>${e.to}`} class="edge" data-edge={`${e.from}>${e.to}`} data-soldiers={e.soldiers} data-may={e.may} transform={`translate(${f2(p.x)} ${f2(p.y)})`}>
            <circle r={2.55} />
            <text class="number" y={0.1}>{`${e.soldiers}/${e.may}`}</text>
          </g>
        );
      })}
      {map.alarm && (
        <text class="number due" data-due={map.alarm.due} x={f2(heart.x)} y={f2(heart.y + 6.5)}>
          {timer(map.alarm.due)}
        </text>
      )}
    </g>
  );
}
