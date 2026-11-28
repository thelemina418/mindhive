import { releaseCapture } from './drag';
import { allowedPlanets, availableVarieties, PLANET_SYMBOL, planetRectified, remaining, remainingSigils, sigilAllowance, TUNING, type GameState, type SigilKind, type Variety } from '../engine/engine';

export interface AllowanceReadoutProps {
  /** The hive, unsealed planets, planet time and swarm count, from which the allowance and its varieties are derived. */
  state: Pick<GameState, 'hive' | 'planetTime' | 'unsealed' | 'swarms'>;
  /** The variety or sigil picked from the allowance, shown inset, or null. */
  picked: Variety | SigilKind | null;
  onPick: (variety: Variety) => void;
  /** Pressing on a tile starts a drag of its glyph. */
  onDragStart: (variety: Variety) => void;
  onPickSigil: (sigil: SigilKind) => void;
  /** Pressing on a sigil's tile starts a drag of it. */
  onDragSigil: (sigil: SigilKind) => void;
  /** A glyph from the hive is picked up or dragged, so the allowance can take it back. */
  returning: boolean;
  /** A drag was released anywhere over the Glyphs tab. */
  onReturn: () => void;
}

/** The hive's sigils with any allowance, in the order granted. */
const allowedSigils = (state: Pick<GameState, 'hive'>): SigilKind[] =>
  (Object.keys(state.hive.allowance.sigils) as SigilKind[]).filter((k) => sigilAllowance(state.hive, k) > 0);

interface TileProps {
  label: string;
  picked: boolean;
  /** Every one of its kind is placed: drawn muted, still in place, still a control (it takes a glyph back). */
  spent: boolean;
  onPick: () => void;
  onDrag: () => void;
}

/** One tile: a button that picks its glyph on a click and starts a drag on a press. */
function Tile({ label, picked, spent, onPick, onDrag }: TileProps) {
  const cls = [picked && 'picked', spent && 'spent'].filter(Boolean).join(' ');
  return (
    <li>
      <button
        type="button"
        class={cls || undefined}
        aria-pressed={picked}
        onClick={onPick}
        onPointerDown={(e) => {
          releaseCapture(e);
          onDrag();
        }}
      >
        {label}
      </button>
    </li>
  );
}

/**
 * The Glyphs tab (09-look-and-feel.md): tiles grouped by planet, one per
 * available variety, `☉ Sol · 1 left`, the planet's varieties sharing its one
 * allowance; then the sigils in a row of their own, `◇ Conduit · 1 left`. A
 * fully placed tile is muted but keeps its place, so the grid never shifts.
 * A drag from the hive released anywhere on the tab takes the glyph back.
 */
export function AllowanceReadout({ state, picked, onPick, onDragStart, onPickSigil, onDragSigil, returning, onReturn }: AllowanceReadoutProps) {
  const sigils = allowedSigils(state);
  return (
    <div class={`allowance${returning ? ' returning' : ''}`} data-return={returning} onPointerUp={onReturn}>
      {allowedPlanets(state).map((planet) => {
        const left = remaining(state, planet);
        const rectified = planetRectified(state.hive, planet) ? ` · rectified ×${TUNING.rectified.planet}` : '';
        return (
          <ul key={planet} class="tiles readout" data-planet={planet} aria-label={planet}>
            {availableVarieties(state, planet).map((variety) => (
              <Tile
                key={variety}
                label={`${PLANET_SYMBOL[planet]} ${variety} · ${left} left${rectified}`}
                picked={variety === picked}
                spent={left <= 0}
                onPick={() => onPick(variety)}
                onDrag={() => onDragStart(variety)}
              />
            ))}
          </ul>
        );
      })}
      {sigils.length > 0 && (
        <ul class="tiles readout sigils" aria-label="Sigils">
          {sigils.map((sigil) => {
            const left = remainingSigils(state, sigil);
            return <Tile key={sigil} label={`◇ ${sigil} · ${left} left`} picked={sigil === picked} spent={left <= 0} onPick={() => onPickSigil(sigil)} onDrag={() => onDragSigil(sigil)} />;
          })}
        </ul>
      )}
    </div>
  );
}
