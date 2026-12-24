/**
 * The map (spec 02, Drawing it; ADR 0024): the hive and the shell on one
 * sheet, drawn at the shell's own grid (spec 06) in the marks of
 * `DESIGN.md`, the map. It fills the room the layout gives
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
 * or site, or else a talisman, carries it to the cell it is let go on
 * (`carries`, `onCarry`); one
 * that starts on the hive's ground beside hers draws the beeline through
 * her cells it passes over, drawn as it goes (`trace`, `tracing`); a drag
 * anywhere else pans. Pointing at a cell with a mouse previews it
 * (`pointing`, #302): a loose pencil ring is drawn round it. The cell the
 * Inspector reads (pointed at, focused, or selected) shows its strike: an
 * arrow across each edge striking it, or striking out of it (`Arrows`; ADR
 * 0025); a building there, a lighter ring round each cell it acts on
 * (`affects`), and round each cell beside its talismans, their area (spec
 * 07, Talismans); a talisman armed, round the pointed cell's area. A touch never points. A row of the panel pointed at rings
 * the cells it acts on (`cellsOf`, #369): the same ring, with no tail.
 * A tick on the session's line pointed at, focused or pinned rings the cell
 * that changed hands in ink (`tickCell`, `ChangeRing`; #400).
 * By keyboard the map is one stop in the tab order and the arrows walk its
 * cells (`mapKeys.ts`); focus on a cell points at it, draws the focus
 * ring, which is never the pencil's, and pans it into view when the map is
 * zoomed in past it (`reveal`).
 * Every motion is something happening (ADR 0025): a mark moves as its bees
 * do their work (`work.ts`, `BeeMarks`), and a cell that changes side turns
 * to its new ground from the edge the change came across (`flourish.ts`,
 * `MapFlourish`); as a bee hatches it rises out of the Heart (`NextBee.tsx`).
 * Nothing else moves, and under reduced motion nothing does.
 * Cells and marks carry data attributes (`data-cell`, `data-struck` on a
 * cell the hive strikes now, `data-falling`, `data-level`, `data-warmth`;
 * `data-mark`, `data-post`, `data-at`, `data-x`, `data-y`) for
 * `npm run measure -- --record` and the tests.
 * On a phone the map's box takes the formation's own aspect (`--aspect`,
 * frame.css; #319), so its height changes only between shells.
 */
import type { Signal } from '@preact/signals';
import { useEffect, useRef } from 'preact/hooks';
import { affects, areaOf, beelineReadout, depthOf, HEART, heartOf, mapCells, shellOf, showsBeeline, type BuildingKind, type GameState, type Shell } from '../engine/engine';
import { Arrows, strikesAt } from './Arrows';
import { workOf, type Work } from './work';
import { BeeMarks } from './BeeMarks';
import { CellMarks } from './CellMarks';
import { flourish, type Flourishes } from './flourish';
import { BeelineLine, ChangeRing, Focused, PencilRing } from './frontArt';
import { span } from './format';
import { centre, centreOf, R } from './geometry';
import { hex, honeyAt } from './mapArt';
import { CellClip, FlourishMark } from './MapFlourish';
import { FrontMarks } from './FrontMarks';
import { hatchingOf, type HatchMemo } from './NextBee';
import { readMap, spoken } from './mapReading';
import { settle, type Swarm } from './marks';
import { keyOnCell, type Walk } from './mapKeys';
import { glideTo, navigationFor, navigationRef, still, type Trace } from './mapNavigation';
import type { Tracing } from './tracing';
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
  /** The wall clock (ms) the marks travel by and the flourishes run on: real time, even when the host plays faster. */
  wall: () => number;
  /** A cell clicked: selects it for the Inspector when not given. */
  onCell?: (key: string) => void;
  /** The pan and zoom: view state, kept by the screen across views, never saved. */
  viewport: Signal<Viewport>;
  /** What is pointed at, by the mouse or by keyboard focus: UI state, never saved. Never set by a touch. */
  pointing: Pointing;
  /** Whether a drag that starts on cell `key` carries what is on it, instead of panning. None carried when not given. */
  carries?: (key: string) => boolean;
  /** What a carry does once let go on another cell. */
  onCarry?: (from: string, to: string) => void;
  /** A drag that draws the beeline (`Trace`), and the beeline it is drawing, drawn as it goes. Neither when not given. */
  trace?: Trace;
  tracing?: Tracing | null;
  /** The cell a tick on the session's line points to (#400): ringed in ink. None when not given. */
  tickCell?: Signal<string | null>;
  /** The kind the buildings panel has armed to place, or null: the pointed cell previews what it would act on. */
  armed?: BuildingKind | null;
  /** Whether a talisman is armed to place or move: the pointed cell previews the area it would act on (spec 07, Talismans). */
  charmed?: boolean;
}

export function ShellMap({ state, selected, wall, onCell = (key) => (selected.value = key), viewport, pointing, carries, onCarry, trace, tracing = null, armed = null, charmed = false, tickCell }: ShellMapProps) {
  const now = wall();
  const swarmRef = useRef<Swarm | null>(null);
  const swarm = (swarmRef.current = settle(swarmRef.current, state, now / 1000));
  // What the bees are doing while the hive plays: those at work move in a slow wave.
  // Read once a step of the simulation, never once a frame.
  const workRef = useRef<{ key: string; work: Work | null } | null>(null);
  const workKey = `${state.map.seed}:${state.hive.played}:${state.session.mode}:${state.session.paused}`;
  if (workRef.current?.key !== workKey) workRef.current = { key: workKey, work: workOf(state) };
  const work = workRef.current.work;
  // The next bee at the Heart: its fill, and the bee that rises as one hatches (`NextBee.tsx`).
  const hatchRef = useRef<HatchMemo | null>(null);
  const hatchNow = hatchingOf(hatchRef.current, state);
  if (hatchNow) hatchRef.current = hatchNow.memo;
  const flourishRef = useRef<Flourishes | null>(null);
  const flourishes = (flourishRef.current = flourish(flourishRef.current, state, now));
  const shell = shellOf(state);
  const look = lookOf(shell);
  const heart = heartOf(shell);
  const frame = frameOf(shell);
  const nav = navigationFor(viewport, frame, carries && onCarry ? { carries, onCarry, ...(trace ? { trace } : {}) } : null);
  // Another shell's ground (a new attempt) opens fitted.
  const fittedFor = useRef(shell.id);
  useEffect(() => {
    if (fittedFor.current === shell.id) return;
    fittedFor.current = shell.id;
    viewport.value = FIT;
  }, [shell.id, viewport]);
  const places = mapCells(shell);
  const cells = state.map.cells;
  // Read every frame: a husk in flight is drawn between its steps, still under reduced motion.
  const reading = readMap(state, still());
  const deepest = Math.max(...places.map((p) => depthOf(shell, p.key)));
  // Her heart is her darkest; the rest of her ground darkens with depth.
  const fill = (key: string) => (key === heart ? heartFill(look.hue) : shellFill(look.hue, (depthOf(shell, key) - 2) / Math.max(1, deepest - 2)));
  const rising = new Set(flourishes?.running.filter((f) => f.kind === 'raised').map((f) => f.key));
  // The cell previewed: the mouse's, else the one keyboard focus is on. Only the mouse's takes the pencil ring: focus draws its own.
  const at = pointedCell(pointing);
  const changed = !tickCell?.value || !cells[tickCell.value] ? null : tickCell.value;
  const previewed = at !== null && cells[at] ? at : null;
  const moused = pointing.mouse.value;
  const ring = moused !== null && 'cell' in moused && cells[moused.cell] ? moused.cell : null;
  // A row of the panel pointed at: the cells it acts on.
  const row = pointedRow(pointing);
  const linked = row === null ? [] : cellsOf(state, row);
  // By keyboard: the cell focus is on, and the one stop the map has in the tab order.
  const keyed = pointing.keys.value;
  const focused = keyed !== null && 'cell' in keyed && cells[keyed.cell] ? keyed.cell : null;
  const last = useRef<string | null>(null);
  const walk = useRef<Walk>(null);
  const live = places.filter((p) => cells[p.key]);
  const stop = [last.current, selected.value, HEART].find((key) => key !== null && cells[key]) ?? live[0]?.key;
  // The Inspector's cell: the pointed one, else the selected one.
  const inspected = previewed ?? (selected.value !== null && cells[selected.value] ? selected.value : null);
  // With a kind armed to place, the pointed cell marks what that kind would act on from it (#302, #303); else the Inspector's cell marks what its building acts on. Its strike is the arrows'.
  const standing = inspected === null ? undefined : state.buildings[inspected];
  // A talisman armed, the pointed cell's area; else the Inspector's cell's talismans' area, beside its building's.
  const area = (key: string): string[] => areaOf(shell, key).filter((k) => k !== key && cells[k]);
  const charms = inspected !== null && state.talismans.some((t) => t.cell === inspected) ? area(inspected) : [];
  const marked =
    armed && previewed ? affects(state, armed, previewed) : charmed && previewed ? area(previewed) : inspected === null || standing === undefined ? charms : [...new Set([...affects(state, standing, inspected).filter((key) => key !== inspected), ...charms])];
  return (
    <>
      <svg
        ref={navigationRef(nav)}
        class="map"
        viewBox={viewBox(viewport.value, frame)}
        role="group"
        aria-label="The map"
        onPointerLeave={() => (pointing.mouse.value = null)}
        data-shell={shell.id}
        style={{ '--shell': look.hue, '--shell-dark': shellDark(look.hue), '--aspect': `${frame.bounds.width.toFixed(2)} / ${frame.bounds.height.toFixed(2)}` }}
      >
        <defs>
          <CellClip />
        </defs>
        <g class="grounds">
          {places.map((p) => {
            const cell = cells[p.key];
            if (!cell) return null;
            const held = cell.side === 'hive';
            // The Heart is the one painted cell (map.css).
            const f = held ? (p.key === HEART ? undefined : honeyAt(reading.cells.get(p.key)?.warmth ?? 0)) : fill(p.key);
            return (
              <g key={p.key} transform={place(p.key)}>
                <g class={held ? (p.key === HEART ? 'ground comb painted' : 'ground comb') : 'ground mass'}>
                  <polygon points={MASS} style={f === undefined ? undefined : { fill: f }} />
                  <polygon class="seam" points={SEAM} />
                </g>
              </g>
            );
          })}
        </g>
        {/* The beeline's line, under the cells' marks (spec 04, The beeline). */}
        {reading.beeline && tracing === null && <BeelineLine {...reading.beeline} />}
        {tracing && tracing.cells.length > 0 && <BeelineLine from={tracing.from} cells={tracing.cells} taken={tracing.cells.map(() => false)} />}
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
              <CellMarks
                cell={c}
                yield={cell.yield}
                heart={p.key === HEART ? 'hive' : p.key === heart ? { sigil: look.sigil, alarm: reading.alarm } : null}
                hatching={p.key === HEART ? (hatchNow?.hatching ?? null) : null}
                paused={state.session.paused}
                rising={rising.has(p.key)}
                picked={selected.value === p.key}
              />
            </g>
          );
        })}
        <FrontMarks map={reading} shell={shell} arrowed={inspected === null ? [] : strikesAt(reading, inspected).map((e) => `${e.from}>${e.to}`)} />
        {/* The pencil: a ring round the pointed cell, one round each cell the pointed row acts on, and a lighter one round each cell the Inspector's cell's building acts on. None takes the pointer. */}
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
        {changed && (
          <g key={changed} class="tick-ring" data-tick-ring={changed} transform={place(changed)} aria-hidden="true">
            <ChangeRing />
          </g>
        )}
        {/* The strike of the Inspector's cell: an arrow across each edge struck over. */}
        {inspected !== null && <Arrows map={reading} at={inspected} />}
        {focused && (
          <g class="focused" data-focused={focused} transform={place(focused)} aria-hidden="true">
            <Focused />
          </g>
        )}
        {flourishes && (
          <g class="flourishes" aria-hidden="true">
            {flourishes.running.map((f) => (
              <FlourishMark key={f.id} f={f} at={place(f.key)} sigil={look.sigil} was={f.kind === 'taken' ? fill(f.key) : honeyAt(reading.cells.get(f.key)?.warmth ?? 1)} />
            ))}
          </g>
        )}
        {swarm && <BeeMarks swarm={swarm} work={work} under={reading.plan?.lead ? fill(reading.plan.lead) : undefined} />}
      </svg>
      <div class="map-tools">
        {showsBeeline(state) && <BeelineReadout state={state} />}
        <PlayedTime state={state} />
        <button type="button" class="fit" onClick={() => glideTo(nav, FIT)}>
          Fit
        </button>
      </div>
    </>
  );
}

/** The beeline's readout at the left of the map's line (spec 04, The beeline: `Beeline · 6 cells · 2 taken · ends at depth 9`, or `Beeline · none`), in the line's one height. */
function BeelineReadout({ state }: { state: GameState }) {
  const r = beelineReadout(state);
  return <span class="beeline-readout">{[r.name, r.value, r.effect].filter((x) => x !== null).join(' · ')}</span>;
}

/** The time played in this attempt, before `Fit` on the map's line (#471): `3h 39m in A'arab Zaraq`, from its first minute. The hive's own seconds, so a breather's count at the rate it plays. */
function PlayedTime({ state }: { state: GameState }) {
  if (state.hive.played < 60) return null;
  return (
    <span class="played">
      {span(state.hive.played)}
      <span class="where"> in {shellOf(state).name}</span>
    </span>
  );
}
