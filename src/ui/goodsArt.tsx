/**
 * What the hive has and spends, as drawings (#587, #589, #593), each reduced
 * to one shape: honey, a cell full of it; royal jelly, a crown; a Hero's
 * renown, a cut gem in its own colour (#653); the Oak's gift, an
 * acorn (#655); and a bee, a
 * striped body under two wings. One stands after an amount wherever there is
 * one: the top strip, a price, a bounty. The crown and the wings are the pale
 * of the shell's marks and the cell and the body honey, in the dark that
 * marks honey, so each reads alike on the sheet, on the dark sheet and on
 * honey. On a control that can't be pressed it is an outline. Never read out:
 * the words beside it, or kept for a screen reader, say which it is. Styled
 * in goods.css.
 */
import type { HeroId } from '../engine/engine';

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

/** Renown (#653): a cut gem, in the colour of the Hero whose it is, as no Hero's may be spent on another. */
export const RenownMark = ({ hero }: { hero: HeroId }) => (
  <svg class="goods renown-mark" data-hero={hero} viewBox="-12 -12 24 24" aria-hidden="true">
    <Gem />
  </svg>
);

const Gem = () => (
  <>
    <path class="gem" d="M-6.2,-8.6 H6.2 L10.6,-2.4 L0,10.2 L-10.6,-2.4Z" />
    <path class="facets" d="M-10.6,-2.4 H10.6 M-4,-2.4 L0,10.2 L4,-2.4" />
  </>
);

/** The gem within a larger drawing: a figure of the Grimoire's. */
export const GemFigure = ({ hero }: { hero: HeroId }) => (
  <g class="goods renown-mark" data-hero={hero}>
    <Gem />
  </g>
);

/** An acorn (#655): what a hollow freed leaves the hive for good. */
export const AcornMark = () => (
  <svg class="goods acorn-mark" viewBox="-12 -12 24 24" aria-hidden="true">
    <Acorn />
  </svg>
);

const Acorn = () => (
  <>
    <path class="honey" d="M-6.6,-1.6 C-6.6,5 -3,8.2 0,10.6 C3,8.2 6.6,5 6.6,-1.6Z" />
    <path class="pale" d="M-8.8,-1.6 C-8.8,-6.4 -4.8,-8 0,-8 C4.8,-8 8.8,-6.4 8.8,-1.6Z" />
    <path class="stem" d="M0,-8 V-11" />
  </>
);

/** The acorn within a larger drawing, given or not yet. */
export const AcornFigure = ({ at, waits = false }: { at: number; waits?: boolean }) => (
  <g class={waits ? 'waits' : undefined} transform={`translate(${at} 0)`}>
    <g class="goods acorn-mark">
      <Acorn />
    </g>
  </g>
);

/** An amount of a Hero's renown: the number, its mark, and its name for a screen reader. */
export const RenownAmount = ({ hero, children }: { hero: HeroId; children: preact.ComponentChildren }) => (
  <span class="goods-amount">
    {children}
    <RenownMark hero={hero} />
    <span class="visually-hidden"> renown</span>
  </span>
);

/** An amount of royal jelly: the number, its mark, and its name for a screen reader. */
export const JellyAmount = ({ children }: { children: preact.ComponentChildren }) => (
  <span class="goods-amount">
    {children}
    <JellyMark />
    <span class="visually-hidden"> royal jelly</span>
  </span>
);
