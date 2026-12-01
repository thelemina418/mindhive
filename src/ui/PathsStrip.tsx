import type { PlacementPreview } from './preview';
import { arcOf, arcPaths, PATHS, type GameState, type HiveRates, type PathName } from '../engine/engine';

/** The part of a placement's preview the strip marks. */
export type PathsPreview = Pick<PlacementPreview, 'lit' | 'strengthened' | 'broken'>;

export interface PathsStripProps {
  state: GameState;
  /** The rates the map draws, whose active paths are lit. */
  rates: HiveRates;
  /** The held glyph's preview over a cell (spec 12): the paths it would light or strengthen, and break; null with none. */
  preview?: PathsPreview | null;
  /** Any click on a letter, in any mode: the Inspector reads its path. */
  onPath: (path: PathName) => void;
}

/**
 * The paths strip (spec 12, Paths in view): beside the planet row, every path
 * of the current arc and the arcs before it, each as its Hebrew letter. A lit
 * (active) path is full gold, an unlit one dim. A later arc's paths are left
 * to the Grimoire's Tree. Its letters are fixed for the arc, so the row never
 * reflows as paths light.
 */
export function PathsStrip({ state, rates, preview = null, onPath }: PathsStripProps) {
  const lit = new Set(rates.paths.map((p) => p.path));
  const gains = new Set([...(preview?.lit ?? []), ...(preview?.strengthened ?? [])].map((p) => p.path));
  const losses = new Set((preview?.broken ?? []).map((p) => p.path));
  return (
    <ul class="paths-strip" aria-label="Paths">
      {arcPaths(arcOf(state)).map((path) => {
        const on = lit.has(path);
        const { letter } = PATHS[path];
        // The held glyph's preview: a path it would light or strengthen brightens with a +, one it would break dims with a −.
        const mark = gains.has(path) ? '+' : losses.has(path) ? '−' : '';
        const cls = ['path-letter', on && 'lit', mark === '+' && 'gain', mark === '−' && 'loss'].filter(Boolean).join(' ');
        const would = mark === '+' ? (on ? ' · would strengthen' : ' · would light') : mark === '−' ? ' · would break' : '';
        return (
          <li key={path}>
            <button type="button" class={cls} data-strip-path={path} aria-label={`${letter} ${path} · ${on ? 'active' : 'not active'}${would}`} onClick={() => onPath(path)}>
              {mark ? `${letter}${mark}` : letter}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
