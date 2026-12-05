import { permits, VOWS, type Action, type GameState, type VowId } from '../engine/engine';
import { glanceHandlers } from './glance';
import { vowReadout } from './vowReadout';

export interface VowRowProps {
  state: GameState;
  dispatch: (action: Action) => void;
  /** Wall-clock ms, to stamp a change. */
  now: () => number;
  /** Shows a clicked vow in the Inspector. */
  onSelect: (vow: VowId) => void;
  /** Previews a hovered or focused vow, and null as the pointer or focus leaves it. */
  onPreview?: (vow: VowId | null) => void;
}

/**
 * The vows (spec 17, #194), under the Queen row in the bivouac, the one place
 * they are taken and set aside. Each is a toggle reading its name and royal
 * jelly multiplier, pressed while taken, and marked once fulfilled. A click
 * selects it in the Inspector and takes it or sets it aside. Gold and ground only.
 */
export function VowRow({ state, dispatch, now, onSelect, onPreview }: VowRowProps) {
  return (
    <ol class="queen vows" aria-label="Vows">
      {VOWS.map(({ id }) => {
        const taken = state.vows.taken.includes(id);
        const settable = permits(state, { type: 'setVow', vow: id, taken: !taken }) === true;
        return (
          <li key={id}>
            <button
              type="button"
              data-vow={id}
              aria-pressed={taken}
              class={taken ? 'owned' : undefined}
              aria-disabled={settable ? undefined : true}
              {...glanceHandlers((on) => onPreview?.(on ? id : null))}
              onClick={() => {
                onSelect(id);
                if (settable) dispatch({ type: 'setVow', vow: id, taken: !taken, at: now() });
              }}
            >
              {vowReadout(state, id)}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
