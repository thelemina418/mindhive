import { releaseCapture } from './drag';
import { PLANET_SYMBOL, placedCount, VARIETIES, type Hive, type Planet, type Variety } from '../engine/engine';

export interface AllowanceReadoutProps {
  hive: Hive;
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
export function AllowanceReadout({ hive, picked, onPick, onDragStart, returning, onReturn }: AllowanceReadoutProps) {
  const planets = Object.entries(hive.allowance.planets) as [Planet, number][];
  return (
    <ul class={`allowance${returning ? ' returning' : ''}`} data-return={returning}>
      {planets.map(([planet, allowed]) => {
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
              {`${PLANET_SYMBOL[planet]} ${variety ?? planet} · ${placedCount(hive, planet)} of ${allowed} placed`}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
