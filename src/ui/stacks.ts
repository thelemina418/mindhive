/**
 * Where a post's bees stand in its cell (ADR 0025, Soldiers stand at the
 * edge; `marks.ts` carries the marks between posts). Each caste's count is
 * counted out like change, in hundreds, fifties, tens, fives and ones, a
 * mark each; the champions as one star with their number beside it (#418).
 * Soldiers line each edge they strike across, on the hive's side of it and
 * facing in, as many as the strike gives that edge (`Line`); the champions
 * stand in the line of the edge they add to. Soldiers that harry stand
 * across the edge, on her side of it. Everything else keeps the cell's
 * middle: workers, builders, nurses and the soldiers with nothing to strike,
 * a block per caste, in the room the lines leave.
 * Nothing covers anything else: a line or a stack too large for its room
 * leaves out its small change before it is drawn under `FLOOR`, so a bee
 * keeps about one size however many share its cell (#418); only a count
 * too large even for its largest marks is drawn smaller still. Pure.
 */
import { R } from './geometry';

export type Caste = 'worker' | 'builder' | 'soldier' | 'nurse' | 'champion' | 'harrier';
export type Tier = 1 | 5 | 10 | 50 | 100;

/** The castes in a post's stack, in the order their blocks stand. Harriers stand apart, across the edge. */
export const CASTES: readonly Caste[] = ['soldier', 'champion', 'worker', 'builder', 'nurse'];
export const NO_BEES: Readonly<Record<Caste, number>> = { worker: 0, builder: 0, soldier: 0, nurse: 0, champion: 0, harrier: 0 };
export const TIERS: readonly Tier[] = [100, 50, 10, 5, 1];
/** How many tiers under its largest a count may draw: all of them. */
const ALL = TIERS.length - 1;
/** Each `keep` a crowded line or stack tries in turn, its small change left out a tier at a time. */
const KEEPS = Array.from({ length: ALL + 1 }, (_, i) => ALL - i);

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** One edge a post strikes across: her cell beyond it, the way to it as a unit vector, and the soldiers and champions that stand in its line. */
export interface Line {
  readonly to: string;
  readonly dir: Point;
  readonly soldiers: number;
  readonly champions: number;
}

/** Where each post's fighters stand: its lines, one an edge struck across, and the way its harriers face, as a unit vector. */
export interface Aims {
  readonly lines: ReadonlyMap<string, readonly Line[]>;
  readonly harry: ReadonlyMap<string, Point>;
}

export const NO_AIMS: Aims = { lines: new Map(), harry: new Map() };

/** A mark a post wants: its caste and tier, its place from the cell's centre, the way it faces (degrees clockwise from east: a dart is turned to it, and a line's marks lean that way), the size it is drawn at, her cell it strikes at (null in the middle and across the edge), and the number written beside it (the champions' star; 1 elsewhere, and for one champion, none written). */
export interface Want {
  readonly post: string;
  readonly caste: Caste;
  readonly tier: Tier;
  readonly slot: Point;
  readonly turn: number;
  readonly size: number;
  readonly edge: string | null;
  readonly count: number;
}

/** How far apart a tier's marks stand at full size. */
export const PITCH: Readonly<Record<Tier, number>> = { 1: 2, 5: 2.6, 10: 3.3, 50: 5, 100: 5 };
/** The champions' star is as wide as a ten, and its number beside it as wide again. */
const pitchOf = (caste: Caste, tier: Tier, count = 1): number => (caste === 'champion' ? PITCH[10] * (count > 1 ? 1.8 : 1) : PITCH[tier]);
/** How deep a mark stands: its number beside it adds nothing. */
const deepOf = (caste: Caste, tier: Tier): number => PITCH[caste === 'champion' ? 10 : tier];
/** Marks to a row, as dice pips, where the cell has the room. */
const PER_ROW = 3;
/** The room a stack may take: in the middle of a cell, over its number; or beside the mark in the middle of a cell (a building's, a site's, the Heart's, the beeline's pennant), to its right. `rows` are the marks to a row it may try, the first where there is room. */
const ROOM = { open: { w: 12.5, h: 6.2, x: 0, y: -1.3, rows: [PER_ROW, 2, 4, 5, 6] }, low: { w: 4.6, h: 7.6, x: 5, y: -0.9, rows: [2, 1, 3] } } as const;
/** The gap between castes' blocks. */
const GAP = 1.2;
/** The least a stack is drawn at before its small change is left out: a bee keeps about one size however crowded its cell (#418). */
export const FLOOR = 0.85;
/** The castes that fight: they take the upper band of a shared cell, the rest the lower. */
const FIGHTS: ReadonlySet<Caste> = new Set(['soldier', 'champion']);

const degrees = (p: Point | undefined): number => (p ? Math.round((Math.atan2(p.y, p.x) * 180) / Math.PI) : 0);

/** A count as its marks, largest first: its hundreds, fifties, tens, fives and ones; the champions one star. `keep` is how many tiers under its largest are drawn: fewer in a cell too crowded for its small change. */
function marksOf(caste: Caste, count: number, keep = ALL): Tier[] {
  if (caste === 'champion') return count > 0 ? [1] : [];
  const marks: Tier[] = [];
  let n = count;
  let left = keep + 1;
  for (const tier of TIERS) {
    const k = Math.floor(n / tier);
    n -= k * tier;
    if (k === 0 && left > keep) continue;
    if (left-- <= 0) break;
    for (let i = 0; i < k; i++) marks.push(tier);
  }
  return marks;
}

/** Marks in rows of `perRow`, like dice pips, larger tiers first: a row may hold several tiers (#418). */
function rowsOf(marks: readonly Tier[], perRow: number): Tier[][] {
  const rows: Tier[][] = [];
  for (let i = 0; i < marks.length; i += perRow) rows.push(marks.slice(i, i + perRow));
  return rows;
}

/** A cell's centre to the middle of an edge. */
const APOTHEM = (R * Math.sqrt(3)) / 2;
/** How far past its post's centre the harriers stand: just across the edge. */
const ACROSS = APOTHEM + 1.8;
/** The length of an edge a row may take. */
const ALONG = R * 0.8;
/** Where a line's front stands from its cell's centre: at the edge, a dart's point just over it. */
const FACE = APOTHEM + 0.2;
/** How deep into its cell a line may stand, in ranks one behind another: two ranks of tens at `FLOOR`. */
const DEEP = 5.8;
/** The room kept clear between a line and the stack in the middle. */
const CLEAR = 0.5;

/** A post's harriers: one row along the edge they harry across, on her side of it, facing in; drawn smaller to fit the edge, and past `FLOOR` without their small change. */
function harrying(post: string, n: number, aim: Point): Want[] {
  let marks: Tier[] = [];
  let k = 1;
  for (const keep of KEEPS) {
    marks = marksOf('harrier', n, keep);
    k = Math.min(1, ALONG / Math.max(marks.reduce((t, tier) => t + PITCH[tier], 0), 0.01));
    if (k >= FLOOR) break;
  }
  const length = marks.reduce((t, tier) => t + PITCH[tier], 0);
  let at = (-length * k) / 2;
  return marks.map((tier) => {
    const mid = at + (PITCH[tier] * k) / 2;
    at += PITCH[tier] * k;
    return { post, caste: 'harrier' as const, tier, slot: { x: aim.x * ACROSS - aim.y * mid, y: aim.y * ACROSS + aim.x * mid }, turn: degrees(aim), size: k, edge: null, count: 1 };
  });
}

interface Stood {
  readonly caste: Caste;
  readonly tier: Tier;
  readonly count: number;
}

/** A line's marks in ranks: the largest that fits the edge's length and the depth a line may take, in one rank or two. */
function ranked(marks: readonly Stood[]): { ranks: Stood[][]; k: number } {
  let best: { ranks: Stood[][]; k: number } = { ranks: [], k: -1 };
  for (const n of [1, 2]) {
    const per = Math.ceil(marks.length / n);
    const ranks = Array.from({ length: n }, (_, i) => marks.slice(i * per, (i + 1) * per)).filter((r) => r.length > 0);
    const length = Math.max(...ranks.map((r) => r.reduce((t, m) => t + pitchOf(m.caste, m.tier, m.count), 0)), 0.01);
    const depth = ranks.reduce((t, r) => t + Math.max(...r.map((m) => deepOf(m.caste, m.tier))), 0);
    const k = Math.min(1, ALONG / length, DEEP / Math.max(depth, 0.01));
    if (k > best.k + 1e-9) best = { ranks, k };
  }
  return best;
}

/**
 * One line: its soldiers and champions along the edge toward `line.to`, on
 * the hive's side of it, the darts facing in; the first rank at the edge and
 * a second behind it when one would be drawn too small. With how far in
 * from the cell's centre its back stands, for the middle's room.
 */
function lining(post: string, line: Line): { wants: Want[]; back: number } {
  let laid: { ranks: Stood[][]; k: number } = { ranks: [], k: 1 };
  for (const keep of KEEPS) {
    const soldiers = marksOf('soldier', line.soldiers, keep).map((tier): Stood => ({ caste: 'soldier', tier, count: 1 }));
    laid = ranked(line.champions > 0 ? [...soldiers, { caste: 'champion', tier: 1, count: line.champions }] : soldiers);
    if (laid.k >= FLOOR) break;
  }
  const { ranks, k } = laid;
  const { dir } = line;
  const wants: Want[] = [];
  let front = FACE;
  for (const rank of ranks) {
    const deep = Math.max(...rank.map((m) => deepOf(m.caste, m.tier))) * k;
    const length = rank.reduce((t, m) => t + pitchOf(m.caste, m.tier, m.count), 0) * k;
    let at = -length / 2;
    for (const m of rank) {
      const p = pitchOf(m.caste, m.tier, m.count) * k;
      const [out, mid] = [front - deep / 2, at + p / 2];
      at += p;
      wants.push({ post, caste: m.caste, tier: m.tier, slot: { x: dir.x * out - dir.y * mid, y: dir.y * out + dir.x * mid }, turn: degrees(dir), size: k, edge: line.to, count: m.count });
    }
    front -= deep;
  }
  return { wants, back: front };
}

interface Room {
  readonly w: number;
  readonly h: number;
  readonly x: number;
  readonly y: number;
}

/** `room` with every corner drawn in behind each line's back: what the lines leave of it. */
function behind(room: Room, backs: readonly { dir: Point; back: number }[]): Room {
  let [l, r, t, b] = [room.x - room.w / 2, room.x + room.w / 2, room.y - room.h / 2, room.y + room.h / 2];
  for (const { dir, back } of backs) {
    const inner = back - CLEAR;
    for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
      const over = (sx > 0 ? r : l) * dir.x + (sy > 0 ? b : t) * dir.y - inner;
      if (over <= 0 || sx * dir.x < 0 || sy * dir.y < -1e-9) continue;
      if (sx > 0) r -= over * Math.abs(dir.x);
      else l += over * Math.abs(dir.x);
      if (sy > 0) b -= over * Math.abs(dir.y);
      else t += over * Math.abs(dir.y);
    }
  }
  const [w, h] = [Math.max(1.5, r - l), Math.max(1.5, b - t)];
  return { w, h, x: (l + r) / 2, y: (t + b) / 2 };
}

/** The room the middle's stack has beside the lines: beside a mark in the middle it stands at the mark's right, or at its left when the lines leave more room there. */
function roomFor(low: boolean, backs: readonly { dir: Point; back: number }[]): Room {
  if (!low) return behind(ROOM.open, backs);
  const [right, left] = [behind(ROOM.low, backs), behind({ ...ROOM.low, x: -ROOM.low.x }, backs)];
  return left.w * left.h > right.w * right.h * 1.3 ? left : right;
}

interface Block {
  readonly caste: Caste;
  readonly count: number;
  readonly rows: readonly (readonly Tier[])[];
  readonly w: number;
  readonly h: number;
}

/** A stack laid out before it is fitted: each block's middle and top from the stack's own middle, and the stack's size. */
interface Laid {
  readonly blocks: readonly (Block & { readonly x: number; readonly top: number })[];
  readonly w: number;
  readonly h: number;
}

/** Blocks side by side, each centred on the row's middle line. */
function abreast(blocks: readonly Block[]): Laid {
  const w = blocks.reduce((t, b) => t + b.w, 0) + GAP * Math.max(0, blocks.length - 1);
  let x = -w / 2;
  const placed = blocks.map((b) => {
    const at = { ...b, x: x + b.w / 2, top: -b.h / 2 };
    x += b.w + GAP;
    return at;
  });
  return { blocks: placed, w, h: Math.max(0, ...blocks.map((b) => b.h)) };
}

/** Rows of blocks one under another, each row centred. */
function banded(bands: readonly Laid[]): Laid {
  const rows = bands.filter((b) => b.blocks.length > 0);
  const h = rows.reduce((t, b) => t + b.h, 0) + GAP * Math.max(0, rows.length - 1);
  let top = -h / 2;
  const blocks = rows.flatMap((band) => {
    const moved = band.blocks.map((b) => ({ ...b, top: top + band.h / 2 + b.top }));
    top += band.h + GAP;
    return moved;
  });
  return { blocks, w: Math.max(0, ...rows.map((b) => b.w)), h };
}

/**
 * A post's marks. Its soldiers stand in a line along each edge they strike
 * across (`aim.lines`), the champions in the line of the edge they add to,
 * and its harriers across the edge toward `aim.harry`. The rest is the
 * middle's stack: a block per caste, each its hundreds, then its tens, then
 * its ones, three to a row where there is room; in the middle of a cell the
 * blocks stand side by side, or in two bands when that fits larger (the
 * castes that fight above, the rest below); beside a mark in the middle, one
 * block under another. A stack that would not fit is drawn smaller, every
 * mark of it by the same amount, so none covers another; one that would
 * fall under `FLOOR` leaves out its small change, each caste's ones and
 * then its tens.
 */
export function stack(post: string, c: Readonly<Record<Caste, number>>, low: boolean, aim: Aims = NO_AIMS): Want[] {
  const lines = (aim.lines.get(post) ?? []).map((line) => ({ ...line, soldiers: Math.min(line.soldiers, c.soldier), champions: Math.min(line.champions, c.champion) })).filter((line) => line.soldiers + line.champions > 0);
  const out: Want[] = c.harrier > 0 ? harrying(post, c.harrier, aim.harry.get(post) ?? { x: 1, y: 0 }) : [];
  const backs: { dir: Point; back: number }[] = [];
  for (const line of lines) {
    const { wants, back } = lining(post, line);
    out.push(...wants);
    backs.push({ dir: line.dir, back });
  }
  // What keeps the middle: every caste but those standing in a line.
  const middle = { ...c, soldier: Math.max(0, c.soldier - lines.reduce((n, l) => n + l.soldiers, 0)), champion: Math.max(0, c.champion - lines.reduce((n, l) => n + l.champions, 0)) };
  const room = roomFor(low, backs);
  const tries = low ? ROOM.low.rows : ROOM.open.rows;
  let best: Laid = { blocks: [], w: 0, h: 0 };
  let k = 1;
  for (const keep of KEEPS) {
    k = -1;
    for (const perRow of tries) {
      const blocks: Block[] = CASTES.filter((caste) => middle[caste] > 0).map((caste) => {
        const rows = rowsOf(marksOf(caste, middle[caste], keep), perRow);
        const count = caste === 'champion' ? middle[caste] : 1;
        const wide = (row: readonly Tier[]) => row.reduce((w, tier) => w + pitchOf(caste, tier, count), 0);
        const deep = (row: readonly Tier[]) => Math.max(...row.map((tier) => deepOf(caste, tier)));
        return { caste, count, rows, w: Math.max(...rows.map(wide)), h: rows.reduce((t, row) => t + deep(row), 0) };
      });
      const ways = low ? [banded(blocks.map((b) => abreast([b])))] : [abreast(blocks), banded([abreast(blocks.filter((b) => FIGHTS.has(b.caste))), abreast(blocks.filter((b) => !FIGHTS.has(b.caste)))])];
      for (const laid of ways) {
        const fits = Math.min(1, room.w / Math.max(laid.w, 0.01), room.h / Math.max(laid.h, 0.01));
        if (fits > k + 1e-9) [best, k] = [laid, fits];
      }
    }
    if (k >= FLOOR) break;
  }
  for (const b of best.blocks) {
    let y = b.top;
    for (const row of b.rows) {
      const deep = Math.max(...row.map((tier) => deepOf(b.caste, tier)));
      let x = -row.reduce((w, tier) => w + pitchOf(b.caste, tier, b.count), 0) / 2;
      for (const tier of row) {
        const p = pitchOf(b.caste, tier, b.count);
        out.push({ post, caste: b.caste, tier, slot: { x: room.x + (b.x + x + p / 2) * k, y: room.y + (y + deep / 2) * k }, turn: 0, size: k, edge: null, count: b.count });
        x += p;
      }
      y += deep;
    }
  }
  return out;
}
