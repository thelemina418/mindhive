/**
 * The bees on the map (spec 02, Drawing it, Bees): each post's bees counted
 * out like change, per caste, in hundreds, tens and ones, a mark each, three
 * to a row like dice pips; a champion each drawn singly. Soldiers face where
 * they strike, and those that harry stand across the edge they harry over.
 * A cell's stack never covers itself: one too large for its room is drawn
 * smaller, all of it by the same amount, and past `FLOOR` without its small
 * change (`stack`).
 * A mark keeps its identity from frame to frame: a
 * post that loses a ten and another that gains one see the same mark travel
 * between them over held ground, at about a cell a second. A new mark appears
 * where coins were changed (a mark of its caste just removed) or at the Heart,
 * never anywhere it couldn't have walked to. At its post a mark stands still:
 * nothing on the map idles (ADR 0024). Pure: the UI hands in the time.
 */
import { axialOf, bees, championPostNow, hexDistance as distance, HEART, heartOf, neighbours, posts, shellOf, strikePlanOf, type Cell, type GameState, type Shell } from '../engine/engine';
import { centre, R } from './geometry';

export type Caste = 'worker' | 'builder' | 'soldier' | 'nurse' | 'champion' | 'harrier';
export type Tier = 1 | 10 | 100;

/** The castes in a post's stack, in the order their blocks stand. Harriers stand apart, across the edge. */
export const CASTES: readonly Caste[] = ['soldier', 'champion', 'worker', 'builder', 'nurse'];
export const NO_BEES: Readonly<Record<Caste, number>> = { worker: 0, builder: 0, soldier: 0, nurse: 0, champion: 0, harrier: 0 };
export const TIERS: readonly Tier[] = [100, 10, 1];

interface Point {
  readonly x: number;
  readonly y: number;
}

/** One mark: its identity, caste and tier, its post, the cell it last stood on, the cells still to cross and how far it is toward the next (0–1), its place in its post's stack, where it stands now from its cell's centre, easing toward that place, the way a dart faces, in degrees clockwise from east, and the size its post's stack is drawn at (1, or less in a crowded cell). */
export interface Mark {
  readonly id: number;
  readonly caste: Caste;
  readonly tier: Tier;
  readonly post: string;
  readonly cell: string;
  readonly path: readonly string[];
  readonly progress: number;
  readonly slot: Point;
  readonly off: Point;
  readonly turn: number;
  readonly size: number;
}

/** The marks at time `at` (seconds), the next identity to hand out, and the counts they were laid out for. */
export interface Swarm {
  readonly at: number;
  readonly next: number;
  readonly sig: string;
  readonly marks: readonly Mark[];
}

/** How far apart a tier's marks stand at full size. */
export const PITCH: Readonly<Record<Tier, number>> = { 1: 2, 10: 3.3, 100: 5 };
/** A champion's star is drawn singly and is as wide as a ten. */
const pitchOf = (caste: Caste, tier: Tier): number => (caste === 'champion' ? PITCH[10] : PITCH[tier]);
/** Marks to a row, as dice pips, where the cell has the room. */
const PER_ROW = 3;
/** The room a stack may take: in the middle of a cell, over its number; or beside the mark in the middle of a cell (a building's, a site's, the Heart's, the rally marker's), to its right. `rows` are the marks to a row it may try, the first where there is room. */
const ROOM = { open: { w: 12.5, h: 6.2, x: 0, y: -1.3, rows: [PER_ROW, 2, 4, 5, 6] }, low: { w: 4.6, h: 7.6, x: 5, y: -0.9, rows: [2, 1, 3] } } as const;
/** The gap between castes' blocks. */
const GAP = 1.2;
/** The least a stack is drawn at before its small change is left out: under it a one can't be told from the cell's pips. */
export const FLOOR = 0.5;
/** The castes that fight: they take the upper band of a shared cell, the rest the lower. */
const FIGHTS: ReadonlySet<Caste> = new Set(['soldier', 'champion']);

/** Each post's whole bees per caste; the workers waiting at the Heart and those laying wax count as its workers, and the champions stand where the push points (at the Heart with no front). */
export function counts(state: GameState): Map<string, Record<Caste, number>> {
  const out = new Map<string, Record<Caste, number>>();
  const all: Record<string, Partial<Record<Caste, number>>> = {};
  for (const [key, p] of Object.entries(posts(state))) {
    all[key] = { worker: Math.floor(p.workers + p.layers + p.waiting), builder: Math.floor(p.builders), soldier: Math.floor(p.soldiers), nurse: Math.floor(p.nurses), harrier: Math.floor(p.harriers) };
  }
  const champions = bees(state).champions;
  if (champions > 0) {
    const at = championPostNow(state) ?? HEART;
    all[at] = { ...all[at], champion: champions };
  }
  for (const key of Object.keys(all).sort()) out.set(key, { ...NO_BEES, ...all[key] });
  return out;
}

/** Where each post's darts face, as unit vectors: its soldiers toward the cells they strike (by soldiers), its harriers toward the cell they harry. */
export interface Aims {
  readonly strike: ReadonlyMap<string, Point>;
  readonly harry: ReadonlyMap<string, Point>;
}

const unit = (p: Point): Point => {
  const d = Math.hypot(p.x, p.y);
  return d < 1e-9 ? { x: 1, y: 0 } : { x: p.x / d, y: p.y / d };
};

const toward = (from: string, to: string): Point => {
  const [a, b] = [centre(axialOf(from)), centre(axialOf(to))];
  return { x: b.x - a.x, y: b.y - a.y };
};

/** The aims of `state`'s strike now. */
export function aims(state: GameState): Aims {
  const plan = strikePlanOf(state);
  const sums = new Map<string, Point>();
  for (const c of plan.front) {
    if (c.strike === 0) continue;
    for (const e of c.edges) {
      if (e.soldiers === 0) continue;
      const [s, t] = [sums.get(e.from) ?? { x: 0, y: 0 }, toward(e.from, c.key)];
      sums.set(e.from, { x: s.x + t.x * e.soldiers, y: s.y + t.y * e.soldiers });
    }
  }
  const behind = plan.front.find((c) => c.key === plan.lead)?.edges[0]?.from;
  return {
    strike: new Map([...sums].map(([k, p]) => [k, unit(p)])),
    harry: new Map(plan.lead !== null && behind !== undefined && plan.harriers > 0 ? [[behind, unit(toward(behind, plan.lead))]] : []),
  };
}

const NO_AIMS: Aims = { strike: new Map(), harry: new Map() };

const degrees = (p: Point | undefined): number => (p ? Math.round((Math.atan2(p.y, p.x) * 180) / Math.PI) : 0);

interface Want {
  readonly post: string;
  readonly caste: Caste;
  readonly tier: Tier;
  readonly slot: Point;
  readonly turn: number;
  readonly size: number;
}

/** A count as rows of marks: its hundreds, then its tens, then its ones, `perRow` to a row; a champion each singly. `keep` is how many tiers under its largest are drawn: fewer in a cell too crowded for its small change. */
function rowsOf(caste: Caste, count: number, perRow: number, keep = 2): { tier: Tier; n: number }[] {
  const rows: { tier: Tier; n: number }[] = [];
  let n = count;
  let left = keep + 1;
  for (const tier of caste === 'champion' ? ([1] as const) : TIERS) {
    const k = Math.floor(n / tier);
    n -= k * tier;
    if (k === 0 && left > keep) continue;
    if (left-- <= 0) break;
    for (let i = 0; i < k; i += perRow) rows.push({ tier, n: Math.min(perRow, k - i) });
  }
  return rows;
}

/** How far past its post's centre the harriers stand: just across the edge. */
const ACROSS = (R * Math.sqrt(3)) / 2 + 1.8;
/** The length of an edge the harriers may take. */
const ALONG = R * 0.8;

/** A post's harriers: one row along the edge they harry across, on her side of it, facing in; drawn smaller to fit the edge, and past `FLOOR` without their small change. */
function harrying(post: string, n: number, aim: Point): Want[] {
  let marks: Tier[] = [];
  let k = 1;
  for (const keep of [2, 1, 0]) {
    marks = rowsOf('harrier', n, Infinity, keep).flatMap((r) => Array.from({ length: r.n }, () => r.tier));
    k = Math.min(1, ALONG / Math.max(marks.reduce((t, tier) => t + PITCH[tier], 0), 0.01));
    if (k >= FLOOR) break;
  }
  const length = marks.reduce((t, tier) => t + PITCH[tier], 0);
  let at = (-length * k) / 2;
  return marks.map((tier) => {
    const mid = at + (PITCH[tier] * k) / 2;
    at += PITCH[tier] * k;
    return { post, caste: 'harrier' as const, tier, slot: { x: aim.x * ACROSS - aim.y * mid, y: aim.y * ACROSS + aim.x * mid }, turn: degrees(aim), size: k };
  });
}

interface Block {
  readonly caste: Caste;
  readonly rows: readonly { tier: Tier; n: number }[];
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
 * A post's stack: a block per caste, each its hundreds, then its tens, then
 * its ones, three to a row where there is room. In the middle of a cell the
 * blocks stand side by side, or in two bands when that fits larger: the
 * castes that fight above, the rest below. Beside a mark in the middle, one
 * block under another. A stack that would not fit is drawn smaller, every
 * mark of it by the same amount, so none covers another; one that would
 * fall under `FLOOR` leaves out its small change, each caste's ones and
 * then its tens. Its soldiers face `aim.strike`, and its harriers stand
 * across the edge toward `aim.harry`.
 */
export function stack(post: string, c: Readonly<Record<Caste, number>>, low: boolean, aim: Aims = NO_AIMS): Want[] {
  const room = low ? ROOM.low : ROOM.open;
  let best: Laid = { blocks: [], w: 0, h: 0 };
  let k = 1;
  for (const keep of [2, 1, 0]) {
    k = -1;
    for (const perRow of room.rows) {
      const blocks: Block[] = CASTES.filter((caste) => c[caste] > 0).map((caste) => {
        const rows = rowsOf(caste, c[caste], perRow, keep);
        return { caste, rows, w: Math.max(...rows.map((r) => r.n * pitchOf(caste, r.tier))), h: rows.reduce((t, r) => t + pitchOf(caste, r.tier), 0) };
      });
      const ways = low ? [banded(blocks.map((b) => abreast([b])))] : [abreast(blocks), banded([abreast(blocks.filter((b) => FIGHTS.has(b.caste))), abreast(blocks.filter((b) => !FIGHTS.has(b.caste)))])];
      for (const laid of ways) {
        const fits = Math.min(1, room.w / Math.max(laid.w, 0.01), room.h / Math.max(laid.h, 0.01));
        if (fits > k + 1e-9) [best, k] = [laid, fits];
      }
    }
    if (k >= FLOOR) break;
  }
  const turn = degrees(aim.strike.get(post));
  const out: Want[] = c.harrier > 0 ? harrying(post, c.harrier, aim.harry.get(post) ?? { x: 1, y: 0 }) : [];
  for (const b of best.blocks) {
    let y = b.top;
    for (const r of b.rows) {
      const p = pitchOf(b.caste, r.tier);
      for (let i = 0; i < r.n; i++) out.push({ post, caste: b.caste, tier: r.tier, slot: { x: room.x + (b.x + (i - (r.n - 1) / 2) * p) * k, y: room.y + (y + p / 2) * k }, turn: b.caste === 'soldier' ? turn : 0, size: k });
      y += p;
    }
  }
  return out;
}

/** The shortest way from `from` to `to` over held ground, `from` first (ties by the order of `neighbours`), or null. `from` itself may have been lost. */
function way(shell: Shell, cells: Readonly<Record<string, Cell>>, from: string, to: string): string[] | null {
  const back = new Map<string, string | null>([[from, null]]);
  const queue = [from];
  for (let i = 0; i < queue.length; i++) {
    const here = queue[i]!;
    if (here === to) {
      const out: string[] = [];
      for (let k: string | null = here; k !== null; k = back.get(k)!) out.unshift(k);
      return out;
    }
    for (const k of neighbours(shell, here)) {
      if (back.has(k) || cells[k]?.side !== 'hive') continue;
      back.set(k, here);
      queue.push(k);
    }
  }
  return null;
}

/**
 * A mark's way to its post, from where it stands or, mid-crossing, from the
 * cell it is crossing to. A crossing toward ground the shell has taken turns
 * back, from where it stands. With no way over held ground, it waits.
 */
function headFor(m: Mark, shell: Shell, cells: Readonly<Record<string, Cell>>): Mark {
  const going = m.path[0];
  if (going !== undefined && m.path[m.path.length - 1] === m.post && m.path.every((k) => cells[k]?.side === 'hive')) return m;
  if (going === undefined) {
    if (m.cell === m.post) return m;
    const w = way(shell, cells, m.cell, m.post);
    return w ? { ...m, path: w.slice(1), progress: 0 } : m;
  }
  if (cells[going]?.side !== 'hive') {
    const turned = { ...m, cell: going, path: [m.cell], progress: 1 - m.progress };
    const w = way(shell, cells, m.cell, m.post);
    return w ? { ...turned, path: w } : turned;
  }
  return { ...m, path: way(shell, cells, going, m.post) ?? [going] };
}

/** Whether a post's bees stand beside the mark in the middle of its cell: a building's, a site's, the Heart's, her taken heart's sigil, or the rally marker's. */
const beside = (state: GameState, key: string): boolean => key === HEART || key === heartOf(shellOf(state)) || state.buildings[key] !== undefined || state.sites[key] !== undefined || state.orders.rally === key;

/** The signature of a layout: each post's counts, whether it stacks beside a building, and where its darts face. */
const signature = (c: Map<string, Record<Caste, number>>, state: GameState, aim: Aims): string =>
  [...c].map(([k, v]) => `${k}:${[...CASTES, 'harrier' as const].map((caste) => v[caste]).join('/')}${beside(state, k) ? 'b' : ''}@${degrees(aim.strike.get(k))},${degrees(aim.harry.get(k))}`).join(';');

/** The marks `state`'s posts want, handed to `prev`'s marks where they can be, else new ones. */
function relay(prev: readonly Mark[], state: GameState, c: Map<string, Record<Caste, number>>, aim: Aims, next: number): { marks: Mark[]; next: number } {
  const wants: Want[] = [];
  for (const [k, v] of c) wants.push(...stack(k, v, beside(state, k), aim));
  const pool = new Map<string, Mark[]>();
  for (const m of prev) pool.set(`${m.caste}|${m.tier}`, [...(pool.get(`${m.caste}|${m.tier}`) ?? []), m]);
  const kept: Mark[] = [];
  const open: Want[] = [];
  // A mark already at (or bound for) a post that still wants its kind stays with it.
  for (const w of wants) {
    const list = pool.get(`${w.caste}|${w.tier}`) ?? [];
    const i = list.findIndex((m) => m.post === w.post);
    if (i < 0) open.push(w);
    else kept.push({ ...list.splice(i, 1)[0]!, slot: w.slot, turn: w.turn, size: w.size });
  }
  // The rest walk to the nearest post that wants their kind.
  const left: Want[] = [];
  for (const w of open) {
    const list = pool.get(`${w.caste}|${w.tier}`) ?? [];
    let best = -1;
    for (let i = 0; i < list.length; i++) if (best < 0 || distance(list[i]!.cell, w.post) < distance(list[best]!.cell, w.post)) best = i;
    if (best < 0) left.push(w);
    else kept.push({ ...list.splice(best, 1)[0]!, post: w.post, slot: w.slot, turn: w.turn, size: w.size });
  }
  // Coins changed: a new mark takes the place of the nearest removed one of its caste, else appears at the Heart.
  const gone = [...pool.values()].flat();
  for (const w of left) {
    const from = gone.filter((g) => g.caste === w.caste).sort((a, b) => distance(a.cell, w.post) - distance(b.cell, w.post))[0];
    kept.push(
      from
        ? { ...from, id: next++, tier: w.tier, post: w.post, slot: w.slot, turn: w.turn, size: w.size }
        : { id: next++, caste: w.caste, tier: w.tier, post: w.post, cell: HEART, path: [], progress: 0, slot: w.slot, off: { x: 0, y: 0 }, turn: w.turn, size: w.size },
    );
  }
  return { marks: kept, next };
}

/** Cells a second a mark travels. */
const SPEED = 1;
/** The most seconds one frame moves a mark, so a stalled page never makes it jump. */
const MAX_STEP = 0.5;
/** How fast a mark eases into its place in the stack, per second. */
const EASE = 5;

/** The marks for `state` at `now` (seconds), carried on from `prev`, or set in their places when there is none. */
export function settle(prev: Swarm | null, state: GameState, now: number): Swarm {
  const shell = shellOf(state);
  const cells = state.map.cells;
  const c = counts(state);
  const aim = aims(state);
  const sig = signature(c, state, aim);
  if (!prev) {
    const { marks, next } = relay([], state, c, aim, 0);
    return { at: now, next, sig, marks: marks.map((m) => ({ ...m, cell: m.post, off: m.slot })) };
  }
  let { marks, next } = prev;
  if (sig !== prev.sig) ({ marks, next } = relay(prev.marks, state, c, aim, next));
  const dt = Math.max(0, Math.min(MAX_STEP, now - prev.at));
  const ease = Math.min(1, dt * EASE);
  const moved = marks.map((m) => {
    let { cell, progress } = m;
    const path = [...m.path];
    if (path.length > 0) {
      progress += dt * SPEED;
      while (path.length > 0 && progress >= 1) {
        cell = path.shift()!;
        progress -= 1;
      }
      if (path.length === 0) progress = 0;
    }
    const off = { x: m.off.x + (m.slot.x - m.off.x) * ease, y: m.off.y + (m.slot.y - m.off.y) * ease };
    return headFor({ ...m, cell, path, progress, off }, shell, cells);
  });
  return { at: now, next, sig, marks: moved };
}

/** Where a mark is drawn, in map units: part way across to its next cell, at its place. It never moves but to travel or to settle. */
export function markPoint(m: Mark): Point {
  const from = centre(axialOf(m.cell));
  const going = m.path[0];
  const to = going === undefined ? from : centre(axialOf(going));
  return { x: from.x + (to.x - from.x) * m.progress + m.off.x, y: from.y + (to.y - from.y) * m.progress + m.off.y };
}

/** Whether a mark is over the Heart, the one painted cell: standing on it, or on the half of a crossing that lies in it. There it is drawn in honey, since paint on paint is no mark. */
export const overHeart = (m: Mark): boolean => (m.path.length > 0 && m.progress >= 0.5 ? m.path[0] : m.cell) === HEART;
