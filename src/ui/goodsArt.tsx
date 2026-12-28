/**
 * What the hive has and spends, as drawings (#587, #589): honey, a pot with
 * it running over the rim; royal jelly, a dollop in a crown set crooked; and a
 * bee. One stands after an amount wherever there is one: the top strip, a
 * price, a bounty. The pot, the jelly and the bee's wings are the pale of the shell's marks and what
 * lies on them honey, in the dark that marks honey, so each reads alike on
 * the sheet, on the dark sheet and on honey. On a control that can't be
 * pressed it is an outline. Never read out: the words beside it, or kept for
 * a screen reader, say which it is. Styled in goods.css.
 */

export const HoneyMark = () => (
  <svg class="goods honey-mark" viewBox="-12 -12 24 24" aria-hidden="true">
    <path class="pale" d="M-7.6,-4.4 C-11.6,1 -10,10.6 -4.6,10.6 H4.6 C10,10.6 11.6,1 7.6,-4.4Z" />
    <path class="honey thin" d="M-8.2,-3.4 H8.2 C9.6,-1.4 9.8,1.6 8,1.8 C6.2,2 6.6,-0.6 5.2,-0.6 C3.7,-0.6 4.3,6.2 1.9,6.2 C-0.5,6.2 0.2,1.2 -1.5,1.2 C-3.1,1.2 -2.5,3.6 -4.6,3.6 C-6.6,3.6 -6,0.6 -7.6,0.6 C-9.2,0.6 -9.2,-1.6 -8.2,-3.4Z" />
    <rect class="honey" x="-9" y="-8.6" width="18" height="5" rx="2.5" />
  </svg>
);

export const JellyMark = () => (
  <svg class="goods jelly-mark" viewBox="-12 -12 24 24" aria-hidden="true">
    <path class="pale" d="M-10.2,5.2 C-10.2,-1.6 -6,-4.6 0,-4.6 C6,-4.6 10.2,-1.6 10.2,5.2 C10.2,9 8,10.8 4.8,10.8 H-4.8 C-8,10.8 -10.2,9 -10.2,5.2Z" />
    <path class="glint" d="M-6.4,4.6 C-6.4,2.2 -5.2,0.4 -3.2,-0.4" />
    <path class="honey" transform="translate(0.6 0) rotate(10 0 -4)" d="M-4.8,-3.4 L-6.2,-9.4 L-2.7,-7.2 L0,-11 L2.7,-7.2 L6.2,-9.4 L4.8,-3.4 Q0,-2.2 -4.8,-3.4Z" />
  </svg>
);

/** A bee of any caste: what a comb is paid in, and the count in the top strip. Its head is the ink of the words beside it, so it is there on the dark sheet too. */
export const BeeMark = () => (
  <svg class="goods bee-mark" viewBox="-12 -12 24 24" aria-hidden="true">
    <g transform="rotate(-10)">
      <path class="pale" d="M1,-2.6 C-1.8,-6.4 -2.6,-11 0.4,-11.2 C3.4,-11.4 4.4,-7 3.4,-2.6Z" />
      <path class="pale" d="M-1.6,-2.4 C-6.4,-4.4 -9.6,-8 -7.6,-10.2 C-5.4,-12.4 -0.6,-8 1.4,-2.8Z" />
      <path class="head thin" d="M-11.4,4.2 L-8.4,2.4 V6Z" />
      <path class="honey" d="M-9.2,4 C-9.2,-0.8 -5,-3.2 0,-3.2 C6,-3.2 10.4,-0.4 10.4,4 C10.4,8.4 6,11 0,11 C-5,11 -9.2,8.8 -9.2,4Z" />
      <path class="stripe" d="M-4.4,-2 C-3,1.6 -3,6.4 -4.4,9.8 M0.8,-2.8 C2.2,1.4 2.2,6.6 0.8,10.6" />
      <path class="head" d="M6,-2 C5,1.6 5,6.4 6,10 C8.8,9 10.4,6.8 10.4,4 C10.4,1.2 8.8,-0.9 6,-2Z" />
      <path class="feeler" d="M8.6,-1.2 C9,-3.6 10,-4.8 11.6,-5" />
    </g>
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
