/**
 * The next bee seen (spec #400, item 1; `nextBee`): the brood grows a
 * fraction at a time, and that fraction is the next bee grown.
 *
 * In the Bees group's head, a small hex fills from the bottom as the next
 * bee grows, with the time to it (`next in 0:42`). Its place is kept while
 * no bee hatches (the hatching at nothing), so nothing in the panel shifts.
 *
 * At the Heart on the map, a faint fill rises inside its ring the same way,
 * and as a bee hatches a small bee rises out of the ring and fades
 * (map-motion.css). Both follow the clock, not the step: the engine carries
 * the part of a step played, so `grown` moves as smoothly as the frames
 * (ADR 0026, nothing restarts on a tick). Where bees hatch faster than one
 * every `QUICK` seconds the fill stands full and no bee rises, so the Heart
 * never flickers on the tick; while paused nothing grows, and under reduced
 * motion no bee rises.
 */
import { nextBee, wholeBees, type GameState, type NextBee } from '../engine/engine';
import { timer } from './format';

/** Below this many seconds a bee, the hatching is shown as steady: the fill full, no bee rising. */
export const QUICK = 4;

/** The share grown to draw: full while bees hatch quicker than `QUICK`. */
export const shownGrown = (next: NextBee): number => (next.each < QUICK ? 1 : next.grown);

type Point = readonly [number, number];

/** The pointy-top hex of radius `r`, from its upper right corner clockwise. */
const corners = (r: number): Point[] =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 30);
    return [Math.cos(a) * r, Math.sin(a) * r] as const;
  });

/** The part of a polygon at or below the line `y = at` (y runs down), by one cut of Sutherland and Hodgman. */
function below(poly: readonly Point[], at: number): Point[] {
  const out: Point[] = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length]!;
    const pin = p[1] >= at;
    const qin = q[1] >= at;
    if (pin) out.push(p);
    if (pin !== qin) out.push([p[0] + ((q[0] - p[0]) * (at - p[1])) / (q[1] - p[1]), at]);
  });
  return out;
}

const pts = (poly: readonly Point[]): string => poly.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');

/** A pointy-top hex of radius `r` filled from the bottom to `grown` of its height. */
export function hexFill(r: number, grown: number): string {
  return pts(below(corners(r), r - 2 * r * Math.min(1, Math.max(0, grown))));
}

const HEX_R = 6;

/** The next bee in the Bees group's head: the hex filling and the time to it; kept in place, empty, while none hatches. */
export function NextBeeLine({ state }: { state: GameState }) {
  const next = nextBee(state);
  const grown = next === null ? 0 : shownGrown(next);
  return (
    <p class="next-bee" data-none={next === null ? 'true' : undefined} data-grown={grown.toFixed(3)} aria-hidden={next === null ? 'true' : undefined}>
      <svg class="next-hex" viewBox="-7 -7 14 14" aria-hidden="true">
        {grown > 0 && <polygon class="grown" points={hexFill(HEX_R, grown)} />}
        <polygon class="outline" points={pts(corners(HEX_R))} />
      </svg>
      <span class="next-time">{next === null ? 'next in 0:00' : `next in ${timer(next.seconds)}`}</span>
    </p>
  );
}

/** The Heart's ring, as `HiveHeart` draws it. */
const RING = 2.7;

/** A disc of radius `r` filled from the bottom to `grown` of its height: a segment under a chord. */
export function discFill(r: number, grown: number): string {
  const g = Math.min(1, Math.max(0, grown));
  if (g >= 0.999) return `M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}Z`;
  const y = r - 2 * r * g;
  const x = Math.sqrt(Math.max(0, r * r - y * y));
  // The rim under the chord, from its left end round the bottom to its right: the longer way round once past half.
  return `M${(-x).toFixed(3)} ${y.toFixed(3)}A${r} ${r} 0 ${g > 0.5 ? 1 : 0} 0 ${x.toFixed(3)} ${y.toFixed(3)}Z`;
}

/** What the Heart draws of the next bee: the share grown, and the bee last hatched, to rise once (null for none). */
export interface Hatching {
  readonly grown: number;
  readonly hatched: number | null;
}

/** The Heart's next bee: the faint fill inside its ring, and the bee that rises out of it as one hatches, keyed by the bees hatched so it rises once; `risen` draws it still, halfway out (the Grimoire's figure). */
export function HeartHatching({ grown, hatched, paused = false, risen = false }: Hatching & { paused?: boolean; risen?: boolean }) {
  return (
    <g class="hatching" aria-hidden="true" data-grown={grown.toFixed(3)} data-paused={paused ? 'true' : undefined}>
      {grown > 0 && <path class="grown" d={discFill(RING - 0.17, grown)} />}
      {hatched !== null && (
        <g key={hatched} class={risen ? 'hatched risen' : 'hatched'} data-hatched={risen ? undefined : hatched}>
          <circle class="paint" r={0.85} />
        </g>
      )}
    </g>
  );
}

/** What the map remembers of the hatching between frames: the ground (its map's seed), the whole bees last seen there, and the count the last bee rose at. */
export interface HatchMemo {
  readonly ground: number;
  readonly total: number;
  readonly hatched: number | null;
}

/**
 * The Heart's hatching this frame, from the last frame's `memo`: null while
 * no bee hatches. A bee rises when the whole bees grow while the hive plays
 * (a focus session or a breather) and bees hatch slower than `QUICK`; a
 * count that only changes in tending, or on the first frame of a map, a swarm's
 * new one included (#471), raises none.
 */
export function hatchingOf(last: HatchMemo | null, state: GameState): { memo: HatchMemo; hatching: Hatching | null } {
  const ground = state.map.seed;
  const memo = last?.ground === ground ? last : null;
  const next = nextBee(state);
  const total = wholeBees(state.hive.brood);
  const playing = state.session.mode === 'focus' || state.session.mode === 'breather';
  const rose = memo !== null && total > memo.total && playing && next !== null && next.each >= QUICK;
  const hatched = rose ? total : (memo?.hatched ?? null);
  return { memo: { ground, total, hatched }, hatching: next === null ? null : { grown: shownGrown(next), hatched } };
}
