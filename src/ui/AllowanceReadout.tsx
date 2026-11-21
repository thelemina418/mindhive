import { releaseCapture } from './drag';
import { allowedPlanets, PLANET_SYMBOL, placedCount, planetAllowance, VARIETIES, type GameState, type Variety } from '../engine/engine';

export interface AllowanceReadoutProps {
  /** The hive, unsealed planets and planet time, from which the allowance is derived. */
  state: Pick<GameState, 'hive' | 'planetTime' | 'unsealed'>;
  /** The variety picked from the allowance, shown inset, or null. */
  picked: Variety | null;
  onPick: (variety: Variety) => void;
  /** Pressing on a readout starts a drag of its glyph. */
  onDragStart: (variety: Variety) => void;
  /** A glyph from the hive is picked up or dragged, so the allowance can take it back. */
  returning: boolean;
  /** A drag was released over the allowance. */
  onReturn: () => void;
}

/** One `☉ Sol · 0 of 1 placed` readout per planet with an allowance; each picks its glyph. */
export function AllowanceReadout({ state, picked, onPick, onDragStart, returning, onReturn }: AllowanceReadoutProps) {
  return (
    <ul class={`allowance${returning ? ' returning' : ''}`} data-return={returning}>
      {allowedPlanets(state).map((planet) => {
        const variety = VARIETIES[planet]?.[0];
        return (
          <li key={planet} class="readout">
            <button
              type="button"
              class={variety && variety === picked ? 'picked' : undefined}
              aria-pressed={variety !== undefined && variety === picked}
              onClick={() => variety && onPick(variety)}
              onPointerDown={(e) => {
                releaseCapture(e);
                if (variety) onDragStart(variety);
              }}
              onPointerUp={onReturn}
            >
              {`${PLANET_SYMBOL[planet]} ${variety ?? planet} · ${placedCount(state.hive, planet)} of ${planetAllowance(state, planet)} placed`}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
