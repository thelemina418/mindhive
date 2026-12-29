/**
 * What the hive has and spends, as drawings (#587, #589, #593), each reduced
 * to one shape: honey, a cell full of it; royal jelly, a crown; and a bee, a
 * striped body under two wings. One stands after an amount wherever there is
 * one: the top strip, a price, a bounty. The crown and the wings are the pale
 * of the shell's marks and the cell and the body honey, in the dark that
 * marks honey, so each reads alike on the sheet, on the dark sheet and on
 * honey. On a control that can't be pressed it is an outline. Never read out:
 * the words beside it, or kept for a screen reader, say which it is. Styled
 * in goods.css.
 */

export const HoneyMark = () => (
  <svg class="goods honey-mark" viewBox="-12 -12 24 24" aria-hidden="true">
    <polygon class="honey" points="0.00,-10.40 9.01,-5.20 9.01,5.20 0.00,10.40 -9.01,5.20 -9.01,-5.20" />
  </svg>
);

export const JellyMark = () => (
  <svg class="goods jelly-mark" viewBox="-12 -12 24 24" aria-hidden="true">
    <path class="pale" d="M-9,8 L-10.4,-5.5 L-4.6,-0.6 L0,-8.6 L4.6,-0.6 L10.4,-5.5 L9,8Z" />
  </svg>
);

/** A bee of any caste: what a comb is paid in, and the count in the top strip. */
export const BeeMark = () => (
  <svg class="goods bee-mark" viewBox="-12 -12 24 24" aria-hidden="true">
    <path class="pale" d="M-1,-1.6 C-8,-3 -11,-7.6 -8,-9.6 C-5,-11.6 -1,-7 0,-2Z M1,-1.6 C8,-3 11,-7.6 8,-9.6 C5,-11.6 1,-7 0,-2Z" />
    <ellipse class="honey" cy="4" rx="5.6" ry="7" />
    <path class="stripe" d="M-4.8,2 H4.8 M-4.8,6.6 H4.8" />
  </svg>
);

/** An amount of royal jelly: the number, its mark, and its name for a screen reader. */
export const JellyAmount = ({ children }: { children: preact.ComponentChildren }) => (
  <span class="goods-amount">
    {children}
    <JellyMark />
    <span class="visually-hidden"> royal jelly</span>
  </span>
);
