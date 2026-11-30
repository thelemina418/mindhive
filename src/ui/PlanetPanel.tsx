import { TREE_ORDER, unsealedPlanets, type GameState } from '../engine/engine';
import { levelLine } from './LevelBar';

/**
 * The planet panel (spec 04): once a sanctum is conquered, one row per
 * unsealed planet in Tree order, each its level and the way to the next, as
 * the focus screen's level bar shows it.
 */
export function PlanetPanel({ state }: { state: GameState }) {
  const unsealed = unsealedPlanets(state);
  return (
    <ul class="planets" aria-label="Planets">
      {TREE_ORDER.filter((p) => unsealed.includes(p)).map((planet) => (
        <li key={planet} class="readout level">
          {levelLine(state, planet)}
        </li>
      ))}
    </ul>
  );
}
