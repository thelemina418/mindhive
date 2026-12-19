/**
 * The Build group (spec 04, The tended hive; ADR 0024, #368), third in the
 * tending panel, shown once a point is free or any building stands or is
 * marked (`showsBuildings`): the allowance readout with the next allowance
 * point's price on its button (spec 05); one button per kind held, `nursery ·
 * 1 point`, which arms its kind for placement (drawn filled while armed).
 * While a kind is armed, each click on a cell places it (`clickCell`); Esc, a
 * second click on the kind, or a click on a cell that won't take it disarms
 * it. Then the order builders build up in: a row for each standing building
 * with a level still to build, `nursery · level 1 of 3 · 1 ordered`, its −/+
 * taking an entry out of the build-up order or putting one in. A building at
 * its top level has no row: its level is its cell's reading, in the
 * Inspector. Arming is UI state, never saved; every button waits for tending
 * like the action it leads to.
 * A building is placed from either side (#369): the kind and then the cell,
 * as above, or the cell and then the kind. With a cell selected that would
 * take a kind, and none armed, that kind's button reads `here` before its
 * points and places it there at once. A kind and a building's row each name themselves
 * to the pointing (`useRows`): a kind rings where it stands and its sites.
 */
import type { Signal } from '@preact/signals';
import { buildingLevel, buildingsReadout, levelRows, permits, strengthReadout, topLevel, waitsFor, type Action, type BuildingKind, type GameState, type Intent } from '../engine/engine';
import { D, fmt } from '../engine/num';
import { Readout, StepRow } from './Bees';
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
  // The cell first: with none armed, a kind the selected cell would take is placed there.
  const here = (kind: BuildingKind): Intent | null => {
    if (armed.value !== null || selected === null) return null;
    const place: Intent = { type: 'place', kind, cell: selected };
    return permits(s, place) === true ? place : null;
  };
  return (
    <section class="group build" aria-label="Build">
      <h2 class="section-head">Build</h2>
      <div class="order-row allowance">
        <Readout r={{ name: 'Allowance', value: readout.allowance, effect: null }} />
        <Point state={s} send={send} />
      </div>
      <ul class="building-kinds" role="group" aria-label="Place a building">
        {readout.kinds.map(({ kind, points }) => {
          const place = here(kind);
          return (
            <li key={kind}>
              <button
                type="button"
                class="building-kind"
                aria-pressed={armed.value === kind}
                disabled={!tending}
                data-here={place !== null || undefined}
                aria-label={place !== null ? `Place a ${kind} here, ${points}` : undefined}
                onClick={() => (place !== null ? send(place) : (armed.value = armed.value === kind ? null : kind))}
                {...ring(`kind:${kind}`)}
              >
                <span class="name">{kind}</span>
                <span class="sep"> · </span>
                <span class="effect">{place !== null ? `here · ${points}` : points}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <Levels state={s} send={send} />
    </section>
  );
}

/** The next allowance point's button, its price on it (spec 05, UI). */
function Point({ state, send }: { state: GameState; send: (intent: Intent) => void }) {
  const price = `${fmt(D(strengthReadout(state).point.price))} honey`;
  return (
    <span class="steps">
      <button type="button" aria-label={`Allowance point, ${price}`} disabled={permits(state, { type: 'buyPoint' }) !== true} onClick={() => send({ type: 'buyPoint' })}>
        {price}
      </button>
    </span>
  );
}

/** Each standing building with a level still to build, with the build-up order's entries for it (spec 04, The tended hive, Levels). */
function Levels({ state, send }: { state: GameState; send: (intent: Intent) => void }) {
  const rows = levelRows(state).filter((r) => buildingLevel(state.buildingLevels, r.cell) < topLevel(state.buildings[r.cell]!));
  if (rows.length === 0) return null;
  return (
    <div class="building-levels" role="group" aria-label="Build-up order">
      {rows.map((r) => (
        <StepRow
          key={r.cell}
          row={`level:${r.cell}`}
          r={{ name: r.kind, value: r.value, effect: r.effect }}
          s={state}
          send={send}
          fewer={[`Order one level fewer for the ${r.kind} at ${r.cell}`, { type: 'unorderLevel', cell: r.cell }]}
          more={[`Order a level for the ${r.kind} at ${r.cell}`, { type: 'orderLevel', cell: r.cell }]}
        />
      ))}
    </div>
  );
}
