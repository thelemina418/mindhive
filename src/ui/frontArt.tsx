/**
 * The drawing of the contest on one cell (ADR 0024; `DESIGN.md`,
 * the map), each round the cell's centre: the hive's walls of wax inked on
 * the hexagon's sides, the shell's bite, a struck cell's hold round its edge, its
 * crosshair and its time left, a reliquary, the beeline's pennant and line, and the two ways a cell
 * is singled out (pointed at, selected). `mapArt.tsx` draws what stands on a
 * cell; the Grimoire's plate draws through both.
 */
import { fallTimer } from './format';
import { centreOf, R } from './geometry';
import { corner, cornerFill, f2, hexAt } from './mapArt';
import { PENNANT } from './Pennant';

/* ---------- The hive's walls: one side of the hexagon a wall, counted clockwise from the top. ---------- */

/** How far in from the cell's corners its walls are inked: well inside the honey, a band of it left outside, so a wall never sinks into the ground beside the cell on the dark sheet. */
const WALL_K = 0.83;

/** Side `i` of the hexagon, clockwise from the top (0 runs from the top corner to the upper right), at `k`, as far along as `part`. */
function side(i: number, k: number, part = 1) {
  const a = corner(i + 5, k);
  const b = corner(i, k);
  return { x1: f2(a.x), y1: f2(a.y), x2: f2(a.x + (b.x - a.x) * part), y2: f2(a.y + (b.y - a.y) * part) };
}

/** A cell's walls as the map draws them: those standing whole, how much of the wall after them is laid (0–1, null for none), and how many the cell holds. */
export interface WaxWalls {
  readonly full: number;
  readonly part: number | null;
  readonly holds: number;
}

/**
 * The whole walls, and the wax laid so far along the one after them, as
 * one path round the cell's corners, so the walls meet in a mitred corner
 * rather than each stopping short of it (#400). Six full walls close it.
 */
function run(full: number, laid: number): string {
  if (full === 0 && laid === 0) return '';
  const start = side(0, WALL_K);
  const points = [`M${start.x1} ${start.y1}`];
  for (let i = 0; i < full; i++) {
    const s = side(i, WALL_K);
    points.push(i === 5 ? 'Z' : `L${s.x2} ${s.y2}`);
  }
  if (laid > 0 && full < 6) {
    const s = side(full, WALL_K, laid);
    points.push(`L${s.x2} ${s.y2}`);
  }
  return points.join('');
}

/**
 * A whole wall inks one side thick; one being laid is that side thin, with
 * the wax laid so far inked along it; a wall the cell could hold is that
 * side dotted. The thick ink is one path (`run`), drawn over the thin and
 * dotted sides, its count of whole walls on it.
 */
export function Walls({ full, part, holds }: WaxWalls) {
  const laid = part === null ? 0 : Math.max(0, Math.min(1, part));
  const d = run(full, laid);
  return (
    <g class="walls" data-full={full} data-holds={holds} data-part={part === null ? undefined : part.toFixed(2)}>
      {Array.from({ length: 6 }, (_, i) => {
        if (i === full && part !== null)
          return (
            <g key={i} class="laying" data-laid={laid.toFixed(2)}>
              <line class="frame" {...side(i, WALL_K)} />
            </g>
          );
        if (i >= full && i < holds) return <line key={i} class="room" {...side(i, WALL_K)} />;
        return null;
      })}
      {d && <path class="wall" d={d} data-walls={full} />}
    </g>
  );
}

/** The shell's bite, on a cell its next surge would strike: a notch out of the cell's edge `edge` (0–5: E SE SW W NW NE), in outline where a wall stands the husk, and filled in its hue where none does and the cell would fall. */
export function Bite({ edge, falls = false }: { edge: number; falls?: boolean }) {
  const [a, b] = [corner(edge, 1), corner(edge + 1, 1)];
  const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const span = Math.hypot(b.x - a.x, b.y - a.y);
  const along = { x: (b.x - a.x) / span, y: (b.y - a.y) / span };
  const reach = Math.hypot(m.x, m.y);
  const tip = { x: m.x * (1 - 4.2 / reach), y: m.y * (1 - 4.2 / reach) };
  return <path class={falls ? 'bite falls' : 'bite'} data-bite={edge} data-falls={falls || undefined} d={`M${f2(m.x - along.x * 2.7)} ${f2(m.y - along.y * 2.7)}L${f2(tip.x)} ${f2(tip.y)}L${f2(m.x + along.x * 2.7)} ${f2(m.y + along.y * 2.7)}`} />;
}

/* ---------- A struck cell: the hold left round its edge, and a crosshair closing on its middle for how fast it falls. ---------- */

/** A struck cell's reading: the hold left (0–1), and how far its crosshair has closed for how fast it falls, in steps (0–3): none while it won't fall. Null on a cell nothing works on, only short of its hold. */
export interface Struck {
  readonly hold: number;
  readonly closed: number | null;
}

/** A closed hexagon at `k`, from the top corner clockwise, as a path: the hold's trace is laid along it by dashes. */
const round = (k: number): string => `M${[5, 0, 1, 2, 3, 4].map((i) => `${f2(corner(i, k).x)} ${f2(corner(i, k).y)}`).join('L')}Z`;

const OUTER = round(0.865);

const share = (n: number) => Math.max(0, Math.min(1, n));

/**
 * The hold left on a cell the hive wears, or one short of its hold, round its
 * edge (#505). What the wear comes to is the crosshair's (`Crosshair`), drawn
 * over the cell's own mark.
 */
export function Traces({ hold, closed }: Struck) {
  return (
    <g class="traces" data-hold={Math.round(share(hold) * 1000) / 1000} data-closed={closed ?? undefined}>
      <path class="track" d={OUTER} />
      <path class="trace hold" d={OUTER} pathLength={100} style={{ strokeDasharray: `${f2(share(hold) * 100)} 100` }} />
    </g>
  );
}

/** From a cell's middle to the middle of its side. */
const SIDE = (R * Math.sqrt(3)) / 2;

/** Six hairs, one in from the middle of each side of the cell, from just inside the hold's line to `to` of the way out from the middle. */
const hairs = (to: number): string =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i;
    const at = (k: number) => `${f2(Math.cos(a) * SIDE * k)} ${f2(Math.sin(a) * SIDE * k)}`;
    return `M${at(0.8)}L${at(to)}`;
  }).join('');
/** Where the hairs stand unlit, and how far in they come at each step: at the last they stop short of three figures of the time left. */
const OPEN = hairs(0.71);
const CLOSED = [0.68, 0.57, 0.48].map(hairs);

/**
 * How fast a struck cell falls (#552): six hairs closing on its middle, where
 * the time left is, the further in the faster the strike and the magic, less
 * what the shell recovers, wear the whole of its hold (`closedBy`). A short
 * faint mark at each side while it won't fall. It is drawn alike whatever
 * stands in the cell.
 */
export function Crosshair({ closed }: { closed: number }) {
  return (
    <g class="crosshair">
      {closed === 0 ? <path class="open" d={OPEN} /> : <path class="hairs" d={CLOSED[Math.min(closed, CLOSED.length) - 1]} />}
    </g>
  );
}

/** The seconds left in a falling cell, in its middle whatever else stands there. */
export const TimeLeft = ({ seconds }: { seconds: number }) => (
  <text class="number falls" y={0} aria-hidden="true">
    {fallTimer(seconds)}
  </text>
);

/** A cell of the shell's worn open (spec 09, The two arms): the hive's honey all the way round, where its hold was. The hive takes it as soon as it touches it. */
export const Opened = () => <path class="opened" d={OUTER} />;

/* ---------- A reliquary (spec 06, Between shells; #516): a casket in the middle and a pale corner at each of its six, as a deposit has honey's; all filled while its first take pays royal jelly, all in outline once it pays honey. ---------- */

export function Reliquary({ pays, ghost = false }: { pays: 'jelly' | 'honey'; ghost?: boolean }) {
  return (
    <g class={`reliquary ${pays}`} data-reliquary={ghost ? undefined : pays}>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <polygon key={i} points={cornerFill(i)} />
      ))}
      <path d="M0 -4.1L3 0L0 4.1L-3 0Z" />
    </g>
  );
}

/* ---------- The beeline (spec 04, The beeline): a pennant on its last cell (ADR 0025), heavy while the aim is the beeline and quiet, in dashed line, under any other aim; and one line through its cells. ---------- */

/** How far over a cell's middle the pennant stands. */
const PENNANT_Y = -0.9;

/** The pennant's 14-unit box drawn 7 map units across, its staff's foot at the cell's middle line. */
const PENNANT_AT = `translate(-3 ${f2(PENNANT_Y - 3.6)}) scale(0.5)`;

export function BeelineEnd({ ghost = false, quiet = false }: { ghost?: boolean; quiet?: boolean }) {
  return (
    <g class={quiet ? 'beeline-end quiet' : 'beeline-end'} data-beeline-end={ghost ? undefined : quiet ? 'quiet' : 'aimed'} transform={PENNANT_AT}>
      <path d={PENNANT} />
    </g>
  );
}

/**
 * The beeline's line (spec 04, The beeline): from the middle of the held
 * cell `from` it starts beside (none: from its first cell) through the
 * middle of each of `cells` in turn, cased in the sheet's ground, drawn
 * under the cells' marks. A step into a cell already taken is done: thin and
 * faint. Quiet, while the aim is not the beeline, it is dashed, as the
 * pennant is. Map units, so the Grimoire draws its figure through it too
 * (a `ghost`, with no data attributes).
 */
export function BeelineLine({ from, cells, taken, quiet = false, ghost = false, at = centreOf }: { from: string | null; cells: readonly string[]; taken: readonly boolean[]; quiet?: boolean; ghost?: boolean; at?: (key: string) => { x: number; y: number } }) {
  const keys = from === null ? cells : [from, ...cells];
  const done = from === null ? taken.slice(1) : taken;
  const steps = keys.slice(1).map((k, i) => {
    const [a, b] = [at(keys[i]!), at(k)];
    return { d: `M${f2(a.x)} ${f2(a.y)}L${f2(b.x)} ${f2(b.y)}`, done: done[i] ?? false, key: `${keys[i]}>${k}` };
  });
  return (
    <g class={quiet ? 'beeline quiet' : 'beeline'} data-beeline={ghost ? undefined : cells.length} aria-hidden="true">
      {steps.map((s) => (
        <path key={`c${s.key}`} class="case" d={s.d} />
      ))}
      {steps.map((s) => (
        <path key={s.key} class={s.done ? 'line done' : 'line'} d={s.d} data-done={s.done && !ghost ? 'true' : undefined} />
      ))}
    </g>
  );
}

/* ---------- Singled out: pointed at, a loose pencil ring; selected, a full ink outline. ---------- */

/** The selected cell's outline, just outside the cell's boundary: ink, cased in the sheet's ground so it reads over either side's. */
export function Picked() {
  const pts = hexAt(0, 0, R * 1.03);
  return (
    <g class="picked">
      <polygon class="case" points={pts} />
      <polygon class="line" points={pts} />
    </g>
  );
}

/** How far along each of its two sides a corner of `Acted` runs. */
const CORNER_ARM = 0.27;

/** A Hero ability acts on the cell (spec 09, Heroes): its six corners in ink, where the selected cell's outline runs all the way round. */
export function Acted() {
  const d = [0, 1, 2, 3, 4, 5]
    .map((i) => {
      const [was, at, next] = [corner(i + 5, 1.0), corner(i, 1.0), corner(i + 1, 1.0)];
      const arm = (to: { x: number; y: number }) => `${f2(at.x + (to.x - at.x) * CORNER_ARM)} ${f2(at.y + (to.y - at.y) * CORNER_ARM)}`;
      return `M${arm(was)}L${f2(at.x)} ${f2(at.y)}L${arm(next)}`;
    })
    .join('');
  return (
    <g class="acted">
      <path class="case" d={d} />
      <path class="line" d={d} />
    </g>
  );
}

/**
 * A pencil ring round a cell: a loose loop a little off level, its end
 * running past its start. A cell ringed for a row of the panel takes
 * it with no tail, as the row does.
 */
export function PencilRing({ tail = true }: { tail?: boolean }) {
  return (
    <g class="pencil" transform="rotate(-9)">
      <ellipse class="case" rx={R * 1.04} ry={R * 1.15} pathLength={100} />
      <ellipse class="line" rx={R * 1.04} ry={R * 1.15} pathLength={100} />
      {tail && <path class="line tail" d={`M${f2(-R * 0.94)} ${f2(-R * 0.62)}q-1.3 -1.2 -0.5 -2.9`} />}
    </g>
  );
}

/** Keyboard focus on a cell: a heavy straight outline set off from it, cased in the sheet's ground. Never the pencil ring, and outside the selected cell's outline. */
export function Focused() {
  const pts = hexAt(0, 0, R * 1.17);
  return (
    <g class="focus-ring">
      <polygon class="case" points={pts} />
      <polygon class="line" points={pts} />
    </g>
  );
}

/** The cell a tick on the session's line points to (#400): a true circle in ink set well off the cell, with four short marks out from it like a sight, cased in the sheet's ground. Never the pencil's loose ring nor the shell's husk's ring in its hue. */
export function ChangeRing() {
  const r = R * 1.1;
  const marks = [0, 90, 180, 270].map((deg) => <path key={deg} d={`M0 ${f2(-r)}V${f2(-r - R * 0.17)}`} transform={`rotate(${deg})`} />);
  return (
    <g class="change-ring">
      <g class="case">
        <circle r={r} pathLength={100} />
        {marks}
      </g>
      <g class="line">
        <circle r={r} pathLength={100} />
        {marks}
      </g>
    </g>
  );
}
