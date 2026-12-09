/**
 * Tiered bee marks: each post's bees counted out like change, per caste, in
 * hundreds, tens and ones, each a mark. Marks keep their identity: a post
 * that loses a ten and another that gains one see the same mark travel
 * between them over held ground. A new mark appears where coins were
 * changed (a mark of its caste just removed) or at the Heart, never
 * somewhere it couldn't have walked to.
 */
import { axialOf, distance, HEART, neighbours, posts, shellOf, type Cell, type GameState, type Shell } from '../../src/engine/engine';
import { centre } from '../../src/ui/geometry';

export type Caste = 'worker' | 'soldier' | 'nurse';
export type Tier = 1 | 10 | 100;

export interface Mark {
  readonly id: number;
  readonly caste: Caste;
  readonly tier: Tier;
  post: string;
  cell: string;
  path: string[];
  progress: number;
  /** Where in its post's stack it stands, from the cell's centre. */
  slot: { x: number; y: number };
  /** Where it is drawn from its cell's centre now, easing toward `slot`. */
  off: { x: number; y: number };
}

export interface Swarm {
  marks: Mark[];
  next: number;
  sig: string;
}

export const emptySwarm = (): Swarm => ({ marks: [], next: 0, sig: '' });

const CASTES: readonly Caste[] = ['soldier', 'worker', 'nurse'];
const TIERS: readonly Tier[] = [100, 10, 1];

/** How far apart marks of a tier stand, and how many to a row: counted like dice pips, three across. */
export const PITCH: Readonly<Record<Tier, number>> = { 1: 1.6, 10: 2.7, 100: 3.9 };
const PER_ROW = 3;

/** Each post's count per caste. */
function counts(state: GameState): Map<string, Record<Caste, number>> {
  const out = new Map<string, Record<Caste, number>>();
  for (const [key, p] of Object.entries(posts(state))) out.set(key, { worker: p.workers + p.waiting, soldier: p.soldiers, nurse: p.nurses });
  return out;
}

interface Want {
  post: string;
  caste: Caste;
  tier: Tier;
  slot: { x: number; y: number };
}

/**
 * A post's stack: a block per caste side by side, each its hundreds, then its
 * tens, then its ones, three to a row like dice pips; centred, or low in the
 * cell under a building; squeezed to fit the cell.
 */
function stack(post: string, c: Record<Caste, number>, low: boolean): Want[] {
  const blocks: { caste: Caste; rows: { tier: Tier; n: number }[]; w: number; h: number }[] = [];
  for (const caste of CASTES) {
    let n = Math.floor(c[caste]);
    if (n <= 0) continue;
    const rows: { tier: Tier; n: number }[] = [];
    for (const tier of TIERS) {
      const k = Math.floor(n / tier);
      n -= k * tier;
      for (let i = 0; i < k; i += PER_ROW) rows.push({ tier, n: Math.min(PER_ROW, k - i) });
    }
    const w = Math.max(...rows.map((r) => r.n * PITCH[r.tier]));
    const h = rows.reduce((t, r) => t + PITCH[r.tier], 0);
    blocks.push({ caste, rows, w, h });
  }
  const gap = 1.2;
  const width = blocks.reduce((t, b) => t + b.w, 0) + gap * Math.max(0, blocks.length - 1);
  const height = Math.max(0, ...blocks.map((b) => b.h));
  const [roomW, roomH] = low ? [12, 4.6] : [13.5, 12];
  const k = Math.min(1, roomW / Math.max(width, 0.01), roomH / Math.max(height, 0.01));
  const cy = low ? 5.0 : 0.4;
  let x = (-width * k) / 2;
  const out: Want[] = [];
  for (const b of blocks) {
    let y = cy - (b.h * k) / 2;
    for (const r of b.rows) {
      const p = PITCH[r.tier] * k;
      for (let i = 0; i < r.n; i++) out.push({ post, caste: b.caste, tier: r.tier, slot: { x: x + (b.w * k) / 2 + (i - (r.n - 1) / 2) * p, y: y + p / 2 } });
      y += p;
    }
    x += (b.w + gap) * k;
  }
  return out;
}

/** The shortest way over held ground from `from` to `to`, `from` first, or null. */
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

/** Points a mark at its post: a fresh way from where it stands, turning back off ground just lost. */
function head(m: Mark, shell: Shell, cells: Readonly<Record<string, Cell>>): void {
  const going = m.path[0];
  if (going !== undefined && cells[going]?.side !== 'hive') {
    // Turn back the way it came, from where it stands: no jump.
    const back = m.cell;
    m.cell = going;
    m.path = [back];
    m.progress = 1 - m.progress;
  }
  if (m.path.length > 0 && m.path[m.path.length - 1] === m.post) return;
  const from = m.path[0] ?? m.cell;
  const w = way(shell, cells, from, m.post);
  if (m.path[0] !== undefined) m.path = w ? w : [m.path[0]];
  else m.path = w ? w.slice(1) : [];
}

/** Brings the swarm to `state`, then moves it `dt` real seconds on. */
export function settleMarks(sw: Swarm, state: GameState, buildings: ReadonlySet<string>, dt: number, still: boolean): Swarm {
  const shell = shellOf(state);
  const cells = state.map.cells;
  const c = counts(state);
  const sig = [...c.entries()].map(([k, v]) => `${k}:${Math.floor(v.worker)}/${Math.floor(v.soldier)}/${Math.floor(v.nurse)}${buildings.has(k) ? 'b' : ''}`).join(';');
  if (sig !== sw.sig) {
    const wants: Want[] = [];
    for (const [k, v] of c) wants.push(...stack(k, v, buildings.has(k)));
    const pool = new Map<string, Mark[]>();
    for (const m of sw.marks) {
      const id = `${m.caste}|${m.tier}`;
      pool.set(id, [...(pool.get(id) ?? []), m]);
    }
    const kept: Mark[] = [];
    const open: Want[] = [];
    // Marks already at (or bound for) a post stay with it.
    for (const w of wants) {
      const list = pool.get(`${w.caste}|${w.tier}`) ?? [];
      const i = list.findIndex((m) => m.post === w.post);
      if (i < 0) {
        open.push(w);
        continue;
      }
      const [m] = list.splice(i, 1);
      m!.slot = w.slot;
      kept.push(m!);
    }
    // The rest walk to the nearest post that wants their kind.
    const left: Want[] = [];
    for (const w of open) {
      const list = pool.get(`${w.caste}|${w.tier}`) ?? [];
      let best = -1;
      for (let i = 0; i < list.length; i++) if (best < 0 || distance(list[i]!.cell, w.post) < distance(list[best]!.cell, w.post)) best = i;
      if (best < 0) {
        left.push(w);
        continue;
      }
      const [m] = list.splice(best, 1);
      m!.post = w.post;
      m!.slot = w.slot;
      kept.push(m!);
    }
    // Coins changed: a new mark takes the place of a removed one of its caste, else hatches at the Heart.
    const gone = [...pool.values()].flat();
    let next = sw.next;
    for (const w of left) {
      const from = gone.filter((g) => g.caste === w.caste).sort((a, b) => distance(a.cell, w.post) - distance(b.cell, w.post))[0];
      const m: Mark = from
        ? { id: next++, caste: w.caste, tier: w.tier, post: w.post, cell: from.cell, path: [...from.path], progress: from.progress, slot: w.slot, off: { ...from.off } }
        : { id: next++, caste: w.caste, tier: w.tier, post: w.post, cell: HEART, path: [], progress: 0, slot: w.slot, off: { x: 0, y: 0 } };
      kept.push(m);
    }
    for (const m of kept) head(m, shell, cells);
    sw = { marks: kept, next, sig };
  }
  // Travel: a cell and a half a second, along the way; the stack eases into place.
  const by = Math.min(0.25, Math.max(0, dt)) * 1.5;
  const ease = still ? 1 : Math.min(1, dt * 5);
  for (const m of sw.marks) {
    if (m.path.length > 0) {
      m.progress += by;
      while (m.path.length > 0 && m.progress >= 1) {
        m.cell = m.path.shift()!;
        m.progress -= 1;
      }
      if (m.path.length === 0) m.progress = 0;
      if (m.path[0] !== undefined && cells[m.path[0]]?.side !== 'hive') head(m, shell, cells);
    }
    m.off = { x: m.off.x + (m.slot.x - m.off.x) * ease, y: m.off.y + (m.slot.y - m.off.y) * ease };
  }
  return sw;
}

/** A mark's slight drift at its post (simulation, decoration only): none under reduced motion. */
function drift(id: number, t: number): { x: number; y: number } {
  const a = (id * 2.399963) % (2 * Math.PI);
  return { x: 0.35 * Math.sin(0.4 * t + a), y: 0.35 * Math.sin(0.31 * t + a * 1.7) };
}

/** Where a mark is drawn at wall seconds `t`. */
export function markPoint(m: Mark, t: number, still: boolean): { x: number; y: number } {
  const from = centre(axialOf(m.cell));
  const g = m.path[0];
  const to = g === undefined ? from : centre(axialOf(g));
  const d = still ? { x: 0, y: 0 } : drift(m.id, t);
  return { x: from.x + (to.x - from.x) * m.progress + m.off.x + d.x, y: from.y + (to.y - from.y) * m.progress + m.off.y + d.y };
}
