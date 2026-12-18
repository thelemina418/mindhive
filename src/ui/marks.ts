/**
 * The bees on the map (spec 02, Drawing it, Bees): each post's bees counted
 * out like change, per caste, in hundreds, tens and ones, a mark each, three
 * to a row like dice pips. A mark keeps its identity from frame to frame: a
 * post that loses a ten and another that gains one see the same mark travel
 * between them over held ground, at about a cell a second. A new mark appears
 * where coins were changed (a mark of its caste just removed) or at the Heart,
 * never anywhere it couldn't have walked to. Pure: the UI hands in the time.
 */
import { axialOf, hexDistance as distance, HEART, neighbours, posts, shellOf, type Cell, type GameState, type Shell } from '../engine/engine';
import { rolls } from '../engine/rng';
import { centre, R } from './geometry';

export type Caste = 'worker' | 'soldier' | 'nurse';
export type Tier = 1 | 10 | 100;

export const CASTES: readonly Caste[] = ['soldier', 'worker', 'nurse'];
export const TIERS: readonly Tier[] = [100, 10, 1];

interface Point {
  readonly x: number;
  readonly y: number;
}

/** One mark: its identity, caste and tier, its post, the cell it last stood on, the cells still to cross and how far it is toward the next (0–1), its place in its post's stack, and where it stands now from its cell's centre, easing toward that place. */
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
}

/** The marks at time `at` (seconds), the next identity to hand out, and the counts they were laid out for. */
export interface Swarm {
  readonly at: number;
  readonly next: number;
  readonly sig: string;
  readonly marks: readonly Mark[];
}

/** How far apart a tier's marks stand. */
export const PITCH: Readonly<Record<Tier, number>> = { 1: 1.6, 10: 2.7, 100: 3.9 };
/** Marks to a row, as dice pips. */
const PER_ROW = 3;
/** The room a stack may take: in the middle of a cell, or low under a building. */
const ROOM = { open: { w: 13.5, h: 12, y: 0.4 }, low: { w: 12, h: 4.6, y: 5 } } as const;
/** The gap between castes' blocks. */
const GAP = 1.2;

/** Each post's whole bees per caste; the workers waiting at the Heart and those laying wax count as its workers. */
export function counts(state: GameState): Map<string, Record<Caste, number>> {
  const out = new Map<string, Record<Caste, number>>();
  for (const [key, p] of Object.entries(posts(state)).sort(([a], [b]) => (a < b ? -1 : 1))) {
    out.set(key, { worker: Math.floor(p.workers + p.layers + p.waiting), soldier: Math.floor(p.soldiers + p.harriers), nurse: Math.floor(p.nurses) });
  }
  return out;
}

interface Want {
  readonly post: string;
  readonly caste: Caste;
  readonly tier: Tier;
  readonly slot: Point;
}

/**
 * A post's stack: a block per caste side by side, each its hundreds, then its
 * tens, then its ones, three to a row; centred, or low in the cell under a
 * building; squeezed to fit.
 */
export function stack(post: string, c: Readonly<Record<Caste, number>>, low: boolean): Want[] {
  const blocks: { caste: Caste; rows: { tier: Tier; n: number }[]; w: number; h: number }[] = [];
  for (const caste of CASTES) {
    let n = c[caste];
    if (n <= 0) continue;
    const rows: { tier: Tier; n: number }[] = [];
    for (const tier of TIERS) {
      const k = Math.floor(n / tier);
      n -= k * tier;
      for (let i = 0; i < k; i += PER_ROW) rows.push({ tier, n: Math.min(PER_ROW, k - i) });
    }
    blocks.push({ caste, rows, w: Math.max(...rows.map((r) => r.n * PITCH[r.tier])), h: rows.reduce((t, r) => t + PITCH[r.tier], 0) });
  }
  const width = blocks.reduce((t, b) => t + b.w, 0) + GAP * Math.max(0, blocks.length - 1);
  const height = Math.max(0, ...blocks.map((b) => b.h));
  const room = low ? ROOM.low : ROOM.open;
  const k = Math.min(1, room.w / Math.max(width, 0.01), room.h / Math.max(height, 0.01));
  let x = (-width * k) / 2;
  const out: Want[] = [];
  for (const b of blocks) {
    let y = room.y - (b.h * k) / 2;
    for (const r of b.rows) {
      const p = PITCH[r.tier] * k;
      for (let i = 0; i < r.n; i++) out.push({ post, caste: b.caste, tier: r.tier, slot: { x: x + (b.w * k) / 2 + (i - (r.n - 1) / 2) * p, y: y + p / 2 } });
      y += p;
    }
    x += (b.w + GAP) * k;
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

/** The signature of a layout: each post's counts, and whether it stacks low. */
const signature = (c: Map<string, Record<Caste, number>>, state: GameState): string =>
  [...c].map(([k, v]) => `${k}:${v.worker}/${v.soldier}/${v.nurse}${state.buildings[k] ? 'b' : ''}`).join(';');

/** The marks `state`'s posts want, handed to `prev`'s marks where they can be, else new ones. */
function relay(prev: readonly Mark[], state: GameState, c: Map<string, Record<Caste, number>>, next: number): { marks: Mark[]; next: number } {
  const wants: Want[] = [];
  for (const [k, v] of c) wants.push(...stack(k, v, state.buildings[k] !== undefined));
  const pool = new Map<string, Mark[]>();
  for (const m of prev) pool.set(`${m.caste}|${m.tier}`, [...(pool.get(`${m.caste}|${m.tier}`) ?? []), m]);
  const kept: Mark[] = [];
  const open: Want[] = [];
  // A mark already at (or bound for) a post that still wants its kind stays with it.
  for (const w of wants) {
    const list = pool.get(`${w.caste}|${w.tier}`) ?? [];
    const i = list.findIndex((m) => m.post === w.post);
    if (i < 0) open.push(w);
    else kept.push({ ...list.splice(i, 1)[0]!, slot: w.slot });
  }
  // The rest walk to the nearest post that wants their kind.
  const left: Want[] = [];
  for (const w of open) {
    const list = pool.get(`${w.caste}|${w.tier}`) ?? [];
    let best = -1;
    for (let i = 0; i < list.length; i++) if (best < 0 || distance(list[i]!.cell, w.post) < distance(list[best]!.cell, w.post)) best = i;
    if (best < 0) left.push(w);
    else kept.push({ ...list.splice(best, 1)[0]!, post: w.post, slot: w.slot });
  }
  // Coins changed: a new mark takes the place of the nearest removed one of its caste, else appears at the Heart.
  const gone = [...pool.values()].flat();
  for (const w of left) {
    const from = gone.filter((g) => g.caste === w.caste).sort((a, b) => distance(a.cell, w.post) - distance(b.cell, w.post))[0];
    kept.push(
      from
        ? { ...from, id: next++, tier: w.tier, post: w.post, slot: w.slot }
        : { id: next++, caste: w.caste, tier: w.tier, post: w.post, cell: HEART, path: [], progress: 0, slot: w.slot, off: { x: 0, y: 0 } },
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
  const sig = signature(c, state);
  if (!prev) {
    const { marks, next } = relay([], state, c, 0);
    return { at: now, next, sig, marks: marks.map((m) => ({ ...m, cell: m.post, off: m.slot })) };
  }
  let { marks, next } = prev;
  if (sig !== prev.sig) ({ marks, next } = relay(prev.marks, state, c, next));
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

/** How far a mark drifts from its place, and its slowest and fastest sway in radians a second. */
const DRIFT = R * 0.035;
const SWAY = [0.25, 0.45] as const;

/** A mark's drift at `t` seconds: a slow sway seeded by its identity alone, decoration only. */
function drift(id: number, t: number): Point {
  const roll = rolls(Math.imul(id + 1, 0x9e3779b1));
  const [fx, fy, px, py] = [roll(), roll(), roll(), roll()];
  const sway = (f: number) => SWAY[0] + f * (SWAY[1] - SWAY[0]);
  return { x: DRIFT * Math.sin(sway(fx) * t + px * 2 * Math.PI), y: DRIFT * Math.sin(sway(fy) * t + py * 2 * Math.PI) };
}

/** Where a mark is drawn at `t` seconds, in map units: part way across to its next cell, at its place, plus its drift (none when `still`). */
export function markPoint(m: Mark, t: number, still = false): Point {
  const from = centre(axialOf(m.cell));
  const going = m.path[0];
  const to = going === undefined ? from : centre(axialOf(going));
  const d = still ? { x: 0, y: 0 } : drift(m.id, t);
  return { x: from.x + (to.x - from.x) * m.progress + m.off.x + d.x, y: from.y + (to.y - from.y) * m.progress + m.off.y + d.y };
}
