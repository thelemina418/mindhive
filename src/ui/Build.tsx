/**
 * The Build group (spec 04, The tended hive; ADR 0024, #368; ADR 0025, The
 * panel is rows of marks and bars, #384), third in the tending panel, shown
 * once a point is free or any building stands or is marked
 * (`showsBuildings`). The propolis' count stands beside its caption, with
 * what the planets give of it (`8 of 10 · 4 from planets`). Then:
 *
 * - The propolis, one row: a row of points, the spent ones filled and the
 *   planets' drawn as diamonds, and the next point's button with its price
 *   on it (spec 05).
 * - One button a kind held: its map mark, its name and the points it costs.
 *   It arms its kind for placement (drawn filled while armed): each click on
 *   a cell then places it (`clickCell`); Esc, a second click on the kind, or
 *   a click on a cell that won't take it disarms it. Arming is UI state,
 *   never saved.
 * - The build-up order (`BuildUp.tsx`).
 *
 * A building is placed from either side (#369): the kind and then the cell,
 * as above, or the cell and then the kind. With a cell selected that would
 * take a kind, and none armed, that kind's button reads `here` and places it
 * there at once. A kind names itself to the pointing (`useRows`): it rings
 * where it stands and its sites. Every button waits for tending like the
 * action it leads to. What is drawn is for the eye: a kind's button says its
 * points in words to a screen reader.
 *
 * While a focus session or a breather runs (ADR 0025, Focus keeps the panel;
 * #386) no button is drawn: the points and the build-up order's bars stay
 * live, a kind is its mark, its name and its points in its button's room,
 * and the next point's button leaves its room empty.
 */
import type { Signal } from '@preact/signals';
import { propolis, buildingsReadout, copyPrice, optionsHeld, permits, strengthReadout, waitsFor, type Action, type BuildingKind, type GameState, type Intent } from '../engine/engine';
import { D, fmt } from '../engine/num';
import { Cost, HoneyMark, KindMark, Points } from './buildArt';
import { BuildUp } from './BuildUp';
import { inSession, StandIn } from './MarkRow';
import { useRows } from './PanelRows';
import { sender } from './send';

export interface BuildProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** The kind armed for placement, or null: UI state, never saved. */
  armed: Signal<BuildingKind | null>;
  /** The cell selected on the map, or null: a kind it would take is placed there by its button. */
  selected?: string | null;
}

export function Build({ state: s, dispatch, now, armed, selected = null }: BuildProps) {
  const readout = buildingsReadout(s);
  const tending = waitsFor(s, 'place') === null;
  const send = sender(s, dispatch, now);
  const ring = useRows();
  const planets = optionsHeld(s).propolis;
  // The cell first: with none armed, a kind the selected cell would take is placed there.
  const here = (kind: BuildingKind): Intent | null => {
    if (armed.value !== null || selected === null) return null;
    const place: Intent = { type: 'place', kind, cell: selected };
    return permits(s, place) === true ? place : null;
  };
  return (
    <section class="group build" aria-label="Build">
      <h2 class="section-head">
        Build
        <span class="sep"> · </span>
        <span class="propolis-count">{readout.propolis}</span>
      </h2>
      <Propolis state={s} send={send} planets={planets} />
      {/* Four kinds stand two to a line, more than four three to a line. */}
      <ul class="building-kinds" role="group" aria-label="Place a building" data-across={readout.kinds.length > 4 ? 3 : 2}>
        {readout.kinds.map(({ kind, propolis: cost }) => {
          const place = here(kind);
          return (
            <li key={kind}>
              {inSession(s) ? (
                // No control in a session: the kind held and what it costs, in its button's room.
                <span class="building-kind set" {...ring(`kind:${kind}`)}>
                  <KindMark kind={kind} />
                  <span class="name">{kind}</span>
                  <span class="visually-hidden">{` · ${cost}`}</span>
                  <Cost points={copyPrice(s, kind)} />
                </span>
              ) : (
                <button
                  type="button"
                  class="building-kind"
                  aria-pressed={armed.value === kind}
                  disabled={!tending}
                  data-here={place !== null || undefined}
                  aria-label={place !== null ? `Place a ${kind} here, ${cost}` : undefined}
                  onClick={() => (place !== null ? send(place) : (armed.value = armed.value === kind ? null : kind))}
                  {...ring(`kind:${kind}`)}
                >
                  <KindMark kind={kind} />
                  <span class="name">{kind}</span>
                  <span class="visually-hidden"> · </span>
                  {place !== null && <span class="here">here</span>}
                  <span class="visually-hidden">{place !== null ? ` · ${cost}` : cost}</span>
                  <Cost points={copyPrice(s, kind)} />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <BuildUp state={s} send={send} />
    </section>
  );
}

/** The propolis' row: its points, and the next point's button with its price on it (spec 05, UI). Its count is beside the group's caption. */
function Propolis({ state, send, planets }: { state: GameState; send: (intent: Intent) => void; planets: number }) {
  const { used, total } = propolis(state);
  const price = fmt(D(strengthReadout(state).propolis.price));
  return (
    <div class="mark-row propolis">
      <span class="mark" />
      <span class="name">Propolis</span>
      <Points used={used} total={total} planets={planets} />
      {inSession(state) ? (
        <StandIn class="buy-point buy">
          <HoneyMark />
          {price}
        </StandIn>
      ) : (
        <button type="button" class="buy-point buy" aria-label={`A measure of propolis, ${price} honey`} disabled={permits(state, { type: 'buyPropolis' }) !== true} onClick={() => send({ type: 'buyPropolis' })}>
          <HoneyMark />
          {price}
          <span class="visually-hidden"> honey</span>
        </button>
      )}
    </div>
  );
}
