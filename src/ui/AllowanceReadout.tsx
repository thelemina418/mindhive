import { releaseCapture } from './drag';
import { allowedPlanets, availableVarieties, PLANET_SYMBOL, placedCount, placedSigils, planetAllowance, planetRectified, sigilAllowance, TUNING, type GameState, type SigilKind, type Variety } from '../engine/engine';

export interface AllowanceReadoutProps {
  /** The hive, unsealed planets, planet time and swarm count, from which the allowance and its varieties are derived. */
  state: Pick<GameState, 'hive' | 'planetTime' | 'unsealed' | 'swarms'>;
  /** The variety or sigil picked from the allowance, shown inset, or null. */
  picked: Variety | SigilKind | null;
  onPick: (variety: Variety) => void;
  /** Pressing on a readout starts a drag of its glyph. */
  onDragStart: (variety: Variety) => void;
  onPickSigil: (sigil: SigilKind) => void;
  /** Pressing on a sigil's readout starts a drag of it. */
  onDragSigil: (sigil: SigilKind) => void;
  /** A glyph from the hive is picked up or dragged, so the allowance can take it back. */
  returning: boolean;
  /** A drag was released over the allowance. */
  onReturn: () => void;
}

/** The hive's sigils with any allowance, in the order granted. */
const allowedSigils = (state: Pick<GameState, 'hive'>): SigilKind[] =>
  (Object.keys(state.hive.allowance.sigils) as SigilKind[]).filter((k) => sigilAllowance(state.hive, k) > 0);

/**
 * One `☉ Sol · 0 of 1 placed` readout per available variety of each planet with
 * an allowance, the planet's varieties counting its one shared allowance, then one
 * `◇ Conduit · 0 of 1 placed` per sigil with one; each picks its glyph or sigil.
 */
export function AllowanceReadout({ state, picked, onPick, onDragStart, onPickSigil, onDragSigil, returning, onReturn }: AllowanceReadoutProps) {
  return (
    <ul class={`allowance${returning ? ' returning' : ''}`} data-return={returning}>
      {allowedPlanets(state).flatMap((planet) =>
        availableVarieties(state, planet).map((variety) => (
          <li key={variety} class="readout">
            <button
              type="button"
              class={variety === picked ? 'picked' : undefined}
              aria-pressed={variety === picked}
              onClick={() => onPick(variety)}
              onPointerDown={(e) => {
                releaseCapture(e);
                onDragStart(variety);
              }}
              onPointerUp={onReturn}
            >
              {`${PLANET_SYMBOL[planet]} ${variety} · ${placedCount(state.hive, planet)} of ${planetAllowance(state, planet)} placed${planetRectified(state.hive, planet) ? ` · rectified ×${TUNING.rectified.planet}` : ''}`}
            </button>
          </li>
        )),
      )}
      {allowedSigils(state).map((sigil) => (
        <li key={sigil} class="readout">
          <button
            type="button"
            class={sigil === picked ? 'picked' : undefined}
            aria-pressed={sigil === picked}
            onClick={() => onPickSigil(sigil)}
            onPointerDown={(e) => {
              releaseCapture(e);
              onDragSigil(sigil);
            }}
            onPointerUp={onReturn}
          >
            {`◇ ${sigil} · ${placedSigils(state.hive, sigil)} of ${sigilAllowance(state.hive, sigil)} placed`}
          </button>
        </li>
      ))}
    </ul>
  );
}
