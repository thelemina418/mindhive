/**
 * The Inspector's grouped readouts (spec 16): the royal jelly's, a head line,
 * the Queen row as a grid, the standing modifiers and the next jelly; and the
 * Heart's breakdown, its factors under small-caps heads. Each renders a pure
 * readout of `inspectReadouts.ts`.
 */
import { inHue } from './ElementSymbol';
import { textPresentation } from './glyph';
import { heartReadout, jellyReadout } from './inspectReadouts';
import { PATHS, type GameState, type HiveRates, type PathName } from '../engine/engine';

/** A readout line, its element symbols in hue and its glyphs as text. */
const line = (text: string) => inHue(textPresentation(text));

/** The Royal jelly Inspector, opened from the Ledger's royal jelly: nothing is bought here; the Queen row is spent in the bivouac. */
export function JellyInspector({ state }: { state: GameState }) {
  const { head, queen, standing, next } = jellyReadout(state);
  return (
    <aside class="inspector jelly" aria-label="Inspector">
      <p>{head}</p>
      {queen.length > 0 ? (
        <table class="queen-levels group">
          <caption class="group-head">Queen row</caption>
          <tbody>
            {queen.map(({ label, level, effect }) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>{level}</td>
                <td>{effect}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p class="dim">Queen row · nothing bought yet</p>
      )}
      {/* Its small-caps head runs in before its first line, as the Heart's group heads do (spec 16: about ten lines). */}
      <section class="jelly-standing" aria-label="Standing in this hive">
        {standing.map((l, i) => (
          <p key={l}>
            {i === 0 && <span class="group-head">Standing in this hive</span>}
            {i === 0 && ' '}
            {line(l)}
          </p>
        ))}
      </section>
      <p class="group">{next}</p>
    </aside>
  );
}

/** A group of the Heart's breakdown: its small-caps head run in before its items, a hairline above. */
function Group({ head, items }: { head: string; items: readonly string[] }) {
  if (items.length === 0) return null;
  return (
    <p class="group">
      <span class="group-head">{head}</span> {line(items.join(' · '))}
    </p>
  );
}

/** The Routes table's column heads, after the planet's. */
const ROUTE_COLUMNS = [
  ['signs', 'Signs'],
  ['decans', 'Decans'],
  ['rectified', 'Rectified'],
  ['dignity', 'Dignity'],
  ['routes', 'Routes'],
] as const;

/**
 * The Heart's breakdown (spec 16): Sources, the Routes table, Along, Lost,
 * At Heart and Paths, each under a small-caps head. A path's letter opens
 * its readout, which holds its effect sentence.
 */
export function HeartBreakdown({ state, rates, onPath }: { state: GameState; rates: HiveRates; onPath?: ((path: PathName) => void) | undefined }) {
  const { sources, routes, noRoute, along, lost, atHeart, paths } = heartReadout(state, rates);
  return (
    <section class="breakdown" aria-label="How honey is made">
      <Group head="Sources" items={[sources]} />
      {routes.length > 0 && (
        <table class="routes group">
          <caption class="visually-hidden">Routes</caption>
          <thead>
            <tr>
              <th scope="col">
                <span class="visually-hidden">Planet</span>
              </th>
              {ROUTE_COLUMNS.map(([, head]) => (
                <th key={head} scope="col">
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {routes.map((row) => (
              <tr key={row.planet}>
                <th scope="row">{line(row.planet)}</th>
                {ROUTE_COLUMNS.map(([key]) => (
                  <td key={key}>{row[key]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {noRoute && <p class="dim">{line(noRoute)}</p>}
      <Group head="Along" items={along} />
      <Group head="Lost" items={lost} />
      <Group head="At Heart" items={atHeart} />
      {paths.length > 0 && (
        <p class="group">
          <span class="group-head">Paths</span>{' '}
          {paths.map((path) => (
            <button key={path} type="button" class="letter" aria-label={path} onClick={onPath && (() => onPath(path))}>
              {PATHS[path].letter}
            </button>
          ))}
        </p>
      )}
    </section>
  );
}
