/**
 * The drawing of what stands on one cell (ADR 0024; `DESIGN.md`,
 * the map), each round the cell's centre: a deposit's drops, a level's pips (the one being built a ring that fills),
 * a building's mark with its bars or a site's outline, the hearts, and the
 * bee marks. The contest's marks are `frontArt.tsx`'s. The Grimoire's plate
 * "The map" draws them through the same functions.
 * Every cell keeps the same places: drops at its head, its own mark in the
 * middle, its number below that, pips at its foot.
 */
import { PLANET_SYMBOL, type BuildingKind, type Talisman, type Yield } from '../engine/engine';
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

/** Where a cell's number is written, the same on every cell: below its middle. */
export const NUMBER_Y = 3.7;

/** The hive's honey at `warmth` (0–1): paler as it falls (toward the pale of the marks on her ground), the same on both sheets, so a cool cell never sinks into the dark one. */
export const honeyAt = (warmth: number): string => `color-mix(in srgb, var(--honey) ${Math.round(40 + 60 * Math.max(0, Math.min(1, warmth)))}%, var(--on-her))`;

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

/* ---------- Buildings: one ink mark a kind, one to five bars under it for its level; a site the mark in dashed outline. ---------- */

/** Each kind's mark as lines round (0, 0), and what of it is filled. */
const MARKS: Readonly<Record<BuildingKind, { lines: string; dot?: { x: number; y: number; r: number } }>> = {
  // A cradle, an egg over it.
  nursery: { lines: 'M-2.4 -0.7A2.4 2.4 0 0 0 2.4 -0.7', dot: { x: 0, y: -1.3, r: 0.8 } },
  // A peaked lodge.
  lodge: { lines: 'M-2.3 2.3V-0.5L0 -2.8L2.3 -0.5V2.3Z' },
  // A sting, barred.
  armoury: { lines: 'M0 -3.2L1.1 2.3H-1.1ZM-2.2 0.2H2.2' },
  // A candle and its flame.
  chandlery: { lines: 'M-1.1 -0.5H1.1V2.4H-1.1ZM0 -3.3C0.9 -2.3 0.6 -1.6 0 -1.4C-0.6 -1.6 -0.9 -2.3 0 -3.3Z' },
  // A drop of nectar.
  nectary: { lines: 'M0 -3.2C1.4 -1.1 2 0 2 0.6A2 2 0 0 1 -2 0.6C-2 0 -1.4 -1.1 0 -3.2Z' },
};

/* ---------- A deposit's comb (spec 04, Combs and propolis): a piece of honeycomb, three cells holding the deposit's honey, its level in bars under it as a building's. ---------- */

/** The comb's three cells' centres: the bottom two first, so a ×4 deposit fills those and a ×8 all three (`fullOn`). */
const COMB_CELLS: readonly (readonly [number, number])[] = [
  [-1.4, 0.85],
  [1.4, 0.85],
  [0, -1.55],
];
/** A comb cell's outline path. */
const combCell = ([x, y]: readonly [number, number]): string => `M${hexAt(x, y, 1.5).split(' ').join('L')}Z`;

/**
 * How many of a comb's cells a deposit under it fills: as many as its drops,
 * two for ×4 and three for ×8. A comb on a deposit draws its yield in its
 * own cells, and the cell draws no drops of its own: the two marks are one.
 */
export const fullOn = (y: Yield): number => DROPS[y];

/** Where a building's mark stands in its cell, and its bars under it. */
const MARK_Y = -1.9;
const BARS_Y = 1.75;

/** Short bars, side by side, one a level: a building's (one to five) or a comb's (no top). Never pips, which are the cell's. */
function Bars({ level }: { level: number }) {
  return (
    <g class="bars" data-bars={level}>
      {Array.from({ length: level }, (_, i) => {
        const x = (i - (level - 1) / 2) * 1.9;
        return <line key={i} x1={f2(x - 0.65)} y1={BARS_Y} x2={f2(x + 0.65)} y2={BARS_Y} />;
      })}
    </g>
  );
}

/**
 * A building on its cell: its kind's mark in ink line, its level in bars
 * under it. A site is the same mark in dashed outline, with no bars
 * (ADR 0018). `data-building` (or `data-site`) names the kind; while it
 * rises, `data-rising` names it too. A `ghost` (a flourish's, the
 * Grimoire's) carries no data attributes.
 */
export function Building({ kind, level = 1, site = false, rising = false, ghost = false }: { kind: BuildingKind; level?: number; site?: boolean; rising?: boolean; ghost?: boolean }) {
  const m = MARKS[kind];
  const named = !ghost;
  return (
    <g
      class={site ? `building site ${kind}` : `building ${kind}`}
      data-building={named && !site ? kind : undefined}
      data-site={named && site ? kind : undefined}
      data-rising={named && rising ? kind : undefined}
    >
      <g transform={`translate(0 ${MARK_Y})`}>
        <path d={m.lines} />
        {m.dot && <circle class={site ? undefined : 'dot'} cx={m.dot.x} cy={m.dot.y} r={m.dot.r} />}
      </g>
      {!site && <Bars level={level} />}
    </g>
  );
}

/**
 * A deposit's comb on its cell (spec 04, Combs and propolis): three cells of
 * honeycomb in ink line, `full` of them holding the deposit's honey
 * (`fullOn`) in place of its drops, and its level in bars under it, as a
 * building's. On ground she has taken back it is drawn in dashed outline,
 * as a site is (`.lost`), with no bars: it keeps its level for the hive's return.
 * `data-comb` is its level; a `ghost` (the Grimoire's, a flourish's) carries
 * no data attributes.
 */
export function Comb({ level, full, lost = false, ghost = false }: { level: number; full: number; lost?: boolean; ghost?: boolean }) {
  return (
    <g class={lost ? 'building comb lost' : 'building comb'} data-comb={ghost ? undefined : level} data-full={full > 0 ? full : undefined}>
      <g transform={`translate(0 ${MARK_Y})`}>
        {COMB_CELLS.map((at, i) => (
          <g key={i}>
            <path d={combCell(at)} />
            {/* Full: honey in the cell, inside its wall, so the comb keeps its shape. */}
            {i < full && <polygon class="full" points={hexAt(at[0], at[1], 0.82)} />}
          </g>
        ))}
      </g>
      {!lost && <Bars level={level} />}
    </g>
  );
}

/* ---------- A deposit's yield: drops at the head of the cell, two for ×4 and three for ×8 (one for ×1, in the key alone: plain ground carries none). ---------- */

const DROPS: Readonly<Record<Yield, number>> = { 1: 0, 4: 2, 8: 3 };
const DROPS_Y = -4.7;

export function Drops({ yield: y, n = DROPS[y] }: { yield: Yield; n?: number }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <polygon key={i} class="drop" points={hexAt((i - (n - 1) / 2) * 1.9, DROPS_Y, 0.78)} />
      ))}
    </>
  );
}

/* ---------- A held cell's level: one to three pips at its foot, and the pip of the level being built an empty ring that fills as its work lands. ---------- */

const PIP = 0.62;
const PIP_GAP = 1.95;
const PIP_Y = 6.25;

/** A pip's ring filled as far as `share` (0–1), clockwise from its top. */
const filled = (share: number): string => {
  const a = Math.min(0.9999, Math.max(0, share)) * 2 * Math.PI;
  return `M0 0V${f2(-PIP)}A${PIP} ${PIP} 0 ${a > Math.PI ? 1 : 0} 1 ${f2(Math.sin(a) * PIP)} ${f2(-Math.cos(a) * PIP)}Z`;
};

/** `level` pips; with `next` (the share of the next level's work done, 0–1), one more as a ring filled that far. */
export function Pips({ level, next = null }: { level: number; next?: number | null }) {
  const n = level + (next === null ? 0 : 1);
  const x = (i: number) => f2((i - (n - 1) / 2) * PIP_GAP);
  return (
    <>
      {Array.from({ length: level }, (_, i) => (
        <circle key={i} class="pip" cx={x(i)} cy={PIP_Y} r={PIP} />
      ))}
      {next !== null && (
        <g class="pip-next" data-next={next.toFixed(2)} transform={`translate(${x(level)} ${PIP_Y})`}>
          <circle r={PIP - 0.11} />
          {next > 0 && <path d={filled(next)} />}
        </g>
      )}
    </>
  );
}

/* ---------- Bee marks: caste by shape; small for one, large for ten; a ring round a small one for five, a broken ring round a large one for fifty, a whole ring for a hundred (#418). The champions are one star, their number beside it. ---------- */

const SIZE: Readonly<Record<Tier, number>> = { 1: 0.72, 5: 0.72, 10: 1.25, 50: 1.25, 100: 1.25 };
/** The ring round a fifty and a hundred, and round a five. */
const RING = 2.3;
const RING_FIVE = 1.3;
/** Where a counted star stands left of its mark's middle, and where its number starts. */
const STAR_AT = -1.4;
const COUNT_AT = 0.4;

const star = (r: number): string =>
  Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? r * 0.45 : r;
    return `${f2(k * Math.cos(a))},${f2(k * Math.sin(a))}`;
  }).join(' ');

/** A caste's figure at size `s`: a worker's is a dot (null). */
function shape(caste: Caste, s: number): string | null {
  // A dart, pointing where it strikes (the mark is turned to face it).
  if (caste === 'soldier' || caste === 'harrier') return `${f2(-s)},${f2(-s * 1.1)} ${f2(s * 1.3)},0 ${f2(-s)},${f2(s * 1.1)}`;
  if (caste === 'builder') return `0,${f2(-s * 1.25)} ${f2(s * 1.25)},0 0,${f2(s * 1.25)} ${f2(-s * 1.25)},0`;
  if (caste === 'nurse') return `${f2(-s)},${f2(-s)} ${f2(s)},${f2(-s)} ${f2(s)},${f2(s)} ${f2(-s)},${f2(s)}`;
  if (caste === 'champion') return star(1.5);
  return null;
}

/** One mark's figure round the origin; a dart is turned `turn` degrees, to face where it strikes. The champions' star with `count` over one stands left, its number at its right. */
export function BeeFigure({ caste, tier, turn = 0, count = 1 }: { caste: Caste; tier: Tier; turn?: number; count?: number }) {
  const s = SIZE[tier];
  const pts = shape(caste, s);
  const dart = caste === 'soldier' || caste === 'harrier';
  if (caste === 'champion' && count > 1)
    return (
      <>
        <polygon class="paint" points={pts!} transform={`translate(${STAR_AT} 0)`} />
        <text class="count" x={COUNT_AT} y={0} dominant-baseline="central">
          {count}
        </text>
      </>
    );
  return (
    <>
      {pts ? <polygon class="paint" points={pts} transform={!dart || turn === 0 ? undefined : `rotate(${turn.toFixed(1)})`} /> : <circle class="paint" r={s} />}
      {tier === 5 && <circle class="hundred five" r={RING_FIVE} />}
      {tier === 50 && <circle class="hundred fifty" r={RING} />}
      {tier === 100 && <circle class="hundred" r={RING} />}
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
 * sends no husks.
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

/* ---------- Talismans (spec 07, Talismans): each its planet's symbol, a mark in the symbol face and not writing, in a column at the cell's left, clear of its middle mark and its number. ---------- */

const TALISMAN_X = -5.6;
const TALISMAN_TOP = -2.2;
const TALISMAN_STEP = 2.6;

/** A 2-point talisman's bar under its symbol, and the ring round a 3-point one (#428, #433): marks, not writing. */
const BAR = 1.1;
const TALISMAN_RING = 1.45;

/** The talismans on a cell, a symbol each, top down; a 2-point one barred under its symbol, a 3-point one ringed; past three, the column runs on into the cell's foot. */
export function Talismans({ talismans }: { talismans: readonly Pick<Talisman, 'planet' | 'points'>[] }) {
  return (
    <g class="talismans" aria-hidden="true">
      {talismans.map(({ planet, points }, i) => {
        const y = TALISMAN_TOP + i * TALISMAN_STEP;
        return (
          <g key={i}>
            <text class="talisman" data-planet={planet} data-points={points} x={TALISMAN_X} y={f2(y)}>
              {PLANET_SYMBOL[planet]}
            </text>
            {points === 2 && <line class="talisman-rule" x1={f2(TALISMAN_X - BAR / 2)} x2={f2(TALISMAN_X + BAR / 2)} y1={f2(y + BAR)} y2={f2(y + BAR)} />}
            {points === 3 && <circle class="talisman-rule" cx={TALISMAN_X} cy={f2(y)} r={TALISMAN_RING} />}
          </g>
        );
      })}
    </g>
  );
}
