/** The title page's picture: the game's bee in its cell, as an old treatise would print it on its first leaf, twelve small cells round it for the twelve gates. */
import { BLACK, block, cut, hexagon, path, plate, rays, rimmed, stroke, type Point } from './line';
import { ruledBee } from './seal';

const [X, Y]: Point = [240, 300];

export function title(): string {
  const frame = (off: number, width: number) => stroke(`M${off} ${off}H${480 - off}V${600 - off}H${off}Z`, width).replaceAll('round', 'miter');
  // Twelve on a hexagon: one at each corner, and one in the middle of each side.
  const corners = hexagon([X, Y], 178);
  const gates = corners.flatMap((p, i): Point[] => [p, [(p[0] + corners[(i + 1) % 6]![0]) / 2, (p[1] + corners[(i + 1) % 6]![1]) / 2]]);
  const thread = path(corners);
  return plate(
    cut(rays([X, Y], 96, [128, 134], [420, 300], [3.2, 2])) +
      `<path d="M-9 -9H489V609H-9ZM34 34V566H446V34Z" fill="${BLACK}" fill-rule="evenodd"/>` +
      frame(18, 6) + frame(30, 2) +
      ([[18, 18], [462, 18], [18, 582], [462, 582]] as const).map((p) => rimmed(path(hexagon(p, 15)), 3)).join('') +
      block(thread, 34) + stroke(thread, 2.6) +
      gates.map((p) => block(path(hexagon(p, 21)), 9) + rimmed(path(hexagon(p, 18)), 3.4)).join('') +
      block(path(hexagon([X, Y], 132)), 4) + stroke(path(hexagon([X, Y], 124)), 5) + stroke(path(hexagon([X, Y], 113)), 1.8) +
      `<g transform="translate(${X} ${Y + 6}) scale(1.22)">${ruledBee()}</g>`,
  );
}
export const TITLE_PLATE = { title };
