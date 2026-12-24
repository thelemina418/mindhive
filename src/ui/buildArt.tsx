/**
 * The small drawings of the Build and Strength groups (ADR 0025, The panel is
 * rows of marks and bars; #384): a kind's map mark at a row's size, the
 * propolis as a row of points, a building's level and work as a bar of
 * segments, and the honey a price is paid in. Each is drawn, never read out:
 * the row or button it stands in says it in words to a screen reader.
 */
import type { BuildingKind } from '../engine/engine';
import { Building, hexAt } from './mapArt';

/** A kind's mark as the map draws it on a cell (`Building`), without its bars, in ink. */
export function KindMark({ kind }: { kind: BuildingKind }) {
  return (
    <svg class="kind-mark" viewBox="-3.7 -5.6 7.4 7.4" aria-hidden="true">
      <Building kind={kind} level={0} ghost />
    </svg>
  );
}

/** Honey, before a price: one cell of comb, filled with it. */
export function HoneyMark() {
  return (
    <svg class="honey-mark" viewBox="-6 -6 12 12" aria-hidden="true">
      <polygon points={hexAt(0, 0, 4.9)} />
    </svg>
  );
}

/** One measure of propolis: a dot, filled once spent. */
function Point({ spent }: { spent: boolean }) {
  return (
    <svg class="point" data-spent={spent || undefined} viewBox="-5 -5 10 10">
      <circle r="3.1" />
    </svg>
  );
}

/**
 * The propolis as a row of points: `total` in all, the first `used` filled.
 * Many points draw closer, never on a second line.
 */
export function Points({ used, total }: { used: number; total: number }) {
  return (
    <span class="points" data-used={used} data-total={total} aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <Point key={i} spent={i < used} />
      ))}
    </span>
  );
}

/** One point a kind costs, on its button: the propolis' dot, filled. */
export function Cost({ points }: { points: number }) {
  return (
    <span class="cost" aria-hidden="true">
      {Array.from({ length: points }, (_, i) => (
        <Point key={i} spent />
      ))}
    </span>
  );
}

/**
 * A building's level and the work toward its next, as one bar in the row's
 * bar place: a segment a level it can reach, as the map draws a bar a
 * level. Those built are filled with ink, the one being built is filled as
 * far as its work has come (`part`, 0 to 1), those in the build-up order
 * are outlined, the rest a faint track.
 */
export function LevelBars({ level, ordered, top, part }: { level: number; ordered: number; top: number; part: number }) {
  return (
    <span class="level-bars" data-level={level} data-ordered={ordered} aria-hidden="true">
      {Array.from({ length: top }, (_, i) => (
        <i key={i} data-bar={i < level ? 'built' : i < level + ordered ? 'ordered' : 'none'}>
          {i === level && part > 0 && <b style={{ width: `${(Math.max(0, Math.min(1, part)) * 100).toFixed(1)}%` }} />}
        </i>
      ))}
    </span>
  );
}
