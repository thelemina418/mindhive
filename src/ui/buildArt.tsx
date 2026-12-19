/**
 * The small drawings of the Build and Strength groups (ADR 0025, The panel is
 * rows of marks and bars; #384): a kind's map mark at a row's size, the
 * allowance as a row of points, a building's level and work as a bar of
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

/** One point of the allowance: a dot, filled once spent; a planet's point is a diamond. */
function Point({ spent, planet }: { spent: boolean; planet: boolean }) {
  return (
    <svg class="point" data-spent={spent || undefined} data-planet={planet || undefined} viewBox="-5 -5 10 10">
      {planet ? <path d="M0-3.9L3.9 0 0 3.9-3.9 0Z" /> : <circle r="3.1" />}
    </svg>
  );
}

/**
 * The allowance as a row of points: `total` in all, the first `used` filled,
 * the last `planets` of them the planets' (diamonds, where a point bought or
 * the hive's own is a dot). Many points draw closer, never on a second line.
 */
export function Points({ used, total, planets }: { used: number; total: number; planets: number }) {
  return (
    <span class="points" data-used={used} data-total={total} aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <Point key={i} spent={i < used} planet={i >= total - planets} />
      ))}
    </span>
  );
}

/** One point a kind costs, on its button: the allowance's dot, filled. */
export function Cost({ points }: { points: number }) {
  return (
    <span class="cost" aria-hidden="true">
      {Array.from({ length: points }, (_, i) => (
        <Point key={i} spent planet={false} />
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
