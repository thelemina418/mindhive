/**
 * Where a post's bees stand in its cell (ADR 0025, Soldiers stand at the
 * edge; `marks.ts` carries the marks between posts). Each caste's count is
 * counted out like change, a mark each: ones, fives, tens, fifties,
 * hundreds and on up without end (`tierAt`), so a cell of a million bees
 * draws as few marks as one of a hundred (spec 09, Bees).
 * Soldiers line each edge they strike across, on the hive's side of it and
 * facing in, as many as the strike gives that edge (`Line`).
 * Everything else keeps the cell's middle: workers, builders, nurses, chandlers, melissae, scouts and the soldiers with nothing to strike,
 * a block per caste, in the room the lines leave.
 * Nothing covers anything else: a line or a stack too large for its room
 * leaves out its small change before it is drawn under `FLOOR`, so a bee
 * keeps about one size however many share its cell (#418); only a count
 * too large even for its largest marks is drawn smaller still. Pure.
 */
import { R } from './geometry';

export type Caste = 'worker' | 'builder' | 'soldier' | 'nurse' | 'chandler' | 'melissa' | 'scout';
/** How many bees a mark stands for: 1, 5, 10, 50, 100, 500 and on, a one and a five to each decade. */
export type Tier = number;

/** The castes in a post's stack, in the order their blocks stand. */
export const CASTES: readonly Caste[] = ['soldier', 'worker', 'builder', 'nurse', 'chandler', 'melissa', 'scout'];
export const NO_BEES: Readonly<Record<Caste, number>> = { worker: 0, builder: 0, soldier: 0, nurse: 0, chandler: 0, melissa: 0, scout: 0 };
/** Tier `i` from the smallest: 1, 5, 10, 50, 100… */
export const tierAt = (i: number): Tier => (i % 2 === 0 ? 1 : 5) * 10 ** (i >> 1);
/** The largest tier a count of at least 1 holds, by its place (`tierAt`). */
function topTier(n: number): number {
  let i = Math.max(0, 2 * Math.floor(Math.log10(n)) + 1);
  while (tierAt(i + 1) <= n) i++;
  while (i > 0 && tierAt(i) > n) i--;
  return i;
}
/** How many tiers under its largest a count may draw: a hundred down to its ones. So a caste's count is never more than fourteen marks, however large. */
const ALL = 4;
/** Each `keep` a crowded line or stack tries in turn, its small change left out a tier at a time. */
const KEEPS = Array.from({ length: ALL + 1 }, (_, i) => ALL - i);

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** One edge a post strikes across: the shell's cell beyond it, the way to it as a unit vector, and the soldiers that stand in its line. */
export interface Line {
  readonly to: string;
  readonly dir: Point;
  readonly soldiers: number;
}

/** Where each post's fighters stand: its lines, one an edge struck across. */
export interface Aims {
  readonly lines: ReadonlyMap<string, readonly Line[]>;
}

export const NO_AIMS: Aims = { lines: new Map() };

/** A mark a post wants: its caste and tier, its place from the cell's centre, the way it faces (degrees clockwise from east: a dart is turned to it, and a line's marks lean that way), the size it is drawn at, and the shell's cell it strikes at (null in the middle). */
export interface Want {
  readonly post: string;
  readonly caste: Caste;
  readonly tier: Tier;
  readonly slot: Point;
  readonly turn: number;
  readonly size: number;
  readonly edge: string | null;
}

/** How far apart a tier's marks stand at full size. */
export const pitchOf = (tier: Tier): number => (tier >= 500 ? 5.2 : tier >= 50 ? 5 : tier === 10 ? 3.3 : tier === 5 ? 2.85 : 2);
/** Marks to a row, as dice pips, where the cell has the room. */
const PER_ROW = 3;
/** The room a stack may take: in the middle of a cell, over its number; beside the mark in the middle of a cell (the beeline's pennant, a fallen heart's sigil), to its right; beside the Heart's, drawn small at its left, for every caste with nothing to do waits there; or under a Work, which takes the head of its cell (#597). `rows` are the marks to a row it may try, the first where there is room. */
const ROOM = { open: { w: 12.5, h: 6.2, x: 0, y: -1.3, rows: [PER_ROW, 2, 4, 5, 6] }, low: { w: 4.3, h: 7.6, x: 5.35, y: -0.9, rows: [2, 1, 3] }, heart: { w: 11.2, h: 7.8, x: 2.7, y: -1.1, rows: [] }, under: { w: 10.6, h: 4.4, x: 0, y: 1.75, rows: [6, 4, 5, PER_ROW] } } as const;
/** Where a post's stack stands in its cell. */
export type Place = keyof typeof ROOM;
/** The gap between castes' blocks. */
const GAP = 1.2;
/** The least a stack is drawn at before its small change is left out: a bee keeps about one size however crowded its cell (#418). */
export const FLOOR = 0.85;
const degrees = (p: Point | undefined): number => (p ? Math.round((Math.atan2(p.y, p.x) * 180) / Math.PI) : 0);

/** A count as its marks, largest first: `keep` is how many tiers under its largest are drawn: fewer in a cell too crowded for its small change. */
function marksOf(count: number, keep = ALL): Tier[] {
  const marks: Tier[] = [];
  if (count < 1) return marks;
  let n = count;
  const top = topTier(n);
  for (let at = top; at >= Math.max(0, top - keep); at--) {
    const tier = tierAt(at);
    // At most a five or four ones of a decade: past what a number holds exactly, a division may say one more.
    const k = Math.min(at % 2 === 0 ? 4 : 1, Math.floor(n / tier));
    n -= k * tier;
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
/** The length of an edge a row may take. */
const ALONG = R * 0.8;
/** Where a line's front stands from its cell's centre: at the edge, a dart's point just over it. */
const FACE = APOTHEM + 0.2;
/** How deep into its cell a line may stand, in ranks one behind another: two ranks of tens at `FLOOR`. */
const DEEP = 5.8;
/** The room kept clear between a line and the stack in the middle. */
const CLEAR = 0.5;

/** How wide a row of marks stands, and how deep, at full size. */
const widthOf = (row: readonly Tier[]): number => row.reduce((w, tier) => w + pitchOf(tier), 0);
const depthOf = (row: readonly Tier[]): number => Math.max(...row.map(pitchOf));

/** A line's marks in ranks: the largest that fits the edge's length and the depth a line may take, in one rank or two. */
function ranked(marks: readonly Tier[]): { ranks: Tier[][]; k: number } {
  let best: { ranks: Tier[][]; k: number } = { ranks: [], k: -1 };
  for (const n of [1, 2]) {
    const per = Math.ceil(marks.length / n);
    const ranks = Array.from({ length: n }, (_, i) => marks.slice(i * per, (i + 1) * per)).filter((r) => r.length > 0);
    const length = Math.max(...ranks.map(widthOf), 0.01);
    const depth = ranks.reduce((t, r) => t + depthOf(r), 0);
    const k = Math.min(1, ALONG / length, DEEP / Math.max(depth, 0.01));
    if (k > best.k + 1e-9) best = { ranks, k };
  }
  return best;
}

/**
 * One line: its soldiers along the edge toward `line.to`, on
 * the hive's side of it, the darts facing in; the first rank at the edge and
 * a second behind it when one would be drawn too small. With how far in
 * from the cell's centre its back stands, for the middle's room.
 */
function lining(post: string, line: Line): { wants: Want[]; back: number } {
  let laid: { ranks: Tier[][]; k: number } = { ranks: [], k: 1 };
  for (const keep of KEEPS) {
    laid = ranked(marksOf(line.soldiers, keep));
    if (laid.k >= FLOOR) break;
  }
  const { ranks, k } = laid;
  const { dir } = line;
  const wants: Want[] = [];
  let front = FACE;
  for (const rank of ranks) {
    const deep = depthOf(rank) * k;
    let at = (-widthOf(rank) * k) / 2;
    for (const tier of rank) {
      const p = pitchOf(tier) * k;
      const [out, mid] = [front - deep / 2, at + p / 2];
      at += p;
      wants.push({ post, caste: 'soldier', tier, slot: { x: dir.x * out - dir.y * mid, y: dir.y * out + dir.x * mid }, turn: degrees(dir), size: k, edge: line.to });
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
function roomFor(place: Place, backs: readonly { dir: Point; back: number }[]): Room {
  if (place !== 'low') return behind(ROOM[place], backs);
  const [right, left] = [behind(ROOM.low, backs), behind({ ...ROOM.low, x: -ROOM.low.x }, backs)];
  return left.w * left.h > right.w * right.h * 1.3 ? left : right;
}

interface Block {
  readonly caste: Caste;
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

/** A caste's marks as a block, `perRow` to a row. */
function blockOf(caste: Caste, marks: readonly Tier[], perRow: number): Block {
  const rows = rowsOf(marks, perRow);
  return { caste, rows, w: Math.max(...rows.map(widthOf)), h: rows.reduce((t, row) => t + depthOf(row), 0) };
}

/** How many lines a caste's marks may stand in at the Heart. */
const LINES = [1, 2, 3, 4];

/** The ways a stack's castes may be set out: one under another beside a mark; at the Heart in one band, two or three, in their order, each band's castes in as many lines as one another; else side by side, or the soldiers over the rest. */
function waysOf(place: Place, castes: readonly (readonly [Caste, readonly Tier[]])[]): Laid[] {
  if (place === 'heart') {
    return [1, 2, 3].flatMap((n) => {
      const per = Math.ceil(castes.length / n);
      let ways: Laid[][] = [[]];
      for (let i = 0; i < castes.length; i += per) {
        const band = castes.slice(i, i + per);
        ways = ways.flatMap((way) => LINES.map((lines) => [...way, abreast(band.map(([caste, marks]) => blockOf(caste, marks, Math.ceil(marks.length / lines))))]));
      }
      return ways.map(banded);
    });
  }
  return ROOM[place].rows.flatMap((perRow) => {
    const blocks = castes.map(([caste, marks]) => blockOf(caste, marks, perRow));
    if (place === 'low') return [banded(blocks.map((b) => abreast([b])))];
    return [abreast(blocks), banded([abreast(blocks.filter((b) => b.caste === 'soldier')), abreast(blocks.filter((b) => b.caste !== 'soldier'))])];
  });
}

/**
 * A post's marks. Its soldiers stand in a line along each edge they strike
 * across (`aim.lines`). The rest is the middle's stack: a block per caste, each its largest marks first, three to a row where there is room; in the middle of a cell the
 * blocks stand side by side, or in two bands when that fits larger (the
 * soldiers above, the rest below); beside a mark in the middle, one
 * block under another. A stack that would not fit is drawn smaller, every
 * mark of it by the same amount, so none covers another; one that would
 * fall under `FLOOR` leaves out its small change, a tier at a time.
 */
export function stack(post: string, c: Readonly<Record<Caste, number>>, place: Place, aim: Aims = NO_AIMS): Want[] {
  const lines = (aim.lines.get(post) ?? []).map((line) => ({ ...line, soldiers: Math.min(line.soldiers, c.soldier) })).filter((line) => line.soldiers > 0);
  const out: Want[] = [];
  const backs: { dir: Point; back: number }[] = [];
  for (const line of lines) {
    const { wants, back } = lining(post, line);
    out.push(...wants);
    backs.push({ dir: line.dir, back });
  }
  // What keeps the middle: every caste but those standing in a line.
  const middle = { ...c, soldier: Math.max(0, c.soldier - lines.reduce((n, l) => n + l.soldiers, 0)) };
  const room = roomFor(place, backs);
  let best: Laid = { blocks: [], w: 0, h: 0 };
  let k = 1;
  for (const keep of KEEPS) {
    k = -1;
    const castes = CASTES.filter((caste) => middle[caste] > 0).map((caste) => [caste, marksOf(middle[caste], keep)] as const);
    for (const laid of waysOf(place, castes)) {
      const fits = Math.min(1, room.w / Math.max(laid.w, 0.01), room.h / Math.max(laid.h, 0.01));
      if (fits > k + 1e-9) [best, k] = [laid, fits];
    }
    if (k >= FLOOR) break;
  }
  for (const b of best.blocks) {
    let y = b.top;
    for (const row of b.rows) {
      const deep = depthOf(row);
      let x = -widthOf(row) / 2;
      for (const tier of row) {
        const p = pitchOf(tier);
        out.push({ post, caste: b.caste, tier, slot: { x: room.x + (b.x + x + p / 2) * k, y: room.y + (y + deep / 2) * k }, turn: 0, size: k, edge: null });
        x += p;
      }
      y += deep;
    }
  }
  return out;
}
