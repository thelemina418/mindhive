import { permits, QUEEN_ITEMS, queenCost, type Action, type GameState, type QueenItem } from '../engine/engine';
import { glanceHandlers } from './glance';
import { queenReadout } from './queenReadout';

export interface QueenRowProps {
  state: GameState;
  dispatch: (action: Action) => void;
  /** Wall-clock ms, to stamp a purchase. */
  now: () => number;
  /** Shows a clicked item in the Inspector, bought or not. */
  onSelect: (item: QueenItem) => void;
  /** Previews a hovered or focused item, and null as the pointer or focus leaves it (spec 15). */
  onPreview?: (item: QueenItem | null) => void;
}

/**
 * The Queen row (spec 06): the five permanent items bought with royal jelly,
 * in the zodiac row's style. Each reads its name, level and next cost, drawn
 * unavailable when unaffordable, and owned at its cap. Any click selects the
 * item in the Inspector; a click on an affordable item buys one level, a
 * shift-click as many as jelly covers. It stands in the bivouac's column, the
 * one place it is spent (spec 13, ADR 0010). Gold and ground only: hue is reserved for elements.
 */
export function QueenRow({ state, dispatch, now, onSelect, onPreview }: QueenRowProps) {
  return (
    <ol class="queen" aria-label="Queen row">
      {QUEEN_ITEMS.map((info) => {
        const cost = queenCost(state, info.item);
        // The engine permits a level bought only in the bivouac, with jelly to cover it.
        const affordable = permits(state, { type: 'buyQueen', item: info.item, max: false }) === true;
        return (
          <li key={info.item}>
            <button
              type="button"
              data-queen={info.item}
              class={cost === null ? 'owned' : undefined}
              aria-disabled={affordable ? undefined : true}
              // Hover or keyboard focus previews it while nothing is clicked (spec 15); only a click buys.
              {...glanceHandlers((on) => onPreview?.(on ? info.item : null))}
              onClick={(e: { shiftKey: boolean }) => {
                onSelect(info.item);
                if (affordable) dispatch({ type: 'buyQueen', item: info.item, max: e.shiftKey, at: now() });
              }}
            >
              {queenReadout(state, info)}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
