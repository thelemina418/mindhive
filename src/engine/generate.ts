/**
 * The layout generator (04-conquest.md, Layout generator): a hive laid out
 * from a seed. Pure and deterministic: the only randomness is a small seeded
 * PRNG, so the same seed and swarm count always give the same hive.
 */
import { arcOf, arcRules, lockElements } from './arc';
import { TUNING, type Element, type ResistanceTable } from './catalogue';
import {
  cellsWithin,
  HEART,
  HIVE_RADIUS,
  keyOf,
  neighbours,
  OPENING_ALLOWANCE,
  OPENING_DIRECTION,
  ring,
  type CellKey,
  type CellState,
  type Hex,
  type Hive,
  type Planet,
  type SanctumHolder,
} from './hive';
import { gte, mul, pow, ZERO, type Num } from './num';
import { SHELLS, SIGN_SHELLS, type ShellPlanet } from './shells';
import type { Sign } from './state';

/** The seed of the first hive: old saves migrate to it, tests and the pace runner start from it. */
export const FIRST_SEED = 1;

/** mulberry32: a small, fast seeded PRNG giving floats in [0, 1). */
function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The seed of the hive the `swarms`-th swarm founds, from the seed of the hive
 * before it: the PRNG's first draw, seeded by both, as a 32-bit integer. A run
 * is reproducible from its first seed.
 */
export const nextSeed = (seed: number, swarms: number): number => Math.floor(prng((seed ^ Math.imul(swarms, 0x9e3779b9)) >>> 0)() * 4294967296);

const pick = <T>(rand: () => number, xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)]!;

/** The first `k` of a seeded shuffle of `xs`. */
function choose<T>(rand: () => number, xs: readonly T[], k: number): T[] {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out.slice(0, k);
}

/**
 * The sanctums, each in its fixed ring and bordering a fixed number of cells
 * of the ring inside it: ☿ on an edge cell (two), so two glyphs can divert
 * into it; ♀ on a corner (one); ♂ on a ring-3 edge cell (two); ♃ on a
 * ring-3 corner (one); ♄ on a ring-4 edge cell (two). A hive places
 * those whose ring is within its arc's radius, in this order, so a Nigredo
 * hive draws exactly as it did before ring 3, and a Citrinitas hive (radius
 * 4) lays ♄'s cell like the others (spec 07). ♄ is the exception (spec 06,
 * the ♄ sanctum): beyond Albedo's radius, its one cell is mapped once every
 * planet in `after` is unsealed and the swarms have paid `saturnJelly` royal
 * jelly in all, and last, so the others keep their cells.
 */
export const SANCTUM_CELLS: readonly { planet: Planet; ring: number; inward: number; after?: readonly Planet[] }[] = [
  { planet: 'Mercury', ring: 2, inward: 2 },
  { planet: 'Venus', ring: 2, inward: 1 },
  { planet: 'Mars', ring: 3, inward: 2 },
  { planet: 'Jupiter', ring: 3, inward: 1 },
  { planet: 'Saturn', ring: 4, inward: 2, after: ['Mars', 'Jupiter'] },
];

/**
 * Whether a hive of `radius` with `unsealed` planets lays out `s`'s sanctum:
 * any whose ring is within the radius, so a Citrinitas hive (radius 4) lays
 * ♄'s cell in ring 4 like the others. Beyond the radius, only ♄'s, one ring
 * out, once the planets in `after` are unsealed and the swarms have paid
 * `saturnJelly` royal jelly in all.
 */
const laidOut = (s: (typeof SANCTUM_CELLS)[number], radius: number, unsealed: readonly Planet[], jellyPaid: Num): boolean =>
  s.ring <= radius ||
  (s.after !== undefined && s.ring === radius + 1 && gte(jellyPaid, TUNING.saturnJelly) && s.after.every((p) => unsealed.includes(p)));

/** How many cells of the ring inside `c`'s it borders. */
const inwardNeighbours = (c: Hex): number => neighbours(c).filter((n) => ring(n) === ring(c) - 1).length;

/**
 * How much harder a hive's qliphoth are for the swarms behind it: every
 * resistance is generated ×`swarmFactor` per swarm, so ×swarmFactor^swarms.
 */
export const swarmHardening = (swarms: number): Num => pow(TUNING.conquest.swarmFactor, swarms);

/**
 * A qliphah's resistance on ring `r` after `swarms` swarms, from the arc's
 * table: its ring's ordinary value, times the sanctum's multiple if it holds
 * one, times swarmFactor per swarm.
 */
const resistance = (table: ResistanceTable, r: number, sanctum: SanctumHolder | null, swarms: number): Num => {
  const multiple = sanctum === null ? 1 : table.sanctums[sanctum]!;
  return mul(table.rings[r - 1]! * multiple, swarmHardening(swarms));
};

const sealedCell = (table: ResistanceTable, r: number, sanctum: SanctumHolder | null, lock: Element | null, swarms: number): CellState => ({
  kind: 'sealed',
  sanctum,
  resistance: resistance(table, r, sanctum, swarms),
  lock,
});

/**
 * The ♄ sanctum's cell, mapped beyond the radius: the arc's outermost ring's
 * resistance (Albedo's ring 3) times ♄'s sanctum multiple (spec 07).
 */
const saturnCell = (table: ResistanceTable, swarms: number): CellState => sealedCell(table, table.rings.length, 'Saturn', null, swarms);

/**
 * The Supernals sanctum's cell (spec 07, the Abyss): one ring-5 cell bordering
 * two ring-4 cells, never on or beside an opening cell or `placed` (the other
 * sanctums), drawn by `rand` after everything else, so no earlier draw moves.
 * Sealed and Spirit-locked at Citrinitas's ring 4 × its Supernals multiple,
 * in any arc, once the swarms have paid `abyssJelly` royal jelly in all
 * (`jellyPaid`); before that its site is kept but its cell unmapped (#31).
 * Open once the Abyss is `crossed`, and only ever crossed once.
 */
function supernals(rand: () => number, placed: readonly Hex[], near: (c: Hex, others: readonly Hex[]) => boolean, swarms: number, jellyPaid: Num, crossed: boolean) {
  const free = cellsWithin(5).filter((c) => ring(c) === 5 && inwardNeighbours(c) === 2 && !near(c, placed));
  const cell = pick(rand, free);
  const table = TUNING.resistance.Citrinitas;
  const state: CellState = crossed
    ? { kind: 'open' }
    : gte(jellyPaid, TUNING.abyssJelly)
      ? sealedCell(table, 4, 'Supernals', 'Spirit', swarms)
      : { kind: 'unmapped' };
  return { key: keyOf(cell), state };
}

/**
 * The hive for `seed` after `swarmCount` swarms, in the arc that swarm count
 * puts the game in (`arcOf`): its radius, resistance table and lock elements.
 * The opening cells (the Heart,
 * A and B behind it) are open and every other cell within the arc's radius is
 * sealed; beyond it, unmapped. ☿ and ♀ sanctums sit in ring 2, ☿ on an edge
 * cell and ♀ on a corner, and in Albedo ♂ on a ring-3 edge cell and ♃ on a
 * ring-3 corner; once ♂ and ♃ are unsealed and the swarms have paid
 * `saturnJelly` royal jelly in all (`jellyPaid`), ♄ on a ring-4 edge cell,
 * the one mapped cell beyond the radius (targetable once it borders the hive).
 * In Citrinitas the radius is 4, so ♄'s cell lies within it: with ♄ unsealed,
 * an ordinary qliphah at ring 4's resistance, still a sanctum for royal jelly
 * (`sanctums` records it). Never on or
 * beside an opening cell and never beside each other; a planet in `unsealed` gets none, its cell an ordinary
 * qliphah (`sanctums` still records every planet's cell). From `lockFromRing` outward, round(n × lockShare) of each ring's
 * n ordinary qliphoth are element-locked to an element the arc can make,
 * Fire among them once ♂ is in `unsealed` (`lockElements`).
 * Wherever the ♄ sanctum is mapped, the Supernals sanctum is drawn last, in
 * ring 5 (`supernals`): mapped and sealed once `abyssJelly` is paid, open once the Abyss is `crossed`.
 * In an arc whose table gives the averse shells' multiples (Citrinitas), the
 * six planetary shells take ring 4's corners (`averseShells`), then the
 * twelve zodiacal shells ring 3's corners and ring 4's side midpoints
 * (`zodiacalShells`). In Rubedo the radius is 5 (#51): ring 5's ordinary
 * qliphoth take ring 5's resistance, and their locks, by ring 2's rule, are
 * drawn last of all, so every earlier cell is where a Citrinitas hive puts
 * it. The Supernals cell, laid open, takes none.
 * Allowance is the opening ☉ 1 and ☽ 1.
 */
export function generateHive(seed: number, swarmCount: number, unsealed: readonly Planet[] = [], jellyPaid: Num = ZERO, crossed = false): Hive {
  const rand = prng(seed);
  const arc = arcOf({ swarms: swarmCount, unsealed, abyssCrossed: crossed });
  const { radius, resistance: table } = arcRules(arc);
  const elements = lockElements(arc, unsealed);
  const d = OPENING_DIRECTION;
  const opening = [HEART, d, { q: 2 * d.q, r: 2 * d.r }];
  const openKeys = new Set(opening.map(keyOf));
  const near = (c: Hex, others: readonly Hex[]) =>
    others.some((o) => keyOf(o) === keyOf(c) || neighbours(o).some((n) => keyOf(n) === keyOf(c)));

  // Every sanctum is placed, so a planet's cell does not move when another is unsealed.
  const sanctums = new Map<CellKey, Planet>();
  const sites: Partial<Record<SanctumHolder, CellKey>> = {};
  const placed: Hex[] = [];
  for (const { planet, ring: r, inward } of SANCTUM_CELLS.filter((s) => laidOut(s, radius, unsealed, jellyPaid))) {
    const free = cellsWithin(r).filter(
      (c) => ring(c) === r && inwardNeighbours(c) === inward && !near(c, opening) && !near(c, placed),
    );
    const cell = pick(rand, free);
    placed.push(cell);
    sites[planet] = keyOf(cell);
    if (!unsealed.includes(planet)) sanctums.set(keyOf(cell), planet);
  }

  const locks = new Map<CellKey, Element>();
  const lockRing = (r: number, skip: ReadonlySet<CellKey>) => {
    const ordinary = cellsWithin(r).filter((c) => ring(c) === r && !openKeys.has(keyOf(c)) && !sanctums.has(keyOf(c)) && !skip.has(keyOf(c)));
    const k = Math.round(ordinary.length * TUNING.conquest.lockShare);
    for (const c of choose(rand, ordinary, k)) locks.set(keyOf(c), pick(rand, elements));
  };
  // Ring 5's locks are drawn last of all (#51), so no earlier cell of any hive moves.
  for (let r = TUNING.conquest.lockFromRing; r <= Math.min(radius, HIVE_RADIUS - 1); r++) lockRing(r, new Set());

  const cells: Record<CellKey, CellState> = {};
  for (const c of cellsWithin(HIVE_RADIUS)) {
    const k = keyOf(c);
    const n = ring(c);
    cells[k] =
      n === 0
        ? { kind: 'heart' }
        : openKeys.has(k)
          ? { kind: 'open' }
          : n <= radius
            ? sealedCell(table, n, sanctums.get(k) ?? null, locks.get(k) ?? null, swarmCount)
            : sanctums.get(k) === 'Saturn'
              ? saturnCell(table, swarmCount)
              : { kind: 'unmapped' };
  }
  if (sites.Saturn) {
    // Drawn after the locks, so every hive's other cells are as they were before the Abyss.
    const { key, state } = supernals(rand, placed, near, swarmCount, jellyPaid, crossed);
    sites.Supernals = key;
    cells[key] = state;
  }
  const shells = table.shells ? averseShells(rand, cells, table.rings[3]!, table.shells, swarmCount) : {};
  const signShells = table.shells ? zodiacalShells(rand, cells, [...Object.values(sites), ...Object.values(shells)]) : {};
  if (radius === HIVE_RADIUS) {
    lockRing(HIVE_RADIUS, new Set(sites.Supernals ? [sites.Supernals] : []));
    for (const c of cellsWithin(HIVE_RADIUS).filter((c) => ring(c) === HIVE_RADIUS)) {
      const k = keyOf(c);
      const cell = cells[k]!;
      const lock = locks.get(k);
      if (cell.kind === 'sealed' && lock) cells[k] = { ...cell, lock };
    }
  }
  return { cells, contents: {}, maxRadius: radius, allowance: { planets: { ...OPENING_ALLOWANCE }, sigils: {} }, target: null, conquered: [], sanctums: sites, shells, signShells, crystals: [] };
}

/**
 * The averse shells (spec 07, #35), in an arc whose table gives their
 * multiples (Citrinitas): one on each of ring 4's six corners, which planet on
 * which corner drawn by `rand` after everything else, so no earlier draw
 * moves. Each keeps its corner's lock as drawn; its resistance is `ring4`,
 * the arc table's ring-4 resistance, × its `multiples` × swarmFactor per
 * swarm. No corner is an opening cell or beside one (the opening cells lie in
 * rings 0–2), nor a sanctum's cell (every sanctum in ring 4 sits on an edge
 * cell); a corner may lie beside a sanctum. Writes the shells' cells into
 * `cells`.
 */
function averseShells(rand: () => number, cells: Record<CellKey, CellState>, ring4: number, multiples: Readonly<Record<ShellPlanet, number>>, swarms: number) {
  const corners = cellsWithin(4).filter((c) => ring(c) === 4 && inwardNeighbours(c) === 1);
  const order = choose(rand, SHELLS, SHELLS.length);
  const shells: Partial<Record<ShellPlanet, CellKey>> = {};
  corners.forEach((c, i) => {
    const { planet } = order[i]!;
    const k = keyOf(c);
    const cell = cells[k]!;
    if (cell.kind !== 'sealed') throw new Error(`ring 4's corner ${k} is not sealed`);
    shells[planet] = k;
    cells[k] = { ...cell, resistance: mul(ring4 * multiples[planet], swarmHardening(swarms)) };
  });
  return shells;
}

/** Ring `n`'s cells in order around the ring, by angle from the Heart. */
function around(n: number): Hex[] {
  const angle = (c: Hex) => Math.atan2((c.r * Math.sqrt(3)) / 2, c.q + c.r / 2);
  return cellsWithin(n)
    .filter((c) => ring(c) === n)
    .sort((a, b) => angle(a) - angle(b));
}

/**
 * The cells the zodiacal shells are laid on, before any moves for a sanctum:
 * ring 3's six corners and the middle cell of each of ring 4's six sides,
 * in `cellsWithin` order.
 */
export const zodiacalCells = (): Hex[] =>
  cellsWithin(4).filter(
    (c) => (ring(c) === 3 && inwardNeighbours(c) === 1) || (ring(c) === 4 && Math.min(Math.abs(c.q), Math.abs(c.r), Math.abs(c.q + c.r)) === 2),
  );

/**
 * The zodiacal shells (spec 07, #45), in an arc that lays the averse shells
 * (Citrinitas): one on each of `zodiacalCells`, which sign on which cell
 * drawn by `rand` after everything else, so no earlier draw moves. A shell
 * whose cell is `taken` (a sanctum's site, as ♃'s ring-3 corner always is,
 * or a planetary shell's) moves to the next cell around its ring that is
 * sealed, not `taken` and not another zodiacal shell's. Every hive lays all
 * twelve. They change no cell: each keeps its lock and its ring's ordinary
 * resistance.
 */
function zodiacalShells(rand: () => number, cells: Readonly<Record<CellKey, CellState>>, taken: readonly (CellKey | undefined)[]) {
  const order = choose(rand, SIGN_SHELLS, SIGN_SHELLS.length);
  const base = zodiacalCells();
  const used = new Set<CellKey | undefined>([...taken, ...base.map(keyOf).filter((k) => !taken.includes(k))]);
  const signShells: Partial<Record<Sign, CellKey>> = {};
  base.forEach((c, i) => {
    let k = keyOf(c);
    if (taken.includes(k)) {
      const walk = around(ring(c)).map(keyOf);
      const from = walk.indexOf(k);
      const next = walk.map((_, step) => walk[(from + step) % walk.length]!).find((w) => cells[w]?.kind === 'sealed' && !used.has(w));
      if (next === undefined) throw new Error(`no cell on ring ${ring(c)} for the zodiacal shell of ${k}`);
      k = next;
      used.add(k);
    }
    signShells[order[i]!.sign] = k;
  });
  return signShells;
}
