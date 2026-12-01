import { textPresentation } from './glyph';
import { decanCellReadout, decanCountReadout, signCountReadout, signGlyph, signReadout } from './zodiacReadout';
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
  /** Whether the auto-buy toggle is disclosed (Citrinitas on). */
  autoBuy?: boolean;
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

/**
 * The Zodiac table read-only, as the focus panel shows it in a focus session
 * and a breather (spec 10): each open sign's row `♌ Leo · 3 · ×2`, ×2 the
 * levels the current honey buys now (`affordableCounts`), no count when it
 * buys none; a sealed sign's dim glyph alone; each revealed decan's cell
 * counted the same way. Nothing in it can be clicked.
 */
export function ZodiacCounts({ state, decans = false }: { state: GameState; decans?: boolean }) {
  const counts = affordableCounts(state);
  return (
    <table class="zodiac counts" aria-label="Zodiac">
      {decans && <DecanHead />}
      <tbody>
        {SIGNS.map((sign) => {
          const open = signOpen(state, sign.name);
          return (
            <tr key={sign.name} data-sign={sign.name}>
              <th scope="row" class={open ? undefined : 'sealed'} aria-label={open ? undefined : sign.name}>
                {cellText(open ? signCountReadout(state, sign, counts[sign.name] ?? 0) : signGlyph(sign.name))}
              </th>
              {decans &&
                DECANS.filter((d) => d.sign === sign.name).map(({ decan }) => (
                  <td key={decan} class="decan">
                    {state.revealedDecans.includes(decan) && cellText(decanCountReadout(state, decan, decanMaxBuy(state, decan).count))}
                  </td>
                ))}
            </tr>
          );
        })}
      </tbody>
    </table>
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
 * A buy cell's props, a sign's or a decan's: muted unless honey covers its
 * next level. Hovering over it or focusing it previews it in the Inspector, so
 * reading never buys; any click (a tap on touch) selects it, and a click on an
 * affordable one in tending buys a level, a shift-click as many as honey covers.
 */
function buyCell(affordable: boolean, buying: boolean, select: () => void, buy: (max: boolean) => void) {
  return {
    'aria-disabled': affordable ? undefined : true,
    onPointerEnter: select,
    onFocus: select,
    onClick: (e: { shiftKey: boolean }) => {
      select();
      if (buying && affordable) buy(e.shiftKey);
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
                    )}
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
  return (
    <button
      type="button"
      data-decan={decan}
      {...buyCell(
        decanAffordable(state, decan),
        buying,
        () => onSelect(decan),
        (max) => dispatch({ type: 'buyDecan', decan, max, at: now() }),
      )}
    >
      {cellText(decanCellReadout(state, decan))}
    </button>
  );
}
