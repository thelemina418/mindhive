/**
 * The map (spec 02, Drawing it): the hive and the shell on one plate, drawn at
 * the shell's own grid (spec 06). It fills the room the layout gives it and
 * opens fitted to the shell's whole ground, her heart in view; the wheel or a
 * pinch zooms and a drag pans, in every mode of play, and `Fit` glides back
 * (`viewport.ts`, `mapNavigation.ts`). The view is never saved, and a drag
 * never counts as a click on a cell.
 * The hive's ground is beeswax comb, soft-walled cells; the shell's one
 * unbroken mass in her hue, darkening with depth, her sigil cut large through
 * it, so the hive erases it as it takes her ground (`sigils.ts`). A deposit is
 * pitted, a building a brood-dark silhouette, a site the same in outline
 * only (spec 04, Placement and sites; `mapArt.tsx`). Along the front,
 * each cell walls the edges where the sides meet, as long as its hold; the
 * hive's teeth bite in across a struck cell's walls, and hers across the
 * hive's only where she presses past its recovery (#319). Over it all, the bees as tiered
 * marks (`marks.ts`), and the flourishes (`flourish.ts`). Clicking a cell
 * selects it for the Inspector (or ends a building's move, `onCell`). In
 * tending a drag that starts on a building or site carries it to the cell it
 * is let go on (`carries`, `onCarry`); a drag anywhere else pans.
 * Pointing at a cell with a mouse previews it (`pointed`, #302; DESIGN.md,
 * The Pointing Rule): a copy of it is drawn over its neighbours, lifted, with
 * the bright outline of a selected cell, and the cells the Inspector's cell
 * acts on (`related`) are lightly marked. A touch never points: the tapped
 * cell keeps its bright outline, unlifted.
 * Cells and marks carry data attributes (`data-cell`, `data-notches`,
 * `data-struck` on a cell the hive strikes now; `data-mark`, `data-post`,
 * `data-at`, `data-x`, `data-y`) for `npm run measure -- --record`.
 * On a phone the map's box takes the formation's own aspect (`--aspect`,
 * frame.css; #319), so its height changes only between shells.
 * In the bivouac the map is drawn faint (`faint`): the chosen shell's ground as
 * the attempt will find it, with no bees and no front.
 */
import type { Signal } from '@preact/signals';
import { useEffect, useId, useRef } from 'preact/hooks';
import { affects, depthOf, front, fullShellHold, HEART, heartOf, hiveFront, mapCells, neighbours, levelIn, notches, rallyInEffect, related, shellOf, shellRecoveryOn, strikes, warmth, warmthAt, type BuildingKind, type GameState, type Shell } from '../engine/engine';
import { cellLine } from './inspect';
import { edgeTo, flourish, type Flourishes } from './flourish';
import { centre, centreOf, R } from './geometry';
import { BeeFigure, Building, hex, HiveHeart, Pits, ShellHeart, Sigil, Walls, type Contest } from './mapArt';
import { FlourishMark } from './MapFlourish';
import { FrontMarks } from './FrontMarks';
import { markPoint, settle, type Swarm } from './marks';
import { glideTo, navigationFor, navigationRef } from './mapNavigation';
import { heartFill, lookOf, shellDark, shellFill } from './sigils';
import { FIT, viewBox, type Frame, type Viewport } from './viewport';

const COMB = hex(0.88);
const MASS = hex(1);
const SEAM = hex(0.985);
const PICKED = hex(0.9);
/** A cell the Inspector's cell acts on: a light line inside it. */
const NEAR = hex(0.78);

const PAD = R * 1.2;

/** The fitted frame: every cell of `shell`'s formation, padded, so all her ground and her heart are always in it; a gap is drawn as nothing. */
function frameOf(shell: Shell): Frame {
  const places = mapCells(shell);
  const xs = places.map((p) => centre(p).x);
  const ys = places.map((p) => centre(p).y);
  return { bounds: { x: Math.min(...xs) - PAD, y: Math.min(...ys) - PAD, width: Math.max(...xs) - Math.min(...xs) + 2 * PAD, height: Math.max(...ys) - Math.min(...ys) + 2 * PAD } };
}

/** Where her sigil is cut through her ground, and how large: on her half of the formation's bounds, centred on them top to bottom, about as tall as them. */
function watermark(shell: Shell): { x: number; y: number; size: number } {
  const places = mapCells(shell).map(centre);
  const xs = places.map((p) => p.x);
  const ys = places.map((p) => p.y);
  const [lo, hi] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  return { x: lo + (hi - lo) * 0.62, y: (top + bottom) / 2 + R * 0.2, size: Math.min((bottom - top + 2 * R) * 0.7, (hi - lo) * 0.6) };
}

const at = (key: string) => {
  const c = centreOf(key);
  return `translate(${c.x.toFixed(2)} ${c.y.toFixed(2)})`;
};

/** The rally marker (spec 04, Orders): a small pennant on a staff. `data-rally` marks it for tests. */
function Rally({ ghost = false }: { ghost?: boolean }) {
  return (
    <g class="rally" data-rally={ghost ? undefined : 'true'}>
      <line x1={-2.5} y1={5.5} x2={-2.5} y2={-6} />
      <polygon points="-2.5,-6 4,-3.5 -2.5,-1" />
    </g>
  );
}


/** Whether the player asks for reduced motion: the marks don't drift, and the flourishes are instant swaps (map.css). */
const still = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  /** The cell a mouse points at, previewed in the Inspector, or null: UI state, never saved. Never set by a touch. */
  pointed: Signal<string | null>;
  /** Whether a drag that starts on cell `key` carries what is on it, instead of panning. None carried when not given. */
  carries?: (key: string) => boolean;
  /** What a carry does once let go on another cell. */
  onCarry?: (from: string, to: string) => void;
  /** The kind the buildings panel has armed to place, or null: the pointed cell previews what it would act on. */
  armed?: BuildingKind | null;
}

export function ShellMap({ state, selected, wall, onCell = (key) => (selected.value = key), faint = false, viewport, pointed, carries, onCarry, armed = null }: ShellMapProps) {
  const now = wall();
  const swarmRef = useRef<Swarm | null>(null);
  // No hive has landed in the bivouac: no marks are settled, and none are kept for the attempt.
  const swarm = (swarmRef.current = faint ? null : settle(swarmRef.current, state, now / 1000));
  const flourishRef = useRef<Flourishes | null>(null);
  const flourishes = (flourishRef.current = faint ? null : flourish(flourishRef.current, state, now));
  const clip = `her-ground-${useId()}`;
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
  const deepest = Math.max(...places.map((p) => depthOf(shell, p.key)));
  // Her heart is her darkest; the rest of her ground darkens with depth.
  const fill = (key: string) => (key === heart ? heartFill(look.hue) : shellFill(look.hue, (depthOf(shell, key) - 2) / Math.max(1, deepest - 2)));
  // The marker in effect: none on Choronzon, who scatters it, so none is drawn.
  const rally = rallyInEffect(state);
  const onFront = new Set(faint ? [] : front(state));
  const hiveOnFront = new Set(faint ? [] : hiveFront(state));
  const struck = faint ? {} : strikes(state);
  const heat = warmth(state);
  const rising = new Set(flourishes?.running.filter((f) => f.kind === 'raised').map((f) => f.key));
  /** A front cell's contest, or null off the front. */
  const contest = (key: string): Contest | null => {
    const cell = cells[key]!;
    const faces = (side: 'hive' | 'shell') => neighbours(shell, key).filter((n) => cells[n]?.side === side).map((n) => edgeTo(key, n));
    if (onFront.has(key)) {
      const strike = struck[key];
      return { share: cell.hold.toNumber() / fullShellHold(shell, key).toNumber(), count: strike === undefined ? 0 : notches(strike, shellRecoveryOn(state, key)), faces: faces('hive') };
    }
    // Nothing strikes the hive's ground across an edge (#340): its wall stands full, with no teeth. Her husks strike its walls of wax instead, written by FrontMarks (#344).
    if (hiveOnFront.has(key)) return { share: 1, count: 0, faces: faces('shell') };
    return null;
  };
  const herGround = places.filter((p) => cells[p.key]?.side === 'shell');
  const mark = watermark(shell);
  const quiet = still();
  const lift = pointed.value !== null && cells[pointed.value] ? pointed.value : null;
  // What the Inspector's cell acts on: the pointed cell's, else the selected one's. The bivouac's map has no front and no buildings at work.
  const inspected = lift ?? (selected.value !== null && cells[selected.value] ? selected.value : null);
  // With a kind armed to place, the pointed cell marks what that kind would act on from it (#302, #303).
  const marked = faint ? [] : armed && lift ? affects(state, armed, lift) : inspected === null ? [] : related(state, inspected);
  /** A cell's ground, placed by `transform`: comb on the hive's, her mass (with its seam) on hers. */
  const ground = (key: string, side: 'hive' | 'shell', transform?: string) => {
    // The Heart is the one painted cell (map.css).
    if (side === 'hive') return <polygon key={key} class={key === HEART ? 'ground comb painted' : 'ground comb'} transform={transform} points={COMB} />;
    const f = fill(key);
    return (
      <g key={key} class="ground mass" transform={transform}>
        <polygon points={MASS} style={{ fill: f, stroke: f }} />
        <polygon class="seam" points={SEAM} />
      </g>
    );
  };
  /** A cell's marks over its ground. A `ghost` (the lifted copy) carries no data attributes and never rises. */
  const marks = (key: string, ghost: boolean) => {
    const cell = cells[key]!;
    const c = faint ? null : contest(key);
    const building = state.buildings[key];
    const site = state.sites[key];
    return (
      <>
        <Pits yield={cell.yield} />
        {key === HEART && <HiveHeart />}
        {key === heart && <ShellHeart strokes={look.sigil} fallen={cell.side === 'hive'} />}
        {c && <Walls {...c} />}
        {building && <Building kind={building} rising={!ghost && rising.has(key)} ghost={ghost} />}
        {site && <Building kind={site} site ghost={ghost} />}
        {rally === key && <Rally ghost={ghost} />}
        {(ghost || selected.value === key) && <polygon class="picked" points={PICKED} />}
      </>
    );
  };
  return (
    <>
      <svg
        ref={navigationRef(nav)}
        class={faint ? 'map faint' : 'map'}
        viewBox={viewBox(viewport.value, frame)}
        role="group"
        aria-label="The map"
        onPointerLeave={() => (pointed.value = null)}
        data-shell={shell.id}
        style={{ '--shell': look.hue, '--shell-dark': shellDark(look.hue), '--aspect': `${frame.bounds.width.toFixed(2)} / ${frame.bounds.height.toFixed(2)}` }}
      >
        <defs>
          <clipPath id={clip}>
            {herGround.map((p) => (
              <polygon key={p.key} transform={at(p.key)} points={MASS} />
            ))}
          </clipPath>
          <clipPath id={`${clip}-lift`}>
            <polygon points={MASS} />
          </clipPath>
        </defs>
        <g class="grounds">
          {places.map((p) => {
            const cell = cells[p.key];
            return cell ? ground(p.key, cell.side, at(p.key)) : null;
          })}
        </g>
        {/* Her sigil, cut through her ground: erased as the hive takes it. */}
        <g class="watermark" clip-path={`url(#${clip})`}>
          <g transform={`translate(${mark.x.toFixed(2)} ${mark.y.toFixed(2)})`}>
            <Sigil strokes={look.sigil} size={mark.size} width={2.2} />
          </g>
        </g>
        {places.map((p) => {
          const cell = cells[p.key];
          if (!cell) return null;
          const held = cell.side === 'hive';
          const c = faint ? null : contest(p.key);
          // A held cell's level and warmth, plainly (spec 02, The tended hive, Seen on the map): the redraw is its own ticket (#345).
          const level = held && p.key !== HEART && !faint ? levelIn(state.levels, p.key) : null;
          const warm = level === null ? null : warmthAt(heat, p.key).toFixed(2);
          return (
            <g
              key={p.key}
              data-cell={p.key}
              data-notches={c?.count ?? 0}
              data-struck={onFront.has(p.key) && (struck[p.key] ?? 0) > 0 ? 'true' : undefined}
              data-level={level ?? undefined}
              data-warmth={warm ?? undefined}
              class={held ? 'cell held' : 'cell shell'}
              transform={at(p.key)}
              role="button"
              aria-label={cellLine(state, p.key)}
              aria-pressed={selected.value === p.key}
              onClick={() => onCell(p.key)}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') pointed.value = p.key;
              }}
            >
              <polygon class="hit" points={MASS} />
              {level !== null && (
                <text class="cell-level" y={-4.6} aria-hidden="true">
                  {`${level} · ${warm}`}
                </text>
              )}
              {marks(p.key, false)}
            </g>
          );
        })}
        <FrontMarks state={state} shell={shell} faint={faint} />
        {marked.length > 0 && (
          <g class="related" aria-hidden="true">
            {marked.map((key) => (
              <polygon key={key} class={cells[key]!.side === 'hive' ? 'held' : 'shell'} data-related={key} transform={at(key)} points={NEAR} />
            ))}
          </g>
        )}
        {/* The pointed cell, drawn again over its neighbours and lifted (map.css); it takes no pointer, so the cells beneath still do. */}
        {lift && (
          <g key={lift} class={cells[lift]!.side === 'hive' ? 'lifted held' : 'lifted shell'} data-pointed={lift} transform={at(lift)} aria-hidden="true">
            <g class="lift">
              {ground(lift, cells[lift]!.side)}
              {cells[lift]!.side === 'shell' && (
                <g class="watermark" clip-path={`url(#${clip}-lift)`}>
                  <g transform={`translate(${(mark.x - centreOf(lift).x).toFixed(2)} ${(mark.y - centreOf(lift).y).toFixed(2)})`}>
                    <Sigil strokes={look.sigil} size={mark.size} width={2.2} />
                  </g>
                </g>
              )}
              {marks(lift, true)}
            </g>
          </g>
        )}
        {flourishes && (
          <g class="flourishes" aria-hidden="true">
            {flourishes.running.map((f) => (
              <FlourishMark key={f.id} f={f} at={at(f.key)} was={f.kind === 'taken' ? fill(f.key) : null} sigil={look.sigil} />
            ))}
          </g>
        )}
        {swarm && (
          <g class="bees" aria-hidden="true">
            {swarm.marks.map((m) => {
              const { x, y } = markPoint(m, swarm.at, quiet);
              return (
                <g key={m.id} class={`bee ${m.caste} t${m.tier}`} data-mark={m.id} data-post={m.post} data-at={m.cell} data-x={x.toFixed(2)} data-y={y.toFixed(2)} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
                  <BeeFigure caste={m.caste} tier={m.tier} />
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
