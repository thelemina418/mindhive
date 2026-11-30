import { centre, SIZE } from './mapGeometry';
import { keyOf, type Hex, type Mote, type Route } from '../engine/engine';

/** Qi in motion on the map: the route dots, and the motes diverted into the target. */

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

/**
 * Qi in motion: along each route, one dot per step, coloured by the tint of
 * the qi leaving that step's cell (raw qi pale gold). The only hue on screen.
 * The steps' dots run as a relay, so each route shows one dot travelling from
 * its source to the Heart, changing colour as it is tinted, then fading out
 * and setting off again. Each route runs in its own phase. Stranded routes
 * have none.
 */
export function Dots({ routes, still }: { routes: readonly Route[]; still: boolean }) {
  return (
    <g class="flow" aria-hidden="true">
      {routes.flatMap(({ source, cells, tints }) => {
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
              class={`qi ${tint ? tint.toLowerCase() : 'raw'}`}
              data-source={keyOf(source)}
              data-tint={tint ?? 'raw'}
              r={SIZE * 0.12}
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
            <circle key={`${keyOf(from)}:${i}`} class={`mote ${tint ? tint.toLowerCase() : 'raw'}`} data-source={keyOf(from)} r={SIZE * 0.09}>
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

