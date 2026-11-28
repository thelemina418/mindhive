import { fmt } from '../engine/num';
import { textPresentation } from './glyph';
import { decanAffordable, decanCost, decanInfo, DECANS, PLANET_SYMBOL, signInfo, SIGNS, type Action, type Decan, type GameState } from '../engine/engine';

export interface DecanRowProps {
  state: GameState;
  dispatch: (action: Action) => void;
  /** Wall-clock ms, to stamp a purchase. */
  now: () => number;
  /** Shows a clicked decan in the Inspector, bought or not. */
  onSelect: (decan: Decan) => void;
}

/** A decan's readout, `♈ II · ☉ · 3 · 6.99e7`: sign and decan, ruler, level and next cost, rounded up so never below what it takes. */
export function decanReadout(state: GameState, decan: Decan): string {
  const { sign, numeral, ruler } = decanInfo(decan);
  return `${signInfo(sign).symbol} ${numeral} · ${PLANET_SYMBOL[ruler]} · ${state.decans[decan] ?? 0} · ${fmt(decanCost(state, decan).ceil())}`;
}

/**
 * The decan row (spec 07), below the zodiac row and in its style: only the
 * revealed decans, grouped under their signs in zodiac order. Any click
 * selects the decan in the Inspector; a click on an affordable decan buys one
 * level, a shift-click as many as honey covers. Shown only in tending, once
 * the first decan is revealed. Gold and ground only: hue is reserved for
 * elements.
 */
export function DecanRow({ state, dispatch, now, onSelect }: DecanRowProps) {
  const buying = state.session.mode === 'tending' && !state.honesty;
  const signs = SIGNS.filter((s) => state.revealedDecans.some((d) => decanInfo(d).sign === s.name));
  return (
    <ol class="decans" aria-label="Decans">
      {signs.map((sign) => (
        <li key={sign.name} data-sign={sign.name}>
          {DECANS.filter((d) => d.sign === sign.name && state.revealedDecans.includes(d.decan)).map(({ decan }) => {
            const affordable = decanAffordable(state, decan);
            return (
              <button
                key={decan}
                type="button"
                data-decan={decan}
                aria-disabled={affordable ? undefined : true}
                onClick={(e: { shiftKey: boolean }) => {
                  onSelect(decan);
                  if (buying && affordable) dispatch({ type: 'buyDecan', decan, max: e.shiftKey, at: now() });
                }}
              >
                {textPresentation(decanReadout(state, decan))}
              </button>
            );
          })}
        </li>
      ))}
    </ol>
  );
}
