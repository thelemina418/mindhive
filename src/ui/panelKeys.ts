/**
 * The panel and the Tree by keyboard (#556): an arrow goes from the control
 * focused to the nearest one that way, by where they stand on the page, as
 * on the map it goes to the nearest cell. The rule is pure; `walkControls`
 * reads the page.
 */
import type { Arrow } from './mapKeys';

/** A control's box on the page. */
export interface Box {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/** How far apart two spans are along one axis; 0 where they overlap. */
const gap = (a: number, b: number, c: number, d: number): number => Math.max(0, c - b, a - d);

/** What a step aside costs against one ahead: a control in line is taken before a nearer one off it. */
const ASIDE = 2;

/** Which of `boxes` an `arrow` goes to from `from`, or -1 with none that way. */
export function toward(boxes: readonly Box[], from: Box, arrow: Arrow): number {
  const across = arrow === 'ArrowLeft' || arrow === 'ArrowRight';
  const way = arrow === 'ArrowRight' || arrow === 'ArrowDown' ? 1 : -1;
  const mid = (b: Box) => (across ? (b.left + b.right) / 2 : (b.top + b.bottom) / 2);
  const side = (b: Box) => (across ? (b.top + b.bottom) / 2 : (b.left + b.right) / 2);
  let best = -1;
  let least = Infinity;
  boxes.forEach((b, i) => {
    if ((mid(b) - mid(from)) * way < 2) return;
    const ahead = across ? gap(from.left, from.right, b.left, b.right) : gap(from.top, from.bottom, b.top, b.bottom);
    const aside = across ? gap(from.top, from.bottom, b.top, b.bottom) : gap(from.left, from.right, b.left, b.right);
    const cost = ahead + ASIDE * aside + 0.1 * (Math.abs(mid(b) - mid(from)) + Math.abs(side(b) - side(from)));
    if (cost < least) [best, least] = [i, cost];
  });
  return best;
}

/** What takes focus in the panel or on the Tree's page. */
const CONTROLS = 'button:not(:disabled), select:not(:disabled), input:not(:disabled), [tabindex="0"]';

/** The controls under `root` that are drawn, in the page's order. */
export const controlsIn = (root: Element): (HTMLElement | SVGElement)[] => [...root.querySelectorAll<HTMLElement | SVGElement>(CONTROLS)].filter((el) => el.getClientRects().length > 0);

/** Moves focus from the control focused under `root` to the nearest that way. Whether focus was there to move. */
export function walkControls(root: Element, arrow: Arrow): boolean {
  const from = document.activeElement;
  if (from === null || !root.contains(from)) return false;
  const others = controlsIn(root).filter((el) => el !== from);
  const to = toward(others.map((el) => el.getBoundingClientRect()), from.getBoundingClientRect(), arrow);
  others[to]?.focus();
  return true;
}
