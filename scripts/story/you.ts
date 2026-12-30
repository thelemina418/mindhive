/** The player's own picture (#690): the snake in profile, each skin held each way, and what it may wear, drawn apart on the same sheet so any goes on any. `src/ui/you.ts` lays them together. */
import { flying, snake } from './figures';
import { BLACK, curve, HONEY, PAPER, placed, stroke, type Point } from './line';

/** The room they are all drawn in; its foot is where the neck leaves the picture. */
const sheet = (drawn: string): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 624" width="480" height="624">${drawn}</svg>\n`;

const LINE = curve([[96, 790], [336, 712], [380, 590], [258, 508], [134, 436], [136, 312], [226, 272]], 26);
const HEAD: Point = LINE.at(-1)! as Point;
const [SIZE, TURN] = [3.35, -4];
/** Something drawn in the head's own coordinates, its snout to the right. */
const onHead = (drawn: string): string => placed(drawn, HEAD, TURN, SIZE);

const SKINS = { ink: 0.62, white: 'white', gold: 'gold' } as const;
const POSES = { calm: undefined, tasting: 'tasting', asleep: 'asleep', striking: 'striking' } as const;

/** The eye shut in the plates is seen from afar; this near, its lid is a longer line, let down and not curled up. */
const SHUT = 'M13 -6C17 -1 24 -1 28 -5';
const LID = 'M10 -6.4C15 -2.6 23 -2 30.5 -4.6';

function you(skin: keyof typeof SKINS, pose: keyof typeof POSES): string {
  const as = POSES[pose];
  const drawn = snake(LINE, { full: 0.55, widest: 62, neck: 42, step: 44, rim: 7, rows: [-0.62, -0.02, 0.58], head: SIZE, turn: TURN, skin: SKINS[skin], ...(as === undefined ? {} : { as }) });
  return sheet(drawn.replace(SHUT, LID));
}

const edged = (d: string, colour: string, width = 2.4): string => `<path d="${d}" fill="${colour}" stroke="${BLACK}" stroke-width="${width}" stroke-linejoin="round"/>`;

/** A band on the brow and five points as wide as each other, opening a little like a fan. */
const crown = (): string =>
  onHead(
    `<g transform="translate(4 -16.5) rotate(-5)">` +
      edged('M-17 1L-22 -17.500L-12.500 -9.500L-11.500 -21.500L-4 -11L0 -23.500L4 -11L11.500 -21.500L12.500 -9.500L22 -17.500L17 1Q0 -4.500 -17 1Z', HONEY) +
      stroke('M-15.600 -4Q0 -9 15.600 -4', 1.6, BLACK) +
      ([[-22.500, -19], [-11.700, -23], [0, -25], [11.700, -23], [22.500, -19]] as const).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.500" fill="${PAPER}" stroke="${BLACK}" stroke-width="1.800"/>`).join('') +
      '</g>',
  );

/** A crescent lying on its back over the brow, its horns up, a small cell between them. */
const moon = (): string =>
  onHead(
    `<g transform="translate(3 -17) rotate(-5)">` +
      edged('M-20 -25C-21 -8 -11 1.500 0 1.500C11 1.500 21 -8 20 -25C15 -12.500 8 -8 0 -8C-8 -8 -15 -12.500 -20 -25Z', HONEY) +
      edged('M0 -29L6.500 -25.200V-17.700L0 -13.900L-6.500 -17.700V-25.200Z', PAPER, 2) +
      '</g>',
  );

const leaf = 'M0 2C-6.500 -6 -5.500 -17 0 -23C5.500 -17 6.500 -6 0 2Z';
/** Four blades laid back along the head. */
const leaves = (): string => onHead([[17, -15.500, 32], [8, -17, 8], [-2, -15.500, -18], [-11, -12, -44]].map(([x, y, turn]) => `<g transform="translate(${x} ${y}) rotate(${turn})">${edged(leaf, PAPER)}${stroke('M0 -2V-15', 1.4, BLACK)}</g>`).join(''));

const bee = (): string => onHead(placed(flying(), [2, -35], -4, 0.42));

const cuts: Record<string, () => string> = { 'you-crown': crown, 'you-moon': moon, 'you-leaves': leaves, 'you-bee': bee };
export const YOU: Readonly<Record<string, () => string>> = {
  ...Object.fromEntries((Object.keys(SKINS) as (keyof typeof SKINS)[]).flatMap((skin) => (Object.keys(POSES) as (keyof typeof POSES)[]).map((pose) => [`you-${skin}-${pose}`, () => you(skin, pose)] as const))),
  ...Object.fromEntries(Object.entries(cuts).map(([name, draw]) => [name, () => sheet(draw())])),
};
