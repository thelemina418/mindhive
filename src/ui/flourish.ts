/**
 * The map's flourishes (ADR 0025, Won and lost): one short mark for each
 * change on the map, under 600 ms and never looping. A cell changing side
 * (`taken` by the hive: it turns honey from the striking edge across;
 * `retaken` by the shell: it drains to her hue from the side her husk
 * came), a building raised, moved or lost, a comb raised a level (its workers
 * going into it, spec 04, Combs), and a shell's heart falling. Each is
 * found by comparing the map with the last frame's, and lasts `FLOURISH_MS`
 * of wall time. What stood at the first frame, or on other ground (another shell's, or a fresh start on the same one; #471),
 * stands already. Pure: the map keeps the last answer. Under reduced motion
 * the CSS draws none of them, so each change is an instant swap.
 */
import { BUILDING_KINDS, byKey, combsHeld, distance, heartOf, neighbours, shellOf, warmth, warmthAt, type BuildingKind, type Buildings, type Combs, type GameState, type Side } from '../engine/engine';

export type FlourishKind = 'taken' | 'retaken' | 'raised' | 'lost' | 'comb' | 'heart';

export interface Flourish {
  readonly id: number;
  readonly key: string;
  readonly kind: FlourishKind;
  /** Wall ms it began. */
  readonly at: number;
  /** The edge (0–5: E SE SW W NW NE) the change came across, or -1: a cell taken, the edge from the warmest held cell beside it, which the strike fills first; a cell retaken, the edge nearest her heart, where her husk flew from. */
  readonly edge: number;
  readonly building?: BuildingKind;
}

/** How long a flourish lasts, wall ms: every one under 600. */
export const FLOURISH_MS = 560;

/** The six neighbour offsets, edge by edge, as a pointy-top cell's edges run clockwise from its right: E, SE, SW, W, NW, NE. */
export const EDGES: readonly (readonly [number, number])[] = [
  [1, 0],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [0, -1],
  [1, -1],
];

const axial = (key: string) => key.split(',').map(Number) as [number, number];

/** The edge of `from` that `to` lies across, or -1 when they are not neighbours. */
export function edgeTo(from: string, to: string): number {
  const [q0, r0] = axial(from);
  const [q1, r1] = axial(to);
  return EDGES.findIndex(([dq, dr]) => q0 + dq === q1 && r0 + dr === r1);
}

/** What the last frame drew, and the flourishes still running. */
export interface Flourishes {
  /** The ground drawn: its map's seed. */
  readonly ground: number;
  readonly sides: Readonly<Record<string, Side>>;
  readonly buildings: Buildings;
  readonly combs: Combs;
  readonly running: readonly Flourish[];
  readonly next: number;
}

/** The flourishes at wall time `now` (ms), after `last` (null at the first frame). */
export function flourish(last: Flourishes | null, state: GameState, now: number): Flourishes {
  const shell = shellOf(state);
  const cells = state.map.cells;
  const fresh = (running: readonly Flourish[], next: number): Flourishes => ({
    ground: state.map.seed,
    sides: Object.fromEntries(Object.entries(cells).map(([k, c]) => [k, c.side])),
    buildings: state.buildings,
    combs: combsHeld(state),
    running,
    next,
  });
  if (last === null || last.ground !== state.map.seed) return fresh([], last?.next ?? 0);
  const running = last.running.filter((f) => now - f.at < FLOURISH_MS);
  let next = last.next;
  const add = (key: string, kind: FlourishKind, edge = -1, building?: BuildingKind) => running.push({ id: next++, key, kind, at: now, edge, ...(building ? { building } : {}) });
  let changed = last.buildings !== state.buildings || last.combs !== combsHeld(state);
  for (const [key, cell] of Object.entries(cells)) {
    const was = last.sides[key];
    if (was === undefined || was === cell.side) continue;
    changed = true;
    const beside = neighbours(shell, key).filter((n) => cells[n]?.side === cell.side);
    const heat = cell.side === 'hive' ? warmth(state) : null;
    const her = heartOf(shell);
    const from = heat ? [...beside].sort((a, b) => warmthAt(heat, b) - warmthAt(heat, a) || byKey(a, b))[0] : [...beside].sort((a, b) => distance(shell, a, her) - distance(shell, b, her) || byKey(a, b))[0];
    add(key, cell.side === 'hive' ? 'taken' : 'retaken', from === undefined ? -1 : edgeTo(key, from));
    if (key === heartOf(shell) && cell.side === 'hive') add(key, 'heart');
  }
  for (const kind of BUILDING_KINDS) {
    const [was, is] = [last.buildings[kind], state.buildings[kind]];
    if (was.cell !== null && was.cell !== is.cell) add(was.cell, 'lost', -1, kind);
    // The Heart keeps its own mark whatever its level.
    if (kind !== 'heart' && is.cell !== null && (was.cell !== is.cell || is.level > was.level)) add(is.cell, 'raised', -1, kind);
  }
  for (const [key, level] of Object.entries(combsHeld(state))) if (level > (last.combs[key] ?? 0)) add(key, 'comb');
  if (!changed && running.length === last.running.length) return last;
  return changed ? fresh(running, next) : { ...last, running };
}
