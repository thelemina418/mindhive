/**
 * The hive: an axial hex grid centred on the Heart, and the plain-data shapes
 * that describe it. Pure: no DOM, no clock. A qliphah's resistance is a `Num`.
 */
import type { BuiltArc, Element } from './catalogue';
import type { Num } from './num';
import type { ShellPlanet } from './shells';
import type { Sign } from './state';

/** A cell's axial coordinates. The Heart is (0, 0). */
export interface Hex {
  readonly q: number;
  readonly r: number;
}

/** A stable string key for a cell, for use in maps and saves. */
export type CellKey = string;

export const keyOf = (c: Hex): CellKey => `${c.q},${c.r}`;

export function hexOf(key: CellKey): Hex {
  const [q, r] = key.split(',').map(Number) as [number, number];
  return { q, r };
}

export const HEART: Hex = { q: 0, r: 0 };

/** The largest radius the hive ever reaches (91 cells). */
export const HIVE_RADIUS = 5;

/**
 * The six directions in the fixed tie-break order E, NE, NW, W, SW, SE. The
 * names are the conventional axial ones; routing ties are broken in this order.
 */
export const DIRECTIONS: readonly Hex[] = [
  { q: 1, r: 0 }, // E
  { q: 1, r: -1 }, // NE
  { q: 0, r: -1 }, // NW
  { q: -1, r: 0 }, // W
  { q: -1, r: 1 }, // SW
  { q: 0, r: 1 }, // SE
];

/** The cell `times` steps from `c` along offset `d` (a direction, or any sum of them). */
export const along = (c: Hex, d: Hex, times = 1): Hex => ({ q: c.q + d.q * times, r: c.r + d.r * times });

export const neighbours = (c: Hex): Hex[] => DIRECTIONS.map((d) => along(c, d));

/** Which cells a chain may step to next from a cell: its six neighbours, unless a glyph links further. */
export type Steps = (c: Hex) => readonly Hex[];

/**
 * Breadth-first search from `from`, stepping only onto cells `canPass` allows
 * and expanding each cell's `steps` (its neighbours, by default) in order, so
 * among equal chains the one through the earlier step (at the earliest step)
 * is found first. Stops at `to`, which need not pass. Returns each reached
 * cell's parent, and whether `to` was reached.
 */
function search(from: Hex, canPass: (c: Hex) => boolean, to?: Hex, steps: Steps = neighbours) {
  const goal = to && keyOf(to);
  const parent = new Map<CellKey, CellKey | null>([[keyOf(from), null]]);
  for (const here of parent.keys()) {
    for (const n of steps(hexOf(here))) {
      const k = keyOf(n);
      if (parent.has(k)) continue;
      if (k === goal) return { parent: parent.set(k, here), found: true };
      if (canPass(n)) parent.set(k, here);
    }
  }
  return { parent, found: false };
}

/**
 * The shortest chain from `from` to `to` through cells `canPass` allows, both
 * ends included (`to` need not pass), or null when there is none. Ties go to
 * the earlier direction in E, NE, NW, W, SW, SE order. `steps` may add links
 * beyond the six neighbours, each one step long.
 */
export function shortestChain(from: Hex, to: Hex, canPass: (c: Hex) => boolean, steps?: Steps): Hex[] | null {
  const { parent, found } = search(from, canPass, to, steps);
  if (!found) return null;
  const chain: Hex[] = [];
  for (let at: CellKey | null = keyOf(to); at !== null; at = parent.get(at)!) chain.unshift(hexOf(at));
  return chain;
}

/** Every cell reachable from `from` through cells `canPass` allows, `from` first, in the order met. */
export const reachable = (from: Hex, canPass: (c: Hex) => boolean, steps?: Steps): Hex[] =>
  [...search(from, canPass, undefined, steps).parent.keys()].map(hexOf);

/** The ring a cell lies on: its hex distance from the Heart. */
export const ring = (c: Hex): number => Math.max(Math.abs(c.q), Math.abs(c.r), Math.abs(c.q + c.r));

/** Every cell within `radius` of the Heart, ordered by ring, then q, then r. */
export function cellsWithin(radius: number): Hex[] {
  const out: Hex[] = [];
  for (let q = -radius; q <= radius; q++) {
    for (let r = Math.max(-radius, -q - radius); r <= Math.min(radius, -q + radius); r++) out.push({ q, r });
  }
  return out.sort((a, b) => ring(a) - ring(b) || a.q - b.q || a.r - b.r);
}

/** The seven classical planets. Symbols live in PLANET_SYMBOL. */
export type Planet = 'Saturn' | 'Jupiter' | 'Mars' | 'Sun' | 'Venus' | 'Mercury' | 'Moon';

/** The seven planets in Tree order, from ♄ at Binah down to ☽ at Yesod. */
export const TREE_ORDER: readonly Planet[] = ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon'];

export const PLANET_SYMBOL: Record<Planet, string> = {
  Saturn: '♄',
  Jupiter: '♃',
  Mars: '♂',
  Sun: '☉',
  Venus: '♀',
  Mercury: '☿',
  Moon: '☽',
};

/** Whether `x` names one of the seven planets. */
export const isPlanet = (x: unknown): x is Planet => typeof x === 'string' && Object.hasOwn(PLANET_SYMBOL, x);

/**
 * What a sanctum holds: a planet, or the Supernals, the three highest
 * sephiroth beyond the Abyss (spec 07), whose one cell lies in ring 5.
 */
export type SanctumHolder = Planet | 'Supernals';

/** A glyph's variety, always shown by name next to its planet's symbol. */
export type Variety = 'Sol' | 'Helios' | 'Shemesh' | 'Luna' | 'Selene' | 'Levanah' | 'Hermes' | 'Thoth' | 'Kokab' | 'Aphrodite' | 'Ishtar' | 'Nogah' | 'Ares' | 'Enyalios' | 'Madim' | 'Zeus' | 'Marduk' | 'Tzedek' | 'Kronos' | 'Shabbathai' | 'Kaiwan';

/**
 * The varieties of each planet in the order they become available: the first
 * with the planet, the second in Albedo at the planet's first variety level,
 * the third in Citrinitas at its second (each third named in Hebrew). An
 * entry held back to a later arc (`VARIETY_FROM_ARC`) comes only from then.
 */
export const VARIETIES: Partial<Record<Planet, readonly Variety[]>> = {
  Sun: ['Sol', 'Helios', 'Shemesh'],
  Moon: ['Luna', 'Selene', 'Levanah'],
  Mercury: ['Hermes', 'Thoth', 'Kokab'],
  Venus: ['Aphrodite', 'Ishtar', 'Nogah'],
  Mars: ['Ares', 'Enyalios', 'Madim'],
  Jupiter: ['Zeus', 'Marduk', 'Tzedek'],
  Saturn: ['Kronos', 'Shabbathai', 'Kaiwan'],
};

/**
 * The varieties granted only from a later arc than their place in `VARIETIES`
 * gives (spec 08): from this arc on, at their variety level as usual, and never
 * before it, whatever the planet's level. Kaiwan, ♄'s third, comes in Rubedo,
 * and so do ♂'s second and third, Enyalios and Madim, and ♃'s, Marduk and Tzedek.
 */
export const VARIETY_FROM_ARC: Partial<Record<Variety, BuiltArc>> = {
  Enyalios: 'Rubedo',
  Madim: 'Rubedo',
  Kaiwan: 'Rubedo',
  Marduk: 'Rubedo',
  Tzedek: 'Rubedo',
};

export type SigilKind = 'Conduit';

/**
 * The state of one cell: the Heart; open (part of the hive, placeable);
 * sealed, holding a qliphah, which is a sanctum when it holds a locked planet;
 * or unmapped, beyond the hive's known territory. A qliphah's `resistance` is
 * the full qi it must absorb to be conquered, set when the hive is made and
 * changed only by the Hardening vow as a qliphah beside it falls (#196); `lock` is the
 * one element it accepts when it is element-locked, or null. `ward` marks a
 * qliphah the Wards vow wards (spec 17, #197): absent on every other.
 */
export type CellState =
  | { readonly kind: 'heart' }
  | { readonly kind: 'open' }
  | { readonly kind: 'sealed'; readonly sanctum: SanctumHolder | null; readonly resistance: Num; readonly lock: Element | null; readonly ward?: true }
  | { readonly kind: 'unmapped' };

/** What occupies an open cell. An open cell with no entry in `contents` is empty. */
export type Content =
  | { readonly kind: 'glyph'; readonly planet: Planet; readonly variety: Variety }
  | { readonly kind: 'sigil'; readonly sigil: SigilKind };

/**
 * The base allowance: how many glyphs of each planet, and sigils of each kind,
 * the hive grants before planet levels. A planet's allowance is this plus one
 * per level, derived by `planetAllowance` and never stored here.
 */
export interface Allowance {
  readonly planets: Partial<Record<Planet, number>>;
  readonly sigils: Partial<Record<SigilKind, number>>;
}

export interface Hive {
  /** The state of every cell up to HIVE_RADIUS, keyed by `keyOf`. */
  readonly cells: Readonly<Record<CellKey, CellState>>;
  /** The contents of each occupied open cell, keyed by `keyOf`. */
  readonly contents: Readonly<Record<CellKey, Content>>;
  /** The current arc's max radius; the map is drawn out to it. */
  readonly maxRadius: number;
  readonly allowance: Allowance;
  /** The targeted qliphah, or null when none is targeted. At most one at a time. */
  readonly target: Hex | null;
  /** The cells conquered from qliphoth, in the order conquered. Kept until the next swarm. */
  readonly conquered: readonly CellKey[];
  /**
   * The cell each sanctum was laid out on, kept when its planet was already
   * unsealed (the cell is then an ordinary qliphah) and after it is
   * conquered, so royal jelly can count it as a sanctum. The Supernals'
   * cell too, wherever the ♄ sanctum is mapped.
   */
  readonly sanctums: Readonly<Partial<Record<SanctumHolder, CellKey>>>;
  /**
   * The cell each averse shell was laid on (spec 07, #35): ring 4's six
   * corners in a hive founded in Citrinitas, none in any other. Kept after
   * a shell falls, so the hive knows which have fallen (`fallenShells`).
   */
  readonly shells: Readonly<Partial<Record<ShellPlanet, CellKey>>>;
  /**
   * The cell each zodiacal shell was laid on (spec 07, #45): twelve in a
   * hive founded in Citrinitas, on rings 3 and 4, none in any other. Kept
   * after a shell falls (`fallenSignShells`).
   */
  readonly signShells: Readonly<Partial<Record<Sign, CellKey>>>;
  /**
   * The crystals Kronos has left, in the order made: marks on cells, not
   * occupants. Kept when the glyph moves on; only a swarm (a new hive) clears them.
   */
  readonly crystals: readonly CellKey[];
}

/**
 * The direction of the opening hive's open cells from the Heart: A is one step
 * along it, B two. A constant, so the opening hive is the same every time.
 */
export const OPENING_DIRECTION: Hex = DIRECTIONS[0]!;

/**
 * The opening allowance of each planet, before any planet level: ☉ 1 and ☽ 1.
 * A planet's allowance is this plus one per level (`planetAllowance`).
 */
export const OPENING_ALLOWANCE: Readonly<Partial<Record<Planet, number>>> = { Sun: 1, Moon: 1 };
