import { fmt, type Num } from '../engine/num';
import { textPresentation } from './glyph';
import { signAffordable, signCost, signOpen, signRectified, SIGNS, TUNING, type Action, type GameState, type Sign, type SignInfo } from '../engine/engine';

export interface ZodiacRowProps {
  state: GameState;
  dispatch: (action: Action) => void;
  /** Wall-clock ms, to stamp a purchase. */
  now: () => number;
  /** Shows a clicked sign in the Inspector, sealed or open, bought or not. */
  onSelect: (sign: Sign) => void;
  /** Whether the auto-buy toggle is disclosed (Citrinitas on). */
  autoBuy?: boolean;
}

/** A cost as the row shows it: rounded up to whole honey, so it is never shown below what it takes. */
const cost = (c: Num): string => fmt(c.ceil());

/**
 * An open sign's readout, `♌ Leo · 3 · 879`; a sign with no cost yet shows no
 * cost. A rectified sign's level reads with what it counts for until the
 * swarm, `♌ Leo · 3 ×1.5 · 879` (#46): the level bought, and its cost, are unchanged.
 */
export function signReadout(state: GameState, sign: SignInfo): string {
  const counts = signRectified(state.hive, sign.name) ? ` ×${TUNING.rectified.sign}` : '';
  const level = `${sign.symbol} ${sign.name} · ${state.zodiac[sign.name] ?? 0}${counts}`;
  const next = signCost(state, sign.name);
  return next === null ? level : `${level} · ${cost(next)}`;
}

/**
 * The zodiac row (spec 05): the twelve signs in zodiac order. An open sign
 * reads its name, level and next cost, drawn unavailable when unaffordable; a
 * sealed sign is its dim symbol only. Any click selects the sign in the
 * Inspector; a click on an open, affordable sign buys
 * one level; a shift-click buys as many as honey covers. Shown only in
 * tending, so it never buys during flow or a breather.
 * From Citrinitas the row ends in the auto-buy toggle, `Auto-buy · on`, which
 * a click turns off and on.
 * Gold and ground only: hue is reserved for elements.
 */
export function ZodiacRow({ state, dispatch, now, onSelect, autoBuy = false }: ZodiacRowProps) {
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
              class={open ? (signRectified(state.hive, sign.name) ? 'rectified' : undefined) : 'sealed'}
              aria-label={open ? undefined : sign.name}
              aria-disabled={open && affordable ? undefined : true}
              onClick={(e: { shiftKey: boolean }) => {
                onSelect(sign.name);
                if (buying && affordable) dispatch({ type: 'buySign', sign: sign.name, max: e.shiftKey, at: now() });
              }}
            >
              {textPresentation(open ? signReadout(state, sign) : sign.symbol)}
            </button>
          </li>
        );
      })}
      {autoBuy && (
        <li>
          <button
            type="button"
            data-auto-buy
            aria-pressed={state.autoBuy}
            onClick={() => dispatch({ type: 'setAutoBuy', on: !state.autoBuy, at: now() })}
          >
            {`Auto-buy · ${state.autoBuy ? 'on' : 'off'}`}
          </button>
        </li>
      )}
    </ol>
  );
}
