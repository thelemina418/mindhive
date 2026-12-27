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

const NAMED: Readonly<Record<NamedShellId, ShellLook>> = {
  propylaia: PROPYLAIA,
  // A slit eye that never closes, under horned brows; hanging from it a barbed spine ending in a hook.
  lilith: {
    hue: '#a74696',
    sigil: ['M-50,-8 Q0,-46 50,-8 Q0,28 -50,-8 Z', 'M0,-26 L7,-8 L0,10 L-7,-8 Z', 'M-46,-26 L-30,-50 L-8,-34', 'M46,-26 L30,-50 L8,-34', 'M0,10 L0,40 Q-2,52 -18,46 L-20,34', 'M-14,30 L0,20 L14,30'],
  },
  // A bowl turned over, its rim torn to teeth, spilling three drips, the long one a spear.
  gamaliel: {
    hue: '#1a6fb2',
    sigil: ['M-50,8 Q-44,-46 0,-50 Q44,-46 50,8 L36,-2 L24,12 L12,0 L0,14 L-12,0 L-24,12 L-36,-2 Z', 'M-24,-12 Q0,-40 24,-12', 'M0,14 L0,50', 'M-9,36 L0,50 L9,36', 'M-24,12 L-24,34', 'M24,12 L24,34'],
  },
  // A barbed staff forked in three, a serpent of a bar slanting across it.
  samael: {
    hue: '#047970',
    sigil: ['M0,50 L0,-2 L-28,-46 L-42,-22', 'M0,-2 L28,-46 L42,-22', 'M0,-2 L0,-44', 'M-9,-34 L0,-46 L9,-34', 'M-36,30 L-26,16 L26,4 L36,-10', 'M-14,50 L0,36 L14,50'],
  },
  // Three ravens falling along a spear.
  'aarab-zaraq': {
    hue: '#257a4b',
    sigil: ['M-44,44 L44,-44', 'M28,-48 L44,-44 L48,-28', 'M-46,-34 L-36,-10 L-22,-22 L-10,-46', 'M-26,2 L-14,24 L0,14 L22,-4 L4,-2', 'M4,34 L20,50 L30,34 L48,10'],
  },
  // A ring broken open round a slit eye, a bar through it and a ray flung out of the break.
  thagirion: {
    hue: '#616c80',
    sigil: ['M28,-36 A46,46 0 1 0 44,14', 'M-50,0 L-22,0 M22,0 L50,0', 'M-22,0 Q0,-26 22,0 Q0,26 -22,0 Z', 'M0,-13 L0,13', 'M34,-16 L50,-34', 'M-12,-28 L0,-40 L12,-28', 'M-12,28 L0,40 L12,28'],
  },
  // A bolt between two barbed jaws.
  golachab: {
    hue: '#8954b2',
    sigil: ['M8,-50 L-14,-18 L12,-4 L-12,16 L6,50', 'M-22,-48 L-46,-34 L-34,0 L-46,34 L-22,48', 'M22,-48 L46,-34 L34,0 L46,34 L22,48'],
  },
  // A cup with horns under its lid, fangs rising inside it and one hanging to meet them.
  ghagsheblah: {
    hue: '#6e56d7',
    sigil: ['M-44,-38 L44,-38', 'M-44,-38 L-34,-50 M44,-38 L34,-50', 'M-37,-26 L-37,6 Q-34,44 0,48 Q34,44 37,6 L37,-26', 'M-25,32 L-15,-10 L-4,38', 'M25,32 L15,-10 L4,38', 'M-10,-38 L0,-12 L10,-38'],
  },
  // A hooked spiral that breaks into shards as it unwinds.
  choronzon: {
    hue: '#037687',
    sigil: ['M0,4 Q10,-10 18,2 Q20,24 -4,26 Q-36,20 -34,-10 Q-26,-48 14,-44', 'M2,-34 L14,-44 L4,-52', 'M26,-44 L40,-32', 'M44,-20 L32,-10 L48,-4', 'M47,10 L41,26', 'M34,36 L20,46'],
  },
  // A veil: a pointed arch over three bars, an eye closed across them.
  satariel: {
    hue: '#437186',
    sigil: ['M-38,42 L-38,-12 L-24,-38 L0,-50 L24,-38 L38,-12 L38,42', 'M-19,-18 L-19,44', 'M0,-32 L0,50', 'M19,-18 L19,44', 'M-32,4 Q0,32 32,4'],
  },
  // Two horns over a falling shard and an open pit.
  ghagiel: {
    hue: '#864bd3',
    sigil: ['M-8,12 Q-48,0 -36,-50 Q-30,-22 -6,-12', 'M8,12 Q48,0 36,-50 Q30,-22 6,-12', 'M0,-2 L11,18 L0,36 L-11,18 Z', 'M-34,34 L-34,48 L34,48 L34,34'],
  },
  // Two crowned rings yoked, one spear falling from the yoke, crossed once.
  thaumiel: {
    hue: '#4a7274',
    sigil: ['M-40,-14 a15,15 0 1 0 30,0 a15,15 0 1 0 -30,0', 'M10,-14 a15,15 0 1 0 30,0 a15,15 0 1 0 -30,0', 'M-40,-32 L-38,-50 L-25,-38 L-12,-50 L-10,-32', 'M40,-32 L38,-50 L25,-38 L12,-50 L10,-32', 'M-10,-14 L10,-14', 'M0,-14 L0,50', 'M-10,34 L0,50 L10,34', 'M-24,16 L24,16'],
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

/** The colour of ground its unrest has woken, the darker the nearer the heart, on either sheet: the seams tell it from the dark sheet. */
export const wokenFill = (hue: string, near: number): string => mix(groundOn(hue, 1, 'light'), HEART_GROUND, WOKEN.far + (WOKEN.near - WOKEN.far) * Math.max(0, Math.min(1, near)));

/** The shell's marks on the hive's honey (its bite, its husks' words): its hue at its darkest, to read on honey, which is the same on both sheets. */
export const shellDark = (hue: string): string => heartOn(hue, 'light');
