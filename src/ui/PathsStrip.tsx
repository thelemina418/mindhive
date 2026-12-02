import type { PathsPreview } from './preview';
import { arcOf, arcPaths, PATHS, type BuiltArc, type GameState, type HiveRates, type PathName } from '../engine/engine';

export interface PathsStripProps {
  state: GameState;
  /** The rates the map draws, whose active paths are lit. */
  rates: HiveRates;
  /** The held glyph's preview over a cell (spec 12): the paths it would light or strengthen, and break; null with none. */
  preview?: PathsPreview | null;
  /** The paths highlighted on the map (spec 13), whose letters take the highlight; none by default. */
  highlighted?: ReadonlySet<PathName>;
  /** Any click on a letter, in any mode: the Inspector reads its path. */
  onPath: (path: PathName) => void;
  /** A mouse or pen moved over a letter, or keyboard focus reached it; null as it leaves. */
  onHover?: (path: PathName | null) => void;
}

/**
 * The paths strip (spec 12, Paths in view): by the map (spec 14, The planet
 * bar), a column down its left edge and a row across its top on phones. Every
 * path of the current arc and the arcs before it, each as its Hebrew letter,
 * grouped under the arc it opened in. A lit
 * (active) path is full gold, an unlit one dim. A later arc's paths are left
 * to the Grimoire's Tree. Its letters are fixed for the arc, so the row never
 * reflows as paths light. A letter highlighted (spec 13) takes the highlight,
 * as its path on the map does.
 */
export function PathsStrip({ state, rates, preview = null, highlighted = new Set(), onPath, onHover }: PathsStripProps) {
  const lit = new Set(rates.paths.map((p) => p.path));
  const gains = new Set([...(preview?.lit ?? []), ...(preview?.strengthened ?? [])].map((p) => p.path));
  const losses = new Set((preview?.broken ?? []).map((p) => p.path));
  const paths = arcPaths(arcOf(state));
  // The arcs reached, in the order their paths open.
  const arcs = [...new Set(paths.map((p) => PATHS[p].arc))] as BuiltArc[];
  const letterOf = (path: PathName) => {
    const on = lit.has(path);
    const { letter } = PATHS[path];
    // The held glyph's preview: a path it would light or strengthen brightens with a +, one it would break dims with a −.
    const mark = gains.has(path) ? '+' : losses.has(path) ? '−' : '';
    const cls = ['path-letter', on && 'lit', mark === '+' && 'gain', mark === '−' && 'loss', highlighted.has(path) && 'highlight'].filter(Boolean).join(' ');
    const would = mark === '+' ? (on ? ' · would strengthen' : ' · would light') : mark === '−' ? ' · would break' : '';
    return (
      <li key={path}>
        <button
          type="button"
          class={cls}
          data-strip-path={path}
          aria-label={`${letter} ${path} · ${on ? 'active' : 'not active'}${would}`}
          onClick={() => onPath(path)}
          // Hover is a mouse's or pen's; on touch a tap inspects the path, which highlights it as well.
          onPointerEnter={(e) => e.pointerType !== 'touch' && onHover?.(path)}
          onPointerLeave={() => onHover?.(null)}
          onFocus={() => onHover?.(path)}
          onBlur={() => onHover?.(null)}
        >
          {mark ? `${letter}${mark}` : letter}
        </button>
      </li>
    );
  };
  return (
    <nav class="paths-strip" aria-label="Paths">
      {arcs.map((arc) => (
        <ul key={arc} class="group" aria-label={arc} title={arc}>
          {paths.filter((p) => PATHS[p].arc === arc).map(letterOf)}
        </ul>
      ))}
    </nav>
  );
}
