/**
 * The map (spec 02, Drawing it; ADR 0024): the hive and the shell on one
 * sheet, drawn at the shell's own grid (spec 06) in the marks of
 * `docs/design/dance-floor.md`, The map. It fills the room the layout gives
 * it and opens fitted to the shell's whole ground, her heart in view; the
 * wheel or a pinch zooms and a drag pans, in every mode of play, and `Fit`
 * glides back (`viewport.ts`, `mapNavigation.ts`). The view is never saved,
 * and a drag never counts as a click on a cell.
 * The hive's cells are flat honey, paler as warmth falls, its Heart the one
 * painted cell; her ground her hue, darker with depth (`sigils.ts`). What
 * each cell reads is worked out once a frame (`mapReading.ts`) and drawn by
 * `CellMarks` (what stands on a cell), `FrontMarks` (what lies across
 * cells) and the bee marks (`marks.ts`). Nothing is written over a cell but
 * four numbers: warmth, the time left in a falling cell, soldiers striking
 * against how many may, and the time to her next husk.
 * Clicking a cell selects it for the Inspector (or ends a building's move,
 * `onCell`): a full ink outline. In tending a drag that starts on a building
 * or site carries it to the cell it is let go on (`carries`, `onCarry`); a
 * drag anywhere else pans. Pointing at a cell with a mouse previews it
 * (`pointing`, #302): a loose pencil ring is drawn round it, and a lighter
 * one round each cell the Inspector's cell acts on (`related`). A touch
 * never points. A row of the panel pointed at rings the cells it acts on
 * (`cellsOf`, #369): the same ring, with no tail.
 * By keyboard the map is one stop in the tab order and the arrows walk its
 * cells (`mapKeys.ts`); focus on a cell points at it, draws the focus
 * ring, which is never the pencil's, and pans it into view when the map is
 * zoomed in past it (`reveal`).
 * A cell taken waggles once (`flourish.ts`, map-motion.css); nothing idles.
 * Cells and marks carry data attributes (`data-cell`, `data-struck` on a
 * cell the hive strikes now, `data-falling`, `data-level`, `data-warmth`;
 * `data-mark`, `data-post`, `data-at`, `data-x`, `data-y`) for
 * `npm run measure -- --record` and the tests.
 * On a phone the map's box takes the formation's own aspect (`--aspect`,
 * frame.css; #319), so its height changes only between shells.
 * In the bivouac the map is drawn faint (`faint`): the chosen shell's ground as
 * the attempt will find it, with no bees and no front.
 */
import type { Signal } from '@preact/signals';
import { useEffect, useRef } from 'preact/hooks';
import { affects, depthOf, HEART, heartOf, mapCells, related, shellOf, type BuildingKind, type GameState, type Shell } from '../engine/engine';
import { CellMarks } from './CellMarks';
import { flourish, type Flourishes } from './flourish';
import { Focused, PencilRing } from './frontArt';
import { centre, centreOf, R } from './geometry';
import { BeeFigure, hex, honeyAt } from './mapArt';
import { FlourishMark } from './MapFlourish';
import { FrontMarks } from './FrontMarks';
import { readMap, spoken } from './mapReading';
import { markPoint, overHeart, settle, type Swarm } from './marks';
import { keyOnCell, type Walk } from './mapKeys';
import { glideTo, navigationFor, navigationRef } from './mapNavigation';
import { byKeyboard, cellsOf, pointedCell, pointedRow, type Pointing } from './pointing';
import { heartFill, lookOf, shellDark, shellFill } from './sigils';
import { FIT, reveal, viewBox, type Frame, type Viewport } from './viewport';

const MASS = hex(1);
const SEAM = hex(0.985);

const PAD = R * 1.2;

/** The fitted frame: every cell of `shell`'s formation, padded, so all her ground and her heart are always in it; a gap is drawn as nothing. */
function frameOf(shell: Shell): Frame {
  const places = mapCells(shell);
  const xs = places.map((p) => centre(p).x);
  const ys = places.map((p) => centre(p).y);
  return { bounds: { x: Math.min(...xs) - PAD, y: Math.min(...ys) - PAD, width: Math.max(...xs) - Math.min(...xs) + 2 * PAD, height: Math.max(...ys) - Math.min(...ys) + 2 * PAD } };
}

const place = (key: string) => {
  const c = centreOf(key);
  return `translate(${c.x.toFixed(2)} ${c.y.toFixed(2)})`;
};


export interface ShellMapProps {
  state: GameState;
  selected: Signal<string | null>;
  /** The wall clock (ms) the marks travel and drift by and the flourishes run on: real time, even when the host plays faster. */
  wall: () => number;
  /** A cell clicked: selects it for the Inspector when not given. */
  onCell?: (key: string) => void;
  /** The bivouac's map (spec 06): the chosen shell's ground drawn faint, with no bees and no front. */
  faint?: boolean;
  /** The pan and zoom: view state, kept by the screen across views, never saved. */
  viewport: Signal<Viewport>;
  /** What is pointed at, by the mouse or by keyboard focus: UI state, never saved. Never set by a touch. */
  pointing: Pointing;
  /** Whether a drag that starts on cell `key` carries what is on it, instead of panning. None carried when not given. */
  carries?: (key: string) => boolean;
  /** What a carry does once let go on another cell. */
  onCarry?: (from: string, to: string) => void;
  /** The kind the buildings panel has armed to place, or null: the pointed cell previews what it would act on. */
  armed?: BuildingKind | null;
}

export function ShellMap({ state, selected, wall, onCell = (key) => (selected.value = key), faint = false, viewport, pointing, carries, onCarry, armed = null }: ShellMapProps) {
  const now = wall();
  const swarmRef = useRef<Swarm | null>(null);
  // No hive has landed in the bivouac: no marks are settled, and none are kept for the attempt.
  const swarm = (swarmRef.current = faint ? null : settle(swarmRef.current, state, now / 1000));
  const flourishRef = useRef<Flourishes | null>(null);
  const flourishes = (flourishRef.current = faint ? null : flourish(flourishRef.current, state, now));
  const shell = shellOf(state);
  const look = lookOf(shell);
  const heart = heartOf(shell);
  const frame = frameOf(shell);
  const nav = navigationFor(viewport, frame, carries && onCarry ? { carries, onCarry } : null);
  // Another shell's ground (the bivouac's choice, a new attempt) opens fitted.
  const fittedFor = useRef(shell.id);
  useEffect(() => {
    if (fittedFor.current === shell.id) return;
    fittedFor.current = shell.id;
    viewport.value = FIT;
  }, [shell.id, viewport]);
  const places = mapCells(shell);
  const cells = state.map.cells;
  const reading = readMap(state, faint);
  const deepest = Math.max(...places.map((p) => depthOf(shell, p.key)));
  // Her heart is her darkest; the rest of her ground darkens with depth.
  const fill = (key: string) => (key === heart ? heartFill(look.hue) : shellFill(look.hue, (depthOf(shell, key) - 2) / Math.max(1, deepest - 2)));
  const rising = new Set(flourishes?.running.filter((f) => f.kind === 'raised').map((f) => f.key));
  // A cell taken, by either side, waggles once: its ground and its marks together.
  const taken = new Set(flourishes?.running.filter((f) => f.kind === 'taken' || f.kind === 'retaken').map((f) => f.key));
  const waggle = (key: string) => (taken.has(key) ? 'waggle' : undefined);
  // The cell previewed: the mouse's, else the one keyboard focus is on. Only the mouse's takes the pencil ring: focus draws its own.
  const at = pointedCell(pointing);
  const previewed = at !== null && cells[at] ? at : null;
  const moused = pointing.mouse.value;
  const ring = moused !== null && 'cell' in moused && cells[moused.cell] ? moused.cell : null;
  // A row of the panel pointed at: the cells it acts on.
  const row = faint ? null : pointedRow(pointing);
  const linked = row === null ? [] : cellsOf(state, row);
  // By keyboard: the cell focus is on, and the one stop the map has in the tab order.
  const keyed = pointing.keys.value;
  const focused = keyed !== null && 'cell' in keyed && cells[keyed.cell] ? keyed.cell : null;
  const last = useRef<string | null>(null);
  const walk = useRef<Walk>(null);
  const live = places.filter((p) => cells[p.key]);
  const stop = [last.current, selected.value, HEART].find((key) => key !== null && cells[key]) ?? live[0]?.key;
  // What the Inspector's cell acts on: the pointed cell's, else the selected one's. The bivouac's map has no front and no buildings at work.
  const inspected = previewed ?? (selected.value !== null && cells[selected.value] ? selected.value : null);
  // With a kind armed to place, the pointed cell marks what that kind would act on from it (#302, #303).
  const marked = faint ? [] : armed && previewed ? affects(state, armed, previewed) : inspected === null ? [] : related(state, inspected);
  return (
    <>
      <svg
        ref={navigationRef(nav)}
        class={faint ? 'map faint' : 'map'}
        viewBox={viewBox(viewport.value, frame)}
        role="group"
        aria-label="The map"
        onPointerLeave={() => (pointing.mouse.value = null)}
        data-shell={shell.id}
        style={{ '--shell': look.hue, '--shell-dark': shellDark(look.hue), '--aspect': `${frame.bounds.width.toFixed(2)} / ${frame.bounds.height.toFixed(2)}` }}
      >
        <g class="grounds">
          {places.map((p) => {
            const cell = cells[p.key];
            if (!cell) return null;
            const held = cell.side === 'hive';
            // The Heart is the one painted cell (map.css).
            const f = held ? (p.key === HEART ? undefined : honeyAt(reading.cells.get(p.key)?.warmth ?? 0)) : fill(p.key);
            return (
              <g key={p.key} transform={place(p.key)}>
                <g class={held ? (p.key === HEART ? 'ground comb painted' : 'ground comb') : 'ground mass'} data-waggle={waggle(p.key)}>
                  <polygon points={MASS} style={f === undefined ? undefined : { fill: f }} />
                  <polygon class="seam" points={SEAM} />
                </g>
              </g>
            );
          })}
        </g>
        {places.map((p) => {
          const cell = cells[p.key];
          const c = reading.cells.get(p.key);
          if (!cell || !c) return null;
          const held = cell.side === 'hive';
          return (
            <g
              key={p.key}
              data-cell={p.key}
              data-struck={c.strike > 0 ? 'true' : undefined}
              data-falling={c.falls ?? undefined}
              data-level={c.level ?? undefined}
              data-warmth={c.level === null ? undefined : c.warmth?.toFixed(2)}
              class={held ? 'cell held' : 'cell shell'}
              transform={place(p.key)}
              role="button"
              aria-label={spoken(state, reading, p.key)}
              aria-pressed={selected.value === p.key}
              onClick={() => onCell(p.key)}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') pointing.mouse.value = { cell: p.key };
              }}
              tabindex={p.key === stop ? 0 : -1}
              onFocus={(e) => {
                last.current = p.key;
                const keyed = byKeyboard(e.currentTarget);
                pointing.keys.value = keyed ? { cell: p.key } : null;
                // Walked to by keyboard off the edge of a zoomed-in map: the map pans it into view.
                const shown = keyed ? reveal(viewport.value, centreOf(p.key), R * 1.25, frame) : viewport.value;
                if (shown !== viewport.value) glideTo(nav, shown);
              }}
              onBlur={() => (pointing.keys.value = null)}
              onKeyDown={(e) => (walk.current = keyOnCell(e, p.key, live, walk.current, onCell))}
            >
              <polygon class="hit" points={MASS} />
              <g data-waggle={waggle(p.key)}>
                <CellMarks
                  cell={c}
                  yield={cell.yield}
                  heart={p.key === HEART ? 'hive' : p.key === heart ? { sigil: look.sigil, alarm: reading.alarm } : null}
                  rising={rising.has(p.key)}
                  picked={selected.value === p.key}
                />
              </g>
            </g>
          );
        })}
        <FrontMarks map={reading} shell={shell} />
        {/* The pencil: a ring round the pointed cell, one round each cell the pointed row acts on, and a lighter one round each cell the Inspector's cell acts on. None takes the pointer. */}
        {marked.length > 0 && (
          <g class="related" aria-hidden="true">
            {marked.map((key) => (
              <g key={key} data-related={key} transform={place(key)}>
                <PencilRing light />
              </g>
            ))}
          </g>
        )}
        {linked.length > 0 && (
          <g key={row} class="linked" aria-hidden="true">
            {linked.map((key) => (
              <g key={key} data-linked={key} transform={place(key)}>
                <PencilRing tail={false} />
              </g>
            ))}
          </g>
        )}
        {ring && (
          <g key={ring} class="pointed" data-pointed={ring} transform={place(ring)} aria-hidden="true">
            <PencilRing />
          </g>
        )}
        {focused && (
          <g class="focused" data-focused={focused} transform={place(focused)} aria-hidden="true">
            <Focused />
          </g>
        )}
        {flourishes && (
          <g class="flourishes" aria-hidden="true">
            {flourishes.running.map((f) => (
              <FlourishMark key={f.id} f={f} at={place(f.key)} sigil={look.sigil} />
            ))}
          </g>
        )}
        {swarm && (
          <g class="bees" aria-hidden="true">
            {swarm.marks.map((m) => {
              const { x, y } = markPoint(m);
              // A harrier stands hollow on her ground: filled with the ground under it, so the cell's traces don't run through it.
              const under = m.caste === 'harrier' && reading.plan?.lead ? { fill: fill(reading.plan.lead) } : undefined;
              return (
                <g
                  key={m.id}
                  class={`bee ${m.caste} t${m.tier}`}
                  data-mark={m.id}
                  data-post={m.post}
                  data-at={m.cell}
                  data-x={x.toFixed(2)}
                  data-y={y.toFixed(2)}
                  data-size={m.size < 1 ? m.size.toFixed(2) : undefined}
                  data-over={overHeart(m) ? 'heart' : undefined}
                  transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})${m.size < 1 ? ` scale(${m.size.toFixed(3)})` : ''}`}
                  style={under}
                >
                  <BeeFigure caste={m.caste} tier={m.tier} turn={m.turn} />
                </g>
              );
            })}
          </g>
        )}
      </svg>
      <div class="map-tools">
        <button type="button" class="fit" onClick={() => glideTo(nav, FIT)}>
          Fit
        </button>
      </div>
    </>
  );
}
