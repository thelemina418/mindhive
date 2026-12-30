/** The player's snake in a cell (#690): its woodcuts over plain honey or a hollow's print. Read out by what holds it. */
import { useId } from 'preact/hooks';
import type { Profile } from '../engine/engine';
import { CELL_AT, CELL_PATH, layers, PRINT, printOf, RAYS, RAYS_LIGHT, SHEET, WASH } from './you';

const { x, y, r } = CELL_AT;
const EDGE = 9;
const HALF = (r * Math.sqrt(3)) / 2 + EDGE;

export function YourHead({ profile }: { profile: Profile }) {
  const id = `you${useId()}`;
  const behind = printOf(profile);
  return (
    <svg class="your-head" viewBox={`${x - HALF} ${y - r - EDGE} ${2 * HALF} ${2 * (r + EDGE)}`} aria-hidden="true">
      <clipPath id={id}>
        <path d={CELL_PATH} />
      </clipPath>
      <g clip-path={`url(#${id})`}>
        {behind === null ? (
          <>
            <path class="honey" d={CELL_PATH} />
            <path class="rays" d={RAYS} opacity={RAYS_LIGHT} />
          </>
        ) : (
          <>
            <image href={behind.print} width={PRINT.wide} height={PRINT.high} />
            <path d={CELL_PATH} style={{ fill: behind.hue }} opacity={WASH} />
          </>
        )}
        {layers(profile).map((href) => (
          <image key={href} href={href} width={SHEET.wide} height={SHEET.high} />
        ))}
      </g>
      <path class="edge" d={CELL_PATH} />
    </svg>
  );
}
