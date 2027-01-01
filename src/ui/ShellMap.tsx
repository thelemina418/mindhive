/**
 * The map (spec 02, Drawing it; ADR 0024): the hive and the shell on one
 * sheet, drawn at the shell's own grid (spec 06) in the marks of
 * `DESIGN.md`, the map. It fills the room the layout gives
 * it and opens fitted to the shell's whole ground, its heart in view; the
 * wheel or a pinch zooms and a drag pans, in every mode of play, and `Fit`
 * glides back (`viewport.ts`, `mapNavigation.ts`). The view is never saved,
 * and a drag never counts as a click on a cell.
 * The hive's cells are flat honey, its Heart the one
 * painted cell; the shell's ground its hue, darker with depth (`sigils.ts`), its
 * classes of ground a grain in it (`classArt.tsx`). What
 * each cell reads is worked out once a frame (`mapReading.ts`) and drawn by
 * `CellMarks` (what stands on a cell), `FrontMarks` (what lies across
 * cells) and the bee marks (`marks.ts`). Nothing is written over a cell but
 * two numbers: the time left in a falling cell, and soldiers striking against
 * an edge's places.
 * Clicking a cell selects it for the Inspector (`onCell`): a full ink
 * outline. In tending a drag that starts on the hive's ground beside the shell's draws the beeline through
 * its cells it passes over, drawn as it goes (`trace`, `tracing`); a drag
 * anywhere else pans. With a Work in hand (`placing`; #579) the cells that
 * don't take it lie under a veil of the sheet, and the one pointed at that
 * does shows it as it would lie. Pointing at a cell with a mouse previews it
 * (`pointing`, #302): a loose pencil ring is drawn round it. The cell the
 * Inspector reads (pointed at, focused, or selected) shows its strike: an
 * arrow across each edge striking it, or striking out of it (`Arrows`; ADR
 * 0025). A touch never points. A row of the panel pointed at rings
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
 * cell the hive strikes now, `data-magic` on one its melissae work on,
 * `data-open` on one worn open, `data-class` for the shell's class of ground, `data-falling`, `data-level`, `data-front`
 * on the hive's cells of the front, `data-reached` on the shell's beside them;
 * `data-mark`, `data-post`, `data-at`, `data-x`, `data-y`) for
 * `npm run measure -- --record` and the tests.
 * In a short window the map's box takes the formation's own aspect (`--aspect`,
 * frame.css; #319), so its height changes only between shells. On a phone it
 * fills the screen and opens over the front (`phone.css`; #640).
 */
import type { ComponentChildren } from 'preact';
import type { Signal } from '@preact/signals';
import { useEffect, useRef } from 'preact/hooks';
import { beelineReadout, depthOf, HEART, heartOf, mapCells, neighbours, shellOf, showsBeeline, within, type GameState, type Shell, type WorkKind } from '../engine/engine';
import { Arrows, strikesAt } from './Arrows';
import { workOf, type Work } from './work';
import { BeeMarks } from './BeeMarks';
import { ClassGrain, clearOf } from './classArt';
import { PlanetLevels } from './PlanetLevels';
import { CellMarks } from './CellMarks';
import { BuerWheel } from './BuerWheel';
import { WorkGround, WorkShape } from './workArt';
import { flourish, type Flourishes } from './flourish';
import { drawn, motionOf } from './frames';
import { BeelineLine, ChangeRing, Focused, PencilRing } from './frontArt';
import { span } from './format';
import { centre, centreOf, R } from './geometry';
import { HEART_GROUND, lookOf, shellDark, shellFill, wokenFill } from './sigils';
import { Thorns } from './Thorns';
import { useWinding, VOID, WOUND, WoundGround, WoundSheet } from './heartArt';
import { CELL, hex } from './mapArt';
import { CellClip, FlourishMark } from './MapFlourish';
import { FrontMarks } from './FrontMarks';
import { hatchingOf, type HatchMemo } from './NextBee';
import { readMap, spoken } from './mapReading';
import { settle, type Swarm } from './marks';
import { keyOnCell, type Walk } from './mapKeys';
import { useOpensAt } from './mapOpening';
import { phone } from './phone';
import { cellAt, glideTo, navigationFor, navigationRef, still, type Trace } from './mapNavigation';
import type { Tracing } from './tracing';
import { byKeyboard, cellsOf, pointedCell, pointedRow, type Pointing } from './pointing';
import { FIT, reveal, viewBox, type Frame, type Viewport } from './viewport';

const WHOLE = hex(1);

const PAD = R * 1.2;

/** The fitted frame: every cell of `shell`'s formation, padded, so all its ground and its heart, with the winding round it, are always in it; a gap is drawn as nothing. */
function frameOf(shell: Shell): Frame {
  const places = mapCells(shell);
  const heart = centreOf(heartOf(shell));
  const xs = [...places.flatMap((p) => [centre(p).x - PAD, centre(p).x + PAD]), heart.x - WOUND, heart.x + WOUND];
  const ys = [...places.flatMap((p) => [centre(p).y - PAD, centre(p).y + PAD]), heart.y - WOUND, heart.y + WOUND];
  return { bounds: { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) } };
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
  /** A drag that draws the beeline (`Trace`), and the beeline it is drawing, drawn as it goes. Neither when not given. */
  trace?: Trace;
  tracing?: Tracing | null;
  /** The cell a tick on the session's line points to (#400): ringed in ink. None when not given. */
  tickCell?: Signal<string | null>;
  /** The Work in hand, and the cells that take it. None when not given. */
  placing?: { readonly kind: WorkKind; readonly cells: ReadonlySet<string> } | null;
  /** A right click on a cell: whether it was answered, so the browser's own menu is kept elsewhere (#583). */
  onMenu?: (key: string) => boolean;
  /** What stands at the map's left edge: the Works (`WorksRail.tsx`). */
  rail?: ComponentChildren;
  /** Opens the sheet of keys (#524): its button stands beside `Fit`. None when not given. */
  onKeys?: () => void;
}

export function ShellMap({ state, selected, wall, onCell = (key) => (selected.value = key), viewport, pointing, trace, tracing = null, tickCell, placing = null, onMenu, rail, onKeys }: ShellMapProps) {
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
  // How soon it is to be drawn again; with the map gone, nothing on it moves.
  drawn.motion = motionOf(swarm, flourishes.running.length);
  useEffect(() => () => void (drawn.motion = 'still'), []);
  const shell = shellOf(state);
  const look = lookOf(shell);
  const heart = heartOf(shell);
  const frame = frameOf(shell);
  const nav = navigationFor(viewport, frame, trace ?? null);
  useOpensAt(state, viewport, frame);
  const places = mapCells(shell);
  const cells = state.map.cells;
  // Read every frame: a husk in flight is drawn between its steps, still under reduced motion.
  const reading = readMap(state, still());
  const deepest = Math.max(...places.map((p) => depthOf(shell, p.key)));
  // The shell's heart is black; its ground darkens with depth, and what its unrest has woken is a dark negative (`heartArt.tsx`).
  const fill = (key: string) => {
    const woken = reading.cells.get(key)?.woken ?? null;
    return key === heart ? HEART_GROUND : woken !== null ? wokenFill(look.hue, woken) : shellFill(look.hue, (depthOf(shell, key) - 2) / Math.max(1, deepest - 2));
  };
  const beats = cells[heart]?.side === 'shell';
  const beside = neighbours(shell, heart).filter((key) => cells[key]?.side === 'shell');
  const wound = useWinding(heart, reading.unrest ? Math.min(1, reading.unrest.steps / Math.max(1, reading.unrest.of)) : 0, now, beats && work !== null && !work.paused && !still());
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
  // Where the mouse was last seen over the map.
  const rest = useRef<{ x: number; y: number } | null>(null);
  const live = places.filter((p) => cells[p.key]);
  const stop = [last.current, selected.value, HEART].find((key) => key !== null && cells[key]) ?? live[0]?.key;
  // The Inspector's cell: the pointed one, else the selected one.
  const inspected = previewed ?? (selected.value !== null && cells[selected.value] ? selected.value : null);
  return (
    <>
      <div class="map-row">
      {rail}
      <svg
        ref={navigationRef(nav)}
        class="map"
        viewBox={viewBox(viewport.value, frame)}
        role="group"
        aria-label="The map"
        // The keyboard having taken the pointing, a mouse moved takes it back, though it never left its cell; one lying still, the map gliding under it, doesn't.
        onPointerMove={(e) => {
          const moved = rest.current?.x !== e.clientX || rest.current.y !== e.clientY;
          rest.current = { x: e.clientX, y: e.clientY };
          const over = moved && e.pointerType === 'mouse' && pointing.keys.value !== null && pointing.mouse.value === null ? cellAt(e.target) : null;
          if (over !== null) pointing.mouse.value = { cell: over };
        }}
        onPointerLeave={() => (pointing.mouse.value = null)}
        onContextMenu={(e) => {
          const at = cellAt(e.target);
          if (at !== null && onMenu?.(at)) e.preventDefault();
        }}
        data-shell={shell.id}
        data-placing={placing?.kind}
        style={{ '--shell': look.hue, '--shell-dark': shellDark(look.hue), '--aspect': `${frame.bounds.width.toFixed(2)} / ${frame.bounds.height.toFixed(2)}` }}
      >
        <defs>
          <CellClip />
        </defs>
        {beats && <WoundSheet {...wound} />}
        <g class="grounds">
          {places.map((p) => {
            const cell = cells[p.key];
            if (!cell) return null;
            const held = cell.side === 'hive';
            const c = reading.cells.get(p.key);
            return (
              <g key={p.key} transform={place(p.key)}>
                <g class={held ? (p.key === HEART ? 'ground comb painted' : 'ground comb') : 'ground mass'} data-woken={(c && c.woken !== null) || undefined}>
                  <polygon points={CELL} style={held ? undefined : { fill: fill(p.key) }} />
                  {c?.work && <WorkGround kind={c.work.kind} built={c.work.built} id={`work${p.key}`} />}
                </g>
              </g>
            );
          })}
          {beats && <WoundGround {...wound} beside={beside} />}
          {beats && (
            <g transform={place(heart)}>
              <polygon class="void" points={VOID} style={{ fill: HEART_GROUND }} />
            </g>
          )}
          {/* What Buer mends, then the classes' grain over it, so a class is told on any ground. */}
          <BuerWheel map={reading} heart={heart} />
          {places.map((p) => {
            const c = reading.cells.get(p.key);
            return (
              c?.ground && (
                <g key={p.key} transform={place(p.key)}>
                  <ClassGrain ground={c.ground} under={clearOf(c, p.key === heart)} fill={fill(p.key)} />
                </g>
              )
            );
          })}
        </g>
        <Thorns map={reading} ground={state.map.seed} now={now} over="shell" />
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
              data-magic={c.magic > 0 ? 'true' : undefined}
              data-open={c.open || undefined}
              data-class={c.ground ?? undefined}
              data-falling={c.falls ?? undefined}
              data-level={c.level ?? undefined}
              data-front={c.front || undefined}
              data-reached={c.reached || undefined}
              data-takes={placing?.cells.has(p.key) || undefined}
              class={held ? 'cell held' : 'cell shell'}
              transform={place(p.key)}
              role="button"
              aria-label={spoken(state, reading, p.key)}
              aria-pressed={selected.value === p.key}
              onClick={() => {
                onCell(p.key);
                // Its card takes some of a phone's map (#640): the cell is kept in what is left.
                if (phone.value) glideTo(nav, reveal(viewport.value, centreOf(p.key), R * 1.25, frame));
              }}
              onPointerEnter={(e) => {
                const lying = rest.current?.x === e.clientX && rest.current.y === e.clientY;
                if (e.pointerType === 'mouse' && !(lying && pointing.keys.value !== null)) pointing.mouse.value = { cell: p.key };
              }}
              tabindex={p.key === stop ? 0 : -1}
              onFocus={(e) => {
                last.current = p.key;
                const keyed = byKeyboard(e.currentTarget);
                pointing.keys.value = keyed ? { cell: p.key } : null;
                // The last of the two used points.
                if (keyed) pointing.mouse.value = null;
                // Walked to by keyboard off the edge of a zoomed-in map: the map pans it into view.
                const shown = keyed ? reveal(viewport.value, centreOf(p.key), R * 1.25, frame) : viewport.value;
                if (shown !== viewport.value) glideTo(nav, shown);
              }}
              onBlur={() => (pointing.keys.value = null)}
              onKeyDown={(e) => (walk.current = keyOnCell(e, p.key, live, walk.current, onCell))}
            >
              <polygon class="hit" points={WHOLE} />
              <CellMarks
                cell={c}
                yield={cell.yield}
                heart={p.key === HEART ? 'hive' : p.key === heart ? { sigil: look.sigil } : null}
                hatching={p.key === HEART ? (hatchNow?.hatching ?? null) : null}
                paused={state.session.paused}
                picked={selected.value === p.key}
              />
            </g>
          );
        })}
        {/* The line whose crossing stirs the shell, over the hive's walls. */}
        <Thorns map={reading} ground={state.map.seed} now={now} over="honey" />
        <FrontMarks map={reading} shell={shell} arrowed={inspected === null ? [] : strikesAt(reading, inspected).map((e) => `${e.from}>${e.to}`)} />
        {/* The pencil: a ring round the pointed cell, and one round each cell the pointed row acts on. None takes the pointer. */}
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
              <FlourishMark key={f.id} f={f} at={place(f.key)} sigil={look.sigil} was={f.kind === 'taken' ? fill(f.key) : 'var(--honey)'} />
            ))}
          </g>
        )}
        {swarm && <BeeMarks swarm={swarm} work={work} wall={wall} />}
        {placing && (
          <g class="placing" aria-hidden="true">
            {live.map((p) => !placing.cells.has(p.key) && <polygon key={p.key} class="veil" points={WHOLE} transform={place(p.key)} />)}
            {previewed !== null && placing.cells.has(previewed) && (
              <g class="laid-down" data-laid-down={previewed} transform={place(previewed)}>
                <polygon points={CELL} />
                <WorkShape kind={placing.kind} />
              </g>
            )}
          </g>
        )}
      </svg>
      </div>
      <div class="map-tools">
        <PlanetLevels state={state} />
        {showsBeeline(state) && <BeelineReadout state={state} />}
        <PlayedTime state={state} />
        {onKeys && (
          <button type="button" class="fit keys-open" onClick={onKeys}>
            Keys
          </button>
        )}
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
      <span class="where"> in {within(shellOf(state))}</span>
    </span>
  );
}
