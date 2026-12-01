import { arcOf, arcPaths, PATHS, type GameState, type HiveRates, type PathName } from '../engine/engine';

export interface PathsStripProps {
  state: GameState;
  /** The rates the map draws, whose active paths are lit. */
  rates: HiveRates;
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
export function PathsStrip({ state, rates, onPath }: PathsStripProps) {
  const lit = new Set(rates.paths.map((p) => p.path));
  return (
    <ul class="paths-strip" aria-label="Paths">
      {arcPaths(arcOf(state)).map((path) => {
        const on = lit.has(path);
        const { letter } = PATHS[path];
        return (
          <li key={path}>
            <button type="button" class={on ? 'path-letter lit' : 'path-letter'} data-strip-path={path} aria-label={`${letter} ${path} · ${on ? 'active' : 'not active'}`} onClick={() => onPath(path)}>
              {letter}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
