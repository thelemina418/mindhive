/**
 * The drawing of what stands on one cell (ADR 0024; `DESIGN.md`,
 * the map), each round the cell's centre: a deposit's corners, a cell's level (the one being built a ring that fills),
 * a building's mark with its bars, the hearts, and the
 * bee marks. The contest's marks are `frontArt.tsx`'s. The Grimoire's plate
 * "The map" draws them through the same functions.
 * Every cell keeps the same places: a deposit in its corners, its own mark in the
 * middle, its number below that, its level at its foot.
 */
import { type BuildingKind, type Yield } from '../engine/engine';
import { R } from './geometry';
import type { Caste, Tier } from './marks';

/** A pointy-top hex's corners round (`x`, `y`), radius `r` (map units), from angle `start` clockwise. */
export const hexAt = (x: number, y: number, r: number, start = -30): string =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i + start);
    return `${(x + Math.cos(a) * r).toFixed(2)},${(y + Math.sin(a) * r).toFixed(2)}`;
  }).join(' ');

/** A pointy-top hex round the cell's centre at `k` × its radius. */
export const hex = (k: number): string => hexAt(0, 0, R * k);

/** Corner `i` of the cell (0 at the upper right, clockwise; 5 at the top), at `k` × its radius. */
export const corner = (i: number, k: number) => {
  const a = (Math.PI / 180) * (60 * i - 30);
  return { x: Math.cos(a) * R * k, y: Math.sin(a) * R * k };
};

export const f2 = (n: number) => n.toFixed(2);

/** Where a cell's number is written when a mark has its middle: below it. */
export const NUMBER_Y = 3.7;

/* ---------- A sigil: strokes in a 100-unit box, drawn `size` map units across. ---------- */

export function Sigil({ strokes, size, width, cls }: { strokes: readonly string[]; size: number; width: number; cls?: string }) {
  const k = size / 100;
  return (
    <g class={cls ? `sigil ${cls}` : 'sigil'} transform={`scale(${k.toFixed(4)})`}>
      {strokes.map((d) => (
        <path key={d} d={d} stroke-width={(width / k).toFixed(3)} />
      ))}
    </g>
  );
}

/* ---------- Buildings: each its planet's symbol in ink, bars under it for its level; one she has stopped drawn faint. ---------- */

/** Each building's mark, its planet's symbol (ADR 0033) as lines round (0, 0), about 8 map units tall, and what of it is filled. A new lever's building is a row here. */
const SIGNS: Readonly<Record<BuildingKind, { lines: string; dot?: number }>> = {
  // ☉, a ring and a dot (off the map alone: on it the Heart is its own cell's mark).
  heart: { lines: 'M3.2 0A3.2 3.2 0 1 1 -3.2 0A3.2 3.2 0 1 1 3.2 0Z', dot: 0.95 },
  // ♀, a ring on a cross.
  nursery: { lines: 'M2.2 -1.65A2.2 2.2 0 1 1 -2.2 -1.65A2.2 2.2 0 1 1 2.2 -1.65ZM0 0.55V3.9M-1.75 2.25H1.75' },
  // ♃, a crescent on a cross's arm.
  lodge: { lines: 'M-3 -2C-2.8 -3.3 -1.7 -3.9 -0.7 -3.5C1.1 -2.7 0 0 -3.3 1.5H2.7M1.3 -3.8V3.8' },
  // ♂, a ring and its dart.
  armoury: { lines: 'M1.2 1.3A2.3 2.3 0 1 1 -3.4 1.3A2.3 2.3 0 1 1 1.2 1.3ZM0.53 -0.33L2.75 -2.55M0.35 -2.85H3.05V-0.15' },
  // ♄, a cross on a sickle.
  chandlery: { lines: 'M-1.4 -3.9V1.7M-3.1 -2.5H0.6M-1.4 -0.1C-0.4 -1.6 2.3 -1.5 2.3 0.4C2.3 1.8 0.8 2 0.8 3.1C0.8 4 1.8 4.1 2.5 3.4' },
  // ☽, a crescent, its horns to the left.
  shrine: { lines: 'M-2.25 -3.6A3.85 3.85 0 1 1 -2.25 3.6A4.35 4.35 0 0 0 -2.25 -3.6Z' },
};

/** A building's mark alone, round the origin: on the map, before its row in the panel, on the Inspector's plate and in the bar of all the castes. The stylesheet it stands under inks it. */
export function Sign({ kind }: { kind: BuildingKind }) {
  const { lines, dot } = SIGNS[kind];
  return (
    <g class="sign" data-sign={kind}>
      <path d={lines} />
      {dot !== undefined && <circle class="dot" r={dot} />}
    </g>
  );
}

/** Where a building's sign stands in its cell, and its bars under it. */
const SIGN_Y = -2.75;
const SIGN_BARS_Y = 2.3;

/* ---------- A deposit's comb (spec 04, Combs): a piece of honeycomb, three cells of honey, its level in bars under it as a building's. ---------- */

/** The comb's three cells' centres. */
const COMB_CELLS: readonly (readonly [number, number])[] = [
  [-1.4, 0.85],
  [1.4, 0.85],
  [0, -1.55],
];
/** A comb cell's outline path. */
const combCell = ([x, y]: readonly [number, number]): string => `M${hexAt(x, y, 1.5).split(' ').join('L')}Z`;

/** Where a comb stands in its cell, and its bars under it. */
const MARK_Y = -1.9;
const BARS_Y = 1.75;

/** The most a row of bars spans: past it the bars draw closer and shorter together. */
const BARS_WIDE = 12.5;

/** A level in bars side by side: a long bar for each five and a short one for each over, as the bees are counted out like change, so a level without end keeps to its cell. A building's or a comb's. Never the marks at a cell's foot, which are the cell's own. */
function Bars({ level, y = BARS_Y }: { level: number; y?: number }) {
  const bars = [...Array.from({ length: Math.floor(level / 5) }, () => 3.2), ...Array.from({ length: level % 5 }, () => 1.3)];
  const gap = 0.6;
  const wide = bars.reduce((n, b) => n + b, 0) + gap * (bars.length - 1);
  const k = Math.min(1, BARS_WIDE / Math.max(wide, 1));
  let x = (-wide / 2) * k;
  return (
    <g class="bars" data-bars={level}>
      {bars.map((b, i) => {
        const at = x;
        x += (b + gap) * k;
        return <line key={i} x1={f2(at)} y1={y} x2={f2(at + b * k)} y2={y} />;
      })}
    </g>
  );
}

/**
 * A building on its cell: its planet's symbol in ink line, its level in bars
 * under it. One she has stopped, on a cell she took, is the same mark
 * drawn faint, with no bars: it keeps its level for the hive's return.
 * `data-building` names the kind, `data-stopped` one stopped, and while it
 * rises `data-rising` names it too. A `ghost` (a flourish's, the
 * Grimoire's) carries no data attributes.
 */
export function Building({ kind, level = 1, stopped = false, rising = false, ghost = false }: { kind: BuildingKind; level?: number; stopped?: boolean; rising?: boolean; ghost?: boolean }) {
  const named = !ghost;
  return (
    <g
      class={stopped ? `building lost ${kind}` : `building ${kind}`}
      data-building={named ? kind : undefined}
      data-stopped={(named && stopped) || undefined}
      data-rising={named && rising ? kind : undefined}
    >
      <g transform={`translate(0 ${SIGN_Y})`}>
        <Sign kind={kind} />
      </g>
      {!stopped && <Bars level={level} y={SIGN_BARS_Y} />}
    </g>
  );
}

/**
 * A deposit's comb on its cell (spec 04, Combs): three cells of
 * honeycomb in ink line, each holding honey, and its level in bars under
 * it, as a building's. The cell's corners say what the deposit yields. On ground she has taken back it is drawn faint,
 * as a stopped building is (`.lost`), with no bars: it keeps its level for the hive's return.
 * `data-comb` is its level; a `ghost` (the Grimoire's, a flourish's) carries
 * no data attributes.
 */
export function Comb({ level, lost = false, ghost = false }: { level: number; lost?: boolean; ghost?: boolean }) {
  return (
    <g class={lost ? 'building comb lost' : 'building comb'} data-comb={ghost ? undefined : level}>
      <g transform={`translate(0 ${MARK_Y})`}>
        {COMB_CELLS.map((at, i) => (
          <g key={i}>
            <path d={combCell(at)} />
            {/* Honey in the cell, inside its wall, so the comb keeps its shape. */}
            <polygon class="full" points={hexAt(at[0], at[1], 0.82)} />
          </g>
        ))}
      </g>
      {!lost && <Bars level={level} />}
    </g>
  );
}

/* ---------- A deposit: the corners of its cell filled in, three for ×4 and all six for ×8 (none for ×1: plain ground carries none). ---------- */

/** The corners a yield fills, clockwise from the upper right: every other one from the top for ×4. */
const FILLED: Readonly<Record<Yield, readonly number[]>> = { 1: [], 4: [5, 1, 3], 8: [0, 1, 2, 3, 4, 5] };
/** How far out a corner's point stands, and how far in along each side of it the fill runs. */
const CORNER_K = 0.84;
const CORNER_IN = 0.38;

/** Corner `i` of the cell as a small rhombus: its point, a way along each side, and as far in toward the middle. */
export function cornerFill(i: number): string {
  const [at, next, last] = [corner(i, CORNER_K), corner(i + 1, CORNER_K), corner(i + 5, CORNER_K)];
  const toward = (to: { x: number; y: number }) => `${f2(at.x + (to.x - at.x) * CORNER_IN)},${f2(at.y + (to.y - at.y) * CORNER_IN)}`;
  return `${f2(at.x)},${f2(at.y)} ${toward(next)} ${toward({ x: 0, y: 0 })} ${toward(last)}`;
}

/** What lies on a deposit's cell (#505): under every mark but a struck cell's rings, whoever holds it, so a deposit reads the same with a comb or a building on it. */
export function Corners({ yield: y }: { yield: Yield }) {
  return (
    <>
      {FILLED[y].map((i) => (
        <polygon key={i} class="corner" points={cornerFill(i)} />
      ))}
    </>
  );
}

/* ---------- A held cell's level: counted out like change at its foot, a dot for one, a pill for five, a hexagon for ten and a ringed one for fifty, then the level being built, an empty ring that fills as its work lands. ---------- */

const PIP = 0.56;
/** The gap between two of a level's marks. */
const PIP_GAP = 0.44;
/** How far below a cell's middle its level stands: high enough that the last of its marks is clear of a wall on the cell's lower side. */
const PIP_Y = 4.7;
/** The most a level's marks span at the foot of a cell, clear of its walls. */
const LEVEL_WIDE = 9.8;
/** The least a level's marks are drawn at before its ones are left out. */
const LEVEL_FLOOR = 0.74;
/** A level's marks, largest first: what each stands for and how wide it is. */
const LEVEL_MARKS = [
  { worth: 50, wide: 2.9 },
  { worth: 10, wide: 1.75 },
  { worth: 5, wide: 2.7 },
  { worth: 1, wide: 2 * PIP },
] as const;
type LevelWorth = (typeof LEVEL_MARKS)[number]['worth'];

/** A pip's ring filled as far as `share` (0–1), clockwise from its top. */
const filled = (share: number): string => {
  const a = Math.min(0.9999, Math.max(0, share)) * 2 * Math.PI;
  return `M0 0V${f2(-PIP)}A${PIP} ${PIP} 0 ${a > Math.PI ? 1 : 0} 1 ${f2(Math.sin(a) * PIP)} ${f2(-Math.cos(a) * PIP)}Z`;
};

/** `level` in marks, largest first; without its ones when `short`. */
function changeOf(level: number, short: boolean): { worth: LevelWorth; wide: number }[] {
  let left = level;
  return LEVEL_MARKS.filter((m) => !short || m.worth > 1).flatMap((m) => {
    const n = Math.floor(left / m.worth);
    left -= n * m.worth;
    return Array.from({ length: n }, () => m);
  });
}

/** One of a level's marks at `x`. */
function LevelPip({ worth, x }: { worth: LevelWorth; x: number }) {
  if (worth === 1) return <circle class="pip" cx={f2(x)} r={PIP} />;
  if (worth === 5) return <rect class="pip five" x={f2(x - 1.35)} y={-PIP} width={2.7} height={2 * PIP} rx={PIP} />;
  return (
    <>
      <polygon class="pip ten" points={hexAt(x, 0, 1)} />
      {worth === 50 && <polygon class="pip-ring" points={hexAt(x, 0, 1.55)} />}
    </>
  );
}

/**
 * A cell's level at its foot (spec 09, Cells), without end; with `next` (the
 * share of the next level's work done, 0–1), an empty ring filled that far
 * after it. A level too wide for its cell is drawn smaller, and one that
 * would be too small to read leaves out its ones: the Inspector gives it.
 */
export function LevelMark({ level, next = null }: { level: number; next?: number | null }) {
  const ring = next === null ? 0 : 2 * PIP + (level > 0 ? PIP_GAP : 0);
  const widthOf = (marks: readonly { wide: number }[]) => marks.reduce((w, m) => w + m.wide, 0) + PIP_GAP * Math.max(0, marks.length - 1) + ring;
  let marks = changeOf(level, false);
  if (LEVEL_WIDE / widthOf(marks) < LEVEL_FLOOR) marks = changeOf(level, true);
  const wide = widthOf(marks);
  const k = Math.min(1, LEVEL_WIDE / Math.max(wide, 0.01));
  let x = -wide / 2;
  const placed = marks.map((m) => {
    const at = x + m.wide / 2;
    x += m.wide + PIP_GAP;
    return { worth: m.worth, x: at };
  });
  return (
    <g class="cell-level" transform={`translate(0 ${PIP_Y})${k < 1 ? ` scale(${k.toFixed(3)})` : ''}`}>
      {placed.map((m, i) => (
        <LevelPip key={i} {...m} />
      ))}
      {next !== null && (
        <g class="pip-next" data-next={next.toFixed(2)} transform={`translate(${f2(wide / 2 - PIP)} 0)`}>
          <circle r={PIP - 0.11} />
          {next > 0 && <path d={filled(next)} />}
        </g>
      )}
    </g>
  );
}

/* ---------- Bee marks: caste by shape; small for one, large for ten; a ring round a small one for five; round a large one a ring for a hundred and a bead on it for each nought past that, broken for half of what it would be whole: fifty, five hundred (#418, #476). ---------- */

/** A point `deg` round a circle. */
function onRim(x: number, y: number, r: number, deg: number): readonly [number, number] {
  const a = (Math.PI / 180) * deg;
  return [x + r * Math.cos(a), y + r * Math.sin(a)];
}

/** The ring round a fifty and every larger mark, and round a five. */
const RING = 2.3;
const RING_FIVE = 1.3;
/** A melissa's crescent at size 1, turned as ☽ is: its back, then its hollow. */
const CRESCENT: readonly (readonly [number, number])[] = [
  ...Array.from({ length: 9 }, (_, i) => onRim(0, 0, 1.35, -115 + (230 * i) / 8)),
  ...Array.from({ length: 5 }, (_, i) => onRim(-1.05, 0, 1.31, 69 - (138 * i) / 4)),
];
/** A caste's figure at size `s`: a worker's is a dot (null). */
function shape(caste: Caste, s: number): string | null {
  // A dart, pointing where it strikes (the mark is turned to face it).
  if (caste === 'soldier') return `${f2(-s)},${f2(-s * 1.1)} ${f2(s * 1.3)},0 ${f2(-s)},${f2(s * 1.1)}`;
  if (caste === 'builder') return `0,${f2(-s * 1.25)} ${f2(s * 1.25)},0 0,${f2(s * 1.25)} ${f2(-s * 1.25)},0`;
  // A taper, standing.
  if (caste === 'chandler') return `${f2(-s * 0.6)},${f2(-s * 1.05)} 0,${f2(-s * 1.4)} ${f2(s * 0.6)},${f2(-s * 1.05)} ${f2(s * 0.6)},${f2(s * 1.3)} ${f2(-s * 0.6)},${f2(s * 1.3)}`;
  if (caste === 'nurse') return `${f2(-s)},${f2(-s)} ${f2(s)},${f2(-s)} ${f2(s)},${f2(s)} ${f2(-s)},${f2(s)}`;
  // A crescent, thick at its back.
  if (caste === 'melissa') return CRESCENT.map(([x, y]) => `${f2(x * s)},${f2(y * s)}`).join(' ');
  return null;
}

/** The large mark's ring for `tier`, from fifty: whether it is broken, and the beads on it, one for each nought past a hundred of the whole ring it is or is half of. */
export function ringOf(tier: Tier): { broken: boolean; beads: number } {
  const decade = Math.round(Math.log10(tier) * 1e6) / 1e6;
  const broken = !Number.isInteger(decade);
  return { broken, beads: Math.max(0, Math.ceil(decade) - 2) };
}

/** The dashes that draw `n` beads evenly round the ring: each a dash of no length, round by its caps. */
const beadsOf = (n: number): string => `0 ${((2 * Math.PI * RING) / n).toFixed(3)}`;

/** One mark's figure round the origin; a dart is turned `turn` degrees, to face where it strikes. */
export function BeeFigure({ caste, tier, turn = 0 }: { caste: Caste; tier: Tier; turn?: number }) {
  const s = tier < 10 ? 0.72 : 1.25;
  const pts = shape(caste, s);
  const ring = tier < 50 ? null : ringOf(tier);
  return (
    <>
      {pts ? <polygon class="paint" points={pts} transform={caste !== 'soldier' || turn === 0 ? undefined : `rotate(${turn.toFixed(1)})`} /> : <circle class="paint" r={s} />}
      {tier === 5 && <circle class="hundred five" r={RING_FIVE} />}
      {ring && <circle class={ring.broken ? 'hundred fifty' : 'hundred'} r={RING} />}
      {ring && ring.beads > 0 && <circle class="beads" data-beads={ring.beads} r={RING} stroke-dasharray={beadsOf(ring.beads)} transform="rotate(-90)" />}
    </>
  );
}

/* ---------- The hearts. ---------- */

/** The hive's Heart, the one painted cell: a ring and a dot. */
export function HiveHeart() {
  return (
    <g class="heart">
      <circle class="ring" r={2.7} />
      <circle class="dot" r={0.8} />
    </g>
  );
}

/** Where her sigil stands in her heart, and how large. */
const SIGIL_Y = -1.5;
const SIGIL = R * 0.62;

/** Her alarm (spec 02, Push back) as her heart draws it: the steps reached of those it can reach. */
export interface Alarm {
  readonly steps: number;
  readonly of: number;
}

/**
 * A shell's heart: her sigil on it; once taken, the sigil in ink on the
 * hive's honey. Round the sigil, her alarm in ticks, one a step it can
 * reach, those reached inked heavy (`data-alarm`); none on a shell that
 * sends no raids.
 */
export function ShellHeart({ strokes, fallen, alarm = null }: { strokes: readonly string[]; fallen: boolean; alarm?: Alarm | null }) {
  return (
    <g class={fallen ? 'shell-heart fallen' : 'shell-heart'}>
      <g transform={`translate(0 ${SIGIL_Y})`}>
        <Sigil strokes={strokes} size={SIGIL} width={0.42} />
        {alarm && !fallen && alarm.of > 0 && (
          <g class="alarm" data-alarm={alarm.steps} data-of={alarm.of}>
            {Array.from({ length: alarm.of }, (_, i) => {
              const a = -Math.PI / 2 + ((i + 0.5) * 2 * Math.PI) / alarm.of;
              const [c, s] = [Math.cos(a), Math.sin(a)];
              return <line key={i} class={i < alarm.steps ? 'tick reached' : 'tick'} x1={f2(4.35 * c)} y1={f2(4.35 * s)} x2={f2(5.6 * c)} y2={f2(5.6 * s)} />;
            })}
          </g>
        )}
      </g>
    </g>
  );
}
