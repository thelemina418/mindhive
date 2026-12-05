import { centre, SIZE } from './mapGeometry';
import { keyOf, neighbours, ring, type CellKey, type HiveRates, type Hex, type Hive, type Mote, type Route, type Element } from '../engine/engine';
import { log10, max, mul, toNumber, ZERO, type Num } from '../engine/num';

/** Qi in motion on the map: the route dots, and the motes diverted into the target. */

/** The qi through each cell, by cell: what sizes the dots and shows the drain. */
type Flow = HiveRates['byCell'];

/** A qi dot's hue class: its tint's, or raw qi's when untinted. */
const tintClass = (tint: Element | null | undefined): string => (tint ? tint.toLowerCase() : 'raw');

/** Seconds qi takes to cross one cell. Cosmetic: nothing reads it back. */
const STEP_SECONDS = 1.6;

/** The share of a route's first and last step spent fading in from the source and out at the Heart. */
const FADE_SHARE = 0.15;

/** A handover between steps: the next step's dot appears as this one goes, over this share of the cycle. */
const HANDOVER = 0.001;

/** A keyframe: a time, 0 to 1 of the cycle, and the value there. */
type Frame = readonly [number, string];

/** A SMIL track as `values` and `keyTimes`, from its frames, dropping any repeated time. */
function track(frames: readonly Frame[]): { values: string; keyTimes: string } {
  // Frames that share a time carry the same value, so keeping one per time loses nothing.
  const kept = [...new Map(frames.map(([t, v]) => [t.toFixed(4), v])).entries()];
  return { values: kept.map(([, v]) => v).join(';'), keyTimes: kept.map(([t]) => t).join(';') };
}

/**
 * Step `i` of `n` in a route's relay: its dot waits unseen at its first cell,
 * crosses to the next in its own 1/n of the cycle, then waits unseen there.
 * It appears exactly as the previous step's dot reaches its cell and goes as
 * the next step's appears, so one dot travels the whole route, retinting as
 * it goes. Only the route's ends fade: in at the source, out at the Heart, so
 * the dot's return to the source is never seen.
 */
function relay(i: number, n: number, from: string, to: string) {
  const [a, b] = [i / n, (i + 1) / n];
  const fade = FADE_SHARE / n;
  const appear: Frame[] = i === 0 ? [[a, '0'], [a + fade, '1']] : [[a - HANDOVER, '0'], [a, '1']];
  const go: Frame[] = i === n - 1 ? [[b - fade, '1'], [b, '0']] : [[b, '1'], [b + HANDOVER, '0']];
  const opacity: Frame[] = [[0, '0'], ...appear, ...go, [1, '0']];
  return {
    motion: track([[0, from], [a, from], [b, to], [1, to]]),
    fade: track(opacity),
  };
}

/**
 * A route's phase, in seconds into its cycle (a negative SMIL `begin`): an FNV-1a hash of its source
 * cell, mod its cycle, so routes don't set out together. Deterministic: no
 * clock, no randomness, the same markup every render.
 */
function phaseOf(source: Hex, cycleSeconds: number): number {
  let h = 0x811c9dc5;
  for (const ch of keyOf(source)) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  return (h % Math.round(cycleSeconds * 1000)) / 1000;
}

/** A SMIL `begin` that starts `seconds` into the cycle. */
const beginAt = (seconds: number): string => `-${seconds.toFixed(3)}s`;

/** A qi dot's radius, as a share of a cell's size, for the weakest flow drawn and for the strongest on the map. */
const DOT_RADIUS = { least: 0.06, most: 0.15 } as const;

/** How many tenfolds below the map's strongest flow a dot shrinks over; anything weaker is drawn at the least. */
const DECADES = 3;

/**
 * The qi crossing a route's step `i`: what enters its far cell, or, on the
 * step into the Heart (which holds no glyph), what entered its near one.
 * Where routes merge, the merged flow: the dot shows how much qi is there.
 */
function stepAmount(byCell: Flow, cells: readonly Hex[], i: number): Num {
  return (byCell[keyOf(cells[i + 1]!)] ?? byCell[keyOf(cells[i]!)])?.through ?? ZERO;
}

/** The qi crossing each step of a route, none when stranded. */
const stepAmounts = (byCell: Flow, cells: readonly Hex[] | null): Num[] => (cells ? cells.slice(0, -1).map((_, i) => stepAmount(byCell, cells, i)) : []);

/** The strongest step's qi among `routes`: what the dots' log scale runs against. Pass it to `Dots` drawing a share of them, so every share shares one scale. */
export const flowTop = (routes: readonly Route[], byCell: Flow): Num => routes.flatMap(({ cells }) => stepAmounts(byCell, cells)).reduce((a, b) => max(a, b), ZERO);

/**
 * A dot's radius for `amount` qi/s on a log scale against the map's strongest
 * flow `top`: each tenfold weaker takes the same off, down to a floor
 * `DECADES` tenfolds below, so a trickle is still drawn.
 */
function radiusFor(amount: Num, top: Num): number {
  const decades = amount.gt(0) && top.gt(0) ? toNumber(log10(amount)) - toNumber(log10(top)) : -DECADES;
  const t = Math.min(1, Math.max(0, 1 + decades / DECADES));
  return SIZE * (DOT_RADIUS.least + (DOT_RADIUS.most - DOT_RADIUS.least) * t);
}

/**
 * Qi in motion: along each route, one dot per step, coloured by the tint of
 * the qi leaving that step's cell (raw qi pale gold; Spirit its own). The only hue on screen.
 * The steps' dots run as a relay, so each route shows one dot travelling from
 * its source to the Heart, changing colour as it is tinted, then fading out
 * and setting off again. Each dot is sized by the qi on its step on a log
 * scale (`radiusFor`), so a strong route reads apart from a trickle. Each
 * route runs in its own phase. Stranded routes have none. Beside each drained
 * glyph, the drain (`Drain`), except at the cells in `drawnElsewhere`, whose
 * drain another `Dots` over a share of the routes draws.
 */
export function Dots({ hive, routes, byCell = {}, top = flowTop(routes, byCell), still, drawnElsewhere }: { hive: Hive; routes: readonly Route[]; byCell?: Flow; top?: Num; still: boolean; drawnElsewhere?: ReadonlySet<CellKey> | undefined }) {
  const amounts = routes.map(({ cells }) => stepAmounts(byCell, cells));
  return (
    <g class="flow" aria-hidden="true">
      <Drain hive={hive} routes={routes} byCell={byCell} top={top} still={still} skip={drawnElsewhere} />
      {routes.flatMap(({ source, cells, tints }, at) => {
        const steps = cells ? cells.length - 1 : 0;
        if (!cells || !tints || steps < 1) return [];
        const cycle = steps * STEP_SECONDS;
        // Shared by a dot's motion and its fade, so the two never drift apart.
        const timing = { dur: `${cycle.toFixed(1)}s`, begin: beginAt(phaseOf(source, cycle)), repeatCount: 'indefinite' };
        return cells.slice(0, -1).map((from, i) => {
          const [x1, y1] = centre(from);
          const [x2, y2] = centre(cells[i + 1]!);
          const tint = tints[i];
          const turn = relay(i, steps, `${x1.toFixed(2)},${y1.toFixed(2)}`, `${x2.toFixed(2)},${y2.toFixed(2)}`);
          return (
            <circle
              key={`${keyOf(source)}:${i}`}
              class={`qi ${tintClass(tint)}`}
              data-source={keyOf(source)}
              data-tint={tint ?? 'raw'}
              r={radiusFor(amounts[at]![i]!, top).toFixed(2)}
              {...(still ? { cx: ((x1 + x2) / 2).toFixed(2), cy: ((y1 + y2) / 2).toFixed(2) } : {})}
            >
              {!still && (
                <>
                  {/* calcMode is set, not left to motion's default of paced, which would ignore the relay's keyTimes. */}
                  <animateMotion calcMode="linear" {...turn.motion} {...timing} />
                  <animate attributeName="opacity" {...turn.fade} {...timing} />
                </>
              )}
            </circle>
          );
        });
      })}
    </g>
  );
}

/** Where a drained dot travels, as shares of the way from its glyph's centre to the qliphah's: over their shared edge, at half. */
const DRAIN_PATH = { from: 0.3, to: 0.75, still: 0.6 } as const;

/** A drained dot's peak opacity: fainter than the flow, as qi being lost. */
const DRAIN_OPACITY = 0.7;

/**
 * The drain (spec 18): from each drained glyph on a route, a dot toward each
 * qliphah beside it that drains it, in the hue of the qi leaving the glyph,
 * fading out as it crosses into the qliphah. Sized on the flow's log scale by
 * the qi drained there, split evenly among the qliphoth: routing gives a
 * cell's drain as one share, not each qliphah's part of it (Kaph's outer ring
 * drains less). Each cell's drain is drawn once, however many routes pass it,
 * and not at all at the cells in `skip`. Under reduced motion each holds still
 * past the shared edge, faint.
 */
function Drain({ hive, routes, byCell, top, still, skip }: { hive: Hive; routes: readonly Route[]; byCell: Flow; top: Num; still: boolean; skip?: ReadonlySet<CellKey> | undefined }) {
  const seen = new Set<CellKey>(skip);
  return (
    <>
      {routes.flatMap(({ cells, tints }) =>
        (cells ?? []).flatMap((cell, i) => {
          const k = keyOf(cell);
          const here = byCell[k];
          if (seen.has(k) || !here || here.drain <= 0) return [];
          seen.add(k);
          const into = neighbours(cell).filter((n) => ring(n) <= hive.maxRadius && hive.cells[keyOf(n)]?.kind === 'sealed');
          const tint = tints?.[i] ?? null;
          const r = radiusFor(mul(here.through, here.drain / Math.max(1, into.length)), top).toFixed(2);
          const [x1, y1] = centre(cell);
          const timing = { dur: `${STEP_SECONDS}s`, begin: beginAt(phaseOf(cell, STEP_SECONDS)), repeatCount: 'indefinite' };
          return into.map((q) => {
            const [x2, y2] = centre(q);
            const at = (share: number) => `${(x1 + (x2 - x1) * share).toFixed(2)},${(y1 + (y2 - y1) * share).toFixed(2)}`;
            const [sx, sy] = at(DRAIN_PATH.still).split(',');
            return (
              <circle
                key={`${k}>${keyOf(q)}`}
                class={`drained ${tintClass(tint)}`}
                data-cell={k}
                data-into={keyOf(q)}
                r={r}
                {...(still ? { cx: sx, cy: sy, opacity: (DRAIN_OPACITY / 2).toFixed(2) } : {})}
              >
                {!still && (
                  <>
                    <animateMotion calcMode="linear" values={`${at(DRAIN_PATH.from)};${at(DRAIN_PATH.to)}`} keyTimes="0;1" {...timing} />
                    <animate attributeName="opacity" values={`0;${DRAIN_OPACITY};0`} keyTimes="0;0.25;1" {...timing} />
                  </>
                )}
              </circle>
            );
          });
        }),
      )}
    </>
  );
}

/** Seconds a mote takes to cross from its glyph into the target. Cosmetic. */
const MOTE_SECONDS = 1.6;

/** How many motes are out at once from one glyph: one more for each tenfold of its diversion, from 1 below 1 qi/s to 4. */
const moteCount = (rate: number): number => (rate < 1 ? 1 : rate < 10 ? 2 : rate < 100 ? 3 : 4);

/**
 * The diversion in motion (spec 10): from each diverting glyph, motes in the
 * diverted qi's hue travelling into the target, more of them in steps as the
 * diversion rises, and the target's centre pulsing faintly as each arrives.
 */
export function Motes({ motes, target }: { motes: readonly Mote[]; target: Hex }) {
  const [tx, ty] = centre(target);
  const to = `${tx.toFixed(2)},${ty.toFixed(2)}`;
  return (
    <g class="motes" aria-hidden="true">
      {motes.map(({ from, tint, rate }) => {
        const [x, y] = centre(from);
        const n = moteCount(rate);
        const phase = phaseOf(from, MOTE_SECONDS);
        const dur = `${MOTE_SECONDS}s`;
        return Array.from({ length: n }, (_, i) => {
          const begin = beginAt(phase + (i * MOTE_SECONDS) / n);
          return (
            <circle key={`${keyOf(from)}:${i}`} class={`mote ${tintClass(tint)}`} data-source={keyOf(from)} r={SIZE * 0.09}>
              <animateMotion calcMode="linear" values={`${x.toFixed(2)},${y.toFixed(2)};${to}`} keyTimes="0;1" dur={dur} begin={begin} repeatCount="indefinite" />
              <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.2;0.85;1" dur={dur} begin={begin} repeatCount="indefinite" />
            </circle>
          );
        });
      })}
      {motes[0] && (
        // A pulse as each of the first glyph's motes arrives: its motes reach the target every 1/n of the cycle, in phase with this.
        <circle class="pulse" cx={tx.toFixed(2)} cy={ty.toFixed(2)} r={SIZE * 0.3}>
          <animate
            attributeName="opacity"
            values="0.6;0;0"
            keyTimes="0;0.5;1"
            dur={`${(MOTE_SECONDS / moteCount(motes[0].rate)).toFixed(3)}s`}
            begin={beginAt(phaseOf(motes[0].from, MOTE_SECONDS))}
            repeatCount="indefinite"
          />
        </circle>
      )}
    </g>
  );
}

