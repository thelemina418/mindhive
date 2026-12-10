/**
 * The buildings section (spec 04, Placement and sites) of the column's
 * tending panel (#322), shown once the first building can be afforded or any stands or is
 * marked (`showsBuildings`): one row per kind held, `comb · 150 honey · 1
 * point`, each a button that arms its kind for placement (drawn pressed
 * while armed). While a kind is armed, each click on a cell places it
 * (`clickCell`); Esc, a second click on the kind, or a click on a cell that
 * won't take it disarms it. A kind a vow forbids (Unwalled's fort) is drawn
 * disabled. Then the allowance readout, and once strength shows
 * (`showsStrength`, spec 05) the next allowance point's price on its button
 * beside it. Arming is UI state, never saved; it waits for tending like the
 * placement it leads to, so every button is drawn disabled in focus and
 * breathers.
 */
import type { Signal } from '@preact/signals';
import { buildingsReadout, permits, showsStrength, strengthReadout, waitsFor, type Action, type BuildingKind, type GameState } from '../engine/engine';
import { D, fmt } from '../engine/num';
import { sender } from './send';

export interface BuildingsProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** The kind armed for placement, or null: UI state, never saved. */
  armed: Signal<BuildingKind | null>;
}

export function Buildings({ state: s, dispatch, now, armed }: BuildingsProps) {
  const readout = buildingsReadout(s);
  const tending = waitsFor(s, 'place') === null;
  return (
    <section class="buildings" aria-label="Buildings">
      <h2 class="section-head">Buildings</h2>
      <ul class="building-kinds" role="group" aria-label="Place a building">
        {readout.kinds.map(({ kind, price, points, forbidden }) => (
          <li key={kind}>
            <button type="button" class="building-kind" aria-pressed={armed.value === kind} disabled={!tending || forbidden} onClick={() => (armed.value = armed.value === kind ? null : kind)}>
              <span class="name">{kind}</span> · <span class="value">{price}</span> · <span class="effect">{points}</span>
            </button>
          </li>
        ))}
      </ul>
      <p class="allowance">
        <span>
          <span class="name">Allowance</span> · <span class="value">{readout.allowance}</span>
        </span>
        {showsStrength(s) && <Point state={s} dispatch={dispatch} now={now} />}
      </p>
    </section>
  );
}

/** The next allowance point's button, its price on it (spec 05, UI). */
function Point({ state, dispatch, now }: { state: GameState; dispatch: (action: Action) => void; now: () => number }) {
  const price = `${fmt(D(strengthReadout(state).point.price))} honey`;
  return (
    <button type="button" aria-label={`Allowance point, ${price}`} disabled={permits(state, { type: 'buyPoint' }) !== true} onClick={() => sender(state, dispatch, now)({ type: 'buyPoint' })}>
      {price}
    </button>
  );
}
