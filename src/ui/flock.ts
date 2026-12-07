/**
 * The bees on the map (spec 02, Drawing it, Bees): each dot is a bee, up to
 * 160, or past that ⌈bees ÷ 160⌉ bees. Every dot has a post from `posts`,
 * keeps its identity from frame to frame, and when its post changes travels
 * there over held ground at a cell a second. Pure: the UI hands in the time.
 */
import { axialOf, bees, distance, HEART, neighbours, posts, shellOf, type Cell, type GameState, type Shell } from '../engine/engine';
import { rolls } from '../engine/rng';
import { centre, R } from './geometry';

/** The most dots drawn. */
export const MAX_DOTS = 160;

/** How many bees each dot stands for: 1 up to 160 bees, else ⌈bees ÷ 160⌉. */
export const beesPerDot = (total: number): number => Math.max(1, Math.ceil(total / MAX_DOTS));

/** One dot: its identity, its post, the cell it last stood on, the cells still to cross, and how far it is toward the next (0–1). */
export interface Dot {
  readonly id: number;
  readonly post: string;
  readonly cell: string;
  readonly path: readonly string[];
  readonly progress: number;
}

/** The dots at time `at` (seconds), with the next identity to hand out and the bees each dot stands for. */
export interface Flock {
  readonly at: number;
  readonly next: number;
  readonly perDot: number;
  readonly dots: readonly Dot[];
}

/**
 * Each post's dots: the bees posted on each cell divided among `count` dots
 * by share, largest remainder first (ties by key), so they sum to `count`.
 */
function slots(state: GameState, count: number, perDot: number): Map<string, number> {
  const entries = Object.entries(posts(state))
    .map(([key, p]) => ({ key, exact: (p.workers + p.soldiers + p.waiting + p.nurses) / perDot }))
    .sort((a, b) => (a.key < b.key ? -1 : 1));
  const out = new Map(entries.map((e) => [e.key, Math.floor(e.exact)]));
  let left = count - [...out.values()].reduce((n, c) => n + c, 0);
  for (const e of [...entries].sort((a, b) => b.exact - Math.floor(b.exact) - (a.exact - Math.floor(a.exact)))) {
    if (left <= 0) break;
    out.set(e.key, out.get(e.key)! + 1);
    left--;
  }
  return out;
}

/** The dots for `state` at `now` (seconds), carried on from `prev`, or set at their posts when there is none. */
export function settle(prev: Flock | null, state: GameState, now: number): Flock {
  const total = bees(state).total;
  const perDot = beesPerDot(total);
  const count = Math.ceil(total / perDot);
  const room = slots(state, count, perDot);
  if (!prev) {
    const dots: Dot[] = [];
    let next = 0;
    for (const [key, n] of room) for (let i = 0; i < n; i++) dots.push({ id: next++, post: key, cell: key, path: [], progress: 0 });
    return { at: now, next, perDot, dots };
  }
  // The newest dots go first when there are fewer bees to a dot; the rest keep a post that still has room.
  const kept = prev.dots.slice(0, count);
  const posted: (string | null)[] = kept.map((d) => {
    const n = room.get(d.post) ?? 0;
    if (n <= 0) return null;
    room.set(d.post, n - 1);
    return d.post;
  });
  let next = prev.next;
  while (kept.length < count) {
    kept.push({ id: next++, post: HEART, cell: HEART, path: [], progress: 0 });
    posted.push(null);
  }
  const dots = kept.map((d, i) => {
    const post = posted[i] ?? nearest(room, d.path[0] ?? d.cell);
    return headFor({ ...d, post }, shellOf(state), state.map.cells);
  });
  return { at: now, next, perDot, dots: step(dots, now - prev.at, shellOf(state), state.map.cells) };
}

/** Takes the post with room nearest `from` (ties by key) out of `room`. */
function nearest(room: Map<string, number>, from: string): string {
  let best: string | null = null;
  for (const [key, n] of room) {
    if (n <= 0) continue;
    if (best === null || distance(from, key) < distance(from, best) || (distance(from, key) === distance(from, best) && key < best)) best = key;
  }
  if (best === null) return from;
  room.set(best, room.get(best)! - 1);
  return best;
}

/** Cells a second a dot travels. */
const SPEED = 1;
/** The most seconds one frame moves a dot, so a stalled page never makes it jump. */
const MAX_STEP = 0.5;

/**
 * The shortest way from `from` to `to` over held ground, `from` first and `to`
 * last (ties by the order of `neighbours`), or null when held ground doesn't
 * join them. `from` itself may have been lost to the shell.
 */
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
 * A dot's way to its post, from where it stands or, mid-crossing, from the
 * cell it is crossing to. A crossing toward ground the shell has taken turns
 * back. With no way over held ground, the dot waits where it is.
 */
function headFor(dot: Dot, shell: Shell, cells: Readonly<Record<string, Cell>>): Dot {
  const going = dot.path[0];
  if (going !== undefined && dot.path[dot.path.length - 1] === dot.post && dot.path.every((k) => cells[k]?.side === 'hive')) return dot;
  if (going === undefined) {
    if (dot.cell === dot.post) return dot;
    const w = way(shell, cells, dot.cell, dot.post);
    return w ? { ...dot, path: w.slice(1), progress: 0 } : dot;
  }
  if (cells[going]?.side !== 'hive') {
    const turned = { ...dot, cell: going, path: [dot.cell], progress: 1 - dot.progress };
    const w = way(shell, cells, dot.cell, dot.post);
    return w ? { ...turned, path: w } : turned;
  }
  return { ...dot, path: way(shell, cells, going, dot.post) ?? [going] };
}

/** Moves each dot `seconds` along its way, a cell a second. */
function step(dots: readonly Dot[], seconds: number, shell: Shell, cells: Readonly<Record<string, Cell>>): Dot[] {
  const by = Math.max(0, Math.min(MAX_STEP, seconds)) * SPEED;
  return dots.map((d) => {
    if (d.path.length === 0) return d;
    let { cell, progress } = d;
    const path = [...d.path];
    progress += by;
    while (path.length > 0 && progress >= 1) {
      cell = path.shift()!;
      progress -= 1;
    }
    if (path.length === 0) progress = 0;
    return headFor({ ...d, cell, path, progress }, shell, cells);
  });
}

/** How far a dot drifts from its cell's centre, and its slowest and fastest sway in radians a second. */
const DRIFT = R * 0.35;
const SWAY = [0.15, 0.35] as const;

/** A dot's drift at `t` seconds: a slow sway seeded by its identity alone, decoration only. */
function drift(id: number, t: number): { x: number; y: number } {
  const roll = rolls(Math.imul(id + 1, 0x9e3779b1));
  const [fx, fy, px, py] = [roll(), roll(), roll(), roll()];
  const sway = (f: number) => SWAY[0] + f * (SWAY[1] - SWAY[0]);
  return { x: DRIFT * Math.sin(sway(fx) * t + px * 2 * Math.PI), y: DRIFT * Math.sin(sway(fy) * t + py * 2 * Math.PI) };
}

/** Where a dot is drawn at `t` seconds, in map units: part way across to its next cell, plus its drift. */
export function dotPoint(dot: Dot, t: number): { x: number; y: number } {
  const from = centre(axialOf(dot.cell));
  const going = dot.path[0];
  const to = going === undefined ? from : centre(axialOf(going));
  const d = drift(dot.id, t);
  return { x: from.x + (to.x - from.x) * dot.progress + d.x, y: from.y + (to.y - from.y) * dot.progress + d.y };
}
