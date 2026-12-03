/**
 * The Inspector cut to whole lines (spec 16). The stylesheet gives the
 * Inspector all the height the panel leaves in the side column; this sets
 * `--inspector-lines` on the column to the height of the whole readout lines
 * that fit in it, which the stylesheet takes as the Inspector's greatest
 * height. Its height so follows the window, never what it reads.
 */

/** A readout line in the Inspector, in rem: its line-height (1.35) and the margin between lines (0.15). */
const LINE = 1.5;
/** The margins above the first line and below the last, in rem, which never collapse into the Inspector's padding. */
const EDGES = 0.15;

const px = (value: string): number => parseFloat(value) || 0;

/** Sets `--inspector-lines` on `side` for the room its other children and gaps leave the Inspector; `rem` is the root font size in px. */
export function fitInspector(side: HTMLElement, rem: number): void {
  const children = [...side.children] as HTMLElement[];
  const inspector = children.find((c) => c.classList.contains('inspector'));
  if (!inspector) return;
  const gap = px(getComputedStyle(side).rowGap);
  const others = children.filter((c) => c !== inspector).reduce((sum, c) => sum + c.offsetHeight, 0);
  const box = getComputedStyle(inspector);
  const chrome = px(box.paddingTop) + px(box.paddingBottom) + px(box.borderTopWidth) + px(box.borderBottomWidth);
  const room = side.clientHeight - others - gap * (children.length - 1) - chrome;
  const lines = Math.max(0, Math.floor((room / rem - EDGES) / LINE + 1e-6));
  side.style.setProperty('--inspector-lines', `${+(lines * LINE + EDGES).toFixed(3)}rem`);
}

/** The column's observers, by column, so a re-render never rebinds. */
const bound = new WeakMap<HTMLElement, () => void>();
let current: HTMLElement | null = null;

/**
 * The side column's ref: fits the Inspector on mount, and again whenever the
 * column or anything in it is resized, or a line such as the calm line comes
 * or goes. Unbinds on unmount.
 */
export function fitInspectorRef(el: HTMLElement | null): void {
  if (current && current !== el) {
    bound.get(current)?.();
    bound.delete(current);
  }
  current = el;
  if (!el || bound.has(el) || typeof ResizeObserver === 'undefined') return;
  const fit = () => fitInspector(el, px(getComputedStyle(document.documentElement).fontSize) || 16);
  const resized = new ResizeObserver(fit);
  const watch = () => {
    resized.disconnect();
    resized.observe(el);
    for (const child of el.children) if (!child.classList.contains('inspector')) resized.observe(child);
  };
  const changed = new MutationObserver(() => {
    watch();
    fit();
  });
  changed.observe(el, { childList: true });
  watch();
  fit();
  bound.set(el, () => {
    resized.disconnect();
    changed.disconnect();
  });
}
