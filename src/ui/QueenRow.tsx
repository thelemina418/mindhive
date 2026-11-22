import { fmt, gte } from '../engine/num';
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

/** What `item` does at the levels held: the Inspector's effect line. */
export function queenEffectLine(state: GameState, item: QueenItem): string {
  const effect = queenEffect(state.queen, item);
  switch (item) {
    case 'startingHoney':
      return `each new hive opens with ${fmt(effect)} honey`;
    case 'multiplier':
      return `honey at the Heart ×${effect.toNumber()}`;
    case 'conduit':
      return `+${fmt(effect)} Conduit in every hive`;
    case 'kit':
      return `${fmt(effect)} ring-1 cells open in each new hive`;
  }
}

/**
 * The Queen row (spec 06): the four permanent items bought with royal jelly,
 * in the zodiac row's style. Each reads its name, level and next cost, drawn
 * unavailable when unaffordable, and owned at its cap. Any click selects the
 * item in the Inspector; a click on an affordable item buys one level, a
 * shift-click as many as jelly covers. Shown only in tending, from the first
 * swarm on. Gold and ground only: hue is reserved for elements.
 */
export function QueenRow({ state, dispatch, now, onSelect }: QueenRowProps) {
  const buying = state.session.mode === 'tending' && !state.honesty;
  return (
    <ol class="queen" aria-label="Queen row">
      {QUEEN_ITEMS.map((info) => {
        const cost = queenCost(state, info.item);
        const affordable = cost !== null && gte(state.royalJelly, cost);
        return (
          <li key={info.item}>
            <button
              type="button"
              data-queen={info.item}
              class={cost === null ? 'owned' : undefined}
              aria-disabled={affordable ? undefined : true}
              onClick={(e: { shiftKey: boolean }) => {
                onSelect(info.item);
                if (buying && affordable) dispatch({ type: 'buyQueen', item: info.item, max: e.shiftKey, at: now() });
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
