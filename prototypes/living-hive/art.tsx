/**
 * The drawing of one cell, in a direction: its ground, its deposit's
 * texture, its contest, its building or site, the hearts and Lilith's
 * sigil; and the bee marks. Everything is drawn round the cell's centre.
 */
import type { BuildingKind, Side, Yield } from '../../src/engine/engine';
import { R } from '../../src/ui/geometry';
import type { Direction } from './directions';
import { mix } from './directions';
import type { Caste, Tier } from './marks';

/** A pointy-top hex's corners, radius `k`×R, from angle `start` clockwise. */
export const hex = (k: number, start = -30): string =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i + start);
    return `${(Math.cos(a) * R * k).toFixed(2)},${(Math.sin(a) * R * k).toFixed(2)}`;
  }).join(' ');

const corner = (i: number, k: number) => {
  const a = (Math.PI / 180) * (60 * i - 30);
  return { x: Math.cos(a) * R * k, y: Math.sin(a) * R * k };
};

/* ---------- Lilith's sigil (original): a slit eye that never closes, under a scowling brow, hanging from it a spine that ends in a hook. ---------- */

const SIGIL = [
  // The brow: two strokes falling toward the eye, a scowl.
  'M-34,-40 L-6,-27',
  'M34,-40 L6,-27',
  // The eye, lying open.
  'M-27,-10 Q0,-33 27,-10 Q0,13 -27,-10 Z',
  // Its slit, standing.
  'M0,-21 Q4.5,-10 0,1 Q-4.5,-10 0,-21 Z',
  // The spine hanging from the eye, barbed once.
  'M0,1 L0,40',
  'M-8,25 L0,18 L8,25',
  // The hook at its end, curling back up.
  'M0,40 Q0,49 -8,49 Q-15,49 -15,42',
];

export function Sigil({ size, width, cls }: { size: number; width: number; cls?: string }) {
  const k = size / 100;
  return (
    <g class={`sigil ${cls ?? ''}`} transform={`scale(${k.toFixed(4)})`}>
      {SIGIL.map((d) => (
        <path key={d} d={d} stroke-width={(width / k).toFixed(3)} />
      ))}
    </g>
  );
}

/* ---------- Buildings: one silhouette a kind, centred. ---------- */

const hexAt = (x: number, y: number, r: number): string =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 30);
    return `${(x + Math.cos(a) * r).toFixed(2)},${(y + Math.sin(a) * r).toFixed(2)}`;
  }).join(' ');

/** A rowel: a spiked wheel of `n` points, outer radius `o`, inner `i`. */
function rowel(o: number, i: number, n: number): string {
  return Array.from({ length: n * 2 }, (_, j) => {
    const a = (Math.PI / n) * j - Math.PI / 2;
    const r = j % 2 ? i : o;
    return `${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`;
  }).join(' ');
}

const S = 1.0;
const SHAPES: Readonly<Record<BuildingKind, { body: string[]; cut?: string }>> = {
  comb: { body: [hexAt(-1.6 * S, 1.2 * S, 1.75 * S), hexAt(1.6 * S, 1.2 * S, 1.75 * S), hexAt(0, -1.6 * S, 1.75 * S)] },
  fort: {
    body: ['-3.6,4 -3.6,-2.6 -2.2,-2.6 -2.2,-1.1 -0.7,-1.1 -0.7,-2.6 0.7,-2.6 0.7,-1.1 2.2,-1.1 2.2,-2.6 3.6,-2.6 3.6,4'],
    cut: '-1,4 -1,1.6 1,1.6 1,4',
  },
  spur: { body: [rowel(4.6, 2.3, 8)], cut: hexAt(0, 0, 1.0) },
  nectary: { body: ['0,-4.6 1.5,-2.4 2.9,-0.2 3.3,1.6 2.6,3.4 1.2,4.3 -1.2,4.3 -2.6,3.4 -3.3,1.6 -2.9,-0.2 -1.5,-2.4'], cut: '-1.6,1 -1.2,2.6 -0.4,3.2' },
};

export function Silhouette({ kind, mode, cls }: { kind: BuildingKind; mode: 'line' | 'solid' | 'site'; cls?: string }) {
  const s = SHAPES[kind];
  return (
    <g transform="translate(0 -1.4)">
      <g class={`building ${mode} ${kind} ${cls ?? ''}`}>
        {s.body.map((p) => (
          <polygon key={p} points={p} pathLength={1} />
        ))}
        {s.cut && mode !== 'site' && (kind === 'spur' ? <polygon class="cut hub" points={s.cut} /> : <polyline class="cut" points={s.cut} />)}
      </g>
    </g>
  );
}

/* ---------- Inner texture: a deposit's yield. ---------- */

export function Texture({ dir, yield: y }: { dir: Direction; yield: Yield }) {
  if (y === 1) return null;
  if (dir.texture === 'stipple') {
    const n = y === 4 ? 6 : 12;
    return (
      <g class="texture">
        {Array.from({ length: n }, (_, i) => {
          const a = ((i * 360) / n) * (Math.PI / 180);
          const r = R * (y === 8 && i % 2 ? 0.52 : 0.64);
          return <circle key={i} cx={(Math.cos(a) * r).toFixed(2)} cy={(Math.sin(a) * r).toFixed(2)} r={0.5} />;
        })}
      </g>
    );
  }
  if (dir.texture === 'pits') {
    const at = y === 4 ? [0, 2, 4] : [0, 1, 2, 3, 4, 5];
    return (
      <g class="texture">
        {at.map((i) => {
          const c = corner(i, 0.64);
          return <polygon key={i} points={hexAt(c.x, c.y, 1.25)} />;
        })}
      </g>
    );
  }
  // Hatching: diagonal strokes across a round patch, sparse for ×4, close for ×8.
  const gap = y === 4 ? 2.6 : 1.45;
  const r = R * 0.62;
  const lines: { d: number; h: number }[] = [];
  for (let d = -r + gap / 2; d < r; d += gap) lines.push({ d, h: Math.sqrt(r * r - d * d) });
  const c = Math.SQRT1_2;
  return (
    <g class="texture">
      {lines.map(({ d, h }) => (
        <line key={d} x1={(d * c - h * c).toFixed(2)} y1={(d * c + h * c).toFixed(2)} x2={(d * c + h * c).toFixed(2)} y2={(d * c - h * c).toFixed(2)} />
      ))}
    </g>
  );
}

/* ---------- The contest: hold against strike, on the rim. ---------- */

export interface Contest {
  /** The hold left, 0–1. */
  share: number;
  /** Strike (or push back) against recovery: 0–3. */
  count: number;
  /** The edges facing the other side (0–5: E SE SW W NW NE). */
  faces: number[];
}

const RIM = R * 0.8;

export function ContestMark({ dir, c }: { dir: Direction; c: Contest }) {
  const share = Math.max(0, Math.min(1, c.share));
  if (dir.contest === 'arc') {
    const head = share * 360 - 90;
    return (
      <g class="contest">
        <circle class="hold" r={RIM} pathLength={1} stroke-dasharray={`${share.toFixed(3)} 1`} transform="rotate(-90)" />
        {Array.from({ length: c.count }, (_, i) => {
          const a = ((head - i * 14) * Math.PI) / 180;
          return <line key={i} class="strike" x1={(Math.cos(a) * R * 0.64).toFixed(2)} y1={(Math.sin(a) * R * 0.64).toFixed(2)} x2={(Math.cos(a) * R * 0.95).toFixed(2)} y2={(Math.sin(a) * R * 0.95).toFixed(2)} />;
        })}
      </g>
    );
  }
  if (dir.contest === 'band') {
    // The rim as a band round the hex from its top corner; the strike bites in at its head as teeth of the other side.
    const pts = hex(0.82, -90);
    const len = 0.05;
    const gap = 0.022;
    return (
      <g class="contest">
        <polygon class="track" points={pts} />
        <polygon class="hold" points={pts} pathLength={1} stroke-dasharray={`${share.toFixed(3)} 1`} />
        {Array.from({ length: c.count }, (_, i) => (
          <polygon key={i} class="strike" points={pts} pathLength={1} stroke-dasharray={`0 ${(share + gap + i * (len + gap)).toFixed(3)} ${len} 2`} />
        ))}
      </g>
    );
  }
  // Walls: the hold stands as a wall along each edge facing the other side, as long as the hold; the strike's teeth bite in from there.
  return (
    <g class="contest">
      {c.faces.map((e) => {
        const a = corner(e, 0.84);
        const b = corner(e + 1, 0.84);
        const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const h = share / 2;
        const inward = { x: -m.x / Math.hypot(m.x, m.y), y: -m.y / Math.hypot(m.x, m.y) };
        const along = { x: (b.x - a.x) / Math.hypot(b.x - a.x, b.y - a.y), y: (b.y - a.y) / Math.hypot(b.x - a.x, b.y - a.y) };
        const span = Math.hypot(b.x - a.x, b.y - a.y);
        return (
          <g key={e}>
            <line class="hold" x1={(m.x - (b.x - a.x) * h).toFixed(2)} y1={(m.y - (b.y - a.y) * h).toFixed(2)} x2={(m.x + (b.x - a.x) * h).toFixed(2)} y2={(m.y + (b.y - a.y) * h).toFixed(2)} />
            {Array.from({ length: c.count }, (_, i) => {
              const t = (i - (c.count - 1) / 2) * span * 0.26;
              const o = { x: m.x + along.x * t - inward.x * 0.9, y: m.y + along.y * t - inward.y * 0.9 };
              const tip = { x: o.x + inward.x * 3.1, y: o.y + inward.y * 3.1 };
              const l = { x: o.x - along.x * 1.0, y: o.y - along.y * 1.0 };
              const r = { x: o.x + along.x * 1.0, y: o.y + along.y * 1.0 };
              return <polygon key={i} class="strike" points={`${l.x.toFixed(2)},${l.y.toFixed(2)} ${tip.x.toFixed(2)},${tip.y.toFixed(2)} ${r.x.toFixed(2)},${r.y.toFixed(2)}`} />;
            })}
          </g>
        );
      })}
    </g>
  );
}

/* ---------- One cell. ---------- */

export interface Look {
  side: Side;
  /** 0 at Lilith's shallowest ground, 1 at her deepest. */
  depth: number;
  yield: Yield;
  heart: 'hive' | 'shell' | null;
  fallen: boolean;
  contest: Contest | null;
  building: BuildingKind | null;
  site: BuildingKind | null;
  /** A flourish on its building: rising, or on her heart: falling. */
  fresh?: 'raised' | 'heart';
}

export const shellFill = (dir: Direction, depth: number): string => mix(dir.shellShallow, dir.shellDeep, Math.max(0, Math.min(1, depth)));

const GROUND: Record<Direction['cut'], number> = { line: 0.95, comb: 0.88, mass: 1.0 };

export function Ground({ dir, look }: { dir: Direction; look: Look }) {
  const fill = look.side === 'shell' ? shellFill(dir, look.depth) : undefined;
  return (
    <g class={`cell ${look.side}`}>
      <polygon class="ground" points={hex(GROUND[dir.cut])} style={fill ? { fill, stroke: dir.cut === 'line' ? undefined : fill } : undefined} />
      {dir.cut === 'line' && look.side === 'hive' && <polygon class="engraving" points={hex(0.74)} />}
      {dir.cut === 'mass' && <polygon class="seam" points={hex(0.985)} />}
    </g>
  );
}

export function Detail({ dir, look }: { dir: Direction; look: Look }) {
  return (
    <g class={`cell ${look.side}`}>
      <Texture dir={dir} yield={look.yield} />
      {look.heart === 'hive' && (
        <g class="hive-heart">
          <polygon points={hex(0.88)} />
          <polygon points={hex(0.78)} />
        </g>
      )}
      {look.heart === 'shell' && <Sigil size={R * 1.55} width={dir.cut === 'line' ? 0.75 : 1.05} cls={`${look.fallen ? 'fallen' : 'her-heart'} ${look.fresh === 'heart' ? 'falling' : ''}`} />}
      {look.contest && <ContestMark dir={dir} c={look.contest} />}
      {look.building && <Silhouette kind={look.building} mode={dir.building} cls={look.fresh === 'raised' ? 'rising' : ''} />}
      {look.site && <Silhouette kind={look.site} mode="site" />}
    </g>
  );
}

/* ---------- Bee marks: caste by shape, tier by size; a hundred hollow with a core. ---------- */

const SIZE: Readonly<Record<Tier, number>> = { 1: 0.56, 10: 1.05, 100: 1.6 };

function shape(caste: Caste, s: number): string | null {
  if (caste === 'soldier') return `${(s * 1.2).toFixed(2)},0 ${(-s * 0.8).toFixed(2)},${(-s * 1.0).toFixed(2)} ${(-s * 0.8).toFixed(2)},${(s * 1.0).toFixed(2)}`;
  if (caste === 'nurse') return `0,${(-s * 1.15).toFixed(2)} ${(s * 1.15).toFixed(2)},0 0,${(s * 1.15).toFixed(2)} ${(-s * 1.15).toFixed(2)},0`;
  return null;
}

export function BeeMark({ caste, tier, x, y }: { caste: Caste; tier: Tier; x: number; y: number }) {
  const s = SIZE[tier];
  const pts = shape(caste, s);
  const hollow = tier === 100;
  return (
    <g class={`bee ${caste} t${tier}`} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
      {pts ? <polygon class={hollow ? 'hollow' : 'solid'} points={pts} /> : <circle class={hollow ? 'hollow' : 'solid'} r={s} />}
      {hollow && <circle class="core" r={0.55} />}
    </g>
  );
}
