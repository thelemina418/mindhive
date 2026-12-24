/**
 * The bees on the map (spec 02, Drawing it, Bees; ADR 0025): each post's
 * bees counted out like change, per caste, in hundreds, tens and ones, a
 * mark each; a champion each drawn singly. Where they stand in their cell is
 * `stacks.ts`'s: soldiers in a line along each edge they strike across,
 * those that harry across the edge, the rest in the cell's middle.
 * A mark keeps its identity from frame to frame: a
 * post that loses a ten and another that gains one see the same mark travel
 * between them over held ground, at about a cell a second. A new mark appears
 * where coins were changed (a mark of its caste just removed) or at the Heart,
 * never anywhere it couldn't have walked to. At its post a mark stands still
 * but for what its bees do (`work.ts`). Pure: the UI hands in the time.
 */
import { axialOf, bees, championPostNow, hexDistance as distance, HEART, heartOf, neighbours, posts, shellOf, strikePlanOf, type Cell, type GameState, type Shell } from '../engine/engine';
import { centre } from './geometry';
import { CASTES, NO_BEES, stack, type Aims, type Caste, type Line, type Point, type Tier, type Want } from './stacks';

export { CASTES, FLOOR, NO_BEES, PITCH, stack, TIERS, type Aims, type Caste, type Line, type Tier } from './stacks';

/** One mark: its identity, caste and tier, its post, the cell it last stood on, the cells still to cross and how far it is toward the next (0–1), its place in its post's stack, where it stands now from its cell's centre, easing toward that place, the way a dart faces, in degrees clockwise from east, the size its post's stack is drawn at (1, or less in a crowded cell), her cell it strikes at from a line (null anywhere else), and the number written beside it (the champions' star, #418). */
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
  readonly edge: string | null;
  readonly count: number;
}

/** The marks at time `at` (seconds), the ground they stand on (its map's seed), the next identity to hand out, and the counts they were laid out for. */
export interface Swarm {
  readonly ground: number;
  readonly at: number;
  readonly next: number;
  readonly sig: string;
  readonly marks: readonly Mark[];
}

/** Each post's whole bees per caste; the workers waiting at the Heart and those laying wax count as its workers, and the champions stand where the aim points (at the Heart with no front). */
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

const unit = (p: Point): Point => {
  const d = Math.hypot(p.x, p.y);
  return d < 1e-9 ? { x: 1, y: 0 } : { x: p.x / d, y: p.y / d };
};

const toward = (from: string, to: string): Point => {
  const [a, b] = [centre(axialOf(from)), centre(axialOf(to))];
  return unit({ x: b.x - a.x, y: b.y - a.y });
};

/**
 * Where `state`'s fighters stand now: each post's lines, one an edge its
 * soldiers strike across, by the strike plan's numbers and in its order; the
 * champions in the line of the edge from their post into the cell the aim
 * points at, which they add to; and the harriers behind the lead.
 */
export function aims(state: GameState): Aims {
  const plan = strikePlanOf(state);
  const lines = new Map<string, Line[]>();
  const line = (from: string, to: string, soldiers: number, champions: number) => {
    const at = lines.get(from) ?? [];
    const i = at.findIndex((l) => l.to === to);
    if (i < 0) at.push({ to, dir: toward(from, to), soldiers, champions });
    else at[i] = { ...at[i]!, soldiers: at[i]!.soldiers + soldiers, champions: at[i]!.champions + champions };
    lines.set(from, at);
  };
  for (const c of plan.front) {
    if (c.strike === 0) continue;
    for (const e of c.edges) if (Math.floor(e.soldiers) > 0) line(e.from, c.key, Math.floor(e.soldiers), 0);
  }
  const champions = bees(state).champions;
  const post = champions > 0 ? championPostNow(state) : null;
  if (post !== null && plan.lead !== null) line(post, plan.lead, 0, champions);
  const behind = plan.front.find((c) => c.key === plan.lead)?.edges[0]?.from;
  return { lines, harry: new Map(plan.lead !== null && behind !== undefined && plan.harriers > 0 ? [[behind, toward(behind, plan.lead)]] : []) };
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

/** Whether a post's bees stand beside the mark in the middle of its cell: a building's, a site's, the Heart's, her taken heart's sigil, or the beeline's pennant. */
const beside = (state: GameState, key: string): boolean => key === HEART || key === heartOf(shellOf(state)) || state.buildings[key] !== undefined || state.sites[key] !== undefined || state.orders.beeline?.cells.at(-1) === key;

/** The signature of a layout: each post's counts, whether it stacks beside a building, its lines and where its harriers face. */
const signature = (c: Map<string, Record<Caste, number>>, state: GameState, aim: Aims): string =>
  [...c]
    .map(([k, v]) => {
      const lines = (aim.lines.get(k) ?? []).map((l) => `${l.to}=${l.soldiers}+${l.champions}`).join(',');
      const harry = aim.harry.get(k);
      return `${k}:${[...CASTES, 'harrier' as const].map((caste) => v[caste]).join('/')}${beside(state, k) ? 'b' : ''}@${lines}>${harry ? `${harry.x.toFixed(2)},${harry.y.toFixed(2)}` : ''}`;
    })
    .join(';');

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
    else kept.push({ ...list.splice(i, 1)[0]!, slot: w.slot, turn: w.turn, size: w.size, edge: w.edge, count: w.count });
  }
  // The rest walk to the nearest post that wants their kind.
  const left: Want[] = [];
  for (const w of open) {
    const list = pool.get(`${w.caste}|${w.tier}`) ?? [];
    let best = -1;
    for (let i = 0; i < list.length; i++) if (best < 0 || distance(list[i]!.cell, w.post) < distance(list[best]!.cell, w.post)) best = i;
    if (best < 0) left.push(w);
    else kept.push({ ...list.splice(best, 1)[0]!, post: w.post, slot: w.slot, turn: w.turn, size: w.size, edge: w.edge, count: w.count });
  }
  // Coins changed: a new mark takes the place of the nearest removed one of its caste, else appears at the Heart.
  const gone = [...pool.values()].flat();
  for (const w of left) {
    const from = gone.filter((g) => g.caste === w.caste).sort((a, b) => distance(a.cell, w.post) - distance(b.cell, w.post))[0];
    kept.push(
      from
        ? { ...from, id: next++, tier: w.tier, post: w.post, slot: w.slot, turn: w.turn, size: w.size, edge: w.edge, count: w.count }
        : { id: next++, caste: w.caste, tier: w.tier, post: w.post, cell: HEART, path: [], progress: 0, slot: w.slot, off: { x: 0, y: 0 }, turn: w.turn, size: w.size, edge: w.edge, count: w.count },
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

/** The marks for `state` at `now` (seconds), carried on from `prev`, or set in their places when there is none, or when it stood on other ground: a swarm lays out a new map, and a mark of the old one could find no way over it (#471). */
export function settle(prev: Swarm | null, state: GameState, now: number): Swarm {
  const shell = shellOf(state);
  const cells = state.map.cells;
  const c = counts(state);
  const aim = aims(state);
  const sig = signature(c, state, aim);
  const ground = state.map.seed;
  if (!prev || prev.ground !== ground) {
    const { marks, next } = relay([], state, c, aim, prev?.next ?? 0);
    return { at: now, ground, next, sig, marks: marks.map((m) => ({ ...m, cell: m.post, off: m.slot })) };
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
  return { at: now, ground, next, sig, marks: moved };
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
