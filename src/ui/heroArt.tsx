/**
 * The Heroes' emblems and portraits (spec 09, Heroes; ADR 0039; #538), the
 * author's choice of the options drawn. An emblem is the relic that brings its
 * Hero and leads everywhere: its lines are the ink of the words beside it, and
 * what lies on its honey is the dark that marks honey on the map, the same on
 * both sheets. A portrait stands beside it on the Hero's own page, on Plan and
 * on a hive's cell (`HiveCell.tsx`, #609), never on the map: a cell of the Hero's
 * colour with the head in the same dark and its eyes in the pale that marks the
 * shell's ground, so nothing in it turns over with the sheet. Both in a 104-unit box centred on the origin; styled in hero-art.css.
 */
import type { HeroId } from '../engine/engine';

const EMBLEMS: Readonly<Record<HeroId, preact.JSX.Element>> = {
  warrior: (
    <>
      <path class="wall" d="M-19,-33 L-38.1,-22 L-38.1,22 L0,44 L38.1,22 L38.1,-22 L19,-33" />
      <g transform="translate(0 -8) scale(.8)">
        <path class="honey-in" d="M0.0,-49.5 L10.0,-43.8 L10.0,-32.2 L0.0,-26.5 L-10.0,-32.2 L-10.0,-43.8Z" />
        <path class="bar" d="M-16,-22 L16,-22" />
        <path class="ink" d="M-8.5,-20 L8.5,-20 L7,3 L-7.4,-6Z" />
        <g transform="translate(7 3) rotate(-22) scale(.9)">
          <path class="ink" d="M-7.2,2 L6.6,11 L5.6,20 L13,14 L4.2,32 L0,52 L-4.2,32 L-13,14 L-5.8,20Z" />
        </g>
      </g>
    </>
  ),
  architect: (
    <>
      <circle class="fine" r="38" />
      <path class="fine" d="M0.0,-25.0 L0.0,-47.0" />
      <path class="fine" d="M21.7,-12.5 L40.7,-23.5" />
      <path class="fine" d="M21.7,12.5 L40.7,23.5" />
      <path class="fine" d="M0.0,25.0 L0.0,47.0" />
      <path class="fine" d="M-21.7,12.5 L-40.7,23.5" />
      <path class="fine" d="M-21.7,-12.5 L-40.7,-23.5" />
      <path class="honey-in" d="M0.0,-25.0 L21.7,-12.5 L21.7,12.5 L0.0,25.0 L-21.7,12.5 L-21.7,-12.5Z" />
      <circle class="dark" r="3.6" />
    </>
  ),
  matriarch: (
    <>
      <path class="wall" d="M-38,-31 L-38,11 L0,33 L38,11 L38,-31" />
      <g transform="translate(0 -13)">
        <path class="honey-in" d="M17,-12 C10,-27 -14,-25 -20,-7 C-26,13 -8,28 10,23 C19,20 23,12 20,4 C15,9 6,10 1,5 C-4,-1 0,-9 8,-8 C12,-7 15,-9 17,-12Z" />
      </g>
    </>
  ),
};

const PORTRAITS: Readonly<Record<HeroId, preact.JSX.Element>> = {
  warrior: (
    <>
      <path class="dark" d="M-46,54 C-45,36 -32,27 -13,27 L-8,54Z M46,54 C45,36 32,27 13,27 L8,54Z" />
      <path class="pale-line" d="M-38,41 C-33,35 -25,33 -16,34 M38,41 C33,35 25,33 16,34" />
      <path class="dark-line" d="M-8,-20 L-13,-31 L-24,-38 M8,-20 L12,-28" />
      <path class="dark" d="M0,-20 C15,-25 27,-16 25,-2 C23,12 10,24 0,26 C-10,24 -23,12 -25,-2 C-27,-16 -15,-25 0,-20Z" />
      <ellipse class="pale" cx="-14.5" cy="-2" rx="5.2" ry="9.6" transform="rotate(-14 -14.5 -2)" />
      <ellipse class="pale" cx="14.5" cy="-2" rx="5.2" ry="9.6" transform="rotate(14 14.5 -2)" />
      <path class="cut" d="M4,-16 L25,10" />
    </>
  ),
  architect: (
    <>
      <path class="pale-in" d="M-46,54 C-44,36 -22,28 0,33 C22,28 44,36 46,54Z" />
      <path class="dark-fine" d="M0,33 L0,54 M-20,31 L-13,54 M20,31 L13,54" />
      <path class="dark-line" d="M-9,-20 L0,-41 L9,-20" />
      <circle class="dark" cy="-40" r="3.4" />
      <path class="dark" d="M0,-20 C15,-25 27,-16 25,-2 C23,12 10,24 0,26 C-10,24 -23,12 -25,-2 C-27,-16 -15,-25 0,-20Z" />
      <ellipse class="pale" cx="-14.5" cy="-2" rx="5.2" ry="9.6" transform="rotate(-14 -14.5 -2)" />
      <ellipse class="pale" cx="14.5" cy="-2" rx="5.2" ry="9.6" transform="rotate(14 14.5 -2)" />
      <path class="pale-line" d="M0.0,0.6 L5.5,3.8 L5.5,10.2 L0.0,13.4 L-5.5,10.2 L-5.5,3.8Z" />
    </>
  ),
  matriarch: (
    <>
      <path class="pale-in" d="M-48,54 C-50,28 -34,16 0,16 C34,16 50,28 48,54Z" />
      <path class="dark-fine" d="M-33,46 Q-33,36 -25,29 M33,46 Q33,36 25,29 M-17,48 L-13,35 M17,48 L13,35 M0,48 L0,35" />
      <path class="dark-line" d="M-13,-19 C-20,-34 -36,-28 -36,-14 M13,-19 C20,-34 36,-28 36,-14" />
      <path class="dark" d="M0,-20 C15,-25 27,-16 25,-2 C23,12 10,24 0,26 C-10,24 -23,12 -25,-2 C-27,-16 -15,-25 0,-20Z" />
      <path class="pale-line" d="M-21,-1 Q-15,6 -8,1 M21,-1 Q15,6 8,1" />
      <path class="pale-in" d="M-11.0,-30.2 L-5.6,-27.1 L-5.6,-20.9 L-11.0,-17.8 L-16.4,-20.9 L-16.4,-27.1Z" />
      <path class="pale-in" d="M0.0,-33.2 L5.4,-30.1 L5.4,-23.9 L0.0,-20.8 L-5.4,-23.9 L-5.4,-30.1Z" />
      <path class="pale-in" d="M11.0,-30.2 L16.4,-27.1 L16.4,-20.9 L11.0,-17.8 L5.6,-20.9 L5.6,-27.1Z" />
    </>
  ),
};

/** The cell a portrait is drawn in. */
export const CELL = 'M0.0,-50.0 L43.3,-25.0 L43.3,25.0 L0.0,50.0 L-43.3,25.0 L-43.3,-25.0Z';

const BOX = '-52 -52 104 104';

/** The marks alone, in the 104-unit box: for a drawing that has its own `svg`. */
export const EmblemMark = ({ hero }: { hero: HeroId }) => <g class="hero-emblem">{EMBLEMS[hero]}</g>;

/** A portrait's head and shoulders with no cell round them, for a drawing that cuts them off itself. */
export const PortraitHead = ({ hero }: { hero: HeroId }) => (
  <g class="hero-portrait" data-hero={hero}>
    {PORTRAITS[hero]}
  </g>
);

/** The marks of a portrait, its cell cutting it off (`id` names the cut, once a page). */
export const PortraitMark = ({ hero, id }: { hero: HeroId; id: string }) => (
  <g class="hero-portrait" data-hero={hero}>
    <clipPath id={id}>
      <path d={CELL} />
    </clipPath>
    <path class="cell" d={CELL} />
    <g clip-path={`url(#${id})`}>{PORTRAITS[hero]}</g>
    <path class="rim" d={CELL} />
  </g>
);

export const Emblem = ({ hero }: { hero: HeroId }) => (
  <svg class="emblem" viewBox={BOX} aria-hidden="true">
    <EmblemMark hero={hero} />
  </svg>
);

/** A portrait in its cell, cut to the size a cell with an emblem is (`CellEmblem.tsx`). `id` names it, one a page. */
export const Portrait = ({ hero, id }: { hero: HeroId; id: string }) => (
  <svg class="portrait" viewBox="-45.5 -52.5 91 105" aria-hidden="true">
    <PortraitMark hero={hero} id={`${id}-${hero}`} />
  </svg>
);
