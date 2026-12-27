/**
 * The three marks of the shell's unrest over the map (#580; `Watch.tsx`): the
 * whirl that turns into its heart, for the unrest itself; a ring that fills
 * as its next surge comes; and a husk's dart, as one flies on the map, for
 * what each husk takes and how many come. Each is drawn in the text's own
 * colour, a line's height across, and none is read: the line says it in words
 * to a screen reader.
 */
import type { ComponentChildren } from 'preact';
import { f2 } from './mapArt';

/** The whirl's arms at this size, each a curve from the heart's edge under a third of a turn round. */
const ARMS = 4;
const arm = (i: number): string => {
  const at = (r: number, turn: number): string => `${f2(r * Math.cos((i / ARMS + turn) * 2 * Math.PI))} ${f2(r * Math.sin((i / ARMS + turn) * 2 * Math.PI))}`;
  return `M${at(2.2, 0)}Q${at(5.6, 0.06)} ${at(7.1, 0.3)}`;
};
const WHIRL = Array.from({ length: ARMS }, (_, i) => arm(i)).join('');

/** The three as drawn, in a box 16 across about 0,0: the unrest, its heart and the whirl turning into it; the ring of the next surge, filled `through` of the way (0 to 1); and a husk's dart with the way it came. */
export const UnrestSign = () => (
  <g class="unrest-sign">
    <circle r="2.4" />
    <path d={WHIRL} />
  </g>
);

export const SurgeSign = ({ through }: { through: number }) => (
  <g class="unrest-sign surge">
    <circle class="track" r="6" />
    <circle class="come" r="6" pathLength={1} stroke-dasharray={`${through.toFixed(3)} 1`} transform="rotate(-90)" />
  </g>
);

export const HuskSign = () => (
  <g class="unrest-sign">
    <polygon points="-1,-5 7.5,0 -1,5" />
    <path d="M-7 0H-3.4M-5.6 -3.4H-3.4M-5.6 3.4H-3.4" />
  </g>
);

/** One of them on a line of text. */
export const UnrestMark = ({ children }: { children: ComponentChildren }) => (
  <svg class="unrest-mark" viewBox="-8 -8 16 16" aria-hidden="true">
    {children}
  </svg>
);
