/**
 * The drawing of the contest on one cell (ADR 0024; `DESIGN.md`,
 * the map), each round the cell's centre: the hive's walls of wax inked on
 * the hexagon's sides, her bite, a struck cell's two traces along the
 * hexagon, her demons' marks, the beeline's pennant and line, and the two ways a cell
 * is singled out (pointed at, selected). `mapArt.tsx` draws what stands on a
 * cell; the Grimoire's plate draws through both.
 */
import type { DemonKind } from '../engine/engine';
import { centreOf, R } from './geometry';
import { corner, f2, hexAt } from './mapArt';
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

/** Her bite, on a cell her next raid would strike: a notch out of the cell's edge `edge` (0–5: E SE SW W NW NE), in outline where a wall stands the husk, and filled in her hue where none does and the cell would fall. */
export function Bite({ edge, falls = false }: { edge: number; falls?: boolean }) {
  const [a, b] = [corner(edge, 1), corner(edge + 1, 1)];
  const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const span = Math.hypot(b.x - a.x, b.y - a.y);
  const along = { x: (b.x - a.x) / span, y: (b.y - a.y) / span };
  const reach = Math.hypot(m.x, m.y);
  const tip = { x: m.x * (1 - 4.2 / reach), y: m.y * (1 - 4.2 / reach) };
  return <path class={falls ? 'bite falls' : 'bite'} data-bite={edge} data-falls={falls || undefined} d={`M${f2(m.x - along.x * 2.7)} ${f2(m.y - along.y * 2.7)}L${f2(tip.x)} ${f2(tip.y)}L${f2(m.x + along.x * 2.7)} ${f2(m.y + along.y * 2.7)}`} />;
}

/* ---------- A struck cell: two traces that follow the hexagon. ---------- */

/** A struck cell's reading: the strike and the magic on it and her recovery, each as a share of the most its places can make, and the hold left (0–1). */
export interface Struck {
  readonly strike: number;
  readonly magic: number;
  readonly recovery: number;
  readonly hold: number;
}

/** A closed hexagon at `k`, from the top corner clockwise, as a path: a trace is laid along it by dashes. */
const round = (k: number): string => `M${[5, 0, 1, 2, 3, 4].map((i) => `${f2(corner(i, k).x)} ${f2(corner(i, k).y)}`).join('L')}Z`;

const OUTER = round(0.865);
const INNER = round(0.74);

const share = (n: number) => Math.max(0, Math.min(1, n));

/** Magic's part of the inner trace: from where the strike's ends, as far as `magic` reaches past it, in short dashes. */
function broken(strike: number, magic: number): string {
  const [from, to] = [share(strike) * 100, share(strike + magic) * 100];
  const n = Math.max(1, Math.round((to - from) / MAGIC_DASH));
  const each = (to - from) / n;
  return `0 ${f2(from)} ${Array.from({ length: n }, () => `${f2(each * 0.56)} ${f2(each * 0.44)}`).join(' ')} 0 100`;
}

/** A dash of magic's trace and the gap after it, in hundredths of the way round. */
const MAGIC_DASH = 3.4;

/**
 * The outer trace is the hold left; the inner is what wears it, the strike
 * in one line and the magic after it in dashes, with a tick where her
 * recovery stands: past the tick the cell is falling. Each grows
 * and shrinks along the hexagon (map-motion.css). A cell neither struck nor
 * worked on but short of its hold draws the outer alone.
 */
export function Traces({ strike, magic, recovery, hold }: Struck) {
  const tick = Math.min(0.985, share(recovery)) * 100;
  const worn = strike + magic > 0;
  return (
    <g class="traces" data-hold={Math.round(share(hold) * 1000) / 1000} data-strike={strike > 0 ? Math.round(share(strike) * 1000) / 1000 : undefined} data-magic-share={magic > 0 ? Math.round(share(magic) * 1000) / 1000 : undefined} data-recovery={worn ? Math.round(share(recovery) * 1000) / 1000 : undefined}>
      <path class="track" d={OUTER} />
      <path class="trace hold" d={OUTER} pathLength={100} style={{ strokeDasharray: `${f2(share(hold) * 100)} 100` }} />
      {worn && (
        <>
          <path class="track" d={INNER} />
          {strike > 0 && <path class="trace strike" d={INNER} pathLength={100} style={{ strokeDasharray: `${f2(share(strike) * 100)} 100` }} />}
          {magic > 0 && <path class="magic" d={INNER} pathLength={100} style={{ strokeDasharray: broken(strike, magic) }} />}
          <path class="recovery" d={INNER} pathLength={100} style={{ strokeDasharray: `0 ${f2(tick - 0.9)} 1.8 100` }} />
        </>
      )}
    </g>
  );
}

/** A cell of hers worn open (spec 09, The two arms): the hive's honey all the way round, where her hold was. The hive takes it as soon as it touches it. */
export const Opened = () => <path class="opened" d={OUTER} />;

/* ---------- Her demons: one mark a kind, in the middle of the cell. ---------- */

const DEMON_Y = -0.9;

/**
 * Malphas a solid block; Bael two brackets, a narrow gate; Buer a cross in
 * a dotted ring; Vepar a crescent; Amdusias two chevrons rising; Valefor a
 * deposit's hexagon struck through; Focalor a six-armed star; Halphas a
 * husk's dart in a ring; Raum a wedge pressed down on a building's bar;
 * Vinea three walls, the middle one broken (spec 02, The shells' demons). A
 * reaching demon asleep is drawn faint (`asleep`). Each ends above the
 * cell's number, which a struck cell that is falling writes under it.
 */
export function Demon({ kind, asleep = false, ghost = false }: { kind: DemonKind; asleep?: boolean; ghost?: boolean }) {
  return (
    <g class={`demon ${kind}${asleep ? ' asleep' : ''}`} data-demon={ghost ? undefined : kind} data-asleep={ghost || !asleep ? undefined : ''} transform={`translate(0 ${DEMON_Y})`}>
      {kind === 'malphas' && <polygon class="block" points={hexAt(0, 0, 2.9)} />}
      {kind === 'bael' && <path d="M-1.3 -3H-2.9V3H-1.3M1.3 -3H2.9V3H1.3" />}
      {kind === 'buer' && (
        <>
          <path class="cross" d="M0 -2.1V2.1M-2.1 0H2.1" />
          <circle class="dotted" r={3.1} />
        </>
      )}
      {kind === 'vepar' && <path class="block" d="M0.8 -3A3 3 0 1 0 0.8 3A2.3 2.3 0 1 1 0.8 -3Z" />}
      {kind === 'amdusias' && <path d="M-2.6 0.2L0 -2.4L2.6 0.2M-2.6 2.8L0 0.2L2.6 2.8" />}
      {kind === 'valefor' && <path d={`M${hexAt(0, 0, 2.5).replaceAll(' ', 'L')}ZM-3 2.6L3 -2.6`} />}
      {kind === 'focalor' && <path d="M0 -3V3M-2.6 -1.5L2.6 1.5M-2.6 1.5L2.6 -1.5" />}
      {kind === 'halphas' && (
        <>
          <polygon class="block" points="-1.4,-1.6 2.1,0 -1.4,1.6" />
          <circle r={3.1} />
        </>
      )}
      {kind === 'raum' && (
        <>
          <polygon class="block" points="-2.4,-2.8 2.4,-2.8 0,0.6" />
          <path d="M-2.9 2.5H2.9" />
        </>
      )}
      {kind === 'vinea' && <path d="M-2.8 -1.8H2.8M-2.8 0H-0.8M0.8 0H2.8M-2.8 1.8H2.8" />}
    </g>
  );
}

/* ---------- A reliquary (spec 06, Between shells): a lozenge, filled while its first take pays royal jelly, in outline once it pays honey. ---------- */

export function Reliquary({ pays, ghost = false }: { pays: 'jelly' | 'honey'; ghost?: boolean }) {
  return (
    <g class={`reliquary ${pays}`} data-reliquary={ghost ? undefined : pays} transform={`translate(0 ${DEMON_Y})`}>
      <path d="M0 -3.2L2.4 0L0 3.2L-2.4 0Z" />
    </g>
  );
}

/* ---------- The beeline (spec 04, The beeline): a pennant on its last cell (ADR 0025), heavy while the aim is the beeline and quiet, in dashed line, under any other aim; and one line through its cells. ---------- */

/** The pennant's 14-unit box drawn 7 map units across, its staff's foot at the cell's middle line. */
const PENNANT_AT = `translate(-3 ${f2(DEMON_Y - 3.6)}) scale(0.5)`;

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

/** The cell a tick on the session's line points to (#400): a true circle in ink set well off the cell, with four short marks out from it like a sight, cased in the sheet's ground. Never the pencil's loose ring nor her husk's ring in her hue. */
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
