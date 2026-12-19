/**
 * Each shell's hue and sigil (philosophy, Look: the hive against corruption).
 * Only one shell is ever on the map, so a hue per shell still means side (The
 * Side Rule). Every sigil is an original drawing for the game, copied from no
 * occult source or other game: strokes in a 100-unit box centred on the
 * origin, drawn on her heart and cut large through her ground. The numbered
 * shells share one hue and one plain sigil.
 * Each hue is cold, and one colour on both sheets: dark enough that the marks
 * drawn on her ground read at WCAG AA, light enough to stand off the dark
 * sheet (`sheet.test.ts`), and well off the hive's honey and paint
 * (`side-hues.test.ts`). Her ground darkens with depth from it (`shellFill`).
 */
import type { NamedShellId, Shell } from '../engine/engine';

export interface ShellLook {
  /** Her hue: her shallowest ground, and her line on the sheet. */
  readonly hue: string;
  /** The sigil's strokes, SVG path data in a 100-unit box centred on the origin. */
  readonly sigil: readonly string[];
}

/** A small ring at (`x`, `y`), radius `r`, as path data. */
const ring = (x: number, y: number, r: number) => `M${x - r},${y} a${r},${r} 0 1 0 ${2 * r},0 a${r},${r} 0 1 0 ${-2 * r},0`;

/**
 * Propylaia's (#305; redrawn in #311 to read at a glance): the blue of the
 * dance floor's drawings (#366), well off Lilith's violet, the next shell a
 * player meets. Her sigil is the open
 * door made a maw: a doorframe whose lintel ends in one thorn, a curved
 * fang hanging from the lintel and one rising from the sill to meet it, and
 * the door's leaf hanging askew beside the frame.
 */
const PROPYLAIA: ShellLook = {
  hue: '#5063ca',
  sigil: ['M-48,-46 L-38,-34 L8,-34', 'M-38,-34 L-38,46 L8,46 L8,-34', 'M-34,-34 Q-32,-6 -18,8 Q-20,-14 -10,-34', 'M-14,46 Q-14,22 0,10 Q-2,30 6,46', 'M18,-26 L42,-12 L44,38 L20,32 Z'],
};

const NAMED: Readonly<Record<NamedShellId, ShellLook>> = {
  propylaia: PROPYLAIA,
  // A slit eye that never closes, under a scowling brow; hanging from it a barbed spine ending in a hook.
  lilith: {
    hue: '#a74696',
    sigil: ['M-34,-40 L-6,-27', 'M34,-40 L6,-27', 'M-27,-10 Q0,-33 27,-10 Q0,13 -27,-10 Z', 'M0,-21 Q4.5,-10 0,1 Q-4.5,-10 0,-21 Z', 'M0,1 L0,40', 'M-8,25 L0,18 L8,25', 'M0,40 Q0,49 -8,49 Q-15,49 -15,42'],
  },
  // A bowl turned over, two arches, spilling three drips.
  gamaliel: {
    hue: '#1a6fb2',
    sigil: ['M-34,12 Q0,-50 34,12', 'M-18,12 Q0,-20 18,12', 'M-34,12 L34,12', 'M-24,22 L-24,32', 'M0,22 L0,44', 'M24,22 L24,32'],
  },
  // A forked staff with a slanting bar and a barb at each tine.
  samael: {
    hue: '#047970',
    sigil: ['M0,-8 L0,46', 'M0,-8 L-22,-42', 'M0,-8 L22,-42', 'M-22,-42 L-13,-40', 'M22,-42 L13,-40', 'M-20,20 L20,8', 'M-8,46 L8,46'],
  },
  // Three chevrons falling down a slanting bar.
  'aarab-zaraq': {
    hue: '#257a4b',
    sigil: ['M-38,34 L38,-34', 'M-34,-26 L-22,-14 L-10,-26', 'M-12,-4 L0,8 L12,-4', 'M10,18 L22,30 L34,18'],
  },
  // A ring broken open, a bar through it, two short spikes on the bar.
  thagirion: {
    hue: '#616c80',
    sigil: ['M26,-26 A36,36 0 1 0 35,8', 'M-46,0 L46,0', 'M-12,-10 L-12,10', 'M12,-10 L12,10'],
  },
  // A zigzag column between two brackets.
  golachab: {
    hue: '#8954b2',
    sigil: ['M0,42 L-10,22 L10,4 L-10,-14 L8,-30 L0,-44', 'M-28,-36 L-38,-36 L-38,36 L-28,36', 'M28,-36 L38,-36 L38,36 L28,36'],
  },
  // A cup under a bar, two teeth rising inside it.
  ghagsheblah: {
    hue: '#6e56d7',
    sigil: ['M-42,-34 L42,-34', 'M-30,-20 L-30,10 Q-30,32 0,32 Q30,32 30,10 L30,-20', 'M-18,24 L-11,2 L-4,24', 'M4,24 L11,2 L18,24'],
  },
  // A spiral that breaks into dashes as it unwinds.
  choronzon: {
    hue: '#037687',
    sigil: ['M0,0 Q10,-10 16,0 Q20,16 0,22 Q-26,22 -27,0 Q-27,-32 6,-34', 'M17,-31 L25,-26', 'M31,-18 L35,-10', 'M38,0 L38,8', 'M36,18 L32,26'],
  },
  // A veil: an arch over three bars, one longer, on a ground line.
  satariel: {
    hue: '#437186',
    sigil: ['M-34,22 L-34,-8 Q0,-48 34,-8 L34,22', 'M-16,-4 L-16,36', 'M0,-14 L0,44', 'M16,-4 L16,36', 'M-42,36 L-26,36', 'M26,36 L42,36'],
  },
  // Two horns over a single point and a bar.
  ghagiel: {
    hue: '#864bd3',
    sigil: ['M-6,10 Q-30,2 -26,-40', 'M6,10 Q30,2 26,-40', ring(0, 24, 4), 'M-20,40 L20,40'],
  },
  // Two rings yoked, one spike falling from the yoke, crossed once.
  thaumiel: {
    hue: '#4a7274',
    sigil: [ring(-20, -18, 12), ring(20, -18, 12), 'M-8,-18 L8,-18', 'M0,-18 L0,44', 'M-10,30 L10,30'],
  },
};

/** Every numbered shell's (#311): a cold ash violet, a tally stave, the shells past the names only counted: three notches cut across it on a slant, on a foot. */
const NUMBERED: ShellLook = { hue: '#706783', sigil: ['M0,-46 L0,46', 'M-16,-32 L16,-22', 'M-16,-10 L16,0', 'M-16,12 L16,22', 'M-24,40 L24,40'] };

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
 * How far her hue sinks toward black on each sheet: at her deepest ground,
 * and on her heart. Less on the dark sheet, so her deepest ground still
 * stands off it (`sheet.test.ts`).
 */
export const SINK: Readonly<Record<Drawn, { readonly deep: number; readonly heart: number }>> = {
  light: { deep: 0.34, heart: 0.62 },
  dark: { deep: 0.14, heart: 0.26 },
};

const BLACK = '#000000';
const both = (light: string, dark: string): string => `light-dark(${light}, ${dark})`;

/** Her ground's colour on `sheet` at `depth` (0 at her shallowest ground, her hue itself; 1 at her deepest): the deeper the darker. */
export const groundOn = (hue: string, depth: number, sheet: Drawn): string => mix(hue, BLACK, SINK[sheet].deep * Math.max(0, Math.min(1, depth)));

/** Her heart's colour on `sheet`: her darkest. */
export const heartOn = (hue: string, sheet: Drawn): string => mix(hue, BLACK, SINK[sheet].heart);

/** Her fill at `depth`, as CSS: each sheet's colour, the one drawn following the sheet. */
export const shellFill = (hue: string, depth: number): string => both(groundOn(hue, depth, 'light'), groundOn(hue, depth, 'dark'));

/** Her heart's fill, as CSS. */
export const heartFill = (hue: string): string => both(heartOn(hue, 'light'), heartOn(hue, 'dark'));

/** Her marks on the hive's honey (her bite, her husks' words): her hue at its darkest, to read on honey, which is the same on both sheets. */
export const shellDark = (hue: string): string => heartOn(hue, 'light');
