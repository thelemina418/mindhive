/**
 * Who is at work on the map, and the slow wave they move in (ADR 0026). While
 * a focus session or a breather runs, the hive plays, and every bee at its
 * post that is doing something moves in one continuous, slow, sine-like
 * motion: a soldier in a line leans across its edge and back, each a beat after the one beside it, so the line ripples; a builder
 * bobs on its cell, and a chandler laying wax with it; a worker making honey and a nurse while bees hatch, and a melissa while magic is worked, swell
 * and settle, phased by where they stand, so the hive's workers roll in one
 * long wave across the map. Bees that are doing nothing, bees travelling between
 * posts, the whole map in tending, and the whole map once
 * the shell's heart is taken (the hive settles, #400), are still; a pause
 * holds every motion where it is. Pure.
 */
import { HEART, buildersNow, gatheringNow, harvestOrderOf, hatchingNow, magics, posts, waxNow, workingNow, type GameState } from '../engine/engine';

/** What the hive is doing while it plays: the cells where work lands and honey is made, and whether bees hatch. Null while it does not play. */
export interface Work {
  readonly paused: boolean;
  readonly built: ReadonlySet<string>;
  readonly made: ReadonlySet<string>;
  readonly hatching: boolean;
  /** Whether wax is laid: the honey covers some. */
  readonly laying: boolean;
  /** Whether the scouts bring pollen. */
  readonly gathering: boolean;
  /** Whether the melissae work magic on a cell of the shell's. */
  readonly magic: boolean;
}

/** The hive's work now, or null in tending, where the hive is still. A fallen shell's hive plays on toward its completion (spec 06, Between shells), so it works on. */
export function workOf(state: GameState): Work | null {
  const { mode, paused } = state.session;
  if (mode !== 'focus' && mode !== 'breather') return null;
  const at = posts(state);
  const each = workingNow(state).heart.each;
  const made = new Set<string>();
  for (const { key, worth } of harvestOrderOf(state)) if ((at[key]?.workers ?? 0) * worth * each > 0) made.add(key);
  return { paused, built: new Set(buildersNow(state).map((b) => b.key)), made, hatching: hatchingNow(state) > 0, laying: waxNow(state).laid > 0, gathering: gatheringNow(state).length > 0, magic: Object.keys(magics(state)).length > 0 };
}

/** The motions a mark can be given, by what its bees do. */
export type Motion = 'lean' | 'bob' | 'swell';

/** The motion of a mark's bees, or null while they do nothing: at their post, at work. */
export function motionOf(work: Work | null, m: { readonly caste: string; readonly post: string; readonly edge: string | null; readonly path: readonly string[] }): Motion | null {
  if (work === null || m.path.length > 0) return null;
  if (m.caste === 'soldier') return m.edge === null ? null : 'lean';
  if (m.caste === 'builder') return work.built.has(m.post) ? 'bob' : null;
  // A chandler with no wall to lay on waits at the Heart, still.
  if (m.caste === 'chandler') return work.laying && m.post !== HEART ? 'bob' : null;
  if (m.caste === 'worker') return work.made.has(m.post) ? 'swell' : null;
  if (m.caste === 'nurse') return work.hatching ? 'swell' : null;
  // One with no Shrine at work waits at the Heart, still.
  if (m.caste === 'melissa') return work.magic ? 'swell' : null;
  if (m.caste === 'scout') return work.gathering ? 'bob' : null;
  return null;
}

/** One full wave of each motion, seconds: slow enough to sit at the edge of the eye. */
export const PERIOD: Readonly<Record<Motion, number>> = { lean: 6, bob: 3.2, swell: 6 };
/** How long after the soldier beside it each soldier in a line leans in, seconds. */
export const STAGGER = 0.45;
/** How far a wave runs across the map in one period, map units (a cell is 20 across), for the motions phased by place. */
const WAVELENGTH = { bob: 40, swell: 90 } as const;

/** A mark as the line ranking needs it: its identity, where it stands, its post, and the cell it strikes from a line (null anywhere else). */
interface Placed {
  readonly id: number;
  readonly post: string;
  readonly edge: string | null;
  readonly turn: number;
  readonly x: number;
  readonly y: number;
}

/**
 * Each line's marks by their place along it (across the way they face), 0
 * at one end: the soldiers striking one edge from one cell. Keyed by mark identity.
 */
export function lineRanks(marks: readonly Placed[]): ReadonlyMap<number, number> {
  const lines = new Map<string, { id: number; along: number }[]>();
  for (const m of marks) {
    if (m.edge === null) continue;
    const a = (m.turn * Math.PI) / 180;
    const key = `${m.post}>${m.edge}`;
    const line = lines.get(key) ?? [];
    line.push({ id: m.id, along: -m.x * Math.sin(a) + m.y * Math.cos(a) });
    lines.set(key, line);
  }
  const ranks = new Map<number, number>();
  for (const line of lines.values()) line.sort((p, q) => p.along - q.along).forEach((p, i) => ranks.set(p.id, i));
  return ranks;
}

/**
 * Where in its wave a mark starts, as a negative delay in seconds: a line's
 * mark by its `rank` along the line, a `STAGGER` after the one before; any
 * other by its place (`x`, `y`) along one diagonal of the map, so the wave
 * travels. It never changes from step to step, so nothing restarts on a tick.
 */
export function phaseOf(motion: Motion, x: number, y: number, rank = 0): number {
  const period = PERIOD[motion];
  const lag = motion === 'lean' ? rank * STAGGER : ((x * 0.8 + y * 0.6) / WAVELENGTH[motion]) * period;
  return -(((lag % period) + period) % period);
}
