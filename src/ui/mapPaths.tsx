/** The paths the hive map draws (spec 13): each highlighted path's lines and letter, and which to draw. */
import type { PathsPreview } from './preview';
import { centre } from './mapGeometry';
import { PATHS, type ActivePath, type PathName } from '../engine/engine';

/**
 * An active path, drawn while highlighted (spec 13): a line for each of its
 * touching pairs between its planets' glyphs, and its Hebrew letter at the
 * midpoint of the first pair. In the highlight, or dashed and faint as a held
 * glyph's preview would break it.
 */
export function PathLine({ path, onClick, as }: { path: ActivePath; onClick?: (() => void) | undefined; as: 'highlight' | 'broken' }) {
  const ends = path.pairs.map(([a, b]) => [centre(a), centre(b)] as const);
  const [first] = ends;
  if (first === undefined) return null;
  const [[ax, ay], [bx, by]] = first;
  return (
    <g class={`path ${as}`} data-path={path.path} aria-label={path.path} onClick={onClick}>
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

/**
 * The paths the map draws (spec 13): a held glyph's preview, every path it
 * would be on in the highlight as it would stand and each it would break
 * dashed and faint as it stands now; then each other path highlighted.
 */
export function pathsDrawn(paths: readonly ActivePath[], highlighted: ReadonlySet<PathName>, preview: PathsPreview | null): { path: ActivePath; as: 'highlight' | 'broken' }[] {
  const previewed = [...(preview?.lit ?? []), ...(preview?.strengthened ?? []), ...(preview?.through ?? [])].map((path) => ({ path, as: 'highlight' as const }));
  const broken = (preview?.broken ?? []).map((path) => ({ path, as: 'broken' as const }));
  const named = new Set([...previewed, ...broken].map((d) => d.path.path));
  const rest = paths.filter((p) => highlighted.has(p.path) && !named.has(p.path)).map((path) => ({ path, as: 'highlight' as const }));
  return [...previewed, ...broken, ...rest];
}
