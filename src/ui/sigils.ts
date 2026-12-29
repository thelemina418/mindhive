/**
 * Each shell's hue and sigil (philosophy, Look: the hive against corruption).
 * Only one shell is ever on the map, so a hue per shell still means side (The
 * Side Rule). Every sigil is an original drawing for the game, copied from no
 * occult source or other game: strokes in a 100-unit box centred on the
 * origin, drawn on the shell's heart and cut large through its ground. The numbered
 * shells share one hue and one plain sigil.
 * Each hue is cold, and one colour on both sheets: dark enough that the marks
 * drawn on the shell's ground read at WCAG AA, light enough to stand off the dark
 * sheet (`sheet.test.ts`), and well off the hive's honey and paint
 * (`side-hues.test.ts`). The shell's ground darkens with depth from it (`shellFill`).
 */
import type { NamedShellId, Shell } from '../engine/engine';

export interface ShellLook {
  /** The shell's hue: its shallowest ground, and its line on the sheet. */
  readonly hue: string;
  /** The sigil's strokes, SVG path data in a 100-unit box centred on the origin. */
  readonly sigil: readonly string[];
}

/**
 * Propylaia's (#305; redrawn in #311 to read at a glance): the blue of the
 * dance floor's drawings (#366), well off Lilith's violet, the next shell a
 * player meets. The shell's sigil is the open
 * door made a maw: a horned gate, two fangs hanging from its lintel and two
 * rising from its sill to meet them. Every shell's was drawn again in #518,
 * each on the motif it had, sharp enough to stand over its demons'.
 */
const PROPYLAIA: ShellLook = {
  hue: '#5063ca',
  sigil: ['M-36,46 L-36,-26 L-46,-40 L-18,-34 L0,-50 L18,-34 L46,-40 L36,-26 L36,46', 'M-36,-22 L36,-22', 'M-26,-22 L-14,10 L-2,-22', 'M2,-22 L14,10 L26,-22', 'M-26,46 L-13,20 L0,46 L13,20 L26,46'],
};

/** The rest, drawn again on their names (#598): each the enemy of bees it is, its hue well off the shell's before it and after it. */
const NAMED: Readonly<Record<NamedShellId, ShellLook>> = {
  propylaia: PROPYLAIA,
  // Galleria, the wax moth, from above: its wings eyed and its hind wings torn.
  lilith: {
    hue: '#94568d',
    sigil: ['M0,-22 L-46,-34 Q-50,4 -30,14 L-8,2', 'M0,-22 L46,-34 Q50,4 30,14 L8,2', 'M-8,4 L-32,20 L-24,44 L0,22 L24,44 L32,20 L8,4', 'M0,-22 L0,22', 'M0,-22 Q-6,-40 -20,-50', 'M0,-22 Q6,-40 20,-50', 'M-32,-14 L-22,-6', 'M32,-14 L22,-6'],
  },
  // Braula, the bee louse: a round body on six hooked legs.
  gamaliel: {
    hue: '#1a6fb2',
    sigil: ['M-22,8 a22,26 0 1 0 44,0 a22,26 0 1 0 -44,0', 'M-13,-14 Q-14,-34 0,-34 Q14,-34 13,-14', 'M-20,-4 L-40,-16 L-34,-40', 'M20,-4 L40,-16 L34,-40', 'M-22,10 L-48,10', 'M22,10 L48,10', 'M-18,24 L-38,32 L-34,50', 'M18,24 L38,32 L34,50', 'M-12,6 L12,6', 'M-10,18 L10,18'],
  },
  // Acherontia, the death's-head: a skull with a moth's feelers, over crossed bones.
  samael: {
    hue: '#7756cc',
    sigil: ['M-16,30 L-18,16 Q-36,8 -34,-14 Q-30,-40 0,-40 Q30,-40 34,-14 Q36,8 18,16 L16,30 Z', 'M-20,-12 L-6,-6 L-10,6 L-22,4 Z', 'M20,-12 L6,-6 L10,6 L22,4 Z', 'M-6,18 L-6,30', 'M6,18 L6,30', 'M-16,-38 L-34,-50', 'M16,-38 L34,-50', 'M0,30 L0,50', 'M-30,34 L0,44 L30,34'],
  },
  // Merops, the bee-eater: a crested head and a long curved bill.
  'aarab-zaraq': {
    hue: '#04786c',
    sigil: ['M48,30 Q20,-2 -6,-8 Q-8,-36 -32,-34 Q-50,-30 -46,-8 Q-42,10 -20,14', 'M48,30 Q14,18 -8,10', 'M-28,-18 L-26,-16', 'M-46,-8 Q-44,30 -14,48', 'M-20,14 Q-8,28 8,30', 'M-36,-34 L-44,-50', 'M-26,-34 L-24,-50'],
  },
  // Aethina, the hive beetle: its wing cases shut, its feelers clubbed.
  thagirion: {
    hue: '#606a7e',
    sigil: ['M-28,-10 Q-34,44 0,48 Q34,44 28,-10 Z', 'M0,-10 L0,48', 'M-24,-10 Q-22,-32 0,-32 Q22,-32 24,-10', 'M-8,-32 L-20,-46 L-30,-44', 'M8,-32 L20,-46 L30,-44', 'M-30,4 L-48,-6', 'M30,4 L48,-6', 'M-30,24 L-46,34', 'M30,24 L46,34'],
  },
  // Philanthus, the beewolf: a horned head, its jaws closing.
  golachab: {
    hue: '#b53a8c',
    sigil: ['M-30,-42 L-38,-16 L-20,16 L0,26 L20,16 L38,-16 L30,-42 L12,-24 L-12,-24 Z', 'M-24,-10 L-8,0', 'M24,-10 L8,0', 'M-20,16 Q-26,40 -4,46 L-8,32', 'M20,16 Q26,40 4,46 L8,32'],
  },
  // Mellivora, the honey badger: a forepaw and its four claws.
  ghagsheblah: {
    hue: '#33774a',
    sigil: ['M-20,20 Q-20,2 0,2 Q20,2 20,20 Q18,38 0,38 Q-18,38 -20,20 Z', 'M-34,12 Q-44,-8 -46,-34 Q-32,-20 -26,0', 'M-18,-6 Q-24,-28 -18,-50 Q-8,-30 -8,-8', 'M18,-6 Q24,-28 18,-50 Q8,-30 8,-8', 'M34,12 Q44,-8 46,-34 Q32,-20 26,0'],
  },
  // Nosema, the spore: a thread wound up inside its wall.
  choronzon: {
    hue: '#037687',
    sigil: ['M0,-50 Q36,-34 36,0 Q36,34 0,50 Q-36,34 -36,0 Q-36,-34 0,-50 Z', 'M0,-34 L0,-20 Q22,-20 20,4 Q16,24 -4,20 Q-20,14 -14,0 Q-6,-8 4,2'],
  },
  // Varroa, the mite: a wide shield, its forelegs reaching.
  satariel: {
    hue: '#6163a9',
    sigil: ['M-42,8 Q-40,-20 0,-20 Q40,-20 42,8 Q36,38 0,38 Q-36,38 -42,8 Z', 'M-33,-12 L-48,-26 L-40,-44', 'M-14,-19 L-20,-38 L-10,-50', 'M33,-12 L48,-26 L40,-44', 'M14,-19 L20,-38 L10,-50', 'M-20,2 L-20,18', 'M0,-4 L0,24', 'M20,2 L20,18'],
  },
  // Ursus, the bear: its head, brows down.
  ghagiel: {
    hue: '#3f7268',
    sigil: ['M-22,-34 Q-28,-50 -42,-42 Q-50,-28 -36,-18 Q-46,8 -26,30 L-12,46 L12,46 L26,30 Q46,8 36,-18 Q50,-28 42,-42 Q28,-50 22,-34 Q0,-42 -22,-34 Z', 'M-22,-8 L-10,-2', 'M22,-8 L10,-2', 'M-10,14 L10,14 L0,26 Z', 'M0,26 L0,46'],
  },
  // Vespa, the hornet, crowned: wings spread, its sting under it.
  thaumiel: {
    hue: '#9a44c2',
    sigil: ['M-13,-18 L-20,-42 L-8,-34 L0,-50 L8,-34 L20,-42 L13,-18 Z', 'M-9,-16 L-50,-22 Q-46,8 -13,8', 'M9,-16 L50,-22 Q46,8 13,8', 'M-13,2 Q-19,26 0,50 Q19,26 13,2 Z', 'M-15,14 L15,14', 'M-11,27 L11,27'],
  },
};

/** Every numbered shell's (#311): a cold ash violet, a tally stave, the shells past the names only counted: three notches cut across it on a slant, on a foot. */
const NUMBERED: ShellLook = { hue: '#706783', sigil: ['M0,-50 L0,50', 'M-28,-22 L-28,-38 L28,-22 L28,-32', 'M-28,4 L-28,-12 L28,4 L28,-6', 'M-28,30 L-28,14 L28,30 L28,20', 'M-18,50 L0,38 L18,50'] };

/** Every look, the named shells in ladder order from Propylaia, then the numbered shells' (for the side hues’ test and the Grimoire). */
export const LOOKS: readonly (readonly [string, ShellLook])[] = [...Object.entries(NAMED), ['numbered', NUMBERED]];

/** `shell`'s hue and sigil. */
export const lookOf = (shell: Pick<Shell, 'id'>): ShellLook => (NAMED as Readonly<Record<string, ShellLook>>)[shell.id] ?? NUMBERED;

/** Mixes two `#rrggbb` colours: `t` 0 is `a`, 1 is `b`. */
export function mix(a: string, b: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i]! - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

/** The two sheets a colour is drawn on (style.css). */
export type Drawn = 'light' | 'dark';

/**
 * How far the shell's hue sinks toward black on each sheet: at its deepest ground,
 * and at its darkest, for its marks on honey. Less on the dark sheet, so the shell's deepest ground still
 * stands off it (`sheet.test.ts`).
 */
export const SINK: Readonly<Record<Drawn, { readonly deep: number; readonly heart: number }>> = {
  light: { deep: 0.34, heart: 0.62 },
  dark: { deep: 0.14, heart: 0.26 },
};

const BLACK = '#000000';
const both = (light: string, dark: string): string => `light-dark(${light}, ${dark})`;

/** The shell's ground's colour on `sheet` at `depth` (0 at its shallowest ground, its hue itself; 1 at the shell's deepest): the deeper the darker. */
export const groundOn = (hue: string, depth: number, sheet: Drawn): string => mix(hue, BLACK, SINK[sheet].deep * Math.max(0, Math.min(1, depth)));

/** The shell's hue at its darkest on `sheet`. */
export const heartOn = (hue: string, sheet: Drawn): string => mix(hue, BLACK, SINK[sheet].heart);

/** The shell's fill at `depth`, as CSS: each sheet's colour, the one drawn following the sheet. */
export const shellFill = (hue: string, depth: number): string => both(groundOn(hue, depth, 'light'), groundOn(hue, depth, 'dark'));

/** The shell's heart's ground: a negative, black on both sheets, whatever its hue (#545). */
export const HEART_GROUND = '#0d0d0b';


/** How far a woken cell sinks toward its heart's black: `near` 1 beside the heart, 0 at the farthest cell unrest has woken. */
const WOKEN = { far: 0.46, near: 0.86 } as const;

/** The colour of ground its unrest has woken, the darker the nearer the heart, on either sheet: its edges tell it from the dark sheet. */
export const wokenFill = (hue: string, near: number): string => mix(groundOn(hue, 1, 'light'), HEART_GROUND, WOKEN.far + (WOKEN.near - WOKEN.far) * Math.max(0, Math.min(1, near)));

/** The shell's marks on the hive's honey (its bite, its husks' words): its hue at its darkest, to read on honey, which is the same on both sheets. */
export const shellDark = (hue: string): string => heartOn(hue, 'light');
