/**
 * The recording's two checks (spec 02, Acceptance; #233), over the frames
 * `npm run measure -- --record` sampled from the map's data attributes:
 *
 * 1. No bee mark (a "dot" here) moves more than one cell between consecutive
 *    frames: neither the cell it is at (`data-at`) nor where it is drawn (in
 *    map units, against one cell's width, √3 R).
 * 2. Every struck cell (`data-struck`) draws the strike's trace along its
 *    hexagon (`.trace.strike`; the "notches" here, as the rim's notches and
 *    then the teeth were before #367) in every frame it is struck, so from
 *    the first. A cell that does not fails once, at the first frame it did
 *    not, counting the frames it did not.
 */
import { hexDistance as distance } from '../src/engine/map';
import { R } from '../src/ui/geometry';

/** A bee mark as one frame drew it: its identity, the cell it is at, and where it is drawn in map units. */
export interface Dot {
  readonly id: string;
  readonly at: string;
  readonly x: number;
  readonly y: number;
}

/** A cell struck in one frame, and how many traces of the strike it drew. */
export interface Struck {
  readonly cell: string;
  readonly notches: number;
}

/** One sampled frame: when (wall ms since the recording began), its dots and its struck cells. */
export interface Frame {
  readonly ms: number;
  readonly dots: readonly Dot[];
  readonly struck: readonly Struck[];
}

export type Failure =
  | { readonly kind: 'jump'; readonly frame: number; readonly ms: number; readonly dot: string; readonly from: Dot; readonly to: Dot; readonly cells: number; readonly units: number }
  /** A struck cell drawn without notches: the first frame it was, and in how many frames all told. */
  | { readonly kind: 'unnotched'; readonly frame: number; readonly ms: number; readonly cell: string; readonly firstStruck: number; readonly frames: number }
  | { readonly kind: 'empty'; readonly why: string };

/** What the recording saw: frames, its length, the play it covered, distinct dots and struck cells, and every failure in frame order (a run too thin to judge last). */
export interface Checked {
  readonly frames: number;
  readonly ms: number;
  /** The game's time played over the recording, ms: its clock's advance under `?speed=`. */
  readonly played: number;
  readonly dots: number;
  readonly struck: number;
  readonly failures: readonly Failure[];
}

/** One cell's width: the distance between neighbouring cells' centres. */
export const CELL = R * Math.sqrt(3);

const round = (n: number) => Math.round(n * 100) / 100;

/**
 * Checks `frames`, from a recording that `asked` for so many ms of play and
 * saw the game's clock advance `played` ms. Under 90% of what was asked, the
 * speed was not applied, and the run proves nothing.
 */
export function check(frames: readonly Frame[], { asked, played }: { asked: number; played: number }): Checked {
  const failures: Failure[] = [];
  const dots = new Set<string>();
  const firstStruck = new Map<string, number>();
  const unnotched = new Map<string, Extract<Failure, { kind: 'unnotched' }>>();
  let last = new Map<string, Dot>();
  frames.forEach((f, i) => {
    const here = new Map(f.dots.map((d) => [d.id, d]));
    for (const to of f.dots) {
      dots.add(to.id);
      const from = last.get(to.id);
      if (!from) continue;
      const cells = distance(from.at, to.at);
      const units = Math.hypot(to.x - from.x, to.y - from.y);
      if (cells > 1 || units > CELL) failures.push({ kind: 'jump', frame: i, ms: f.ms, dot: to.id, from, to, cells, units: round(units) });
    }
    for (const { cell, notches } of f.struck) {
      if (!firstStruck.has(cell)) firstStruck.set(cell, i);
      if (notches >= 1) continue;
      const seen = unnotched.get(cell);
      if (seen) unnotched.set(cell, { ...seen, frames: seen.frames + 1 });
      else unnotched.set(cell, { kind: 'unnotched', frame: i, ms: f.ms, cell, firstStruck: firstStruck.get(cell)!, frames: 1 });
    }
    last = here;
  });
  failures.push(...unnotched.values());
  failures.sort((a, b) => ('frame' in a ? a.frame : Infinity) - ('frame' in b ? b.frame : Infinity));
  if (Number.isNaN(played)) failures.push({ kind: 'empty', why: 'no save was read, so how long the game played is unknown' });
  else if (played < asked * 0.9)
    failures.push({ kind: 'empty', why: `the game played ${(played / 60_000).toFixed(1)} minutes of the ${asked / 60_000} asked: ?speed= was not live (is this a development build?)` });
  if (frames.length < 2) failures.push({ kind: 'empty', why: `only ${frames.length} frame${frames.length === 1 ? ' was' : 's were'} recorded` });
  else if (!firstStruck.size) failures.push({ kind: 'empty', why: 'no cell was struck, so the notches went unchecked' });
  return { frames: frames.length, ms: frames.at(-1)?.ms ?? 0, played, dots: dots.size, struck: firstStruck.size, failures };
}
