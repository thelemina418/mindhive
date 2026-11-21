import { PLANET_SYMBOL, placedCount, VARIETIES, type Hive, type Planet, type Variety } from '../engine/engine';

export interface AllowanceReadoutProps {
  hive: Hive;
  /** The variety picked from the allowance, shown inset, or null. */
  picked: Variety | null;
  onPick: (variety: Variety) => void;
}

/** One `☉ Sol · 0 of 1 placed` readout per planet with an allowance; each picks its glyph. */
export function AllowanceReadout({ hive, picked, onPick }: AllowanceReadoutProps) {
  const planets = Object.entries(hive.allowance.planets) as [Planet, number][];
  return (
    <ul class="allowance">
      {planets.map(([planet, allowed]) => {
        const variety = VARIETIES[planet]?.[0];
        return (
          <li key={planet} class="readout">
            <button
              type="button"
              class={variety && variety === picked ? 'picked' : undefined}
              aria-pressed={variety !== undefined && variety === picked}
              onClick={() => variety && onPick(variety)}
            >
              {`${PLANET_SYMBOL[planet]} ${variety ?? planet} · ${placedCount(hive, planet)} of ${allowed} placed`}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
