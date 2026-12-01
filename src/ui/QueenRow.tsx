import { gte } from '../engine/num';
import { QUEEN_ITEMS, queenCost, type Action, type GameState, type QueenItem } from '../engine/engine';
import { queenReadout } from './queenReadout';

export interface QueenRowProps {
  state: GameState;
  dispatch: (action: Action) => void;
  /** Wall-clock ms, to stamp a purchase. */
  now: () => number;
  /** Shows a clicked item in the Inspector, bought or not. */
  onSelect: (item: QueenItem) => void;
}

/**
 * The Queen row (spec 06): the five permanent items bought with royal jelly,
 * in the zodiac row's style. Each reads its name, level and next cost, drawn
 * unavailable when unaffordable, and owned at its cap. Any click selects the
 * item in the Inspector; a click on an affordable item buys one level, a
 * shift-click as many as jelly covers. From the first swarm on; in a focus
 * session or a breather every item is drawn disabled (spec 11). Gold and ground only: hue is reserved for elements.
 */
export function QueenRow({ state, dispatch, now, onSelect }: QueenRowProps) {
  const buying = state.session.mode === 'tending' && !state.honesty;
  return (
    <ol class="queen" aria-label="Queen row">
      {QUEEN_ITEMS.map((info) => {
        const cost = queenCost(state, info.item);
        const affordable = buying && cost !== null && gte(state.royalJelly, cost);
        return (
          <li key={info.item}>
            <button
              type="button"
              data-queen={info.item}
              class={cost === null ? 'owned' : undefined}
              aria-disabled={affordable ? undefined : true}
              // Hover or keyboard focus previews it; only a click buys.
              onPointerEnter={() => onSelect(info.item)}
              onFocus={() => onSelect(info.item)}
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
