/**
 * The drawing of one cell's marks (spec 02, Drawing it), each round the
 * cell's centre: a deposit's pits, the contest's walls and teeth, a building's
 * silhouette or a site's outline, a shell's sigil; and the bee marks. The
 * Grimoire's plate "The map" draws them through the same functions.
 */
import type { BuildingKind, Yield } from '../engine/engine';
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

/** Corner `i` of the cell (0 at the upper right, clockwise), at `k` × its radius. */
const corner = (i: number, k: number) => {
  const a = (Math.PI / 180) * (60 * i - 30);
  return { x: Math.cos(a) * R * k, y: Math.sin(a) * R * k };
};

const f2 = (n: number) => n.toFixed(2);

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

/* ---------- Buildings: one silhouette a kind; a site the same silhouette, outline only. ---------- */

/** An egg: an oval of `n` points, `w` wide and `h` high, at (x, y). */
function egg(x: number, y: number, w: number, h: number, n = 12): string {
  return Array.from({ length: n }, (_, j) => {
    const a = ((Math.PI * 2) / n) * j;
    return `${f2(x + Math.cos(a) * w)},${f2(y + Math.sin(a) * h)}`;
  }).join(' ');
}

/** Each kind's body, and the cut through it (the nursery's egg, the lodge's door, the armoury's chevron, the nectary's fleck of light). */
const SHAPES: Readonly<Record<BuildingKind, { body: readonly string[]; cut: string }>> = {
  // A brood cell, an egg laid in it.
  nursery: { body: [hexAt(0, 0, 4.4)], cut: egg(0, 0.2, 1.4, 2) },
  // A peaked lodge, its door open.
  lodge: { body: ['-3.8,4 -3.8,-0.6 0,-4.4 3.8,-0.6 3.8,4'], cut: '-1,4 -1,1.2 1,1.2 1,4' },
  // A shield, a chevron across it.
  armoury: { body: ['-3.6,-3.8 3.6,-3.8 3.6,0 2.4,2.6 0,4.4 -2.4,2.6 -3.6,0'], cut: '-2.2,1 0,-1.2 2.2,1' },
  // A piece of honeycomb: three cells.
  comb: { body: [hexAt(-1.6, 1.2, 1.75), hexAt(1.6, 1.2, 1.75), hexAt(0, -1.6, 1.75)], cut: '' },
  // A candle on its stand, its wick cut through it.
  chandlery: { body: ['-1.6,-2.6 1.6,-2.6 1.6,2.6 3.6,2.6 3.6,4.2 -3.6,4.2 -3.6,2.6 -1.6,2.6', '0,-4.8 0.9,-3.4 0,-2.9 -0.9,-3.4'], cut: '-0.3,-2.6 0.3,-2.6 0.3,0.4 -0.3,0.4' },
  // A drop of nectar, a fleck of light in it.
  nectary: { body: ['0,-4.6 1.5,-2.4 2.9,-0.2 3.3,1.6 2.6,3.4 1.2,4.3 -1.2,4.3 -2.6,3.4 -3.3,1.6 -2.9,-0.2 -1.5,-2.4'], cut: '-1.6,1 -1.2,2.6 -0.4,3.2' },
};

/**
 * A building on its cell: its kind's silhouette, solid brood-dark. A site is
 * the same silhouette in outline only (ADR 0018). `data-building` (or
 * `data-site`) names the kind; while it rises, `data-rising` names it too.
 * A `ghost` (a flourish's, the Grimoire's) carries no data attributes.
 */
export function Building({ kind, site = false, rising = false, ghost = false }: { kind: BuildingKind; site?: boolean; rising?: boolean; ghost?: boolean }) {
  const s = SHAPES[kind];
  const named = !ghost;
  return (
    <g transform="translate(0 -1.4)">
      <g
        class={site ? `building site ${kind}` : `building ${kind}`}
        data-building={named && !site ? kind : undefined}
        data-site={named && site ? kind : undefined}
        data-rising={named && rising ? kind : undefined}
      >
        {s.body.map((p) => (
          <polygon key={p} points={p} />
        ))}
        {!site && s.cut !== '' && (kind === 'nursery' ? <polygon class="cut hub" points={s.cut} /> : <polyline class="cut" points={s.cut} />)}
      </g>
    </g>
  );
}

/* ---------- A deposit's yield: pits pressed into the cell, three for ×4, six for ×8. ---------- */

const PIT_CORNERS: Readonly<Record<Yield, readonly number[]>> = { 1: [], 4: [0, 2, 4], 8: [0, 1, 2, 3, 4, 5] };

export function Pits({ yield: y }: { yield: Yield }) {
  return (
    <>
      {PIT_CORNERS[y].map((i) => {
        const c = corner(i, 0.62);
        return <polygon key={i} class="pit" points={hexAt(c.x, c.y, 1.25)} />;
      })}
    </>
  );
}

/* ---------- The contest: walls along the edges where the sides meet, bitten by the other side's teeth. ---------- */

/** A front cell's contest: its hold left (0–1), how hard it is pressed against its recovery (0–3 teeth), and the edges facing the other side. */
export interface Contest {
  readonly share: number;
  readonly count: number;
  readonly faces: readonly number[];
}

/**
 * On each edge facing the other side, a wall as long as the cell's hold (a
 * whole edge at full hold), and the other side's teeth, one to three, biting
 * in across it from the attacker's side. The hues come from the cell's class.
 */
export function Walls({ share: raw, count, faces }: Contest) {
  const share = Math.max(0, Math.min(1, raw));
  return (
    <g class="contest" data-hold={Math.round(share * 1000) / 1000}>
      {faces.map((e) => {
        const a = corner(e, 0.84);
        const b = corner(e + 1, 0.84);
        const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const span = Math.hypot(b.x - a.x, b.y - a.y);
        const along = { x: (b.x - a.x) / span, y: (b.y - a.y) / span };
        const inward = { x: -m.x / Math.hypot(m.x, m.y), y: -m.y / Math.hypot(m.x, m.y) };
        const h = (share * span) / 2;
        return (
          <g key={e}>
            <line class="wall" x1={f2(m.x - along.x * h)} y1={f2(m.y - along.y * h)} x2={f2(m.x + along.x * h)} y2={f2(m.y + along.y * h)} />
            {Array.from({ length: count }, (_, i) => {
              const t = (i - (count - 1) / 2) * span * 0.26;
              const o = { x: m.x + along.x * t - inward.x * 0.9, y: m.y + along.y * t - inward.y * 0.9 };
              const tip = { x: o.x + inward.x * 3.1, y: o.y + inward.y * 3.1 };
              return <polygon key={i} class="tooth" points={`${f2(o.x - along.x)},${f2(o.y - along.y)} ${f2(tip.x)},${f2(tip.y)} ${f2(o.x + along.x)},${f2(o.y + along.y)}`} />;
            })}
          </g>
        );
      })}
    </g>
  );
}

/* ---------- Bee marks: caste by shape, tier by size; a hundred hollow with a core. ---------- */

const SIZE: Readonly<Record<Tier, number>> = { 1: 0.56, 10: 1.05, 100: 1.6 };

/** A soldier's triangle, pointing on; a nurse's diamond; a worker's is a dot (null). */
function shape(caste: Caste, s: number): string | null {
  if (caste === 'soldier') return `${f2(s * 1.2)},0 ${f2(-s * 0.8)},${f2(-s)} ${f2(-s * 0.8)},${f2(s)}`;
  if (caste === 'nurse') return `0,${f2(-s * 1.15)} ${f2(s * 1.15)},0 0,${f2(s * 1.15)} ${f2(-s * 1.15)},0`;
  return null;
}

/** One mark's figure round the origin. */
export function BeeFigure({ caste, tier }: { caste: Caste; tier: Tier }) {
  const s = SIZE[tier];
  const pts = shape(caste, s);
  const fill = tier === 100 ? 'hollow' : 'solid';
  return (
    <>
      {pts ? <polygon class={fill} points={pts} /> : <circle class={fill} r={s} />}
      {tier === 100 && <circle class="core" r={0.55} />}
    </>
  );
}

/* ---------- The hearts. ---------- */

/** The hive's Heart: two hex lines inside its cell, brood-dark on the wax. */
export function HiveHeart() {
  return (
    <g class="heart">
      <polygon points={hex(0.74)} />
      <polygon points={hex(0.62)} />
    </g>
  );
}

/** A shell's heart: her sigil on it in her hue; once taken, the sigil brood-dark on the hive's wax. */
export function ShellHeart({ strokes, fallen }: { strokes: readonly string[]; fallen: boolean }) {
  return (
    <g class={fallen ? 'shell-heart fallen' : 'shell-heart'}>
      <Sigil strokes={strokes} size={R * 1.5} width={1.05} />
    </g>
  );
}
