/**
 * The bees on the map (spec 02, Drawing it, Bees; ADR 0025): each post's
 * bees counted out like change, per caste, a mark each, the largest first. Where they stand in their cell is
 * `stacks.ts`'s: soldiers in a line along each edge they strike across, the
 * rest in the cell's middle.
 * A mark keeps its identity from frame to frame: a
 * post that loses a ten and another that gains one see the same mark travel
 * between them over held ground, at about a cell a second. A new mark appears
 * where coins were changed (a mark of its caste just removed) or at the Heart,
 * never anywhere it couldn't have walked to. At its post a mark stands still
 * but for what its bees do (`work.ts`). Pure: the UI hands in the time.
 */
import { axialOf, hexDistance as distance, HEART, heartOf, neighbours, posts, shellOf, strikePlanOf, workOn, type Cell, type GameState, type Shell } from '../engine/engine';
import { centre } from './geometry';
import { CASTES, NO_BEES, stack, type Aims, type Caste, type Line, type Place, type Point, type Tier, type Want } from './stacks';

export { CASTES, FLOOR, NO_BEES, pitchOf, stack, tierAt, type Aims, type Caste, type Line, type Tier } from './stacks';

/** A place in a cell, from its centre, and the size a mark is drawn at there. */
interface Stand extends Point {
  readonly size: number;
}

/** One mark: its identity, caste and tier, its post, the cell it last stood on, the cells still to cross and how far it is toward the next (0–1), its place in its post's stack, where it stands now from its cell's centre and how large it is drawn there, where it was and how long it has been stepping from there to that place (below 0, the seconds until it sets off), the way a dart faces, in degrees clockwise from east, the size its post's stack is drawn at (1, or less in a crowded cell), and the shell's cell it strikes at from a line (null anywhere else). */
export interface Mark {
  readonly id: number;
  readonly caste: Caste;
  readonly tier: Tier;
  readonly post: string;
  readonly cell: string;
  readonly path: readonly string[];
  readonly progress: number;
  readonly slot: Point;
  readonly off: Stand;
  readonly was: Stand;
  readonly step: number;
  readonly turn: number;
  readonly size: number;
  readonly edge: string | null;
}

/** The marks at time `at` (seconds), the ground they stand on (its map's seed), the next identity to hand out, and the counts they were laid out for. */
export interface Swarm {
  readonly ground: number;
  readonly at: number;
  readonly next: number;
  readonly sig: string;
  readonly marks: readonly Mark[];
}

/** Each post's whole bees per caste. */
export function counts(state: GameState): Map<string, Record<Caste, number>> {
  const out = new Map<string, Record<Caste, number>>();
  const all: Record<string, Partial<Record<Caste, number>>> = {};
  for (const [key, p] of Object.entries(posts(state))) {
    all[key] = { worker: Math.floor(p.workers), builder: Math.floor(p.builders), soldier: Math.floor(p.soldiers), nurse: Math.floor(p.nurses), chandler: Math.floor(p.chandlers), melissa: Math.floor(p.melissae), scout: Math.floor(p.scouts) };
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
 * soldiers strike across, by the strike plan's numbers and in its order.
 */
export function aims(state: GameState): Aims {
  const plan = strikePlanOf(state);
  const shell = shellOf(state);
  const lines = new Map<string, Line[]>();
  const line = (from: string, to: string, soldiers: number) => {
    const at = lines.get(from) ?? [];
    const i = at.findIndex((l) => l.to === to);
    if (i < 0) at.push({ to, dir: toward(from, to), soldiers });
    else at[i] = { ...at[i]!, soldiers: at[i]!.soldiers + soldiers };
    lines.set(from, at);
  };
  // Those throwing past the cells beside theirs stand at the edge nearest where they throw.
  const over = (from: string, to: string): string => {
    const beside = neighbours(shell, from);
    return beside.includes(to) ? to : [...beside].sort((a, b) => distance(a, to) - distance(b, to))[0]!;
  };
  for (const c of [...plan.front, ...plan.deep]) {
    if (c.strike === 0) continue;
    for (const e of c.edges) if (Math.floor(e.soldiers) > 0) line(e.from, over(e.from, c.key), Math.floor(e.soldiers));
  }
  return { lines };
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

/** Whether a post's bees stand beside the mark in the middle of its cell: the shell's taken heart's sigil, or the beeline's pennant. */
const beside = (state: GameState, key: string): boolean => key === heartOf(shellOf(state)) || state.orders.beeline?.cells.at(-1) === key;

/** Where a post's bees stand in its cell: beside the Heart's mark, which keeps to its left, beside one in its middle, under a Work at its head (a Granary is its rim), or in the middle of it. */
const placeIn = (state: GameState, key: string): Place => (key === HEART ? 'heart' : beside(state, key) ? 'low' : (workOn(state, key)?.kind ?? 'granary') === 'granary' ? 'open' : 'under');

/** The signature of a layout: each post's counts, where it stacks, and its lines. */
const signature = (c: Map<string, Record<Caste, number>>, state: GameState, aim: Aims): string =>
  [...c]
    .map(([k, v]) => {
      const lines = (aim.lines.get(k) ?? []).map((l) => `${l.to}=${l.soldiers}`).join(',');
      return `${k}:${CASTES.map((caste) => v[caste]).join('/')}${placeIn(state, k)}@${lines}`;
    })
    .join(';');

/** The seconds a mark takes to step to another place in its stack. */
const STEP = 0.7;
/** The most seconds it waits first. Counts change on the second, so each waits its own part of this, or whole cells would shuffle on the beat. */
const WAIT = 0.5;
/** Standing at `p`, with no step to take. */
const at = (p: Stand): Pick<Mark, 'off' | 'was' | 'step'> => ({ off: p, was: p, step: STEP });

/** A mark given `w`'s place: it steps there from where it stands, slow to start and to stop, at once if it is called to another post. */
function stepping(m: Mark, w: Want): Mark {
  const to = { ...m, post: w.post, slot: w.slot, turn: w.turn, size: w.size, edge: w.edge };
  if (Math.hypot(m.slot.x - w.slot.x, m.slot.y - w.slot.y) < 1e-6 && m.size === w.size) return to;
  const own = ((m.id * 0.618) % 1) * WAIT;
  return { ...to, was: m.off, step: m.post !== w.post || m.path.length > 0 || (m.step > 0 && m.step < STEP) ? 0 : m.step <= 0 ? m.step : -own };
}

/** The marks `state`'s posts want, handed to `prev`'s marks where they can be, else new ones. */
function relay(prev: readonly Mark[], state: GameState, c: Map<string, Record<Caste, number>>, aim: Aims, next: number): { marks: Mark[]; next: number } {
  const wants: Want[] = [];
  for (const [k, v] of c) wants.push(...stack(k, v, placeIn(state, k), aim));
  const pool = new Map<string, Mark[]>();
  for (const m of prev) pool.set(`${m.caste}|${m.tier}`, [...(pool.get(`${m.caste}|${m.tier}`) ?? []), m]);
  const kept: Mark[] = [];
  const open: Want[] = [];
  // A mark already at (or bound for) a post that still wants its kind stays with it.
  for (const w of wants) {
    const list = pool.get(`${w.caste}|${w.tier}`) ?? [];
    const i = list.findIndex((m) => m.post === w.post);
    if (i < 0) open.push(w);
    else kept.push(stepping(list.splice(i, 1)[0]!, w));
  }
  // The rest walk to the nearest post that wants their kind.
  const left: Want[] = [];
  for (const w of open) {
    const list = pool.get(`${w.caste}|${w.tier}`) ?? [];
    let best = -1;
    for (let i = 0; i < list.length; i++) if (best < 0 || distance(list[i]!.cell, w.post) < distance(list[best]!.cell, w.post)) best = i;
    if (best < 0) left.push(w);
    else kept.push(stepping(list.splice(best, 1)[0]!, w));
  }
  // Coins changed: a new mark takes the place of the nearest removed one of its caste, else appears at the Heart.
  const gone = [...pool.values()].flat();
  for (const w of left) {
    const from = gone.filter((g) => g.caste === w.caste).sort((a, b) => distance(a.cell, w.post) - distance(b.cell, w.post))[0];
    kept.push(
      from
        ? stepping({ ...from, id: next++, tier: w.tier }, w)
        : { id: next++, caste: w.caste, tier: w.tier, post: w.post, cell: HEART, path: [], progress: 0, slot: w.slot, ...at({ x: 0, y: 0, size: w.size }), turn: w.turn, size: w.size, edge: w.edge },
    );
  }
  return { marks: kept, next };
}

/** Cells a second a mark travels. */
const SPEED = 1;
/** The most seconds one frame moves a mark, so a stalled page never makes it jump. */
const MAX_STEP = 0.5;

/** A mark `dt` seconds on: along its path, and closer to its place. In one go or in many it comes to the same spot, so the map may move a mark between two drawings of the page to just where the next one puts it (`BeeMarks.tsx`). */
export function onward(m: Mark, dt: number): Mark {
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
  const step = Math.min(STEP, m.step + dt);
  const come = Math.max(0, step / STEP);
  const k = come * come * (3 - 2 * come);
  const part = (a: number, b: number): number => (k === 1 ? b : a + (b - a) * k);
  const off = { x: part(m.was.x, m.slot.x), y: part(m.was.y, m.slot.y), size: part(m.was.size, m.size) };
  return { ...m, cell, path, progress, off, step };
}

/** The seconds to move marks by, from `at` to `now`. */
export const since = (at: number, now: number): number => Math.max(0, Math.min(MAX_STEP, now - at));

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
    return { at: now, ground, next, sig, marks: marks.map((m) => ({ ...m, cell: m.post, ...at({ ...m.slot, size: m.size }) })) };
  }
  let { marks, next } = prev;
  if (sig !== prev.sig) ({ marks, next } = relay(prev.marks, state, c, aim, next));
  const dt = since(prev.at, now);
  const moved = marks.map((m) => headFor(onward(m, dt), shell, cells));
  return { at: now, ground, next, sig, marks: moved };
}

/** Where a mark is drawn, in map units: part way across to its next cell, at its place. It never moves but to travel or to settle. */
export function markPoint(m: Mark): Point {
  const from = centre(axialOf(m.cell));
  const going = m.path[0];
  const to = going === undefined ? from : centre(axialOf(going));
  return { x: from.x + (to.x - from.x) * m.progress + m.off.x, y: from.y + (to.y - from.y) * m.progress + m.off.y };
}
