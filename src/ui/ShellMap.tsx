/**
 * The map (spec 02, Drawing it): the shell's ground and the hive's on one plate,
 * drawn at the shell's own grid (spec 06). It fills the room the layout gives
 * it and opens fitted to the shell's whole ground, her heart in view; the wheel
 * or a pinch zooms and a drag pans, in every mode of play, and `Fit` glides back
 * (`viewport.ts`, `mapNavigation.ts`). The view is never saved, and a drag
 * never counts as a click on a cell.
 * Held ground is engraved, a double gold line; the shell's is broken, dim,
 * inverted line work. A deposit carries one hatch for ×4 and two for ×8.
 * The shell's heart is marked from the first frame, and shown fallen once taken.
 * The rally marker, when set and in effect (not on Choronzon), is an engraved pennant on its cell, and each
 * building its own engraved mark (`BuildingMark`), a new one engraving itself.
 * Every cell on the front, both sides of it, draws its hold as a line
 * round its rim in its side's hue: a shell cell's cut with warm notches while
 * struck, a hive cell's with cold notches for the push back on it. Clicking a cell selects
 * it for the Inspector (or ends a building's move, `onCell`); the selected cell is drawn inset. Over it all, the
 * bees: each dot a bee at its post, or past 160 bees ⌈bees ÷ 160⌉ of them
 * (`flock.ts`), in the hive's hue. Dots and cells carry data attributes
 * (`data-dot`, `data-post`, `data-at`, `data-cell`, `data-notches`, and
 * `data-struck` on a cell the hive strikes now) for `npm run measure -- --record`.
 * In the bivouac the map is drawn faint (`faint`): the chosen shell's ground as
 * the attempt will find it, with no bees and no front.
 */
import type { Signal } from '@preact/signals';
import { useEffect, useRef } from 'preact/hooks';
import { front, fullShellHold, HEART, heartOf, hiveFront, mapCells, notches, pushedOn, rallyInEffect, recoveryOn, shellOf, shellRecoveryOn, strikes, TUNING, type GameState, type Shell } from '../engine/engine';
import { cellLine } from './inspect';
import { BuildingMark } from './BuildingMark';
import { engrave, type Engraving } from './engraving';
import { dotPoint, settle, type Flock } from './flock';
import { centre, R } from './geometry';
import { glideTo, navigationFor, navigationRef } from './mapNavigation';
import { FIT, viewBox, type Frame, type Viewport } from './viewport';

/** A pointy-top hex's six corners around the origin, scaled by `k`. */
const hex = (k: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 30);
    return `${(Math.cos(a) * R * k).toFixed(2)},${(Math.sin(a) * R * k).toFixed(2)}`;
  }).join(' ');

const OUTLINE = hex(0.96);
const INNER = hex(0.72);
const INSET = hex(0.84);
/** The small hex at the middle of a heart, the hive's or the shell's. */
const HEART_MARK = hex(0.44);

const PAD = R * 1.2;

/** The fitted frame: every cell of `shell`'s grid, padded, so her heart at its last column is always in it. */
function frameOf(shell: Shell): Frame {
  const places = mapCells(shell);
  const xs = places.map((p) => centre(p).x);
  const ys = places.map((p) => centre(p).y);
  return { bounds: { x: Math.min(...xs) - PAD, y: Math.min(...ys) - PAD, width: Math.max(...xs) - Math.min(...xs) + 2 * PAD, height: Math.max(...ys) - Math.min(...ys) + 2 * PAD } };
}

/** Each yield's hatches, as offsets across the cell: none for ×1, one for ×4 and two for ×8. */
const HATCHES: Readonly<Record<number, readonly number[]>> = { 1: [], 4: [0], 8: [-2.2, 2.2] };

/** A deposit's hatches: short engraved strokes across the cell, by its yield. */
function Hatches({ yield: y }: { yield: number }) {
  const offsets = HATCHES[y] ?? [];
  return (
    <>
        {offsets.map((d) => (
          <line key={d} class="hatch" x1={-4 + d} y1={4} x2={4 + d} y2={-4} />
        ))}
    </>
  );
}

/** The rim mark's radius, and the reach of a notch across it. */
const RIM = R * 0.8;
const NOTCH_IN = R * 0.66;
const NOTCH_OUT = R * 0.94;
/** Degrees between notches, cut back from the head of the hold. */
const NOTCH_GAP = 14;

/**
 * A front cell's hold, a line round its rim from the top clockwise (all the
 * way round = full hold), and notches at its head for the force against it ÷ its
 * recovery: on a shell cell the strike, on a hive cell the push back. The
 * side's hues come from the cell's class.
 */
function Hold({ share: raw, count }: { share: number; count: number }) {
  const share = Math.max(0, Math.min(1, raw));
  const head = share * 360 - 90;
  return (
    <>
      <circle class="rim" r={RIM} pathLength={1} stroke-dasharray={`${Math.round(share * 1000) / 1000} 1`} transform="rotate(-90)" />
      {Array.from({ length: count }, (_, i) => {
        const a = ((head - i * NOTCH_GAP) * Math.PI) / 180;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        return <line key={i} class="notch" x1={(c * NOTCH_IN).toFixed(2)} y1={(s * NOTCH_IN).toFixed(2)} x2={(c * NOTCH_OUT).toFixed(2)} y2={(s * NOTCH_OUT).toFixed(2)} />;
      })}
    </>
  );
}

/**
 * The rally marker (spec 04, Orders): a small engraved pennant, a staff and
 * its pennant cloth in gold line, no hue. `data-rally` marks it for tests; it is
 * never a `notch`.
 */
function Rally() {
  return (
    <g class="rally" data-rally="true">
      <line x1={-2.5} y1={5.5} x2={-2.5} y2={-6} />
      <polygon points="-2.5,-6 4,-3.5 -2.5,-1" />
    </g>
  );
}

export interface ShellMapProps {
  state: GameState;
  selected: Signal<string | null>;
  /** The wall clock (ms) the dots travel and drift by: real time, even when the host plays faster. */
  wall: () => number;
  /** A cell clicked: selects it for the Inspector when not given. */
  onCell?: (key: string) => void;
  /** The bivouac's map (spec 06): the chosen shell's ground drawn faint, with no bees and no front. */
  faint?: boolean;
  /** The pan and zoom: view state, kept by the screen across views, never saved. */
  viewport: Signal<Viewport>;
}

/** A dot's radius in map units. */
const DOT = R * 0.12;

export function ShellMap({ state, selected, wall, onCell = (key) => (selected.value = key), faint = false, viewport }: ShellMapProps) {
  const flockRef = useRef<Flock | null>(null);
  // No hive has landed in the bivouac: no flock is settled, and none is kept for the attempt.
  const flock = (flockRef.current = faint ? null : settle(flockRef.current, state, wall() / 1000));
  const engravingRef = useRef<Engraving | null>(null);
  const engraving = (engravingRef.current = engrave(engravingRef.current, state.buildings, wall()));
  const shell = shellOf(state);
  const heart = heartOf(shell);
  const frame = frameOf(shell);
  const nav = navigationFor(viewport, frame);
  // Another shell's ground (the bivouac's choice, a new attempt) opens fitted.
  const fittedFor = useRef(shell.id);
  useEffect(() => {
    if (fittedFor.current === shell.id) return;
    fittedFor.current = shell.id;
    viewport.value = FIT;
  }, [shell.id, viewport]);
  // The marker in effect: none on Choronzon, who scatters it, so none is drawn.
  const rally = rallyInEffect(state);
  const onFront = new Set(faint ? [] : front(state));
  const hiveOnFront = faint ? [] : hiveFront(state);
  const struck = faint ? {} : strikes(state);
  /** A front cell's hold mark, or null off the front. */
  const hold = (key: string): { share: number; count: number } | null => {
    if (faint) return null;
    const cell = state.map.cells[key]!;
    if (onFront.has(key)) {
      const strike = struck[key];
      return { share: cell.hold.toNumber() / fullShellHold(shell, key).toNumber(), count: strike === undefined ? 0 : notches(strike, shellRecoveryOn(state, key)) };
    }
    if (hiveOnFront.includes(key)) return { share: cell.hold.toNumber() / TUNING.holds.hive, count: notches(pushedOn(shell, state.map.cells, key), recoveryOn(state, key)) };
    return null;
  };
  return (
    <>
    <svg ref={navigationRef(nav)} class={faint ? 'map faint' : 'map'} viewBox={viewBox(viewport.value, frame)} role="group" aria-label="The map" data-shell={shell.id} data-bees-per-dot={flock?.perDot}>
      {mapCells(shell).map((p) => {
        const cell = state.map.cells[p.key];
        if (!cell) return null;
        const { x, y } = centre(p);
        const held = cell.side === 'hive';
        const mark = hold(p.key);
        return (
          <g
            key={p.key}
            data-cell={p.key}
            data-notches={mark?.count ?? 0}
            data-struck={onFront.has(p.key) && (struck[p.key] ?? 0) > 0 ? 'true' : undefined}
            class={held ? 'cell held' : 'cell shell'}
            transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}
            role="button"
            aria-label={cellLine(state, p.key)}
            aria-pressed={selected.value === p.key}
            onClick={() => onCell(p.key)}
          >
            <polygon class="ground" points={OUTLINE} />
            {held && <polygon class="engraving" points={INNER} />}
            {p.key === HEART && <polygon class="heart" points={HEART_MARK} />}
            {p.key === heart && (
              <g class={held ? 'shell-heart fallen' : 'shell-heart'}>
                <polygon points={INNER} />
                <polygon points={HEART_MARK} />
              </g>
            )}
            <Hatches yield={cell.yield} />
            {mark && <Hold {...mark} />}
            {state.buildings[p.key] && <BuildingMark kind={state.buildings[p.key]!} engraving={engraving.since.has(p.key)} />}
            {rally === p.key && <Rally />}
            {selected.value === p.key && <polygon class="inset" points={INSET} />}
          </g>
        );
      })}
      {flock && (
        <g class="bees" aria-hidden="true">
          {flock.dots.map((d) => {
            const { x, y } = dotPoint(d, flock.at);
            return <circle key={d.id} class="bee" data-dot={d.id} data-post={d.post} data-at={d.cell} cx={x.toFixed(2)} cy={y.toFixed(2)} r={DOT} />;
          })}
        </g>
      )}
    </svg>
    <div class="map-tools">
      {flock && flock.perDot > 1 && <p class="dot-scale">One dot · {flock.perDot} bees</p>}
      <button type="button" class="fit" onClick={() => glideTo(nav, FIT)}>
        Fit
      </button>
    </div>
    </>
  );
}
