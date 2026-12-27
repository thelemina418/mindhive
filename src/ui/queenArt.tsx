/**
 * The Queen's portrait (#584), as the Heroes' are drawn (`heroArt.tsx`): the
 * head in the dark that marks honey, its eyes in the pale that marks the
 * shell's ground, in a cell of the paint that is the Heart's, where the Queen
 * is. Styled in hero-art.css.
 */
import { CELL } from './heroArt';

export const QueenPortrait = ({ id }: { id: string }) => (
  <svg class="portrait queen-portrait" viewBox="-45.5 -52.5 91 105" aria-hidden="true">
    <g class="hero-portrait">
      <clipPath id={id}>
        <path d={CELL} />
      </clipPath>
      <path class="cell" d={CELL} />
      <g clip-path={`url(#${id})`}>
        <path class="dark" d="M-46,54 C-42,40 -30,33 -15,32 L0,46 L15,32 C30,33 42,40 46,54Z" />
        <path class="pale-in" d="M-15,24 L-27,38 L-9,43 L0,34 L9,43 L27,38 L15,24Z" />
        <path class="dark-line" d="M-20,-9 C-31,-12 -36,-3 -34,8 M20,-9 C31,-12 36,-3 34,8" />
        <path class="dark" d="M0,-16 C15,-20 25,-12 23,2 C21,16 9,28 0,31 C-9,28 -21,16 -23,2 C-25,-12 -15,-20 0,-16Z" />
        <ellipse class="pale" cx="-12.5" cy="4" rx="4.6" ry="8.8" transform="rotate(-20 -12.5 4)" />
        <ellipse class="pale" cx="12.5" cy="4" rx="4.6" ry="8.8" transform="rotate(20 12.5 4)" />
        <path class="honey-in" d="M-19,-12 L-23,-31 L-11,-23 L0,-41 L11,-23 L23,-31 L19,-12 Q0,-20 -19,-12Z" />
      </g>
      <path class="rim" d={CELL} />
    </g>
  </svg>
);
