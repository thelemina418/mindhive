/**
 * What a standing Buer mends (spec 02, Demons; #545): one pale disc lying only
 * on its own cell and the shell's cells beside it, whose recovery it quickens,
 * and a leg of its wheel reaching into each. A cell taken, or worn open, loses
 * its leg and its part of the disc. Its shell's heart beside it takes a leg and none of the disc, and stays black. Drawn in the grounds, under everything
 * that stands on a cell; the wheel itself is the demon's sigil (`demonArt.tsx`),
 * whose legs these go on from.
 */
import { WHEEL } from './demonArt';
import { centreOf, R } from './geometry';
import { f2, hex } from './mapArt';
import type { CellReading, MapReading } from './mapReading';

const SEAM = hex(0.985);
/** The disc's reach: past the middle of the cells beside it. */
const DISC = R * 2.25;
/** How far a leg reaches: to the middle of a bare cell, and short of what stands in the middle of any other. */
const REACH = R * 1.94;
const SHORT = R * 1.08;

/** Where a leg is taken up: a little inside the end of the sigil’s own, which is drawn a step smaller on a struck cell. */
const FROM = WHEEL.leg * 0.84;

/** Whether nothing stands in a cell's middle. */
const bare = (c: CellReading): boolean => c.demon === null && c.reliquary === null && c.comb === null && c.struck === null && !c.pennant;

/** A leg along +x from the wheel to `reach`, with its hook. */
function leg(reach: number): string {
  const out: string[] = [];
  for (let i = 0; i <= 12; i++) {
    const x = FROM + ((reach - FROM) * i) / 12;
    out.push(`${f2(x)} ${f2(WHEEL.bend(x, reach))}`);
  }
  return `M${out.join('L')}M${f2(reach - 0.17 * reach)} ${f2(0.03 * reach)}L${f2(reach)} 0L${f2(reach - 0.1 * reach)} ${f2(-0.155 * reach)}`;
}
const LONG_LEG = leg(REACH);
const SHORT_LEG = leg(SHORT);

export function BuerWheel({ map, heart }: { map: MapReading; heart: string }) {
  const buers = [...map.cells.values()].filter((c) => c.mends.length > 0);
  if (buers.length === 0) return null;
  const at = (key: string) => `translate(${f2(centreOf(key).x)} ${f2(centreOf(key).y)})`;
  return (
    <g class="buer-wheel" aria-hidden="true">
      {buers.map((b, i) => (
        <clipPath key={b.key} id={`mends${i}`}>
          {[b.key, ...b.mends.filter((key) => key !== heart)].map((key) => (
            <polygon key={key} points={SEAM} transform={at(key)} />
          ))}
        </clipPath>
      ))}
      {/* Discs that meet are one pale: the pale is the group's. */}
      <g class="discs">
        {buers.map((b, i) => (
          <g key={b.key} clip-path={`url(#mends${i})`}>
            <circle r={DISC} transform={at(b.key)} />
          </g>
        ))}
      </g>
      {buers.map((b, i) => (
        <g key={b.key} clip-path={`url(#mends${i})`}>
          <circle class="rim" r={DISC} transform={at(b.key)} />
        </g>
      ))}
      {buers.map((b) => (
        <g key={b.key} transform={at(b.key)} data-legs={b.mends.join(' ')}>
          {b.mends.map((key) => {
            const [from, to] = [centreOf(b.key), centreOf(key)];
            const middle = map.cells.get(key)!;
            return <path key={key} class="leg" d={key !== heart && bare(middle) ? LONG_LEG : SHORT_LEG} transform={`rotate(${Math.round((Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI)})`} />;
          })}
        </g>
      ))}
    </g>
  );
}
