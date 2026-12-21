/**
 * The planet row (spec 07, UI; DESIGN.md): the seven planets in Tree order,
 * each `symbol · level` (`♂ 3`) in ink line only, the planet the next
 * session's habit is attuned to marked with a lozenge, and each whose
 * blessing Somnium picks with a line over it (spec 06, The spheres'
 * virtues; picked on the planet's card in the Inspector). Nothing until the
 * first planet grants an option (`showsPlanets`); from then on it stays in
 * every mode. A click opens the planet in the Inspector. Beside each planet
 * with talisman points, a talisman button (`◇ 2`, the points in hand) arms
 * one of its talismans to place, as the buildings section arms a kind: the
 * next click on a held cell places it (`clickCell`; spec 07, Talismans). It
 * shows only in tending with one in hand, so once they are placed, and in a
 * session, the row is the planets alone and keeps its one line at 1280×800.
 */
import type { Signal } from '@preact/signals';
import { picked, habitById, planDraft, planetReadout, PLANET_SYMBOL, showsPlanets, talismanReadout, waitsFor, type GameState, type Planet } from '../engine/engine';
import type { Charm } from './Inspector';

export interface PlanetRowProps {
  state: GameState;
  /** What the Inspector shows: a cell's key or a planet. */
  selected: Signal<string | null>;
  /** The talisman armed to place or move, or null: UI state, never saved. */
  charm?: Signal<Charm | null>;
}

/** The planet the next session's time levels beside ☉: the plan's habit's, ☉ for a session with no habit. */
function nextPlanet(state: GameState): Planet {
  const { habit } = planDraft(state);
  return (typeof habit === 'string' ? habitById(state, habit)?.planet : undefined) ?? 'Sun';
}

export function PlanetRow({ state: s, selected, charm }: PlanetRowProps) {
  if (!showsPlanets(s)) return null;
  const next = nextPlanet(s);
  const hands = talismanReadout(s);
  const tending = waitsFor(s, 'placeTalisman') === null;
  const dreams = picked(s);
  return (
    <nav class="planet-row" aria-label="Planets">
      {planetReadout(s).map(({ planet, level }) => {
        const hand = hands.find((h) => h.planet === planet)!;
        const armed = charm?.value?.planet === planet && charm.value.from === null && (charm.value.points ?? 1) === 1;
        return (
          <span key={planet} class="planet-slot">
            <button type="button" class="planet" aria-label={`${planet}, level ${level}${dreams.includes(planet) ? ', picked for Somnium' : ''}`} aria-pressed={selected.value === planet} data-habit={planet === next || undefined} data-dream={dreams.includes(planet) || undefined} onClick={() => (selected.value = planet)}>
              {PLANET_SYMBOL[planet]} {level}
            </button>
            {charm && tending && hand.inHand > 0 && (
              <button
                type="button"
                class="talisman"
                data-planet={planet}
                aria-label={`Place a ${planet} talisman, ${hand.inHand} in hand`}
                aria-pressed={armed}
                onClick={() => (charm.value = armed ? null : { planet, from: null })}
              >
                ◇ {hand.inHand}
              </button>
            )}
          </span>
        );
      })}
    </nav>
  );
}
