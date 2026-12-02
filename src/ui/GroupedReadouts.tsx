/**
 * The Inspector's grouped readouts (spec 16): the royal jelly's, a head line,
 * the Queen row as a grid, the standing modifiers and the next jelly; and the
 * Heart's breakdown, its factors under small-caps heads. Each renders a pure
 * readout of `inspectReadouts.ts`.
 */
import { inHue } from './ElementSymbol';
import { textPresentation } from './glyph';
import { jellyReadout } from './inspectReadouts';
import type { GameState } from '../engine/engine';

/** A readout line, its element symbols in hue and its glyphs as text. */
const line = (text: string) => inHue(textPresentation(text));

/** The Royal jelly Inspector, opened from the Ledger's royal jelly: nothing is bought here; the Queen row is spent in the bivouac. */
export function JellyInspector({ state }: { state: GameState }) {
  const { head, queen, standing, next } = jellyReadout(state);
  return (
    <aside class="inspector jelly" aria-label="Inspector">
      <p>{head}</p>
      {queen.length > 0 ? (
        <table class="queen-levels">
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
      <section class="group" aria-label="Standing in this hive">
        <h3 class="group-head">Standing in this hive</h3>
        {standing.map((l) => (
          <p key={l}>{line(l)}</p>
        ))}
      </section>
      <p class="group">{next}</p>
    </aside>
  );
}
