import { textPresentation } from './glyph';
import { affords, decanCellReadout, signGlyph, signReadout } from './zodiacReadout';
import { affordableCounts, decanAffordable, decanMaxBuy, DECANS, signAffordable, signOpen, signRectified, SIGNS, type Action, type Decan, type GameState, type Sign } from '../engine/engine';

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
 * A buy cell's props, a sign's or a decan's: disabled unless `buying` and
 * honey covers its next level. Hovering over it or focusing it previews it in
 * the Inspector while nothing is clicked (spec 15), so reading never buys; any
 * click (a tap on touch) selects it, and a click on an enabled one buys a
 * level, a shift-click as many as honey covers.
 */
function buyCell(affordable: boolean, buying: boolean, select: () => void, buy: (max: boolean) => void, preview: (on: boolean) => void) {
  const enabled = buying && affordable;
  return {
    'aria-disabled': enabled ? undefined : true,
    onPointerEnter: () => preview(true),
    onPointerLeave: () => preview(false),
    onFocus: () => preview(true),
    onBlur: () => preview(false),
    onClick: (e: { shiftKey: boolean }) => {
      select();
      if (enabled) buy(e.shiftKey);
    },
  } as const;
}

/**
 * The Zodiac tab (specs 05, 07 and 09): one table of the twelve signs in
 * zodiac order. Each row's first cell is its sign, `♌ Leo · 3 · 879`, or the
 * dim glyph alone while sealed; once decans are disclosed, three cells follow,
 * I to III, each a revealed decan's ruler, level and next cost, or empty until
 * revealed. A cell the honey covers has a full stroke; one it can't is muted.
 * Any click selects in the Inspector; a click on an affordable cell buys one
 * level, a shift-click as many as honey covers. In a focus
 * session or a breather (spec 11) it is shown in full with every cell
 * disabled, a click only selecting, and each price followed by the levels the
 * honey buys now, `♌ Leo · 3 · 879 · ×2`. Gold and ground only: hue is
 * reserved for elements.
 */
export function ZodiacTab({ state, dispatch, now, onSelect, onSelectDecan, onPreview, decans = false }: ZodiacTabProps) {
  const buying = state.session.mode === 'tending' && !state.honesty;
  // Producing, nothing is bought: the levels the honey buys now stand beside each price.
  const counts = state.session.mode === 'tending' ? null : affordableCounts(state);
  return (
    <div class="zodiac-tab">
      <table class="zodiac" aria-label="Zodiac">
        {decans && <DecanHead />}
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
                    {...buyCell(
                      affordable,
                      buying,
                      () => onSelect(sign.name),
                      (max) => dispatch({ type: 'buySign', sign: sign.name, max, at: now() }),
                      (on) => onPreview?.(on ? sign.name : null),
                    )}
                  >
                    {cellText(open ? `${signReadout(state, sign)}${counts ? affords(counts[sign.name] ?? 0) : ''}` : signGlyph(sign.name))}
                  </button>
                </th>
                {decans &&
                  DECANS.filter((d) => d.sign === sign.name).map(({ decan }) => (
                    <td key={decan} class="decan">
                      {state.revealedDecans.includes(decan) && <DecanCell state={state} decan={decan} buying={buying} counted={counts !== null} dispatch={dispatch} now={now} onSelect={onSelectDecan} onPreview={onPreview} />}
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

/** A revealed decan's cell: selects it, and buys a level (shift: as many as honey covers) when affordable; `counted`, the levels the honey buys now follow its price. */
function DecanCell({ state, decan, buying, counted, dispatch, now, onSelect, onPreview }: { state: GameState; decan: Decan; buying: boolean; counted: boolean; dispatch: (a: Action) => void; now: () => number; onSelect: (decan: Decan) => void; onPreview: ((item: Decan | null) => void) | undefined }) {
  return (
    <button
      type="button"
      data-decan={decan}
      {...buyCell(
        decanAffordable(state, decan),
        buying,
        () => onSelect(decan),
        (max) => dispatch({ type: 'buyDecan', decan, max, at: now() }),
        (on) => onPreview?.(on ? decan : null),
      )}
    >
      {cellText(`${decanCellReadout(state, decan)}${counted ? affords(decanMaxBuy(state, decan).count) : ''}`)}
    </button>
  );
}
