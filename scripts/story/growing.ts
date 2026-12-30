/** What grows on the plates: the Oak's leaves, and flowers. */
import { BLACK, block, curve, cut, hexagon, path, placed, ribbon, stroke, type Point } from './line';

/** `drawn` and its reflection in its own middle line. */
export const both = (d: string): string => `<g>${d}</g><g transform="scale(-1 1)">${d}</g>`;

/** An oak leaf, from its stalk up, 70 long. */
export const leaf = (): string => {
  const half = 'M0 6C3 0 3 -6 11 -8C18 -10 18 -19 11 -23C21 -23 25 -36 14 -40C21 -45 17 -57 8 -56C7 -65 3 -70 0 -72Z';
  return both(block(half, 7)) + both(cut(half)) + stroke('M0 16V-60M0 -14L9 -18M0 -14L-9 -18M0 -30L12 -35M0 -30L-12 -35M0 -45L9 -51M0 -45L-9 -51', 1.8, BLACK) + stroke('M0 6V18', 3);
};

/** A flower, from the foot of its stalk to its head. */
export const bloom = (line: readonly Point[], r: number, petals: number): string => {
  const [x, y] = line.at(-1)!;
  const stalk = ribbon(curve(line, 10), () => 2.2).outline;
  const [lx, ly] = line[1]!;
  const leafy = `M${lx} ${ly + 16}C${lx + 14} ${ly + 8} ${lx + 26} ${ly - 4} ${lx + 28} ${ly - 14}C${lx + 12} ${ly - 14} ${lx + 2} ${ly} ${lx} ${ly + 16}ZM${lx} ${ly + 34}C${lx - 14} ${ly + 26} ${lx - 26} ${ly + 14} ${lx - 28} ${ly + 4}C${lx - 12} ${ly + 4} ${lx - 2} ${ly + 18} ${lx} ${ly + 34}Z`;
  const petal = `M0 ${-r * 0.3}C${r * 0.32} ${-r * 0.5} ${r * 0.3} ${-r * 0.95} 0 ${-r}C${-r * 0.3} ${-r * 0.95} ${-r * 0.32} ${-r * 0.5} 0 ${-r * 0.3}Z`;
  return block(stalk + leafy, 6) + cut(stalk + leafy) + `<circle cx="${x}" cy="${y}" r="${r + 3}" fill="${BLACK}"/>` + Array.from({ length: petals }, (_, i) => placed(cut(petal) + stroke(`M0 ${-r * 0.44}V${-r * 0.78}`, 1.4, BLACK), [x, y], (i * 360) / petals)).join('') + cut(path(hexagon([x, y], r * 0.24)));
};
