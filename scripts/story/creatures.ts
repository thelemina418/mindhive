/** Who comes to Hekate's hall: each cut from paper, its feet at the origin, looking to the right. */
import { BLACK, block, cut, fill, HONEY, rimmed, stroke, wedge, type Point } from './line';

const marks = (lines: readonly (readonly Point[])[], half = 2.4): string => fill(lines.map((l) => wedge(l, half)).join(''), BLACK);
const eye = ([x, y]: Point, r = 3): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${BLACK}"/>`;
const cutOut = (d: string): string => block(d, 9) + cut(d);

/** A hound, sitting. */
export const hound = (): string =>
  stroke('M-34 -6C-58 2 -78 -4 -84 -24', 15, BLACK) +
  stroke('M-34 -6C-58 2 -78 -4 -84 -24', 6.5) +
  cutOut('M-32 0C-54 -4 -56 -36 -42 -54C-32 -70 -22 -84 -17 -100C-16 -112 -10 -121 -2 -125L-10 -150L8 -132L16 -152L22 -126C28 -123 32 -119 35 -114L58 -105C62 -101 60 -94 54 -93L34 -89C28 -85 26 -78 28 -68C34 -54 34 -42 30 -28L28 -9L40 -5V0H13L11 -30C7 -20 2 -13 -3 -8L9 -5V0Z') +
  marks([[[-36, -8], [-34, -36], [-14, -44], [4, -30]], [[-16, -92], [-26, -70], [-38, -52]], [[-6, -96], [-14, -78], [-20, -64]], [[14, -84], [18, -66], [16, -48]], [[22, -78], [26, -62], [25, -46]], [[6, -82], [8, -66], [4, -54]], [[2, -128], [0, -138], [-4, -145]]]) +
  marks([[[34, -96], [44, -98], [56, -99]]], 1.6) +
  eye([25, -112]) +
  eye([57, -103], 2.6);

/** A hare, sitting up. */
export const hare = (): string =>
  cutOut('M-46 -20A9 9 0 1 0 -44 -4Z') +
  cutOut('M-28 0C-48 -8 -48 -42 -30 -58C-16 -70 -6 -72 3 -78C0 -90 5 -100 13 -104C2 -122 -2 -140 2 -156C10 -158 20 -132 23 -106C24 -126 28 -146 37 -154C44 -148 40 -120 33 -103C43 -99 49 -90 47 -81C43 -74 33 -72 27 -70C25 -54 27 -40 25 -26L23 -8L35 -4V0H8L8 -24C3 -16 -1 -11 -4 -8L10 -4V0Z') +
  marks([[[-32, -8], [-32, -36], [-12, -44], [6, -28]], [[8, -146], [11, -128], [17, -110]], [[35, -144], [32, -126], [28, -110]], [[-22, -56], [-10, -62], [2, -66]], [[14, -62], [17, -48], [15, -36]]]) +
  eye([32, -89], 3.2);

/** An owl, face on. */
export const owl = (): string => {
  const both = (d: string) => `<g>${d}</g><g transform="scale(-1 1)">${d}</g>`;
  let chest = '';
  for (let j = 0; j < 4; j++) for (let i = -2 + (j > 2 ? 1 : 0); i <= 2 - (j > 2 ? 1 : 0); i++) chest += `M${i * 9 + (j % 2) * 4 - 6} ${-48 + j * 10}q4 7 8 0`;
  return (
    cutOut('M0 -94C10 -94 20 -99 30 -110C34 -96 34 -88 32 -78C42 -56 36 -20 15 -5L0 3L-15 -5C-36 -20 -42 -56 -32 -78C-34 -88 -34 -96 -30 -110C-20 -99 -10 -94 0 -94Z') +
    both(eye([13, -75], 9.4) + `<circle cx="13" cy="-75" r="5.4" fill="none" stroke="#efe6d0" stroke-width="1.8"/>` + marks([[[32, -62], [31, -38], [16, -12]], [[27, -56], [26, -38], [18, -22]]])) +
    fill('M0 -72L5 -63L0 -55L-5 -63Z', BLACK) +
    stroke(chest, 2.2, BLACK)
  );
};

/** A toad. */
export const toad = (): string =>
  cutOut('M-38 0C-52 -12 -42 -32 -20 -40C-6 -45 6 -48 16 -50C19 -61 34 -61 36 -50C46 -47 53 -39 51 -32C47 -26 37 -23 29 -19L32 -7L43 -3V0H17L13 -13C8 -8 1 -6 -5 -5L6 -2V0Z') +
  marks([[[-34, -6], [-30, -22], [-12, -24], [2, -10]], [[30, -34], [40, -34], [50, -35]]], 2.2) +
  eye([27, -50], 3.6) +
  ([[-22, -31], [-10, -36], [3, -39], [10, -30], [-4, -29], [16, -40]] as const).map((p) => eye(p, 1.9)).join('');

/** A hedgehog. */
export const hedgehog = (): string => {
  const spines = Array.from({ length: 17 }, (_, i) => {
    const a = Math.PI * (1.02 + (i / 16) * 0.8);
    const at = (r: number, turn = 0): Point => [-6 + r * 1.16 * Math.cos(a + turn), -8 + r * Math.sin(a + turn)];
    return wedge([at(22), at(33), at(43, 0.05)], 4.4);
  }).join('');
  return block(spines, 7) + cut(spines) + cutOut('M-34 0C-36 -26 -16 -38 4 -34C20 -31 28 -22 34 -14L46 -9C48 -5 44 -2 38 -1L20 0Z') + marks([[[-22, -20], [-18, -12], [-16, -4]], [[-10, -28], [-6, -18], [-5, -8]], [[4, -29], [7, -20], [6, -11]]]) + eye([29, -14], 2.6) + eye([46, -8], 2.6);
};

/** A mouse. */
export const mouse = (): string => stroke('M-20 -3C-36 0 -42 -10 -54 -4', 8, BLACK) + stroke('M-20 -3C-36 0 -42 -10 -54 -4', 2.8) + cutOut('M-20 0C-28 -14 -12 -27 4 -24C6 -34 18 -33 17 -22C25 -19 31 -12 34 -7C34 -3 28 0 20 0Z') + marks([[[-14, -4], [-10, -14], [2, -12]]], 1.8) + eye([22, -13], 2.2) + eye([12, -26], 2.4);

/** A stag beetle from above, walking up. */
export const beetle = (): string => {
  const both = (d: string) => `<g>${d}</g><g transform="scale(-1 1)">${d}</g>`;
  return (
    both(stroke('M10 -18L26 -28L30 -40M12 -4L30 -4L38 6M10 12L24 22L26 36', 9, BLACK) + stroke('M10 -18L26 -28L30 -40M12 -4L30 -4L38 6M10 12L24 22L26 36', 3)) +
    rimmed('M0 -14C16 -14 19 2 16 16C13 30 6 36 0 36C-6 36 -13 30 -16 16C-19 2 -16 -14 0 -14Z', 3) +
    stroke('M0 -12V34M-8 -8C-11 8 -9 20 -5 28M8 -8C11 8 9 20 5 28', 1.8) +
    rimmed('M-14 -16C-14 -26 14 -26 14 -16C10 -11 -10 -11 -14 -16Z', 3) +
    both(block('M3 -25C10 -34 14 -46 6 -60C24 -52 24 -36 12 -24Z', 6) + cut('M3 -25C10 -34 14 -46 6 -60C24 -52 24 -36 12 -24Z') + cut('M15 -42L6 -42L14 -36Z'))
  );
};

/** A bee of the hive from above, its head to the right, full of honey if it is `laden`. */
export const worker = (laden = false): string =>
  block('M-22 0C-22 -11 -8 -12 2 -10C10 -10 18 -6 18 0C18 6 10 10 2 10C-8 12 -22 11 -22 0Z', 6) +
  stroke('M2 -8L-14 -26L-24 -18L-4 -5M2 8L-14 26L-24 18L-4 5', 8, BLACK) +
  cut('M3 -7C-4 -22 -18 -32 -27 -25C-29 -15 -14 -6 1 -4ZM3 7C-4 22 -18 32 -27 25C-29 15 -14 6 1 4Z') +
  block('M-24 0C-24 -9 -10 -10 -3 -7V7C-10 10 -24 9 -24 0Z', 4) +
  cut('M-24 0C-24 -9 -10 -10 -3 -7V7C-10 10 -24 9 -24 0ZM-1 -8H8V8H-1ZM10 -6.4C16 -6.4 19 -4 19 0C19 4 16 6.4 10 6.4Z') +
  (laden ? fill('M-24 0C-24 -9 -10 -10 -3 -7V7C-10 10 -24 9 -24 0Z', HONEY) : '') +
  stroke('M-17 -8V8M-10.5 -8V8', 2.8, BLACK) +
  stroke('M17 -4L27 -10M17 4L27 10', 2);
