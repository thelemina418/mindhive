import { fmt, type Num } from '../engine/num';
import { textPresentation } from './glyph';
import {
  decanAffordable,
  decanCost,
  decanInfo,
  DECANS,
  PLANET_SYMBOL,
  signAffordable,
  signCost,
  signInfo,
  signOpen,
  signRectified,
  SIGNS,
  TUNING,
  type Action,
  type Decan,
  type GameState,
  type Sign,
  type SignInfo,
} from '../engine/engine';

export interface ZodiacTabProps {
  state: GameState;
  dispatch: (action: Action) => void;
  /** Wall-clock ms, to stamp a purchase. */
  now: () => number;
  /** Shows a clicked sign in the Inspector, sealed or open, bought or not. */
  onSelect: (sign: Sign) => void;
  /** Shows a clicked decan in the Inspector, bought or not. */
  onSelectDecan: (decan: Decan) => void;
  /** Whether the auto-buy toggle is disclosed (Citrinitas on). */
  autoBuy?: boolean;
  /** Whether the decan columns are disclosed (the first decan revealed). */
  decans?: boolean;
}

/** A sign's glyph, as every sign in the Zodiac tab and the Inspector's readouts is written. */
export const signGlyph = (sign: Sign): string => signInfo(sign).symbol;

/** A cost as the tab shows it: rounded up to whole honey, so it is never shown below what it takes. */
const cost = (c: Num): string => fmt(c.ceil());

/**
 * An open sign's readout, `♌ Leo · 3 · 879`; a sign with no cost yet shows no
 * cost. A rectified sign's level reads with what it counts for until the
 * swarm, `♌ Leo · 3 ×1.5 · 879` (#46): the level bought, and its cost, are unchanged.
 */
export function signReadout(state: GameState, sign: SignInfo): string {
  const counts = signRectified(state.hive, sign.name) ? ` ×${TUNING.rectified.sign}` : '';
  const level = `${signGlyph(sign.name)} ${sign.name} · ${state.zodiac[sign.name] ?? 0}${counts}`;
  const next = signCost(state, sign.name);
  return next === null ? level : `${level} · ${cost(next)}`;
}

/** A decan's level and next cost, `3 · 6.99e7`. */
const decanLevelAndCost = (state: GameState, decan: Decan): string => `${state.decans[decan] ?? 0} · ${cost(decanCost(state, decan))}`;

/** A decan's full readout for the Inspector, `♈ II · ☉ · 3 · 6.99e7`: sign and decan, ruler, level and next cost. */
export function decanReadout(state: GameState, decan: Decan): string {
  const { sign, numeral, ruler } = decanInfo(decan);
  return `${signGlyph(sign)} ${numeral} · ${PLANET_SYMBOL[ruler]} · ${decanLevelAndCost(state, decan)}`;
}

/** A decan's cell, `☉ · 3 · 6.99e7`: its row names the sign and its column the decan, so it reads ruler, level and next cost. */
export const decanCellReadout = (state: GameState, decan: Decan): string => `${PLANET_SYMBOL[decanInfo(decan).ruler]} · ${decanLevelAndCost(state, decan)}`;

const NUMERALS = ['I', 'II', 'III'] as const;

/**
 * A cell's text with each number kept whole: a word joiner after every
 * thousands space, so a narrow cell wraps between `name · level · cost`, never
 * inside `153 600`.
 */
const cellText = (text: string): string => textPresentation(text).replace(/\u2009/g, '\u2009\u2060');

/**
 * The Zodiac tab (specs 05, 07 and 09): one table of the twelve signs in
 * zodiac order. Each row's first cell is its sign, `♌ Leo · 3 · 879`, or the
 * dim glyph alone while sealed; once decans are disclosed, three cells follow,
 * I to III, each a revealed decan's ruler, level and next cost, or empty until
 * revealed. A cell the honey covers has a full stroke; one it can't is muted.
 * Any click selects in the Inspector; a click on an affordable cell buys one
 * level, a shift-click as many as honey covers. From Citrinitas the tab's
 * header holds `Auto-buy · on`, which a click turns off and on. Shown only in
 * tending. Gold and ground only: hue is reserved for elements.
 */
export function ZodiacTab({ state, dispatch, now, onSelect, onSelectDecan, autoBuy = false, decans = false }: ZodiacTabProps) {
  const buying = state.session.mode === 'tending' && !state.honesty;
  return (
    <div class="zodiac-tab">
      {autoBuy && (
        <div class="tab-head">
          <button type="button" data-auto-buy aria-pressed={state.autoBuy} onClick={() => dispatch({ type: 'setAutoBuy', on: !state.autoBuy, at: now() })}>
            {`Auto-buy · ${state.autoBuy ? 'on' : 'off'}`}
          </button>
        </div>
      )}
      <table class="zodiac" aria-label="Zodiac">
        {decans && (
          <thead>
            <tr>
              <td />
              {NUMERALS.map((n) => (
                <th key={n} scope="col">
                  {n}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {SIGNS.map((sign) => {
            const open = signOpen(state, sign.name);
            const affordable = signAffordable(state, sign.name);
            return (
              <tr key={sign.name} data-sign={sign.name}>
                <th scope="row">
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
                    {cellText(open ? signReadout(state, sign) : signGlyph(sign.name))}
                  </button>
                </th>
                {decans &&
                  DECANS.filter((d) => d.sign === sign.name).map(({ decan }) => (
                    <td key={decan} class="decan">
                      {state.revealedDecans.includes(decan) && <DecanCell state={state} decan={decan} buying={buying} dispatch={dispatch} now={now} onSelect={onSelectDecan} />}
                    </td>
                  ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** A revealed decan's cell: selects it, and buys a level (shift: as many as honey covers) when affordable. */
function DecanCell({ state, decan, buying, dispatch, now, onSelect }: { state: GameState; decan: Decan; buying: boolean; dispatch: (a: Action) => void; now: () => number; onSelect: (decan: Decan) => void }) {
  const affordable = decanAffordable(state, decan);
  return (
    <button
      type="button"
      data-decan={decan}
      aria-disabled={affordable ? undefined : true}
      onClick={(e: { shiftKey: boolean }) => {
        onSelect(decan);
        if (buying && affordable) dispatch({ type: 'buyDecan', decan, max: e.shiftKey, at: now() });
      }}
    >
      {cellText(decanCellReadout(state, decan))}
    </button>
  );
}
