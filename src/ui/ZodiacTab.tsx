import { glanceHandlers } from './glance';
import { textPresentation } from './glyph';
import { inHue } from './ElementSymbol';
import { ELEMENT_SYMBOL } from './format';
import { affords, cost, decanCellReadout, elementCellReadout, elementReadout, gainCell, signCellReadout, signGlyph } from './zodiacReadout';
import { affordableCounts, decanCost, DECANS, ELEMENT_LEVELS, elementCost, FOUR_ELEMENTS, isElementLevel, isSign, maxElementBuy, permits, signCost, signInfo, signOpen, signRectified, TRIPLICITY, type Action, type Decan, type GameState, type LevelledQi, type Sign } from '../engine/engine';

/** What the Zodiac table buys: an element level, a sign or a decan. */
export type ZodiacItem = LevelledQi | Sign | Decan;

export interface ZodiacTabProps {
  state: GameState;
  dispatch: (action: Action) => void;
  /** Wall-clock ms, to stamp a purchase. */
  now: () => number;
  /** Shows a clicked element level or sign in the Inspector, sealed or open, bought or not. */
  onSelect: (item: LevelledQi | Sign) => void;
  /** Shows a clicked decan in the Inspector, bought or not. */
  onSelectDecan: (decan: Decan) => void;
  /** Previews a hovered or focused element level, sign or decan, and null as the pointer or focus leaves it (spec 15). */
  onPreview?: (item: ZodiacItem | null) => void;
  /** Whether the decan columns are disclosed (the first decan revealed). */
  decans?: boolean;
  /** Hovers an element level's row with a mouse or pen, and null as it leaves: the map highlights what it acts on (spec 18, spec 19). */
  onElementHover?: (element: LevelledQi | null) => void;
  /** Hovers an open sign's cell with a mouse or pen, and null as it leaves: the map highlights what it acts on, by its modality (#211). */
  onSignHover?: (sign: Sign | null) => void;
  /** The element level, sign or decan selected in the Inspector, which a tap on touch buys (spec 16). */
  selected?: ZodiacItem | null;
}

/** The action buying `item`: one level, or with `max` as many as honey covers. */
const buyAction = (item: ZodiacItem, max: boolean) =>
  isElementLevel(item)
    ? ({ type: 'buyElement', element: item, max } as const)
    : isSign(item)
      ? ({ type: 'buySign', sign: item, max } as const)
      : ({ type: 'buyDecan', decan: item, max } as const);

/** Whether a level of `item` would be bought now: the engine permits it, so honey covers it in tending with no report owed. */
const buys = (state: GameState, item: ZodiacItem): boolean => permits(state, buyAction(item, false)) === true;

/**
 * The element level, sign or decan readout's `Buy · <cost>` (spec 16): one
 * level, as a click on its cell buys. Drawn disabled, sending nothing, while
 * the honey falls short or outside tending; absent while the sign is sealed
 * or has no cost.
 */
export function BuyControl({ state, item, dispatch, now }: { state: GameState; item: ZodiacItem; dispatch: (action: Action) => void; now: () => number }) {
  if (isSign(item) && !signOpen(state, item)) return null;
  const next = isElementLevel(item) ? elementCost(state, item) : isSign(item) ? signCost(state, item) : decanCost(state, item);
  if (next === null) return null;
  const enabled = buys(state, item);
  const buy = () => dispatch({ ...buyAction(item, false), at: now() });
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
 * The Zodiac tab (specs 05, 07, 09 and 19): its first layer the five
 * element levels above the table, each its symbol in its hue (raw qi's word in
 * gold) and the honey/s a level would add, `🜂 +4.1/s` (#201): named in full
 * with its level, cost, and producing the levels the honey buys, for a screen
 * reader and in the Inspector; like a decan's, its cell carries no count, then the table of the twelve signs, each
 * under its element (#207): a row group per element in the element levels' order, its cardinal, fixed then mutable
 * sign, a hairline between groups. Each row's first cell is its sign, `♌ Leo · 3 · 879`, or the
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
export function ZodiacTab({ state, dispatch, now, onSelect, onSelectDecan, onPreview, onElementHover, onSignHover, decans = false, selected = null }: ZodiacTabProps) {
  // Producing, nothing is bought: the levels the honey buys now stand beside each price.
  const counts = state.session.mode === 'tending' ? null : affordableCounts(state);
  return (
    <div class="zodiac-tab">
      {/* The first layer (spec 19): what each element's qi, and raw qi, is worth at the Heart, above the signs and their decans. */}
      <div class="element-levels" role="group" aria-label="Element levels">
        {ELEMENT_LEVELS.map((element) => (
          <button
            key={element}
            type="button"
            data-element={element}
            aria-label={`${elementReadout(state, element)}${counts ? affords(maxElementBuy(state, element).count) : ''}${gainCell(state, { kind: 'element', element })}`}
            {...hovered(
              buyCell(
                buys(state, element),
                selected === element,
                () => onSelect(element),
                (max) => dispatch({ ...buyAction(element, max), at: now() }),
                (on) => onPreview?.(on ? element : null),
              ),
              element,
              onElementHover,
            )}
          >
            {inHue(elementCellReadout(state, element))}
          </button>
        ))}
      </div>
      <table class="zodiac" aria-label="Zodiac">
        {decans && <DecanHead />}
        {FOUR_ELEMENTS.map((element) => (
          <tbody key={element} data-element={element} aria-label={`${ELEMENT_SYMBOL[element]} ${element} signs`}>
            {TRIPLICITY[element].map(signInfo).map((sign) => {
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
                      {...hovered(
                        buyCell(
                          buys(state, sign.name),
                          selected === sign.name,
                          () => onSelect(sign.name),
                          (max) => dispatch({ type: 'buySign', sign: sign.name, max, at: now() }),
                          (on) => onPreview?.(on ? sign.name : null),
                        ),
                        sign.name,
                        open ? onSignHover : undefined,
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
        ))}
      </table>
    </div>
  );
}

/**
 * An element level's or open sign's cell, `cell`'s props with its hover: `buyCell`'s preview,
 * then, for a mouse or pen (touch has no hover), the map's highlight of what it acts on.
 */
function hovered<T extends LevelledQi | Sign>(cell: ReturnType<typeof buyCell>, item: T, onHover: ((item: T | null) => void) | undefined) {
  if (!onHover) return cell;
  return {
    ...cell,
    onPointerEnter: (e?: { pointerType?: string }) => {
      cell.onPointerEnter();
      if (e?.pointerType !== 'touch') onHover(item);
    },
    onPointerLeave: () => {
      cell.onPointerLeave();
      onHover(null);
    },
  };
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
