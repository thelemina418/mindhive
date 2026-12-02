import { arcOf, arcPaths, hiveRates, isAnchor, PATHS, type GameState, type Anchor, type PathEnd, type PathName } from '../engine/engine';
import { endLabel } from './format';
import { pathNow } from './inspectReadouts';

/** Where each sephirah stands on the Tree, in grid units: the middle pillar at x 0, Kether at the top. */
const SEPHIRAH_AT: Readonly<Record<PathEnd, readonly [number, number]>> = {
  Kether: [0, 0],
  Chokmah: [1, 1],
  Saturn: [-1, 1],
  Jupiter: [1, 3],
  Mars: [-1, 3],
  Sun: [0, 4],
  Venus: [1, 5],
  Mercury: [-1, 5],
  Moon: [0, 6],
  Malkuth: [0, 7],
};

/** Where along its line a path's letter sits, from its first end: the midpoint, but Samekh's, whose midpoint is Peh's. */
const letterAt = (path: PathName): number => (path === 'Samekh' ? 0.72 : 0.5);

/** Grid unit and margin, in diagram units. */
const U = 34;
const M = 16;
/** Side margin: room for an anchor's label beside its sephirah. */
const SIDE = 44;
const X = (gx: number) => SIDE + U + gx * U;
const Y = (gy: number) => M + gy * U;
const RADIUS = 9;

/** Which side of its sephirah an anchor's name is set: Kether's and Malkuth's to the left, Chokmah's to the right, away from the lines. */
const ANCHOR_SIDE: Readonly<Record<Anchor, -1 | 1>> = { Kether: -1, Chokmah: 1, Malkuth: -1 };

/** Where a path is on the Tree now: active in the layout, possible in this arc, or locked to a later one. */
export type TreePathState = 'lit' | 'possible' | 'locked';

/** A revealed path's one line on hover (spec 14): `ל Lamed · Justice — Locked qliphoth take other qi at 25%`. */
export const pathHoverLine = (path: PathName): string => {
  const { letter, trump, effect } = PATHS[path];
  return `${letter} ${path} · ${trump} — ${effect}`;
};

/** The id of a revealed path's row under the Tree, which a click on the Tree scrolls to. */
const rowId = (path: PathName) => `tree-path-${path}`;

/** Brings a revealed path's row under the Tree into view (spec 15). */
const scrollToRow = (path: PathName): void => {
  if (typeof document === 'undefined') return;
  document.getElementById(rowId(path))?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
};

/** The revealed paths, in the Tree's order: each has been active once, so each has appeared. */
const revealedPaths = (state: GameState): PathName[] => (Object.keys(PATHS) as PathName[]).filter((p) => state.grimoire.appeared.includes(p));

export interface TreeOfLifeProps {
  state: GameState;
}

/**
 * The Tree of Life (spec 12, Paths in view): the ten sephiroth and the 22
 * paths, engraved gold on ground. A lit path is full gold, a possible one
 * faint, a locked one faint and broken. A revealed path scrolls to its row
 * under the Tree.
 */
export function TreeOfLife({ state }: TreeOfLifeProps) {
  const lit = new Set(hiveRates(state).paths.map((p) => p.path));
  const possible = new Set(arcPaths(arcOf(state)));
  const stateOf = (path: PathName): TreePathState => (lit.has(path) ? 'lit' : possible.has(path) ? 'possible' : 'locked');
  const width = 2 * SIDE + 2 * U;
  const height = 2 * M + 7 * U;
  return (
    <svg class="diagram tree" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="The Tree of Life">
      {(Object.keys(PATHS) as PathName[]).map((path) => {
        const { ends, letter } = PATHS[path];
        const [ax, ay] = SEPHIRAH_AT[ends[0]];
        const [bx, by] = SEPHIRAH_AT[ends[1]];
        const at = stateOf(path);
        // A path never yet active is unrevealed: it keeps its effect to itself.
        const revealed = state.grimoire.appeared.includes(path);
        return (
          <g key={path} class={`tree-path ${at}`} data-tree-path={path} role="button" aria-label={`${letter} ${path} · ${at}`} onClick={() => revealed && scrollToRow(path)}>
            {revealed && <title>{pathHoverLine(path)}</title>}
            <line x1={X(ax)} y1={Y(ay)} x2={X(bx)} y2={Y(by)} />
            <text x={X(ax) + (X(bx) - X(ax)) * letterAt(path)} y={Y(ay) + (Y(by) - Y(ay)) * letterAt(path)} text-anchor="middle" dominant-baseline="central">
              {letter}
            </text>
          </g>
        );
      })}
      {(Object.entries(SEPHIRAH_AT) as [PathEnd, readonly [number, number]][]).map(([end, [gx, gy]]) => (
        <g key={end} class="sephirah" data-sephirah={end} aria-label={endLabel(end)}>
          <circle cx={X(gx)} cy={Y(gy)} r={RADIUS} />
          {/* A planet's glyph inside its sephirah; an anchor's name beside it, outward of the Tree, where the lines are not. */}
          {isAnchor(end) ? (
            <text x={X(gx) + ANCHOR_SIDE[end] * (RADIUS + 3)} y={Y(gy)} text-anchor={ANCHOR_SIDE[end] < 0 ? 'end' : 'start'} dominant-baseline="central" class="anchor">
              {endLabel(end)}
            </text>
          ) : (
            <text x={X(gx)} y={Y(gy)} text-anchor="middle" dominant-baseline="central">
              {endLabel(end)}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

/**
 * The revealed paths' rows under the Tree (spec 15), in place of their own
 * entries: each path's letter and name, trump, ends, effect, and its strength
 * now. An unrevealed path has no row, so its effect stays its own.
 */
export function TreePathRows({ state }: TreeOfLifeProps) {
  const rates = hiveRates(state);
  const paths = revealedPaths(state);
  if (paths.length === 0) return null;
  return (
    <ul class="tree-paths" aria-label="Paths revealed">
      {paths.map((path) => {
        const { letter, trump, ends, effect } = PATHS[path];
        return (
          <li key={path} id={rowId(path)} data-path-row={path}>
            <p class="tree-path-name">
              {letter} {path} · {trump} · {endLabel(ends[0])}–{endLabel(ends[1])}
            </p>
            <p>{effect}</p>
            <p class="coda">{pathNow(path, rates)}</p>
          </li>
        );
      })}
    </ul>
  );
}
