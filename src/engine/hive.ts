/**
 * The hive: an axial hex grid centred on the Heart, and the plain-data shapes
 * that describe it. Pure: no DOM, no clock, no Decimal.
 */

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

export const neighbours = (c: Hex): Hex[] => DIRECTIONS.map((d) => ({ q: c.q + d.q, r: c.r + d.r }));

/**
 * Breadth-first search from `from`, stepping only onto cells `canPass` allows
 * and expanding neighbours in DIRECTIONS order, so among equal chains the one
 * through the earlier direction (at the earliest step) is found first. Stops
 * at `to`, which need not pass. Returns each reached cell's parent, and
 * whether `to` was reached.
 */
function search(from: Hex, canPass: (c: Hex) => boolean, to?: Hex) {
  const goal = to && keyOf(to);
  const parent = new Map<CellKey, CellKey | null>([[keyOf(from), null]]);
  for (const here of parent.keys()) {
    for (const n of neighbours(hexOf(here))) {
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
 * the earlier direction in E, NE, NW, W, SW, SE order.
 */
export function shortestChain(from: Hex, to: Hex, canPass: (c: Hex) => boolean): Hex[] | null {
  const { parent, found } = search(from, canPass, to);
  if (!found) return null;
  const chain: Hex[] = [];
  for (let at: CellKey | null = keyOf(to); at !== null; at = parent.get(at)!) chain.unshift(hexOf(at));
  return chain;
}

/** Every cell reachable from `from` through cells `canPass` allows, `from` first, in the order met. */
export const reachable = (from: Hex, canPass: (c: Hex) => boolean): Hex[] => [...search(from, canPass).parent.keys()].map(hexOf);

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

export const PLANET_SYMBOL: Record<Planet, string> = {
  Saturn: '♄',
  Jupiter: '♃',
  Mars: '♂',
  Sun: '☉',
  Venus: '♀',
  Mercury: '☿',
  Moon: '☽',
};

/** A glyph's variety, always shown by name next to its planet's symbol. */
export type Variety = 'Sol' | 'Luna' | 'Hermes' | 'Aphrodite';

/** The varieties of each planet in the order they become available. */
export const VARIETIES: Partial<Record<Planet, readonly Variety[]>> = {
  Sun: ['Sol'],
  Moon: ['Luna'],
  Mercury: ['Hermes'],
  Venus: ['Aphrodite'],
};

export type SigilKind = 'Conduit';

/**
 * The state of one cell: the Heart; open (part of the hive, placeable);
 * sealed, holding a qliphah, which is a sanctum when it holds a locked planet;
 * or unmapped, beyond the hive's known territory.
 */
export type CellState =
  | { readonly kind: 'heart' }
  | { readonly kind: 'open' }
  | { readonly kind: 'sealed'; readonly sanctum: Planet | null }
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

/** Nigredo's max hive radius (progression-map.md). */
const NIGREDO_RADIUS = 2;

/**
 * The opening hive: the Heart, open cells A (ring 1) and B (ring 2, directly
 * behind A), every other cell of rings 1 and 2 sealed, rings 3 to 5 unmapped.
 * Allowance ☉ 1 and ☽ 1, nothing placed.
 */
export function openingHive(): Hive {
  const d = OPENING_DIRECTION;
  const open = new Set([keyOf(d), keyOf({ q: 2 * d.q, r: 2 * d.r })]);
  const cells: Record<CellKey, CellState> = {};
  for (const c of cellsWithin(HIVE_RADIUS)) {
    const k = keyOf(c);
    const n = ring(c);
    cells[k] =
      n === 0
        ? { kind: 'heart' }
        : open.has(k)
          ? { kind: 'open' }
          : n <= NIGREDO_RADIUS
            ? { kind: 'sealed', sanctum: null }
            : { kind: 'unmapped' };
  }
  return { cells, contents: {}, maxRadius: NIGREDO_RADIUS, allowance: { planets: { ...OPENING_ALLOWANCE }, sigils: {} } };
}
