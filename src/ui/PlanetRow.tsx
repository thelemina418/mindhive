/**
 * The planet row (spec 07, UI; DESIGN.md): the seven planets in Tree order,
 * each `symbol · level` (`♂ 3`) in gold line only, the planet the next
 * session's habit is attuned to marked with a lozenge. Nothing until the
 * first planet grants an option (`showsPlanets`); from then on it stays in
 * every mode. A click opens the planet in the Inspector; with no Inspector
 * on screen (the breather's calm screen) it only reads.
 */
import type { Signal } from '@preact/signals';
import { habitById, planDraft, planetReadout, PLANET_SYMBOL, showsPlanets, type GameState, type Planet } from '../engine/engine';

export interface PlanetRowProps {
  state: GameState;
  /** What the Inspector shows: a cell's key or a planet. Without it the row only reads. */
  selected?: Signal<string | null>;
}

/** The planet the next session's time levels beside ☉: the plan's habit's, ☉ for a session with no habit. */
function nextPlanet(state: GameState): Planet {
  const { habit } = planDraft(state);
  return (typeof habit === 'string' ? habitById(state, habit)?.planet : undefined) ?? 'Sun';
}

export function PlanetRow({ state: s, selected }: PlanetRowProps) {
  if (!showsPlanets(s)) return null;
  const next = nextPlanet(s);
  return (
    <nav class="planet-row" aria-label="Planets">
      {planetReadout(s).map(({ planet, level }) => (
        <button
          key={planet}
          type="button"
          class="planet"
          aria-label={`${planet}, level ${level}`}
          aria-pressed={selected ? selected.value === planet : undefined}
          data-habit={planet === next || undefined}
          disabled={!selected}
          onClick={() => selected && (selected.value = planet)}
        >
          {PLANET_SYMBOL[planet]} {level}
        </button>
      ))}
    </nav>
  );
}
