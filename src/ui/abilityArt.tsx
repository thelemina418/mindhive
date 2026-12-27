/**
 * The Hero abilities' icons and the cell they stand in (spec 09, Heroes;
 * #555). An icon is drawn in a 100-unit box centred on the origin, inside a
 * circle of 32, in the ink of the words beside it and nothing else, so it
 * reads on the sheet, on ink and soft alike. The cell (`Face`) is the map's
 * own, pointy-topped, drawn to its full size, so cells set side by side
 * share their edges. Styled in hero-art.css.
 */
import type { HeroAbilityId } from '../engine/engine';

/** A sting's point, upright: the Warrior's mark in four of its icons. */
const STING = 'M-6,-2 L6,-2 L4,14 L0,30 L-4,14Z';

const rays = (n: number, from: number, to: number, turn = 0): string =>
  Array.from({ length: n }, (_, i) => {
    const a = (2 * Math.PI * i) / n + turn;
    return `M${(Math.cos(a) * from).toFixed(1)},${(Math.sin(a) * from).toFixed(1)}L${(Math.cos(a) * to).toFixed(1)},${(Math.sin(a) * to).toFixed(1)}`;
  }).join('');

/** A cell's outline about (x, y). */
const cell = (x: number, y: number, r: number): string =>
  `${Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    return `${i === 0 ? 'M' : 'L'}${(x + Math.cos(a) * r).toFixed(1)},${(y + Math.sin(a) * r).toFixed(1)}`;
  }).join('')}Z`;

const ICONS: Readonly<Record<HeroAbilityId, preact.JSX.Element>> = {
  // A horn, and the cry going out of it.
  warCry: (
    <>
      <path class="solid" d="M-31,17 C-14,17 -4,8 2,-13 L17,3 C9,17 -8,27 -29,24Z" />
      <path class="line" d="M9,-24 A25,25 0 0 1 28,-4 M12,-13 A13,13 0 0 1 18,-6" />
    </>
  ),
  // One cell with the sting driven into it.
  quarry: (
    <>
      <path class="line" d={cell(0, 10, 21)} />
      <g transform="translate(0 -26) scale(1.15)">
        <path class="solid" d={STING} transform="translate(0 2)" />
      </g>
    </>
  ),
  // Three stings, one behind another, all one way.
  charge: (
    <>
      {[-17, 0, 17].map((y, i) => (
        <g key={y} transform={`translate(${i === 1 ? 2 : -9} ${y}) rotate(-90) scale(.92)`}>
          <path class="solid" d={STING} />
        </g>
      ))}
      <path class="line" d="M-30,0 H-10 M-30,-17 H-20 M-30,17 H-20" />
    </>
  ),
  // A cell split from head to foot.
  breach: (
    <>
      <path class="solid" d="M-5,-27 L-27,-14 V14 L-5,27 L-11,11 L0,0 L-10,-11Z" />
      <path class="solid" d="M5,-27 L27,-14 V14 L5,27 L0,12 L11,1 L1,-10Z" />
    </>
  ),
  // The sting driven out of a cell, where Quarry's goes in.
  riposte: (
    <>
      <path class="line" d={cell(-9, 10, 20)} />
      <g transform="translate(1 0) rotate(-135) scale(1.1)">
        <path class="solid" d={STING} />
      </g>
    </>
  ),
  // The sun coming up over a course of cells.
  raisingDay: (
    <>
      <path class="solid" d="M-14,4 A14,14 0 0 1 14,4Z" />
      <path class="line" d="M0,-18 V-28 M-15,-12 L-22,-20 M15,-12 L22,-20 M-23,1 H-31 M23,1 H31" />
      <path class="line" d="M-30,13 L-20,18 L-10,13 L0,18 L10,13 L20,18 L30,13 M-20,18 V29 M0,18 V29 M20,18 V29" />
    </>
  ),
  // A cell inside its wall.
  sanctuary: (
    <>
      <path class="heavy" d={cell(0, 0, 28)} />
      <path class="solid" d={cell(0, 0, 12)} />
    </>
  ),
  // An arch of five blocks, the one at its head the largest: it holds the rest.
  keystone: (
    <>
      <path class="solid" d="M-31,11 H-16 V28 H-31Z M31,11 H16 V28 H31Z" />
      <path class="solid" d="M-31,6 C-31,-10 -25,-20 -14,-26 L-8,-12 C-13,-9 -16,-3 -16,6Z M31,6 C31,-10 25,-20 14,-26 L8,-12 C13,-9 16,-3 16,6Z" />
      <path class="solid" d="M-10,-34 H10 L4,-6 H-4Z" />
    </>
  ),
  // A cell on a stepped footing.
  footings: (
    <>
      <path class="line" d={cell(0, -10, 19)} />
      <path class="solid" d="M-15,12 H15 V20 H25 V28 H-25 V20 H-15Z" />
    </>
  ),
  // A wall, and the two arches that lean on it.
  buttress: (
    <>
      <path class="solid" d="M-6,-30 H6 V28 H-6Z" />
      <path class="line" d="M-28,28 V10 C-28,-6 -20,-16 -6,-18 M28,28 V10 C28,-6 20,-16 6,-18 M-17,28 V14 C-17,5 -13,0 -6,-2 M17,28 V14 C17,5 13,0 6,-2" />
    </>
  ),
  // The sun at its highest, a cell at its middle.
  highSummer: (
    <>
      <path class="solid" d={cell(0, 0, 14)} />
      <path class="line" d={rays(12, 20, 30, Math.PI / 12)} />
    </>
  ),
  // A skep rung as a bell.
  callToArms: (
    <>
      <path class="line" d="M-20,17 C-20,-10 -12,-24 0,-24 C12,-24 20,-10 20,17Z M-17,-1 H17 M-13,-13 H13" />
      <circle class="solid" cy="24" r="5" />
      <path class="line" d="M-31,-8 C-34,0 -34,8 -31,16 M31,-8 C34,0 34,8 31,16" />
    </>
  ),
  // A drop of honey, and more running down beside it.
  honeyflow: (
    <>
      <path class="solid" d="M0,-31 C9,-15 16,-6 16,4 A16,16 0 0 1 -16,4 C-16,-6 -9,-15 0,-31Z" />
      <path class="line" d="M-26,-12 V6 A26,26 0 0 0 -13,28 M26,-12 V6 A26,26 0 0 1 13,28" />
    </>
  ),
  // The moon, a star by it.
  lullaby: (
    <>
      <path class="solid" d="M4,-29 A29,29 0 1 0 29,8 A23,23 0 0 1 4,-29Z" />
      <path class="line" d="M21,-27 V-13 M14,-20 H28" />
    </>
  ),
  // An eye closed, over still water.
  stillness: (
    <>
      <path class="line" d="M-26,-12 C-14,3 14,3 26,-12 M-16,-3 L-20,4 M0,0 V8 M16,-3 L20,4" />
      <path class="line" d="M-24,18 H24 M-13,27 H13" />
    </>
  ),
};

export const AbilityMark = ({ ability }: { ability: HeroAbilityId }) => <g class="ability-mark">{ICONS[ability]}</g>;

/** The cell's outline, 50 from its middle to each point. */
export const FACE = 'M0,-50 L43.3,-25 L43.3,25 L0,50 L-43.3,25 L-43.3,-25Z';

/** A lock, for what has not been had: small, at the cell's foot. */
export const Lock = () => (
  <g class="lock" transform="translate(0 33)">
    <rect x="-6" y="-3" width="12" height="9" rx="1" />
    <path d="M-3.6,-3 V-6 A3.6,3.6 0 0 1 3.6,-6 V-3" />
  </g>
);

/** A cell as a control's whole face: its outline, how far it has filled from its foot (`rise`, 0 to 1), and what stands in it. Decoration: the control says it in words. */
export function Face({ rise = null, id, children }: { rise?: number | null; id?: string; children?: preact.ComponentChildren }) {
  return (
    <svg class="face" viewBox="-43.3 -50 86.6 100" aria-hidden="true">
      {rise !== null && (
        <clipPath id={id}>
          <rect x="-50" y={(50 - 100 * rise).toFixed(1)} width="100" height="100" />
        </clipPath>
      )}
      <path class="ground" d={FACE} />
      {rise !== null && <path class="rise" d={FACE} clip-path={`url(#${id})`} />}
      <path class="edge" d={FACE} />
      {children}
    </svg>
  );
}
