import { glanceHandlers } from './glance';
import { textPresentation } from './glyph';
import { affords, cost, decanCellReadout, gainCell, signCellReadout, signGlyph } from './zodiacReadout';
import { affordableCounts, decanCost, DECANS, isSign, permits, signCost, signOpen, signRectified, SIGNS, type Action, type Decan, type GameState, type Sign } from '../engine/engine';

export interface ZodiacTabProps {
  state: GameState;
  dispatch: (action: Action) => void;
  /** Wall-clock ms, to stamp a purchase. */
  now: () => number;
  /** Shows a clicked sign in the Inspector, sealed or open, bought or not. */
  onSelect: (sign: Sign) => void;
  /** Shows a clicked decan in the Inspector, bought or not. */
  onSelectDecan: (decan: Decan) => void;
  /** Previews a hovered or focused sign or decan, and null as the pointer or focus leaves it (spec 15). */
  onPreview?: (item: Sign | Decan | null) => void;
  /** Whether the decan columns are disclosed (the first decan revealed). */
  decans?: boolean;
  /** The sign or decan selected in the Inspector, which a tap on touch buys (spec 16). */
  selected?: Sign | Decan | null;
}

/** Whether a level of `item` would be bought now: the engine permits it, so honey covers it in tending with no report owed. */
const buys = (state: GameState, item: Sign | Decan): boolean =>
  permits(state, isSign(item) ? { type: 'buySign', sign: item, max: false } : { type: 'buyDecan', decan: item, max: false }) === true;

/**
 * The sign or decan readout's `Buy · <cost>` (spec 16): one level, as a click
 * on its cell buys. Drawn disabled, sending nothing, while the honey falls
 * short or outside tending; absent while the sign is sealed or has no cost.
 */
export function BuyControl({ state, item, dispatch, now }: { state: GameState; item: Sign | Decan; dispatch: (action: Action) => void; now: () => number }) {
  const sign = isSign(item);
  if (sign && !signOpen(state, item)) return null;
  const next = sign ? signCost(state, item) : decanCost(state, item);
  if (next === null) return null;
  const enabled = buys(state, item);
  const buy = () => dispatch(sign ? { type: 'buySign', sign: item, max: false, at: now() } : { type: 'buyDecan', decan: item, max: false, at: now() });
  return (
    <button type="button" class="buy" aria-disabled={enabled ? undefined : true} onClick={enabled ? buy : () => {}}>
      {`Buy · ${cost(next)}`}
    </button>
  );
}

/** The decan column heads, once decans are disclosed. */
function DecanHead() {
  return (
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
  );
}

const NUMERALS = ['I', 'II', 'III'] as const;

/**
 * A cell's text with each number kept whole: a word joiner after every
 * thousands space, so a narrow cell wraps between `name · level · cost`, never
 * inside `153 600`.
 */
const cellText = (text: string): string => textPresentation(text).replace(/\u2009/g, '\u2009\u2060');

/**
 * A cell's button as its press and click see it: whether the press that will
 * end in its next click began on touch is kept on the button itself
 * (`data-touched`), so it belongs to that one cell and outlasts a re-render
 * between the two. Optional, as a test's click may carry none.
 */
type Pressed = { readonly currentTarget?: { readonly dataset: DOMStringMap } | null };

/**
 * A buy cell's props, a sign's or a decan's: disabled unless `enabled`,
 * the engine permitting its next level bought now. Hovering over it or focusing it previews it in
 * the Inspector while nothing is clicked (spec 15), so reading never buys; any
 * click selects it, and a click on an enabled one buys a level, a shift-click
 * as many as honey covers. On touch (spec 16) the first tap only selects; a tap
 * on the cell already `selected` buys.
 */
function buyCell(enabled: boolean, selected: boolean, select: () => void, buy: (max: boolean) => void, preview: (on: boolean) => void) {
  return {
    'aria-disabled': enabled ? undefined : true,
    ...glanceHandlers(preview),
    onPointerDown: (e: { pointerType: string } & Pressed) => {
      if (e.currentTarget) e.currentTarget.dataset.touched = String(e.pointerType === 'touch');
    },
    onClick: (e: { shiftKey: boolean } & Pressed) => {
      const tap = e.currentTarget?.dataset.touched === 'true';
      if (e.currentTarget) delete e.currentTarget.dataset.touched;
      select();
      if (enabled && (!tap || selected)) buy(e.shiftKey);
    },
  } as const;
}

/**
 * The Zodiac tab (specs 05, 07 and 09): one table of the twelve signs in
 * zodiac order. Each row's first cell is its sign, `♌ Leo · 3 · 879`, or the
 * dim glyph alone while sealed; once decans are disclosed, three cells follow,
 * I to III, each a revealed decan's ruler and level, `♄ 33`, or empty until
 * revealed (spec 16: the cost is in the Inspector). A cell the honey covers has a full stroke; one it can't is muted.
 * Any click selects in the Inspector; a click on an affordable cell buys one
 * level, a shift-click as many as honey covers. In a focus
 * session or a breather (spec 11) it is shown in full with every cell
 * disabled, a click only selecting, and each price followed by the levels the
 * honey buys now, `♌ Leo · 3 · 879 · ×2`; a decan, priced in the Inspector, has none. Gold and ground only: hue is
 * reserved for elements.
 */
export function ZodiacTab({ state, dispatch, now, onSelect, onSelectDecan, onPreview, decans = false, selected = null }: ZodiacTabProps) {
  // Producing, nothing is bought: the levels the honey buys now stand beside each price.
  const counts = state.session.mode === 'tending' ? null : affordableCounts(state);
  return (
    <div class="zodiac-tab">
      <table class="zodiac" aria-label="Zodiac">
        {decans && <DecanHead />}
        <tbody>
          {SIGNS.map((sign) => {
            const open = signOpen(state, sign.name);
            // Its readout, then the levels the honey buys while producing, then its gain (#201).
            // Beside the decans, its name and level are its label's and the Inspector's.
            const openCell = (full: boolean) =>
              `${signCellReadout(state, sign, full)}${counts ? affords(counts[sign.name] ?? 0) : ''}${gainCell(state, { kind: 'sign', sign: sign.name })}`;
            return (
              <tr key={sign.name} data-sign={sign.name}>
                <th scope="row">
                  <button
                    type="button"
                    data-sign={sign.name}
                    class={open ? (signRectified(state.hive, sign.name) ? 'rectified' : undefined) : 'sealed'}
                    aria-label={open ? (decans ? openCell(true).replace(`${signGlyph(sign.name)} `, '') : undefined) : sign.name}
                    {...buyCell(
                      buys(state, sign.name),
                      selected === sign.name,
                      () => onSelect(sign.name),
                      (max) => dispatch({ type: 'buySign', sign: sign.name, max, at: now() }),
                      (on) => onPreview?.(on ? sign.name : null),
                    )}
                  >
                    {cellText(open ? openCell(!decans) : signGlyph(sign.name))}
                  </button>
                </th>
                {decans &&
                  DECANS.filter((d) => d.sign === sign.name).map(({ decan }) => (
                    <td key={decan} class="decan">
                      {state.revealedDecans.includes(decan) && <DecanCell state={state} decan={decan} selected={selected === decan} dispatch={dispatch} now={now} onSelect={onSelectDecan} onPreview={onPreview} />}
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

/** A revealed decan's cell, its ruler and level: selects it, and buys a level (shift: as many as honey covers) when affordable. */
function DecanCell({ state, decan, selected, dispatch, now, onSelect, onPreview }: { state: GameState; decan: Decan; selected: boolean; dispatch: (a: Action) => void; now: () => number; onSelect: (decan: Decan) => void; onPreview: ((item: Decan | null) => void) | undefined }) {
  return (
    <button
      type="button"
      data-decan={decan}
      {...buyCell(
        buys(state, decan),
        selected,
        () => onSelect(decan),
        (max) => dispatch({ type: 'buyDecan', decan, max, at: now() }),
        (on) => onPreview?.(on ? decan : null),
      )}
    >
      {decanCellReadout(state, decan)}
    </button>
  );
}
