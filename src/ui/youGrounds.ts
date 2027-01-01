/**
 * What is behind the player's snake (#690): one large plain shape a hollow,
 * in two tones of its hue and nothing finer, so the snake is made out at the
 * size of a button. The tones go by the skin: light behind the ink snake,
 * dark behind the white and the gold. Each shape stands where the snake
 * leaves room, over its head and before it, on the woodcuts' sheet (480 ×
 * 624), whole in the cell about (250, 264) and on past it on the card. Pure.
 */
import type { NamedShellId, Profile } from '../engine/engine';
import { lookOf, mix } from './sigils';

/** The woodcuts' three colours (style.css: `--wood-black`, `--wood-paper`, `--honey`), to mix tones from. */
const [INK, PAPER, HONEY] = ['#1b1916', '#efe6d0', '#e8a316'];

const at = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
/** A cell of radius `r` about (x, y), standing on a point. */
const cell = (x: number, y: number, r: number): string => `M${Array.from({ length: 6 }, (_, i) => at(x + r * Math.cos(Math.PI / 6 + (i * Math.PI) / 3), y + r * Math.sin(Math.PI / 6 + (i * Math.PI) / 3))).join('L')}Z`;
const disc = (x: number, y: number, r: number): string => `M${at(x - r, y)}A${r} ${r} 0 1 1 ${at(x + r, y)}A${r} ${r} 0 1 1 ${at(x - r, y)}Z`;
/** `n` rays out of (x, y) from `near` it on, each `half` a radian to either side. */
const rays = (x: number, y: number, n: number, half: number, near = 0): string =>
  Array.from({ length: n }, (_, i) => {
    const turn = ((i + 0.5) / n) * 2 * Math.PI;
    const on = (r: number, side: number) => at(x + r * Math.cos(turn + side * half), y + r * Math.sin(turn + side * half));
    return `M${on(near, -1)}L${on(800, -1)}L${on(800, 1)}L${on(near, 1)}Z`;
  }).join('');
/** Comb: cells of one size with clear ground between. */
const comb = Array.from({ length: 6 }, (_, row) => Array.from({ length: 5 }, (_, i) => cell(-10 + i * 130 + (row % 2) * 65, 62 + row * 112.6, 64)).join('')).join('');

/** Each ground's shape, filled by its odd and even parts. */
const SHAPES: Readonly<Record<Profile['ground'], string>> = {
  honey: rays(250, 264, 16, 0.085),
  // The trunk, wide at its roots and its boughs.
  oak: 'M30 0C120 120 140 380 40 624H440C340 380 360 120 450 0Z',
  // The doorway, and its arch round it.
  propylaia: 'M20 624V250A230 226 0 0 1 480 250V624H436V250A186 182 0 0 0 64 250V624ZM108 624V256A142 138 0 0 1 392 256V624Z',
  lilith: comb,
  // One great cell, the queen's.
  gamaliel: `${cell(250, 264, 208)}${cell(250, 264, 146)}`,
  // The moth's wings, open over the snake.
  samael: 'M250 210C200 60 70 20 -30 60L0 250C30 330 170 320 250 210ZM250 210C300 60 430 20 530 60L500 250C470 330 330 320 250 210ZM250 262C180 330 90 340 30 330C20 430 70 500 130 510C200 490 240 400 250 262ZM250 262C320 330 410 340 470 330C480 430 430 500 370 510C300 490 260 400 250 262Z',
  // A low sun.
  'aarab-zaraq': `${disc(372, 120, 80)}${rays(372, 120, 12, 0.11, 122)}`,
  // The beetle's back, its two wing cases parted.
  thagirion: 'M70 132A190 190 0 0 1 430 132ZM232 160V600C80 590 34 420 48 160ZM268 160V600C420 590 466 420 452 160Z',
  // Dunes.
  golachab: 'M-10 120C90 50 170 50 250 110S410 170 490 90V200C410 280 330 280 250 220S90 160 -10 230ZM-10 340C90 270 170 270 250 330S410 390 490 310V420C410 500 330 500 250 440S90 380 -10 450ZM-10 560C90 490 170 490 250 550S410 610 490 530V624H-10Z',
  // The moon over a hill.
  ghagsheblah: `${disc(372, 124, 66)}M-10 250C120 150 220 300 300 330S430 300 490 270V624H-10Z`,
};

/** What is behind `profile`'s snake: the ground's own tone, and its shape in the other. */
export function groundOf({ ground, skin }: Pick<Profile, 'ground' | 'skin'>): { readonly flat: string; readonly shape: string; readonly tone: string } {
  const own = ground === 'honey' || ground === 'oak';
  const hue = own ? HONEY! : lookOf({ id: ground as NamedShellId }).hue;
  // Honey is lighter than any hollow's hue: it takes more ink to stand behind a pale snake.
  const [flat, tone] = skin === 'ink' ? [mix(hue, PAPER!, own ? 0.1 : 0.34), mix(hue, PAPER!, own ? 0.5 : 0.62)] : [mix(hue, INK!, own ? 0.56 : 0.44), mix(hue, INK!, own ? 0.36 : 0.12)];
  return { flat, shape: SHAPES[ground], tone };
}
