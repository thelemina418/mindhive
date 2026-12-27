/**
 * The planet row (spec 07, UI; DESIGN.md): the seven planets in Tree order,
 * each `symbol · level` (`♂ 3`) in ink line only, the planet the
 * plan gives the next session to marked with a lozenge. Nothing until the
 * first planet has a level (`showsPlanets`); from then on it stays in every
 * mode. A click opens the planet in the Inspector.
 */
import type { Signal } from '@preact/signals';
import { planetReadout, PLANET_SYMBOL, showsPlanets, type GameState } from '../engine/engine';

export interface PlanetRowProps {
  state: GameState;
  /** What the Inspector shows: a cell's key or a planet. */
  selected: Signal<string | null>;
}

export function PlanetRow({ state: s, selected }: PlanetRowProps) {
  if (!showsPlanets(s)) return null;
  return (
    <nav class="planet-row" aria-label="Planets">
      {planetReadout(s).map(({ planet, level }) => (
        <button key={planet} type="button" class="planet" aria-label={`${planet}, level ${level}`} aria-pressed={selected.value === planet} data-next={planet === s.plan.planet || undefined} onClick={() => (selected.value = planet)}>
          {PLANET_SYMBOL[planet]} {level}
        </button>
      ))}
    </nav>
  );
}
