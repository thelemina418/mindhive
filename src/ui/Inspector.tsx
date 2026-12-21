/**
 * The Inspector (spec 02, Drawing it; spec 04, UI; ADR 0024, #368; ADR 0025,
 * #382): the one boxed block with the map, in the band under it that the
 * map's box stops short of, so it covers no cell however the map is panned.
 * It is a card for the clicked cell (`InspectorCard.tsx`, `inspect.ts`): a
 * plate of the cell's side at its left, a heading that is what is particular
 * about the cell, one lead with a bar, a line of short facts. At the
 * heading's right, in tending only, what may be done there: `Beeline` on
 * any cell of hers, with the pennant before it, which draws the shortest
 * beeline to it (spec 04, The beeline), `Clear beeline` on the beeline's last,
 * and on a building's or a site's cell `Move` and `Take down` (spec 04,
 * Placement and sites), and on a held deposit `Raise comb` (spec 04, Combs
 * and propolis), drawn disabled while the hive has too few workers. `Move` arms a pick: the next click on a cell that
 * would take it moves the building or site there (`clickCell`), and a click
 * anywhere else cancels it (`cancelPick`); Esc cancels it too, and disarms a
 * kind armed in the Build group (`disarmOnEscape`). Every action asks
 * `permits`: `Move` is drawn disabled when no cell would take the building
 * or site. At the card's foot, on a cell that would take a building, `Place`
 * and a button for each kind it would take: the cell first and then the kind
 * (#369; the Build group's kinds do the same, and the kind first is
 * `clickCell`). During focus and breathers it shows the card alone. A planet
 * clicked in the planet row has a card in the same grammar, its symbol on the
 * plate (spec 07). It is always on the hive screen, at one fixed size
 * whatever it shows (The No-Shift Rule); with nothing selected it is blank.
 * A click on the cell already inspected clears it. On desktop the frame
 * hands it the cell a mouse points at, over the one clicked (#302; The
 * Pointing Rule), so pointing previews and a click pins. It is never a
 * tooltip: it does not move to the pointer.
 */
import type { Signal } from '@preact/signals';
import { virtueRank, heldDeposit, isPlanet, kindsHeld, mayArmTalisman, permits, PLANETS, PLANET_SYMBOL, beelineInEffect, shellOf, shortestBeeline, talismanReadout, talismansOn, waitsFor, type Action, type BuildingKind, type GameState, type Intent, type Planet, type TalismanPoints } from '../engine/engine';
import { focusCell } from './mapKeys';
import { sender } from './send';
import { inspection, sideOf } from './inspect';
import { planetInspection } from './inspectPlanet';
import { Card, type Mark } from './InspectorCard';
import { Pennant } from './Pennant';
import { lookOf } from './sigils';

export interface InspectorProps {
  state: GameState;
  /** The cell inspected, a planet clicked in the planet row, or null: the Inspector is empty. */
  cell: string | null;
  dispatch: (action: Action) => void;
  now: () => number;
  /** The cell whose building or site `Move` has armed to move, or null: UI state, never saved. */
  moving: Signal<string | null>;
  /** The talisman armed to place or move, or null: UI state, never saved. */
  charm: Signal<Charm | null>;
}

/** A talisman armed: one of `planet`'s, from its hand (`from` null, armed in the planet row or its card) or from the cell `from` (`Move` in the Inspector), of `points` (1 when absent). UI state, never saved. */
export interface Charm {
  readonly planet: Planet;
  readonly from: string | null;
  readonly points?: TalismanPoints;
}

/** A talisman as written beside its planet's symbol: nothing for a 1-point one, `²` or `³` for a dearer one. */
export const POINTS_MARK: Readonly<Record<TalismanPoints, string>> = { 1: '', 2: '²', 3: '³' };

/** What a click on the map may be armed to do: place a kind (the buildings panel), or move what is on a cell (`Move`). UI state, never saved. */
export interface Picks {
  /** The kind armed for placement, or null. */
  readonly armed: Signal<BuildingKind | null>;
  /** The cell whose building or site `Move` has armed to move, or null. */
  readonly moving: Signal<string | null>;
  /** The talisman armed to place or move, or null (spec 07, Talismans). */
  readonly charm: Signal<Charm | null>;
}

/**
 * A click on the map's cell `key`: with a kind armed, it is placed there
 * when it may be, the kind staying armed and the Inspector following it,
 * and a cell that won't take it disarms the kind and is inspected; with a
 * move armed, the building or site moves there when it may, and the
 * Inspector follows it; any other click spends the pick and inspects the
 * cell, or, on the cell already inspected, clears the Inspector.
 */
export function clickCell(state: GameState, key: string, { armed, moving, charm }: Picks, selected: Signal<string | null>, dispatch: (action: Action) => void, now: () => number): void {
  // A talisman armed: placed or moved there when it may be, a talisman from the hand staying armed; a cell that won't take it disarms it and is inspected.
  const held = charm.value;
  if (held !== null) {
    const points = held.points ?? 1;
    const intent: Intent = held.from === null ? { type: 'placeTalisman', planet: held.planet, cell: key, points } : { type: 'moveTalisman', planet: held.planet, from: held.from, to: key, points };
    const may = permits(state, intent) === true;
    if (may) sender(state, dispatch, now)(intent);
    // A dearer one is placed once: armed again from its planet's card.
    if (!may || held.from !== null || points > 1) charm.value = null;
    selected.value = key;
    return;
  }
  const kind = armed.value;
  if (kind !== null) {
    const place: Intent = { type: 'place', kind, cell: key };
    if (permits(state, place) === true) {
      sender(state, dispatch, now)(place);
      selected.value = key;
      return;
    }
    armed.value = null;
  }
  const from = moving.value;
  moving.value = null;
  if (from !== null) sender(state, dispatch, now)({ type: 'moveBuilding', from, to: key });
  selected.value = from === null && selected.value === key ? null : key;
}

/** Esc disarms a kind armed for placement and cancels a move: a listener on `doc` while either is armed. Returns its removal. */
export function disarmOnEscape(doc: Document, { armed, moving, charm }: Picks): () => void {
  const off = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    armed.value = null;
    moving.value = null;
    charm.value = null;
  };
  doc.addEventListener('keydown', off);
  return () => doc.removeEventListener('keydown', off);
}

/**
 * Cancels an armed pick on any click off the map's cells: a capture-phase
 * listener on `doc` while one is armed. Returns its removal.
 */
export function cancelPick(doc: Document, moving: Signal<string | null>): () => void {
  const off = (e: Event) => {
    if (!(e.target instanceof Element && e.target.closest('svg.map [data-cell]'))) moving.value = null;
  };
  doc.addEventListener('click', off, true);
  return () => doc.removeEventListener('click', off, true);
}

/** Each planet's talismans on `cell` by their points, in Tree order, the 1-point ones first. */
const charmsOn = (state: GameState, cell: string): { planet: Planet; points: TalismanPoints }[] => {
  const on = talismansOn(state.talismans, cell);
  return PLANETS.flatMap((planet) => ([1, 2, 3] as const).filter((points) => on.some((t) => t.planet === planet && t.points === points)).map((points) => ({ planet, points })));
};

/**
 * A planet's card's actions (spec 07, #428, #433): in tending, a button
 * arming each dearer talisman its points reach, disabled while it can't be
 * placed; and once Somnium is held, `Somnium`, pressed while its blessing is
 * picked, which picks it or sets it aside (spec 06, The spheres' virtues),
 * disabled where the picks are full.
 */
function PlanetActions({ state: s, planet, charm, send }: { state: GameState; planet: Planet; charm: Signal<Charm | null>; send: (intent: Intent) => void }) {
  const points = talismanReadout(s).find((t) => t.planet === planet)!.points;
  const dearer = ([2, 3] as const).filter((p) => points >= p);
  const dreams = virtueRank(s, 'somnium') > 0;
  if ((dearer.length === 0 && !dreams) || waitsFor(s, 'placeTalisman') !== null) return null;
  const pick: Intent = { type: 'pickBlessing', planet, picked: !s.somnium.includes(planet) };
  return (
    <div class="inspector-actions">
      {dreams && (
        <button type="button" aria-pressed={!pick.picked} disabled={permits(s, pick) !== true} onClick={() => send(pick)}>
          Somnium
        </button>
      )}
      {dearer.map((p) => {
        const armed = charm.value?.planet === planet && charm.value.from === null && charm.value.points === p;
        const label = `Place ${PLANET_SYMBOL[planet]}${POINTS_MARK[p]}`;
        return (
          <button key={p} type="button" aria-pressed={armed} disabled={!mayArmTalisman(s, planet, p)} onClick={() => (charm.value = armed ? null : { planet, from: null, points: p })}>
            {label}
          </button>
        );
      })}
    </div>
  );
}

export function Inspector({ state: s, cell, dispatch, now, moving, charm }: InspectorProps) {
  // Nothing selected: blank, at the same size.
  if (cell === null) return <aside class="inspector" aria-label="Inspector" data-empty="true" />;
  // A planet clicked in the planet row (spec 07): its readout, and its dearer talismans to arm.
  if (isPlanet(cell)) {
    return (
      <aside class="inspector" aria-label="Inspector" data-side="planet">
        <Card readout={planetInspection(s, cell)} mark={{ side: 'planet', planet: cell }} actions={<PlanetActions state={s} planet={cell} charm={charm} send={sender(s, dispatch, now)} />} />
      </aside>
    );
  }
  const tending = waitsFor(s, 'setBeeline') === null;
  // On Choronzon the beeline is scattered: none is in effect, and `permits` refuses every drawing.
  const end = beelineInEffect(s)?.cells.at(-1) === cell;
  const beeline: Intent = { type: 'setBeeline', beeline: end ? null : shortestBeeline(s, cell) };
  const down: Intent = { type: 'takeDown', cell };
  const comb: Intent = { type: 'raiseComb', cell };
  const send = sender(s, dispatch, now);
  const standing = s.buildings[cell] !== undefined || s.sites[cell] !== undefined;
  // Move arms a pick, so it asks whether any cell would take the building or site: none in a full hive.
  const mayMove = standing && Object.keys(s.map.cells).some((to) => permits(s, { type: 'moveBuilding', from: cell, to }) === true);
  // The cell first, then the kind: each kind this cell would take now.
  const kinds = tending ? kindsHeld(s).filter((kind) => permits(s, { type: 'place', kind, cell }) === true) : [];
  const place = (kind: BuildingKind, e: MouseEvent) => {
    send({ type: 'place', kind, cell });
    // Placed by keyboard, the buttons go with the cell's room: focus returns to the cell on the map.
    if (e.detail === 0) focusCell(document, cell);
  };
  const foot = kinds.length > 0 && (
    <div class="inspector-place" role="group" aria-label="Place a building here">
      <span class="label">Place</span>
      {kinds.map((kind) => (
        <button key={kind} type="button" onClick={(e) => place(kind, e)}>
          {kind}
        </button>
      ))}
    </div>
  );
  const look = lookOf(shellOf(s));
  const side = sideOf(s, cell);
  const mark: Mark = side === 'shell' ? { side, sigil: look.sigil } : { side };
  const actions = tending && (
    <div class="inspector-actions">
      <button type="button" disabled={(!end && beeline.beeline === null) || permits(s, beeline) !== true} onClick={() => send(beeline)}>
        <Pennant />
        {end ? 'Clear beeline' : 'Beeline'}
      </button>
      {heldDeposit(s, cell) && (
        <button type="button" disabled={permits(s, comb) !== true} onClick={() => send(comb)}>
          Raise comb
        </button>
      )}
      {standing && (
        <button type="button" aria-pressed={moving.value === cell} disabled={!mayMove} onClick={() => (moving.value = cell)}>
          Move
        </button>
      )}
      {standing && (
        <button type="button" disabled={permits(s, down) !== true} onClick={() => send(down)}>
          Take down
        </button>
      )}
      {/* Each planet's talismans here: moved by arming a pick, or lifted back to its planet (spec 07, Talismans). */}
      {charmsOn(s, cell).map(({ planet, points }) => (
        <span key={`${planet}${points}`} class="talisman-actions">
          <button type="button" aria-pressed={charm.value?.planet === planet && charm.value.from === cell && (charm.value.points ?? 1) === points} onClick={() => (charm.value = { planet, from: cell, points })}>
            Move {PLANET_SYMBOL[planet]}
            {POINTS_MARK[points]}
          </button>
          <button type="button" disabled={permits(s, { type: 'liftTalisman', planet, cell, points }) !== true} onClick={() => send({ type: 'liftTalisman', planet, cell, points })}>
            Lift {PLANET_SYMBOL[planet]}
            {POINTS_MARK[points]}
          </button>
        </span>
      ))}
    </div>
  );
  return (
    <aside class="inspector" aria-label="Inspector" data-side={side} style={{ '--her': look.hue }}>
      <Card readout={inspection(s, cell)} mark={mark} actions={actions} foot={foot} />
    </aside>
  );
}
