/**
 * Who is at work on the map, and the slow wave they move in (ADR 0026). While
 * a focus session or a breather runs, the hive plays, and every bee at its
 * post that is doing something moves in one continuous, slow, sine-like
 * motion: a soldier or a champion in a line, or a harrier, leans across its
 * edge and back; a builder rocks on its cell; a worker making honey and a
 * nurse while bees hatch swell and settle. Its phase is where it stands, so a
 * line ripples along its edge and the hive's workers roll in one long wave
 * across the map. Bees that are doing nothing, bees travelling between
 * posts, the whole map in tending and in the bivouac, are still; a pause
 * holds every motion where it is. Pure.
 */
import { buildersNow, harvestOrderOf, hatchingNow, honeyPerWorker, posts, type GameState } from '../engine/engine';

/** What the hive is doing while it plays: the cells where work lands and honey is made, and whether bees hatch. Null while it does not play. */
export interface Work {
  readonly paused: boolean;
  readonly built: ReadonlySet<string>;
  readonly made: ReadonlySet<string>;
  readonly hatching: boolean;
}

/** The hive's work now, or null in tending, where the hive is still. */
export function workOf(state: GameState): Work | null {
  const { mode, paused } = state.session;
  if (mode !== 'focus' && mode !== 'breather') return null;
  const at = posts(state);
  const each = honeyPerWorker(state.strength);
  const made = new Set<string>();
  for (const { key, worth } of harvestOrderOf(state)) if ((at[key]?.workers ?? 0) * worth * each > 0) made.add(key);
  return { paused, built: new Set(buildersNow(state).map((b) => b.key)), made, hatching: hatchingNow(state) > 0 };
}

/** The motions a mark can be given, by what its bees do. */
export type Motion = 'lean' | 'rock' | 'swell';

/** The motion of a mark's bees, or null while they do nothing: at their post, at work. */
export function motionOf(work: Work | null, m: { readonly caste: string; readonly post: string; readonly edge: string | null; readonly path: readonly string[] }): Motion | null {
  if (work === null || m.path.length > 0) return null;
  if (m.caste === 'harrier') return 'lean';
  if (m.caste === 'soldier' || m.caste === 'champion') return m.edge === null ? null : 'lean';
  if (m.caste === 'builder') return work.built.has(m.post) ? 'rock' : null;
  if (m.caste === 'worker') return work.made.has(m.post) ? 'swell' : null;
  if (m.caste === 'nurse') return work.hatching ? 'swell' : null;
  return null;
}

/** One full wave of each motion, seconds: slow enough to sit at the edge of the eye. */
export const PERIOD: Readonly<Record<Motion, number>> = { lean: 3.6, rock: 3, swell: 6 };
/** How far a wave runs across the map in one period, map units (a cell is 20 across): a line of soldiers ripples, the workers roll. */
const WAVELENGTH: Readonly<Record<Motion, number>> = { lean: 14, rock: 40, swell: 90 };

/**
 * Where in its wave a mark at map point (`x`, `y`) stands, as a negative
 * delay in seconds: a line's marks by their place along the line (across the
 * way they face, `turn` degrees), everyone else by their place along one
 * diagonal of the map, so the wave travels.
 */
export function phaseOf(motion: Motion, x: number, y: number, turn: number): number {
  const a = (turn * Math.PI) / 180;
  const along = motion === 'lean' ? -x * Math.sin(a) + y * Math.cos(a) : x * 0.8 + y * 0.6;
  const period = PERIOD[motion];
  const at = (((along / WAVELENGTH[motion]) * period) % period + period) % period;
  return -at;
}
