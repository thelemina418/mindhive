import { fmt, type Num } from '../engine/num';
import { signAffordable, signCost, signOpen, SIGNS, type Action, type GameState, type SignInfo } from '../engine/engine';

export interface ZodiacRowProps {
  state: GameState;
  dispatch: (action: Action) => void;
  /** Wall-clock ms, to stamp a purchase. */
  now: () => number;
}

/** A cost as the row shows it: rounded up to whole honey, so it is never shown below what it takes. */
const cost = (c: Num): string => fmt(c.ceil());

/** An open sign's readout, `♌ Leo · 3 · 879`; a sign with no cost yet shows no cost. */
function readout(state: GameState, sign: SignInfo): string {
  const level = `${sign.symbol} ${sign.name} · ${state.zodiac[sign.name] ?? 0}`;
  const next = signCost(state, sign.name);
  return next === null ? level : `${level} · ${cost(next)}`;
}

/**
 * The zodiac row (spec 05): the twelve signs in zodiac order. An open sign
 * reads its name, level and next cost, drawn unavailable when unaffordable; a
 * sealed sign is its dim symbol only. A click on an open, affordable sign buys
 * one level; a shift-click buys as many as honey covers. Shown only in
 * tending, so it never buys during flow or a breather.
 * Gold and ground only: hue is reserved for elements.
 */
export function ZodiacRow({ state, dispatch, now }: ZodiacRowProps) {
  const buying = state.session.mode === 'tending' && !state.honesty;
  return (
    <ol class="zodiac" aria-label="Zodiac">
      {SIGNS.map((sign) => {
        const open = signOpen(state, sign.name);
        const affordable = signAffordable(state, sign.name);
        return (
          <li key={sign.name}>
            <button
              type="button"
              data-sign={sign.name}
              class={open ? undefined : 'sealed'}
              aria-label={open ? undefined : sign.name}
              aria-disabled={open && affordable ? undefined : true}
              onClick={(e: { shiftKey: boolean }) => buying && affordable && dispatch({ type: 'buySign', sign: sign.name, max: e.shiftKey, at: now() })}
            >
              {open ? readout(state, sign) : sign.symbol}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
