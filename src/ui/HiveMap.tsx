import { releaseCapture } from './drag';
import { ELEMENT_SYMBOL } from './format';
import { textPresentation } from './glyph';
import { StoneMark } from './Stone';
import { Lattice } from './Lattice';
import { centre, corners, drawnAs, MAP_FRAME, SIZE, type Drawn } from './mapGeometry';
import { FIT, viewBox as viewBoxOf } from './viewport';
import {
  CATALOGUE,
  cellsWithin,
  neighbours,
  ring,
  HIVE_RADIUS,
  PATHS,
  keyOf,
  PLANET_SYMBOL,
  shellAt,
  signInfo,
  signShellAt,
  SUPERNAL_POINTS,
  type ActivePath,
  type SupernalPoint,
  type CellState,
  type Element,
  type Content,
  type Hex,
  type Hive,
  type PathName,
  type Route,
} from '../engine/engine';

/**
 * Where a locked qliphah's sanctum or averse glyph stands, as an offset from
 * its centre: a small mark toward the hex's upper-right corner, so the lock
 * keeps the centre and the two never overlap.
 */
const CORNER: readonly [number, number] = [SIZE * 0.55 * Math.cos(-Math.PI / 3), SIZE * 0.55 * Math.sin(-Math.PI / 3)];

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
  /** The Supernals' points lit. */
  supernalsLit: readonly SupernalPoint[];
  /** The stages the current Stone has completed, engraved on the Heart's mark; null draws no mark. */
  stoneStages: number | null;
  cell: Hex;
  picked: boolean;
  inspected: boolean;
  available: boolean;
  onClick: () => void;
  onDragStart: () => void;
  onDrop: () => void;
}

function Cell({ hive, targetShare, supernalsLit, stoneStages, cell, picked, inspected, available, onClick, onDragStart, onDrop }: CellProps) {
  const k = keyOf(cell);
  const state = hive.cells[k]!;
  const drawn = drawnAs(hive, cell);
  const [x, y] = centre(cell);
  const content = drawn === 'open' ? hive.contents[k] : undefined;
  const closes = content?.kind === 'glyph' ? CATALOGUE[content.variety].closes : undefined;
  // The target is drawn selected, inset like a picked glyph, with its resistance bar.
  const targeted = drawn === 'sealed' && hive.target ? keyOf(hive.target) === k : false;
  return (
    <g
      class={`cell ${drawn === 'sealed' ? 'qliphah' : drawn}${targeted ? ' target' : ''}${picked ? ' picked' : ''}${inspected ? ' inspected' : ''}${available ? ' available' : ''}`}
      data-state={drawn}
      data-cell={k}
      data-available={available}
      data-inspected={inspected}
      data-content={content?.kind}
      aria-label={content?.kind === 'glyph' ? content.variety : content?.kind === 'sigil' ? content.sigil : LABEL[drawn]}
      onClick={onClick}
      onPointerDown={(e) => {
        releaseCapture(e);
        if (content) onDragStart();
      }}
      onPointerUp={onDrop}
    >
      <polygon class="outline" points={corners(x, y, SIZE * 0.94)} />
      {(picked || targeted) && <polygon class="inset" points={corners(x, y, SIZE * 0.78)} />}
      {drawn === 'heart' && <polygon class="engraved" points={corners(x, y, SIZE * 0.7)} />}
      {drawn === 'heart' && stoneStages !== null && <StoneMark x={x} y={y} r={SIZE * 0.45} stages={stoneStages} />}
      {drawn === 'open' && hive.crystals.includes(k) && <polygon class="crystal" points={corners(x, y, SIZE * 0.62)} />}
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
        <text class={`lock ${state.lock.toLowerCase()}`} x={x} y={y} text-anchor="middle" dominant-baseline="central">
          {ELEMENT_SYMBOL[state.lock]}
        </text>
      )}
      {content && <Mark x={x} y={y} content={content} />}
      {closes && <ClosedSides cell={cell} side={closes} />}
      {targeted && <Bar x={x} y={y} share={targetShare} />}
    </g>
  );
}

/** Whether a sealed cell's lock is drawn: every element's but Spirit's, which the Supernals' points stand for. */
const DRAWN_LOCKS: ReadonlySet<Element> = new Set(['Fire', 'Water', 'Air', 'Earth']);
const drawsLock = (state: Extract<CellState, { kind: 'sealed' }>): boolean => (state.lock ? DRAWN_LOCKS.has(state.lock) : false);

/**
 * A qliphah's sanctum or averse glyph, dim gold: at the centre, or, on a cell
 * whose lock keeps the centre, a small mark at the top corner (class
 * `corner`). `turned` draws it upside down about its own position.
 */
function SealedMark({ cls, x, y, corner, turned = false, children }: { cls: string; x: number; y: number; corner: boolean; turned?: boolean; children: string }) {
  const [gx, gy] = corner ? [x + CORNER[0], y + CORNER[1]] : [x, y];
  return (
    <text
      class={`${cls}${corner ? ' corner' : ''}`}
      x={gx.toFixed(2)}
      y={gy.toFixed(2)}
      transform={turned ? `rotate(180 ${gx.toFixed(2)} ${gy.toFixed(2)})` : undefined}
      text-anchor="middle"
      dominant-baseline="central"
    >
      {children}
    </text>
  );
}

/**
 * An averse shell's mark (#35, #45): its planet's or sign's glyph turned
 * upside down and dim, where a sanctum's stands upright. Gold only. On a
 * locked shell it is the small corner mark, the lock keeping the centre.
 */
function Averse({ hive, k, x, y, corner }: { hive: Hive; k: string; x: number; y: number; corner: boolean }) {
  const planet = shellAt(hive, k);
  const sign = signShellAt(hive, k);
  if (!planet && !sign) return null;
  return (
    <SealedMark cls="averse" x={x} y={y} corner={corner} turned>
      {planet ? PLANET_SYMBOL[planet] : textPresentation(signInfo(sign!).symbol)}
    </SealedMark>
  );
}

/** Width and height of the target's resistance bar, in SVG units. */
const BAR_WIDTH = SIZE * 0.9;
const BAR_HEIGHT = SIZE * 0.08;

/**
 * The target's thin resistance bar, under its mark: a faint outlined track,
 * and a heavier stroked line along its middle for the share of its resistance
 * absorbed (the Burin Rule: strokes, never fills).
 */
function Bar({ x, y, share }: { x: number; y: number; share: number }) {
  const left = x - BAR_WIDTH / 2;
  const top = y + SIZE * 0.62;
  const mid = top + BAR_HEIGHT / 2;
  return (
    <>
      <rect class="bar" x={left.toFixed(2)} y={top.toFixed(2)} width={BAR_WIDTH.toFixed(2)} height={BAR_HEIGHT.toFixed(2)} />
      {share > 0 && (
        <line class="bar-fill" x1={left.toFixed(2)} x2={(left + BAR_WIDTH * share).toFixed(2)} y1={mid.toFixed(2)} y2={mid.toFixed(2)} />
      )}
    </>
  );
}

/**
 * An active path: a faint line for each of its links between the linked
 * planets' glyphs, and its Hebrew letter at the midpoint of the first link.
 */
function PathLine({ path, onClick }: { path: ActivePath; onClick: () => void }) {
  const ends = path.links.map(([a, b]) => [centre(a), centre(b)] as const);
  const [first] = ends;
  if (first === undefined) return null;
  const [[ax, ay], [bx, by]] = first;
  return (
    <g class="path" data-path={path.path} aria-label={path.path} onClick={onClick}>
      {ends.map(([[x1, y1], [x2, y2]], i) => (
        <line key={i} x1={x1.toFixed(2)} y1={y1.toFixed(2)} x2={x2.toFixed(2)} y2={y2.toFixed(2)} />
      ))}
      <text
        class="letter"
        x={((ax + bx) / 2).toFixed(2)}
        y={((ay + by) / 2).toFixed(2)}
        text-anchor="middle"
        dominant-baseline="central"
      >
        {PATHS[path.path].letter}
      </text>
    </g>
  );
}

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
 * A route's phase, as a negative SMIL `begin`: an FNV-1a hash of its source
 * cell, mod its cycle, so routes don't set out together. Deterministic: no
 * clock, no randomness, the same markup every render.
 */
function phaseOf(source: Hex, cycleSeconds: number): string {
  let h = 0x811c9dc5;
  for (const ch of keyOf(source)) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  const ms = h % Math.round(cycleSeconds * 1000);
  return `-${(ms / 1000).toFixed(3)}s`;
}

/**
 * Qi in motion: along each route, one dot per step, coloured by the tint of
 * the qi leaving that step's cell (raw qi pale gold). The only hue on screen.
 * The steps' dots run as a relay, so each route shows one dot travelling from
 * its source to the Heart, changing colour as it is tinted, then fading out
 * and setting off again. Each route runs in its own phase. Stranded routes
 * have none.
 */
function Dots({ routes, still }: { routes: readonly Route[]; still: boolean }) {
  return (
    <g class="flow" aria-hidden="true">
      {routes.flatMap(({ source, cells, tints }) => {
        const steps = cells ? cells.length - 1 : 0;
        if (!cells || !tints || steps < 1) return [];
        const cycle = steps * STEP_SECONDS;
        // Shared by a dot's motion and its fade, so the two never drift apart.
        const timing = { dur: `${cycle.toFixed(1)}s`, begin: phaseOf(source, cycle), repeatCount: 'indefinite' };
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

/** The fitted view: the whole hive. */
const VIEW = viewBoxOf(FIT, MAP_FRAME);

/**
 * The hive as flat-top hexes: honey-gold strokes on near-black, qliphoth in
 * broken, dim, inverted strokes, and every cell beyond the arc's max radius
 * as unmapped darkness, ring 5 a darker Abyss once ♄ is unsealed. Hue is reserved for qi in motion, the route dots,
 * and for an element-locked qliphah's symbol, drawn in its element's hue.
 * A picked-up glyph is drawn inset, and the cells it can go to outlined clearly.
 */
export interface HiveMapProps {
  hive: Hive;
  /** The share of the target's resistance absorbed, 0 to 1; 0 with no target. */
  targetShare?: number;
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
  onCell: (cell: Hex) => void;
  /** Pressing on a placed glyph starts a drag of it. */
  onDragStart: (cell: Hex) => void;
  /** A drag was released over `cell`. */
  onDrop: (cell: Hex) => void;
  /** The routes qi is flowing along, drawn as moving dots; empty in tending. */
  routes: readonly Route[];
  /** The active paths, drawn as faint lines between their glyphs; empty in tending. */
  paths: readonly ActivePath[];
  /** A path's letter was clicked. */
  onPath: (path: PathName) => void;
  /** Reduced motion: each qi dot holds still midway along its step, where it otherwise moves. */
  still?: boolean;
  /** The map's `viewBox`, from its pan and zoom; the fitted view by default. */
  viewBox?: string;
}

export function HiveMap({ hive, targetShare = 0, supernalsLit = [], stoneStages = null, picked, inspected, available, onCell, onDragStart, onDrop, routes, paths, onPath, still = false, viewBox = VIEW }: HiveMapProps) {
  const pickedKey = picked && keyOf(picked);
  const inspectedKey = inspected && keyOf(inspected);
  return (
    <svg class="hive-map" viewBox={viewBox} role="img" aria-label="Hive">
      <Lattice hive={hive} />
      {cellsWithin(HIVE_RADIUS).map((c) => (
        <Cell
          key={keyOf(c)}
          hive={hive}
          targetShare={targetShare}
          supernalsLit={supernalsLit}
          stoneStages={stoneStages}
          cell={c}
          picked={keyOf(c) === pickedKey}
          inspected={keyOf(c) === inspectedKey}
          available={available(c)}
          onClick={() => onCell(c)}
          onDragStart={() => onDragStart(c)}
          onDrop={() => onDrop(c)}
        />
      ))}
      {paths.map((p) => (
        <PathLine key={p.path} path={p} onClick={() => onPath(p.path)} />
      ))}
      <Dots routes={routes} still={still} />
    </svg>
  );
}
