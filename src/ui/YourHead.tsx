/** The player's snake in a cell (#690): its woodcuts over its ground. Read out by what holds it. */
import { useId } from 'preact/hooks';
import type { Profile } from '../engine/engine';
import { CELL_AT, CELL_PATH, layers, SHEET } from './you';
import { groundOf } from './youGrounds';

const { x, y, r } = CELL_AT;
const EDGE = 9;
const HALF = (r * Math.sqrt(3)) / 2 + EDGE;

export function YourHead({ profile }: { profile: Profile }) {
  const id = `you${useId()}`;
  const { flat, shape, tone } = groundOf(profile);
  return (
    <svg class="your-head" viewBox={`${x - HALF} ${y - r - EDGE} ${2 * HALF} ${2 * (r + EDGE)}`} aria-hidden="true">
      <clipPath id={id}>
        <path d={CELL_PATH} />
      </clipPath>
      <g clip-path={`url(#${id})`}>
        <path d={CELL_PATH} style={{ fill: flat }} />
        <path d={shape} fill-rule="evenodd" style={{ fill: tone }} />
        {layers(profile).map((href) => (
          <image key={href} href={href} width={SHEET.wide} height={SHEET.high} />
        ))}
      </g>
      <path class="edge" d={CELL_PATH} />
    </svg>
  );
}
