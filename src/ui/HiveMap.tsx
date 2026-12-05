import { releaseCapture } from './drag';
import { HexMark, type HeldMark } from './HeldGlyph';
import type { CellGains, PathsPreview } from './preview';
import { PathLine, pathsDrawn } from './mapPaths';
import { Decans } from './mapDecans';
import type { ActsOn } from './highlight';
import { ElementSymbol } from './ElementSymbol';
import { StoneMark } from './Stone';
import { Lattice } from './Lattice';
import { centre, corners, drawnAs, MAP_FRAME, SIZE, type Drawn } from './mapGeometry';
import { Averse, Fog, GainMark, SealedMark, Hatch, HATCH, HATCH_TARGET, Selection, Trace } from './mapMarks';
import { Dots, flowTop, Motes } from './mapMotion';
import { FIT, viewBox as viewBoxOf } from './viewport';
import { fmt, sub, ZERO, type Num } from '../engine/num';
import {
  CATALOGUE,
  cellsWithin,
  neighbours,
  ring,
  HIVE_RADIUS,
  keyOf,
  PLANET_SYMBOL,
  SUPERNAL_POINTS,
  type ActivePath,
  type SupernalPoint,
  type CellState,
  type Element,
  type Content,
  type CellKey,
  type HiveRates,
  type LitDecan,
  type Hex,
  type Hive,
  type Mote,
  type PathName,
  type Route,
  isTargetable,
} from '../engine/engine';


const LABEL: Record<Drawn, string> = {
  heart: 'Heart',
  open: 'Open cell',
  sealed: 'Qliphah',
  unmapped: 'Unmapped',
  abyss: 'Abyss',
};

/** Where each Supernal point stands, in degrees, as on the Tree: Kether above, Chokmah to the right, Binah to the left. */
const POINT_ANGLE: Readonly<Record<SupernalPoint, number>> = { Binah: 150, Chokmah: 30, Kether: -90 };

/**
 * The Supernals sanctum's mark: three dim points, the Supernal triad, in place
 * of a planet's glyph. Each brightens once lit (#36).
 */
function Supernals({ x, y, lit }: { x: number; y: number; lit: readonly SupernalPoint[] }) {
  const r = SIZE * 0.28;
  return (
    <>
      {SUPERNAL_POINTS.map((point) => {
        const deg = POINT_ANGLE[point];
        return (
          <circle
            key={point}
            class={lit.includes(point) ? 'supernal lit' : 'supernal'}
            data-point={point}
            cx={(x + r * Math.cos((deg * Math.PI) / 180)).toFixed(2)}
            cy={(y + r * Math.sin((deg * Math.PI) / 180)).toFixed(2)}
            r={(SIZE * 0.09).toFixed(2)}
          />
        );
      })}
    </>
  );
}

/** A placed glyph: its planetary symbol in gold, its variety name beneath. */
function Mark({ x, y, content }: { x: number; y: number; content: Content }) {
  if (content.kind !== 'glyph') {
    return (
      <text class="glyph" x={x} y={y} text-anchor="middle" dominant-baseline="central">
        ◇
      </text>
    );
  }
  return (
    <>
      <text class="glyph" x={x} y={y - SIZE * 0.12} text-anchor="middle" dominant-baseline="central">
        {PLANET_SYMBOL[content.planet]}
      </text>
      <text class="variety" x={x} y={y + SIZE * 0.55} text-anchor="middle" dominant-baseline="central">
        {content.variety}
      </text>
    </>
  );
}

/**
 * A closing glyph's closed sides, where routes may not pass: a short stroke on
 * each hex edge it shares with a cell of its own ring (Kronos, `along`), with
 * a cell of another ring (Shabbathai, `across`), or with a cell of the ring
 * inward of it, the Heart from ring 1 (Kaiwan, `inward`).
 */
function ClosedSides({ cell, side }: { cell: Hex; side: 'along' | 'across' | 'inward' }) {
  const [x, y] = centre(cell);
  const half = SIZE * 0.4;
  return (
    <>
      {neighbours(cell)
        .filter((n) => (side === 'inward' ? ring(n) < ring(cell) : (ring(n) === ring(cell)) === (side === 'along')))
        .map((n) => {
          const [nx, ny] = centre(n);
          // The edge's midpoint lies halfway to the neighbour's centre; the edge runs across that line.
          const [mx, my] = [(x + nx) / 2, (y + ny) / 2];
          const len = Math.hypot(nx - x, ny - y);
          const [dx, dy] = [(-(ny - y) / len) * half, ((nx - x) / len) * half];
          return (
            <line key={keyOf(n)} class="closed" x1={(mx - dx).toFixed(2)} y1={(my - dy).toFixed(2)} x2={(mx + dx).toFixed(2)} y2={(my + dy).toFixed(2)} />
          );
        })}
    </>
  );
}

interface CellProps {
  hive: Hive;
  /** The share of the target's resistance absorbed, 0 to 1. */
  targetShare: number;
  /** Qi each qliphah has absorbed towards its resistance, keyed by cell. */
  absorbed: Readonly<Record<CellKey, Num>>;
  /** The Supernals' points lit. */
  supernalsLit: readonly SupernalPoint[];
  /** The stages the current Stone has completed, engraved on the Heart's mark; null draws no mark. */
  stoneStages: number | null;
  cell: Hex;
  picked: boolean;
  inspected: boolean;
  available: boolean;
  /** While a glyph is held (#204): the honey/s change placing it here would make, if it may go here; and whether this is the best cell. */
  gain: Num | undefined;
  best: boolean;
  /** A click, `touch` when the press that made it was a touch. */
  onClick: (touch: boolean) => void;
  /** A double-click, which targets a qliphah that may be targeted (spec 15) and picks up a glyph or sigil (spec 16). */
  onDoubleClick: () => void;
  onDragStart: () => void;
  onDrop: () => void;
  onHover: () => void;
  /** The pointer leaving the cell, so a gap between hexes previews nothing. */
  onLeave: () => void;
  /** While a readout is hovered (spec 18): `acts` for a glyph it acts on, `carries` for a cell of a route through one; else null. */
  acting: 'acts' | 'carries' | null;
}

/** The pointer type of the last press on a cell, so its click knows a tap from a mouse's click. */
let pressedBy = '';

function Cell({ hive, targetShare, absorbed, supernalsLit, stoneStages, cell, picked, inspected, available, gain, best, onClick, onDoubleClick, onDragStart, onDrop, onHover, onLeave, acting }: CellProps) {
  const k = keyOf(cell);
  const state = hive.cells[k]!;
  const drawn = drawnAs(hive, cell);
  const [x, y] = centre(cell);
  const content = drawn === 'open' ? hive.contents[k] : undefined;
  const closes = content?.kind === 'glyph' ? CATALOGUE[content.variety].closes : undefined;
  // The target is drawn inset like a picked glyph, denser hatched, its absorbed share traced round its outline.
  const targeted = drawn === 'sealed' && hive.target ? keyOf(hive.target) === k : false;
  // Unmapped cells lie under fog, inert: no click, no drag, no drop (spec 10).
  const inert = drawn === 'unmapped';
  // Every targetable qliphah shows what is left of its resistance.
  const left = drawn === 'sealed' && state.kind === 'sealed' && isTargetable(hive, cell) ? sub(state.resistance, absorbed[k] ?? ZERO) : null;
  // An element-locked qliphah's broken stroke takes its element's hue, as its symbol does (#93).
  const locked = drawn === 'sealed' && state.kind === 'sealed' && drawsLock(state) && state.lock ? ` locked ${state.lock.toLowerCase()}` : '';
  return (
    <g
      class={`cell ${drawn === 'sealed' ? 'qliphah' : drawn}${locked}${targeted ? ' target' : ''}${picked ? ' picked' : ''}${inspected ? ' inspected' : ''}${available ? ' available' : ''}${best ? ' best' : ''}${acting ? ` ${acting}` : ''}`}
      data-state={drawn}
      data-cell={k}
      data-available={available}
      data-inspected={inspected}
      data-content={content?.kind}
      aria-label={content?.kind === 'glyph' ? content.variety : content?.kind === 'sigil' ? content.sigil : LABEL[drawn]}
      onClick={inert ? undefined : () => onClick(pressedBy === 'touch')}
      onDblClick={inert ? undefined : onDoubleClick}
      onPointerDown={
        inert
          ? undefined
          : (e) => {
              pressedBy = e.pointerType;
              releaseCapture(e);
              if (content) onDragStart();
            }
      }
      onPointerUp={inert ? undefined : onDrop}
      // Hover is a mouse's or pen's: a held glyph previews the cell under it, never on touch.
      onPointerEnter={(e) => e.pointerType !== 'touch' && onHover()}
      onPointerLeave={onLeave}
    >
      <polygon class="outline" points={corners(x, y, SIZE * 0.94)} />
      {drawn === 'sealed' && <Hatch x={x} y={y} spacing={targeted ? HATCH_TARGET : HATCH} />}
      {(picked || targeted) && <polygon class="inset" points={corners(x, y, SIZE * 0.78)} />}
      {drawn === 'heart' && <polygon class="engraved" points={corners(x, y, SIZE * 0.7)} />}
      {drawn === 'heart' && stoneStages !== null && <StoneMark x={x} y={y} r={SIZE * 0.45} stages={stoneStages} />}
      {drawn === 'open' && hive.crystals.includes(k) && <polygon class="crystal" points={corners(x, y, SIZE * 0.62)} />}
      {/* A warded qliphah (the Wards vow, #197): an unbroken inner hex inside its broken stroke. */}
      {drawn === 'sealed' && state.kind === 'sealed' && state.ward && <polygon class="ward" points={corners(x, y, SIZE * 0.66)} />}
      {/* Visible from the start of Citrinitas, on the Abyss before the swarms have paid enough to map it (#31). */}
      {((drawn === 'sealed' && state.kind === 'sealed' && state.sanctum === 'Supernals') || (drawn === 'abyss' && hive.sanctums.Supernals === k)) && <Supernals x={x} y={y} lit={supernalsLit} />}
      {/* One mark at the centre: a sanctum's planet, else a shell's averse glyph, else the lock. A drawn lock keeps the centre, the glyph moved to the corner. */}
      {drawn === 'sealed' && state.kind === 'sealed' && state.sanctum && state.sanctum !== 'Supernals' && (
        <SealedMark cls="sanctum" x={x} y={y} corner={drawsLock(state)}>
          {PLANET_SYMBOL[state.sanctum]}
        </SealedMark>
      )}
      {drawn === 'sealed' && state.kind === 'sealed' && <Averse hive={hive} k={k} x={x} y={y} corner={drawsLock(state)} />}
      {/* The Supernals' Spirit lock is their mark: Spirit's hue stays on Spirit qi alone. */}
      {drawn === 'sealed' && state.kind === 'sealed' && drawsLock(state) && state.lock && (
        <text class="lock" x={x} y={y} text-anchor="middle" dominant-baseline="central">
          <ElementSymbol element={state.lock} svg />
        </text>
      )}
      {content && <Mark x={x} y={y} content={content} />}
      {closes && <ClosedSides cell={cell} side={closes} />}
      {left && (
        <text class="resistance" x={x.toFixed(2)} y={(y + SIZE * 0.55).toFixed(2)} text-anchor="middle" dominant-baseline="central">
          {fmt(left)}
        </text>
      )}
      {targeted && targetShare > 0 && <Trace x={x} y={y} share={targetShare} />}
      <GainMark x={x} y={y} gain={gain} best={best} />
    </g>
  );
}

/** Whether a sealed cell's lock is drawn: every element's but Spirit's, which the Supernals' points stand for. */
const DRAWN_LOCKS: ReadonlySet<Element> = new Set(['Fire', 'Water', 'Air', 'Earth']);
const drawsLock = (state: Extract<CellState, { kind: 'sealed' }>): boolean => (state.lock ? DRAWN_LOCKS.has(state.lock) : false);

/** No path highlighted. */
const NONE: ReadonlySet<PathName> = new Set();

/** How far above a ghost's centre its honey/s change sits, as a share of a cell's size: between the glyph and the hex's top edge. */
const GHOST_GAIN_RISE = 0.62;

/** The fitted view: the whole hive. */
const VIEW = viewBoxOf(FIT, MAP_FRAME);

/**
 * The hive as flat-top hexes: honey-gold strokes on near-black, qliphoth in
 * broken, dim, inverted strokes, and every cell beyond the arc's max radius
 * as unmapped darkness, ring 5 a darker Abyss once ♄ is unsealed. Hue is reserved for qi in motion, the route dots,
 * and for an element-locked qliphah's broken stroke and symbol, drawn in its element's hue.
 * A picked-up glyph is drawn inset, and the cells it can go to outlined clearly.
 */
export interface HiveMapProps {
  hive: Hive;
  /** What maps the fog (spec 14), shown on hovering it; none leaves the fog inert. */
  fogReadout?: string | null;
  /** A click on the fog as a whole, opening its readout. */
  onFog?: () => void;
  /** The share of the target's resistance absorbed, 0 to 1; 0 with no target. */
  targetShare?: number;
  /** Qi each qliphah has absorbed towards its resistance, keyed by cell, for the remaining resistance shown in each targetable cell; none by default. */
  absorbed?: Readonly<Record<CellKey, Num>>;
  /** The glyphs diverting into the target, drawn as motes travelling into it; none in tending. */
  motes?: readonly Mote[];
  /** The Supernals' points lit (#36), brightened on their mark; none by default. */
  supernalsLit?: readonly SupernalPoint[];
  /** The stages the current Stone has completed (#52), its mark drawn at the Heart from the crossing; null (the default) draws none. */
  stoneStages?: number | null;
  /** The cell whose glyph is picked up, shown inset, or null. */
  picked: Hex | null;
  /** The cell shown in the Inspector, marked on the map, or null. */
  inspected: Hex | null;
  /** Whether a picked glyph could go to `cell`; such cells get a clear outline. */
  available: (cell: Hex) => boolean;
  /** A click on `cell`, `touch` when it was a tap. */
  onCell: (cell: Hex, touch: boolean) => void;
  /** A double-click on `cell`: it targets a qliphah (spec 15) and picks up a glyph or sigil (spec 16). */
  onTarget?: (cell: Hex) => void;
  /** Pressing on a placed glyph starts a drag of it. */
  onDragStart: (cell: Hex) => void;
  /** A drag was released over `cell`. */
  onDrop: (cell: Hex) => void;
  /** The routes qi is flowing along, drawn as moving dots; empty in tending. */
  routes: readonly Route[];
  /** The qi through each cell (`HiveRates.byCell`): sizes the route dots and shows the drain (spec 18); none by default. */
  byCell?: HiveRates['byCell'];
  /** The active paths, of which only the highlighted are drawn (spec 13). */
  paths: readonly ActivePath[];
  /** The decans lit on the hive (#208), each drawn through its shape; none by default. */
  decans?: readonly LitDecan[];
  /** The paths highlighted, drawn in the highlight; none by default, so no path is drawn. */
  highlighted?: ReadonlySet<PathName>;
  /** What a hovered readout acts on (spec 18): its glyphs and routes drawn at full strength, the rest dimmed; null by default. */
  actsOn?: ActsOn | null;
  /** A path's letter was clicked. */
  onPath: (path: PathName) => void;
  /**
   * The held glyph's preview over a cell (spec 12, spec 13): every path it
   * would be on drawn in the highlight, those it would break dashed and faint; none by default.
   */
  preview?: PathsPreview | null;
  /** A held glyph snapped into a cell it may go to (spec 13), drawn there as a ghost placement; none by default. */
  ghost?: { readonly cell: Hex; readonly mark: HeldMark } | null;
  /** While a glyph is held (#204): each free cell's honey/s change, the snapped cell's drawn on its ghost; none by default. */
  gains?: CellGains | null;
  /** A mouse or pen moved over `cell`, or off the map (null). */
  onHover?: (cell: Hex | null) => void;
  /** Reduced motion: each qi dot holds still midway along its step, where it otherwise moves, and no motes travel. */
  still?: boolean;
  /** The map's `viewBox`, from its pan and zoom; the fitted view by default. */
  viewBox?: string;
}

export function HiveMap({ hive, fogReadout = null, onFog, targetShare = 0, absorbed = {}, motes = [], supernalsLit = [], stoneStages = null, picked, inspected, available, onCell, onTarget, onDragStart, onDrop, routes, byCell = {}, paths, decans = [], highlighted = NONE, actsOn = null, onPath, preview = null, ghost = null, gains = null, onHover, still = false, viewBox = VIEW }: HiveMapProps) {
  const drawnPaths = pathsDrawn(paths, highlighted, preview);
  const pickedKey = picked && keyOf(picked);
  const inspectedKey = inspected && keyOf(inspected);
  const ghostKey = ghost && keyOf(ghost.cell);
  // One scale for every dot; while a readout is hovered, the routes it does not act on dim.
  const top = flowTop(routes, byCell);
  const bright: Route[] = [];
  const dimmed: Route[] = [];
  for (const r of routes) (!actsOn || actsOn.routes.has(keyOf(r.source)) ? bright : dimmed).push(r);
  return (
    <svg class={`hive-map${actsOn ? ' acting' : ''}`} viewBox={viewBox} role="img" aria-label="Hive" onPointerLeave={() => onHover?.(null)}>
      <Lattice hive={hive} />
      <Fog hive={hive} readout={fogReadout} {...(onFog && { onFog })} />
      {cellsWithin(HIVE_RADIUS).map((c) => (
        <Cell
          key={keyOf(c)}
          hive={hive}
          targetShare={targetShare}
          absorbed={absorbed}
          supernalsLit={supernalsLit}
          stoneStages={stoneStages}
          cell={c}
          picked={keyOf(c) === pickedKey}
          inspected={keyOf(c) === inspectedKey}
          available={available(c)}
          gain={keyOf(c) === ghostKey ? undefined : gains?.byCell.get(keyOf(c))}
          best={gains?.best.has(keyOf(c)) ?? false}
          onClick={(touch) => onCell(c, touch)}
          onDoubleClick={() => onTarget?.(c)}
          onDragStart={() => onDragStart(c)}
          onDrop={() => onDrop(c)}
          onHover={() => onHover?.(c)}
          onLeave={() => onHover?.(null)}
          acting={actsOn?.glyphs.has(keyOf(c)) ? 'acts' : actsOn?.carries.has(keyOf(c)) ? 'carries' : null}
        />
      ))}
      {/* Lit decans over the cells, beneath the ghost, the paths and the qi (#208). */}
      <Decans decans={decans} />
      {ghost && (
        <g class="held-ghost" data-cell={keyOf(ghost.cell)} aria-hidden="true">
          <HexMark x={centre(ghost.cell)[0]} y={centre(ghost.cell)[1]} mark={ghost.mark} />
          {/* The snapped cell's honey/s change (#204), above the glyph, where the cell's own label would sit under it. */}
          <GainMark x={centre(ghost.cell)[0]} y={centre(ghost.cell)[1] - SIZE * GHOST_GAIN_RISE} gain={gains?.byCell.get(ghostKey!)} best={false} />
        </g>
      )}
      {/* Paths are drawn on highlight alone (spec 13): a held glyph's preview, then whatever else is highlighted. */}
      {drawnPaths.map(({ path, as }) => (
        <PathLine key={path.path} path={path} as={as} onClick={as === 'highlight' ? () => onPath(path.path) : undefined} />
      ))}
      {/* While a readout is hovered, the qi of the routes it does not act on dims (spec 18); both halves sized on one scale. */}
      {dimmed.length > 0 && (
        <g class="dimmed">
          {/* A drained cell on both halves drains on the bright one. */}
          <Dots hive={hive} routes={dimmed} byCell={byCell} top={top} still={still} drawnElsewhere={actsOn?.carries} />
        </g>
      )}
      <Dots hive={hive} routes={bright} byCell={byCell} top={top} still={still} />
      {!still && hive.target && motes.length > 0 && <Motes motes={motes} target={hive.target} />}
      {/* The selection: outside every cell's group, so a dimmed qliphah's never dims it. */}
      {inspected && <Selection cell={inspected} />}
    </svg>
  );
}
