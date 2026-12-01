import { fmt, gte, type Num } from '../engine/num';
import { QUEEN_ITEMS, queenCost, queenEffect, type Action, type GameState, type QueenItem, type QueenItemInfo } from '../engine/engine';

export interface QueenRowProps {
  state: GameState;
  dispatch: (action: Action) => void;
  /** Wall-clock ms, to stamp a purchase. */
  now: () => number;
  /** Shows a clicked item in the Inspector, bought or not. */
  onSelect: (item: QueenItem) => void;
}

/** An item's readout, `Starting kit · 2 · 30`; an item at its cap shows no cost. Costs round up, so never below what they take. */
export function queenReadout(state: GameState, { item, label }: QueenItemInfo): string {
  const level = `${label} · ${state.queen[item] ?? 0}`;
  const next = queenCost(state, item);
  return next === null ? level : `${level} · ${fmt(next.ceil())}`;
}

/**
 * Each item's effect line, given its effect at the levels held. The
 * multiplier is a small factor (×1.25, ×1.5), which `fmt` would truncate to
 * a whole number, so it prints as the number itself.
 */
const EFFECT_LINES: Record<QueenItem, (effect: Num) => string> = {
  startingHoney: (e) => `each new hive opens with ${fmt(e)} honey`,
  multiplier: (e) => `honey at the Heart ×${e.toNumber()}`,
  conquest: (e) => `diverted qi counts ×${e.toNumber()} against resistance`,
  conduit: (e) => `+${fmt(e)} Conduit in every hive`,
  kit: (e) => `${fmt(e)} ring-1 cells open in each new hive`,
};

/** What `item` does at the levels held: the Inspector's effect line. */
export const queenEffectLine = (state: GameState, item: QueenItem): string => EFFECT_LINES[item](queenEffect(state.queen, item));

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
