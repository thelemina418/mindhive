/**
 * Each shell's hue and sigil (philosophy, Look: the hive against corruption).
 * Only one shell is ever on the map, so a hue per shell still means side (The
 * Side Rule). Every sigil is an original drawing for the game, copied from no
 * occult source or other game: strokes in a 100-unit box centred on the
 * origin, drawn on her heart and cut large through her ground. The numbered
 * shells share one hue and one plain sigil.
 * Each hue passes the mote check against the honey, the gold and the ground
 * (`side-hues.test.ts`).
 */
import type { NamedShellId, Shell } from '../engine/engine';

export interface ShellLook {
  /** Her hue: her front walls, her teeth's light, her heart's sigil. */
  readonly hue: string;
  /** The sigil's strokes, SVG path data in a 100-unit box centred on the origin. */
  readonly sigil: readonly string[];
}

/** A small ring at (`x`, `y`), radius `r`, as path data. */
const ring = (x: number, y: number, r: number) => `M${x - r},${y} a${r},${r} 0 1 0 ${2 * r},0 a${r},${r} 0 1 0 ${-2 * r},0`;

/**
 * Naamah's (#305, for the author's review): a cold rose, well off Lilith's
 * violet, the next shell a player meets. Her sigil is the open door: a
 * lintel on two posts, the door's leaf swung out from the east post, and a
 * small ring set on the lintel over the doorway. Not yet on the ladder; `lookOf` finds
 * her by her id when she is.
 */
const NAAMAH: ShellLook = {
  hue: '#d4808c',
  sigil: ['M-36,-28 L22,-28', 'M-28,-28 L-28,42', 'M14,-28 L14,42', 'M14,-22 L38,-10 L38,46 L14,42', ring(-7, -41, 7)],
};

const NAMED: Readonly<Record<NamedShellId, ShellLook>> = {
  // A slit eye that never closes, under a scowling brow; hanging from it a barbed spine ending in a hook.
  lilith: {
    hue: '#b9a6d4',
    sigil: ['M-34,-40 L-6,-27', 'M34,-40 L6,-27', 'M-27,-10 Q0,-33 27,-10 Q0,13 -27,-10 Z', 'M0,-21 Q4.5,-10 0,1 Q-4.5,-10 0,-21 Z', 'M0,1 L0,40', 'M-8,25 L0,18 L8,25', 'M0,40 Q0,49 -8,49 Q-15,49 -15,42'],
  },
  // A bowl turned over, two arches, spilling three drips.
  gamaliel: {
    hue: '#8fa8d8',
    sigil: ['M-34,12 Q0,-50 34,12', 'M-18,12 Q0,-20 18,12', 'M-34,12 L34,12', 'M-24,22 L-24,32', 'M0,22 L0,44', 'M24,22 L24,32'],
  },
  // A forked staff with a slanting bar and a barb at each tine.
  samael: {
    hue: '#7fc4b0',
    sigil: ['M0,-8 L0,46', 'M0,-8 L-22,-42', 'M0,-8 L22,-42', 'M-22,-42 L-13,-40', 'M22,-42 L13,-40', 'M-20,20 L20,8', 'M-8,46 L8,46'],
  },
  // Three chevrons falling down a slanting bar.
  'aarab-zaraq': {
    hue: '#8cc490',
    sigil: ['M-38,34 L38,-34', 'M-34,-26 L-22,-14 L-10,-26', 'M-12,-4 L0,8 L12,-4', 'M10,18 L22,30 L34,18'],
  },
  // A ring broken open, a bar through it, two short spikes on the bar.
  thagirion: {
    hue: '#b4b8c4',
    sigil: ['M26,-26 A36,36 0 1 0 35,8', 'M-46,0 L46,0', 'M-12,-10 L-12,10', 'M12,-10 L12,10'],
  },
  // A zigzag column between two brackets.
  golachab: {
    hue: '#d085a8',
    sigil: ['M0,42 L-10,22 L10,4 L-10,-14 L8,-30 L0,-44', 'M-28,-36 L-38,-36 L-38,36 L-28,36', 'M28,-36 L38,-36 L38,36 L28,36'],
  },
  // A cup under a bar, two teeth rising inside it.
  ghagsheblah: {
    hue: '#7f8ee0',
    sigil: ['M-42,-34 L42,-34', 'M-30,-20 L-30,10 Q-30,32 0,32 Q30,32 30,10 L30,-20', 'M-18,24 L-11,2 L-4,24', 'M4,24 L11,2 L18,24'],
  },
  // A spiral that breaks into dashes as it unwinds.
  choronzon: {
    hue: '#6fbcc0',
    sigil: ['M0,0 Q10,-10 16,0 Q20,16 0,22 Q-26,22 -27,0 Q-27,-32 6,-34', 'M17,-31 L25,-26', 'M31,-18 L35,-10', 'M38,0 L38,8', 'M36,18 L32,26'],
  },
  // A veil: an arch over three bars, one longer, on a ground line.
  satariel: {
    hue: '#9aa6b8',
    sigil: ['M-34,22 L-34,-8 Q0,-48 34,-8 L34,22', 'M-16,-4 L-16,36', 'M0,-14 L0,44', 'M16,-4 L16,36', 'M-42,36 L-26,36', 'M26,36 L42,36'],
  },
  // Two horns over a single point and a bar.
  ghagiel: {
    hue: '#c09ae0',
    sigil: ['M-6,10 Q-30,2 -26,-40', 'M6,10 Q30,2 26,-40', ring(0, 24, 4), 'M-20,40 L20,40'],
  },
  // Two rings yoked, one spike falling from the yoke, crossed once.
  thaumiel: {
    hue: '#d4dcec',
    sigil: [ring(-20, -18, 12), ring(20, -18, 12), 'M-8,-18 L8,-18', 'M0,-18 L0,44', 'M-10,30 L10,30'],
  },
};

/** Every numbered shell's: a cold ash, a ring broken at its top with a stroke falling into it. */
const NUMBERED: ShellLook = { hue: '#a29ab0', sigil: ['M18,-32 A36,36 0 1 1 -18,-32', 'M0,-44 L0,-14'] };

/** Every look: Naamah's, the named shells in ladder order, then the numbered shells' (for the mote check and the Grimoire). */
export const LOOKS: readonly (readonly [string, ShellLook])[] = [['naamah', NAAMAH], ...Object.entries(NAMED), ['numbered', NUMBERED]];

/** Each look by its shell's id, Naamah's among them. */
const BY_ID: Readonly<Record<string, ShellLook>> = Object.fromEntries(LOOKS);

/** `shell`'s hue and sigil: a numbered shell's (any id with no look of its own) is the numbered shells'. */
export const lookOf = (shell: Pick<Shell, 'id'> | { readonly id: 'naamah' }): ShellLook => BY_ID[shell.id] ?? NUMBERED;

/** Mixes two `#rrggbb` colours: `t` 0 is `a`, 1 is `b`. */
export function mix(a: string, b: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i]! - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

/** The ground's colour (`--ground` in style.css), which her fill sinks toward with depth. */
export const GROUND = '#0b0a08';

/** Her fill at `depth` (0 at her shallowest ground, 1 at her deepest): her hue sunk toward the ground, the deeper the darker. */
export const shellFill = (hue: string, depth: number): string => mix(hue, GROUND, 0.62 + 0.28 * Math.max(0, Math.min(1, depth)));

/** Her teeth on the hive's walls: her hue, darkened, to read on the wax. */
export const shellDark = (hue: string): string => mix(hue, GROUND, 0.58);
