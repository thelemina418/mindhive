/**
 * The prototype's world: the real engine (`play`) on Lilith, with a few
 * buildings standing and a few sites mocked in so every channel shows, and
 * the flourishes each change on the map earns. Sites are not in the engine
 * yet (ADR 0018): here a site is raised once its cell has been held a while.
 */
import { depthOf, front, HEART, heartOf, hiveFront, initialState, mapCells, neighbours, shellOf, type BuildingKind, type GameState } from '../../src/engine/engine';
import { play } from '../../src/engine/play';

export type FlourishKind = 'taken' | 'retaken' | 'raised' | 'lost' | 'heart';

export interface Flourish {
  readonly id: number;
  readonly key: string;
  readonly kind: FlourishKind;
  /** Wall ms it began. */
  readonly at: number;
  /** The edge (0–5, E SE SW W NW NE) the change came from, for a sweep. */
  readonly edge: number;
  readonly building?: BuildingKind;
}

export interface World {
  state: GameState;
  sites: Record<string, BuildingKind>;
  /** Game seconds each site's cell has been held since. */
  heldSince: Record<string, number>;
  /** Game seconds a site waits once held before it is raised (its honey, mocked). */
  wait: Record<string, number>;
  heartFallen: boolean;
  flourishes: Flourish[];
  nextId: number;
  played: number;
}

/** The six neighbour offsets, edge by edge: E, SE, SW, W, NW, NE. */
export const DIRS: readonly (readonly [number, number])[] = [
  [1, 0],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [0, -1],
  [1, -1],
];

const axial = (key: string) => key.split(',').map(Number) as [number, number];

/** The edge index of `to` seen from `from`, or -1 when they are not neighbours. */
export function edgeTo(from: string, to: string): number {
  const [q0, r0] = axial(from);
  const [q1, r1] = axial(to);
  return DIRS.findIndex(([dq, dr]) => q0 + dq === q1 && r0 + dr === r1);
}

/** Flourishes last this long (ms): every one under 600. */
export const FLOURISH_MS = 560;

const pick = <T>(xs: readonly T[], score: (x: T) => number): T | undefined => [...xs].sort((a, b) => score(a) - score(b))[0];

/** A fresh world: a seeded Lilith played twenty minutes in, then the mocks laid on. */
export function begin(seed: number): World {
  let s: GameState = initialState(seed, 'lilith');
  s = {
    ...s,
    planetTime: { ...s.planetTime, Mars: 1800, Venus: 5400, Jupiter: 3 * 3600 },
    orders: { ...s.orders, soldiers: 40, nurses: 12 },
    buildPlan: { kinds: [], next: 0 },
  };
  s = play(s, 20 * 60);
  const shell = shellOf(s);
  const cells = s.map.cells;
  const taken = new Set<string>([HEART, heartOf(shell)]);
  const held = Object.keys(cells).filter((k) => cells[k]!.side === 'hive' && !taken.has(k));
  const hf = hiveFront(s).filter((k) => !taken.has(k));
  const buildings: Record<string, BuildingKind> = {};
  const place = (kind: BuildingKind, key: string | undefined) => {
    if (key === undefined) return;
    buildings[key] = kind;
    taken.add(key);
  };
  const r = (k: string) => Math.abs(axial(k)[1]);
  place('fort', pick(hf, (k) => r(k) * 10 - depthOf(k)));
  place('spur', pick(hf.filter((k) => !taken.has(k) && !neighbours(shell, k).some((n) => taken.has(n))), (k) => -depthOf(k) + r(k)));
  place('comb', pick(held.filter((k) => !taken.has(k) && !hf.includes(k)), (k) => -cells[k]!.yield * 10 + depthOf(k)));
  place(
    'nectary',
    pick(held.filter((k) => !taken.has(k) && cells[k]!.yield === 1), (k) => -neighbours(shell, k).filter((n) => cells[n]!.yield > 1).length * 10 + depthOf(k)),
  );
  // Sites: one on held ground it can't pay for yet, the rest on her ground ahead of the front.
  const sites: Record<string, BuildingKind> = {};
  const wait: Record<string, number> = {};
  const site = (kind: BuildingKind, key: string | undefined, w: number) => {
    if (key === undefined) return;
    sites[key] = kind;
    wait[key] = w;
    taken.add(key);
  };
  site('comb', pick(held.filter((k) => !taken.has(k)), (k) => -depthOf(k)), 600);
  const sf = front(s).filter((k) => !taken.has(k));
  const shellGround = Object.keys(cells).filter((k) => cells[k]!.side === 'shell' && !taken.has(k));
  site('spur', pick(sf, (k) => r(k)), 40);
  site('comb', pick(shellGround.filter((k) => cells[k]!.yield > 1 && !sf.includes(k)), (k) => depthOf(k)), 60);
  site('fort', pick(shellGround.filter((k) => !sf.includes(k) && depthOf(k) > 6), (k) => depthOf(k) + r(k) * 2), 60);
  const heldSince: Record<string, number> = {};
  for (const k of Object.keys(sites)) if (cells[k]!.side === 'hive') heldSince[k] = 0;
  return { state: { ...s, buildings }, sites, heldSince, wait, heartFallen: false, flourishes: [], nextId: 0, played: 0 };
}

function flourish(w: World, key: string, kind: FlourishKind, at: number, edge = -1, building?: BuildingKind): void {
  w.flourishes.push({ id: w.nextId++, key, kind, at, edge, ...(building ? { building } : {}) });
}

/** The edge of `key` facing a neighbour on `side`, or -1. */
function edgeFacing(state: GameState, key: string, side: 'hive' | 'shell'): number {
  const n = neighbours(shellOf(state), key).find((k) => state.map.cells[k]?.side === side);
  return n === undefined ? -1 : edgeTo(key, n);
}

/** Plays `seconds` of game time and records each change's flourish at wall ms `wall`. */
export function step(w: World, seconds: number, wall: number): void {
  const prev = w.state;
  let next = seconds > 0 ? play(prev, seconds) : prev;
  w.played += Math.max(0, seconds);
  for (const p of mapCells(shellOf(next))) {
    const a = prev.map.cells[p.key]?.side;
    const b = next.map.cells[p.key]?.side;
    if (a && b && a !== b) flourish(w, p.key, b === 'hive' ? 'taken' : 'retaken', wall, edgeFacing(next, p.key, b));
  }
  // A building whose ground is lost becomes a site again (ADR 0018).
  for (const [k, kind] of Object.entries(prev.buildings)) {
    if (next.buildings[k] === undefined && w.sites[k] === undefined) {
      w.sites[k] = kind;
      w.wait[k] = 60;
      flourish(w, k, 'lost', wall, -1, kind);
    }
  }
  // Sites raise once held long enough.
  for (const [k, kind] of Object.entries(w.sites)) {
    if (next.map.cells[k]?.side !== 'hive') {
      delete w.heldSince[k];
      continue;
    }
    w.heldSince[k] ??= w.played;
    if (w.played - w.heldSince[k]! >= (w.wait[k] ?? 60)) {
      next = { ...next, buildings: { ...next.buildings, [k]: kind } };
      delete w.sites[k];
      delete w.heldSince[k];
      flourish(w, k, 'raised', wall, -1, kind);
    }
  }
  w.state = next;
  w.flourishes = w.flourishes.filter((f) => wall - f.at < FLOURISH_MS + 80);
}

/** Simulates a building lost: the one nearest the front goes, and stands as a site again. */
export function loseBuilding(w: World, wall: number): void {
  const fr = new Set(hiveFront(w.state));
  const keys = Object.keys(w.state.buildings);
  const k = pick(keys, (x) => (fr.has(x) ? 0 : 1) * 100 - depthOf(x));
  if (k === undefined) return;
  const kind = w.state.buildings[k]!;
  w.state = { ...w.state, buildings: Object.fromEntries(Object.entries(w.state.buildings).filter(([x]) => x !== k)) };
  w.sites[k] = kind;
  w.wait[k] = 300;
  w.heldSince[k] = w.played;
  flourish(w, k, 'lost', wall, -1, kind);
}

/** Her heart falls (drawn only: the engine is untouched), or stands again. */
export function toggleHeart(w: World, wall: number): void {
  w.heartFallen = !w.heartFallen;
  const heart = heartOf(shellOf(w.state));
  if (!w.heartFallen) return;
  flourish(w, heart, 'taken', wall, edgeFacing(w.state, heart, 'hive'));
  flourish(w, heart, 'heart', wall);
}
