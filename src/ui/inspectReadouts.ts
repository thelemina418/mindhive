import { fmt, fmtRate } from '../engine/num';
import { endLabel, ELEMENT_SYMBOL, hoursReadout, multiplierReadout, percent } from './format';
import { standingLines } from './standingModifiers';
import { decanReadout, elementReadout, gainLine, modalityLine, signReadout } from './zodiacReadout';
import { queenEffectLine, queenReadout } from './queenReadout';
import {
  arcOf,
  decanInfo,
  elementWorth,
  levelFor,
  pathNeed,
  hiveRates,
  honeyBreakdown,
  jellyPaid,
  nextJellyHoney,
  PATHS,
  PLANET_SYMBOL,
  planetStanding,
  type PlanetStanding,
  QUEEN_ITEMS,
  SATURN_AVERSE,
  shapeMet,
  signInfo,
  signOpen,
  signRectified,
  TUNING,
  type AnchorContact,
  type Decan,
  type Element,
  type GameState,
  type Hive,
  type LevelledQi,
  type HiveRates,
  type PathEnd,
  type PathNeed,
  type PathName,
  type Planet,
  type QueenItem,
  type QueenItemInfo,
  type BreakdownRow,
  type HoneyBreakdown,
  type Sign,
  TREE_ORDER,
} from '../engine/engine';

/**
 * The Inspector's readouts for what is not a cell: a path, a sign, a decan, a
 * Queen row item and a planet of the planet row. Pure: lines out.
 */

/** A planet's sanctum by name: ♄'s adds its averse, Satariel (#35). */
export const sanctumName = (planet: Planet): string =>
  `${PLANET_SYMBOL[planet]} Sanctum · ${planet}${planet === 'Saturn' ? ` · ${SATURN_AVERSE}` : ''}`;

/** How a path's end reads as the other end of an unlit path: `☉`, `the Heart`, `the Supernals`, `ring 5`. */
const endName = (e: PathEnd): string => endLabel(e, true);

const glyphOf = (p: PathEnd): string => `a ${endName(p)} glyph`;

/** How a glyph stands to an anchor it touches, in words: `beside`, `on or beside`, `on`. */
const CONTACT: Readonly<Record<AnchorContact, string>> = { beside: 'beside', onOrBeside: 'on or beside', on: 'on' };

/** What would light an unlit path (spec 15), the engine's `pathNeed` in words: `Needs a ☿ glyph touching ☉`. */
function needs(need: PathNeed): string {
  switch (need.kind) {
    case 'conduits':
      return `Needs Conduits from ${endName(need.from)} to ${endName(need.to)}`;
    case 'glyphAtAnchor':
      return `Needs ${glyphOf(need.planet)} ${CONTACT[need.contact]} ${endName(need.anchor)}`;
    case 'touch':
      return `Needs ${endName(need.a)} and ${endName(need.b)} to touch`;
    case 'glyphTouching':
      return `Needs ${glyphOf(need.missing)} touching ${endName(need.placed)}`;
    case 'glyphs':
      return `Needs ${glyphOf(need.a)} touching ${glyphOf(need.b)}`;
  }
}

/**
 * The Inspector's readout for `path`, in any mode: its letter, name, ends and
 * trump; its one effect sentence, the base number written in; while active,
 * its strength, by which that number is scaled, and its touching pairs; while not,
 * what would light it. Pure: the path, the rates and the hive in, lines out.
 */
export function inspectPath(path: PathName, rates: HiveRates, hive: Hive): string[] {
  const { letter, ends, trump, effect } = PATHS[path];
  const active = rates.paths.find((p) => p.path === path);
  const pairs = active?.pairs.length ?? 0;
  return [
    `${letter} ${path} · ${endLabel(ends[0])}–${endLabel(ends[1])} · ${trump}`,
    effect,
    ...(active ? [`Active · ${multiplierReadout(active.strength)} · ${pairs} touching ${pairs === 1 ? 'pair' : 'pairs'}`] : ['Not active', needs(pathNeed(hive, ends))]),
  ];
}

/**
 * Lamed named where it acts (spec 14): `Lamed · other qi counts at 25%`, the
 * share an element-locked target counts of qi of another tint, live from
 * Lamed's strength; null while Lamed is not lit.
 */
export function lamedLine(rates: HiveRates): string | null {
  const lamed = rates.paths.find((p) => p.path === 'Lamed');
  return lamed ? `Lamed · other qi counts at ${percent(Math.min(1, TUNING.paths.Lamed * lamed.strength))}` : null;
}

/**
 * An element-locked qliphah's lock line: `Accepts 🜄 only`. A Fire lock adds
 * that raw qi is not Fire for it, though raw qi counts as Fire for honey; the
 * target adds Lamed's share while Lamed is lit (spec 14).
 */
export function lockLine(lock: Element, target: boolean, rates: HiveRates): string {
  const lamed = target ? lamedLine(rates) : null;
  return [`Accepts ${ELEMENT_SYMBOL[lock]} only`, ...(lock === 'Fire' ? ['raw qi is not Fire for a lock'] : []), ...(lamed ? [lamed] : [])].join(' · ');
}

/** A path's strength now, for its Grimoire entry (spec 14): `Active now · ×1.34`, or `Not active now`. */
export function pathNow(path: PathName, rates: HiveRates): string {
  const active = rates.paths.find((p) => p.path === path);
  return active ? `Active now · ${multiplierReadout(active.strength)}` : 'Not active now';
}

/**
 * The Inspector's readout for `sign`: a sealed sign's one line, its name and
 * ruler; an open sign's readout as the row shows it, the honey/s a level
 * would add on this layout (#201), what its modality does to its element's
 * qi a level (#207), then its ruler and element. Pure.
 */
export function inspectSign(sign: Sign, state: GameState): string[] {
  const details = signInfo(sign);
  const ruler = PLANET_SYMBOL[details.ruler];
  // Open first: the copy test reads `!` in code beside JSX-like text as copy.
  if (signOpen(state, sign)) {
    return [
      signReadout(state, details),
      gainLine(state, { kind: 'sign', sign }),
      modalityLine(sign),
      ...(signRectified(state.hive, sign) ? [`Rectified until the swarm · its levels count ${multiplierReadout(TUNING.rectified.sign)}`] : []),
      `Ruled by ${ruler} · ${ELEMENT_SYMBOL[details.element]} ${details.element}`,
    ];
  }
  // In Nigredo no sign is open yet, its ruler unsealed or not (#207).
  return [`${details.symbol} ${details.name} · ruled by ${ruler} · ${arcOf(state) === 'Nigredo' ? 'opens in Albedo' : 'sealed'}`];
}

/**
 * The Inspector's readout for an element level (spec 19): its readout, the
 * honey/s a level would add on this layout (#201), what each level adds (raw qi's on the slower curve), and
 * what that qi is worth now, with the routes that bring it to the Heart and
 * the honey/s they make. Pure: the level, the state and its rates in, lines out.
 */
export function inspectElement(element: LevelledQi, state: GameState, rates: HiveRates = hiveRates(state)): string[] {
  const named = element === 'Raw' ? 'raw qi' : `${ELEMENT_SYMBOL[element]} ${element} qi`;
  const short = element === 'Raw' ? 'Raw qi' : `${ELEMENT_SYMBOL[element]} qi`;
  const arriving = rates.walks.filter((w) => w.own && w.made.gt(0) && levelFor(w.tint) === element);
  const worth = multiplierReadout(elementWorth(state.elements, element === 'Raw' ? null : element));
  const made = arriving.reduce((sum, w) => sum.add(w.made), rates.honey.mul(0));
  const routes = arriving.length === 0 ? 'no route' : `${arriving.length} ${arriving.length === 1 ? 'route' : 'routes'} · ${fmtRate(made)} honey/s`;
  return [
    elementReadout(state, element),
    gainLine(state, { kind: 'element', element }),
    `Each level +${percent(TUNING.elements.bonus[element])} to what ${named} makes at the Heart${element === 'Raw' ? ', the slower curve' : ''}`,
    `${short} ${worth} · ${routes}`,
  ];
}

/**
 * The Inspector's readout for `decan`: its readout as the row shows it (level
 * and next cost), the honey/s a level would add on this layout (#201), its effect line, and whether its ruler's glyphs form its
 * shape on the hive now.
 */
export const inspectDecan = (decan: Decan, state: GameState): string[] => [
  decanReadout(state, decan),
  gainLine(state, { kind: 'decan', decan }),
  decanInfo(decan).line,
  shapeMet(state.hive, decan) ? 'Shape met' : 'Shape not met',
];

/** The Inspector's readout for a Queen row item: its readout as the row shows it (level and next cost), then its effect. */
export const inspectQueen = (item: QueenItem, state: GameState): string[] => [
  queenReadout(state, QUEEN_ITEMS.find((q) => q.item === item) as QueenItemInfo),
  queenEffectLine(state, item),
];

/** One bought item of the Queen row, as the Royal jelly Inspector's grid lays it out. */
export interface QueenLevel {
  readonly label: string;
  readonly level: number;
  readonly effect: string;
}

/** The Royal jelly Inspector's readout (spec 16), in its parts. */
export interface JellyReadout {
  /** Jelly held and paid in all. */
  readonly head: string;
  /** The Queen row read-only, bought items only: spent in the bivouac, never here. */
  readonly queen: readonly QueenLevel[];
  /** The standing modifiers that apply to this hive (spec 14), none repeating the Queen row. */
  readonly standing: readonly string[];
  /** What pays the next jelly: more hive honey, or one more conquest. */
  readonly next: string;
}

/**
 * The Royal jelly Inspector, opened from the Ledger's royal jelly: the jelly
 * held and paid in all (spec 14), the Queen row bought, its levels and what
 * they do, the standing modifiers, and the hive honey at which a swarm would
 * next pay one jelly more, or the conquest that would (spec 16). Pure.
 */
export function jellyReadout(state: GameState): JellyReadout {
  const at = nextJellyHoney(state);
  return {
    head: `Royal jelly · ${fmt(state.royalJelly)} held · ${fmt(jellyPaid(state))} paid in all`,
    queen: QUEEN_ITEMS.flatMap(({ item, label }) => {
      const level = state.queen[item] ?? 0;
      return level > 0 ? [{ label, level, effect: queenEffectLine(state, item) }] : [];
    }),
    standing: standingLines(state),
    next: `Next jelly · ${at ? `at ${fmt(at)} hive honey, or one more conquest` : 'one more conquest'}`,
  };
}

/**
 * A planet's Dignity in full (spec 15, Readouts; #193): with some, its factor,
 * its hours this hive, the next step and the hours left to it (none once
 * there is none) and that a swarm clears it,
 * `Dignity ×1.2 · 3.0 h this hive · next ×1.3 in 4.0 h · cleared by a swarm`;
 * with none, what builds it: `Dignity none · built by focus on <habit>`, or
 * `· no habit` when the planet holds none. Pure.
 */
function dignityLine({ dignity: { hours, factor, next }, practice }: PlanetStanding): string {
  if (hours <= 0) return `Dignity none · ${practice ? `built by focus on ${practice.name}` : 'no habit'}`;
  const step = next === null ? [] : [`next ${multiplierReadout(next.factor)} in ${hoursReadout(next.at - hours, 'left')} h`];
  return [`Dignity ${multiplierReadout(factor)}`, `${hoursReadout(hours)} h this hive`, ...step, 'cleared by a swarm'].join(' · ');
}

/**
 * The Inspector's readout for a planet of the planet row (spec 10): its name
 * and level, `sealed` while it is; its progress to the next level; its
 * allowance left of all of it; while rectified, by how much; its Dignity
 * in full, sealed or not (spec 15), ☉'s included (ADR 0013); and while sealed, the
 * sanctum whose conquest unseals it. Pure.
 */
export function inspectPlanet(planet: Planet, state: GameState): string[] {
  const glyph = PLANET_SYMBOL[planet];
  const standing = planetStanding(state, planet);
  const { sealed, progress: p } = standing;
  return [
    `${glyph} ${planet}${sealed ? ' · sealed' : ''} · Lv ${p.level}`,
    `${hoursReadout(p.hours)}h of ${hoursReadout(p.next)}h to Lv ${p.level + 1}`,
    `${standing.remaining} left of ${standing.allowance}`,
    ...(standing.rectified ? [`${glyph} rectified until the swarm · ${multiplierReadout(standing.rectification)}`] : []),
    dignityLine(standing),
    ...(sealed ? [`Unsealed by conquering ${sanctumName(planet)}`] : []),
  ];
}

/** A change as a signed whole percentage, `−28%` or `+50%`, rounded. */
const change = (effect: number): string => {
  const p = Math.round((effect - 1) * 100);
  return `${p < 0 ? '−' : '+'}${Math.abs(p)}%`;
};

/** One row of the Heart's Routes table: a planet whose glyphs reach a route, and its four factors. */
export interface RouteRow {
  /** The planet's glyph. */
  readonly planet: string;
  /** Its decans' shapes, with their own count where they reach fewer routes than the planet. */
  readonly decans: string;
  readonly rectified: string;
  readonly dignity: string;
  /** The routes through its glyphs, of every route to the Heart: `1/2`. */
  readonly routes: string;
}

/** The Heart's breakdown (spec 16), grouped: each group's items, none where a group has nothing. */
export interface HeartReadout {
  /** The sources by planet and the qi/s they emit: `1 ☉ · 1.0 qi/s`. */
  readonly sources: string;
  readonly routes: readonly RouteRow[];
  /** The unsealed planets whose glyphs reach no route, folded into one dim line; null when none. */
  readonly noRoute: string | null;
  /** The factors along a route: Sulphur, Zeus, crystals. */
  readonly along: readonly string[];
  /** What honey loses, of the Tide, the stranded, the drain, the diverted and the Stone, those present. */
  readonly lost: readonly string[];
  /** The factors at the Heart: each element's honey and the Queen row, as factors. */
  readonly atHeart: readonly string[];
  /** The active paths that change honey; their readouts hold their effect sentences. */
  readonly paths: readonly PathName[];
}

/** A cell of the Routes table with nothing in it. */
const NONE = '—';

/** A ruler's parts by planet: the breakdown's rows for the routes through its glyphs, its shapes, rectification and Dignity. */
type RulerRows = Partial<Record<'through' | 'shapes' | 'rectified' | 'dignity', BreakdownRow>>;

/**
 * The Heart's Routes table (spec 16): a row a planet whose glyphs reach a
 * route, in Tree order, with its decans', rectification's and
 * Dignity's factors and the routes it reaches. A factor reaching fewer routes
 * than its planet carries its own count. Pure: the breakdown in, rows out.
 */
export function routeRows(b: HoneyBreakdown): RouteRow[] {
  const byPlanet = new Map<Planet, RulerRows>();
  for (const row of b.rows) {
    if (typeof row.factor !== 'object') continue;
    const { part, planet } = row.factor;
    byPlanet.set(planet, { ...byPlanet.get(planet), [part]: row });
  }
  return TREE_ORDER.flatMap((planet) => {
    const parts = byPlanet.get(planet);
    const through = parts?.through;
    if (!through || through.routes === 0) return [];
    const cell = (row: BreakdownRow | undefined): string =>
      row === undefined ? NONE : row.routes < through.routes ? `${multiplierReadout(row.nominal)} on ${row.routes}` : multiplierReadout(row.nominal);
    return [{ planet: PLANET_SYMBOL[planet], decans: cell(parts.shapes), rectified: cell(parts.rectified), dignity: cell(parts.dignity), routes: `${through.routes}/${b.routes}` }];
  });
}

/** The factors along a route, as they read: a factor and where it acts. */
const ALONG: Partial<Record<string, (row: BreakdownRow, b: HoneyBreakdown) => string>> = {
  Sulphur: (row) => `Sulphur ${multiplierReadout(row.nominal)} on the longest route`,
  Zeus: (row, b) => `♃ Zeus ${multiplierReadout(row.nominal)} on ${row.routes}/${b.routes}`,
  crystal: (row, b) => `Crystals ${multiplierReadout(row.nominal)} on ${row.routes}/${b.routes}`,
  cardinal: (row) => `Cardinal ${multiplierReadout(row.nominal)}`,
  fixed: (row) => `Fixed ${multiplierReadout(row.nominal)}`,
  mutable: (row) => `Mutable ${multiplierReadout(row.nominal)}`,
};

/** What honey loses, in the order the readout lists it (spec 16). */
const LOST: readonly [string, (row: BreakdownRow, b: HoneyBreakdown) => string][] = [
  ['Salt', (row) => `Tide ${change(row.effect)}`],
  ['stranded', (row, b) => `Stranded ${b.sources.count - b.routes}/${b.sources.count} ${change(row.effect)}`],
  ['drain', (row) => `Drain ${change(row.effect)}`],
  ['diverted', (row) => `Diverted ${change(row.effect)}`],
  ['Stone', (row) => `${ELEMENT_SYMBOL.Spirit} into the Stone ${change(row.effect)}`],
];

/**
 * How honey is made (spec 12, grouped by spec 16): the Heart's breakdown,
 * factor by factor, read from the rates the ledger reads. The sources and
 * their qi/s; the Routes table, the planets reaching none on one line; the
 * factors along a route; what is lost; the factors at the Heart, every
 * element bonus as a factor; and the active paths that change honey. The
 * honey/s leads the Heart's readout above it, once. Pure: groups out.
 */
export function heartReadout(state: GameState, rates: HiveRates): HeartReadout {
  const b = honeyBreakdown(state, rates);
  const sources = TREE_ORDER.filter((p) => b.sources.byPlanet[p]).map((p) => `${b.sources.byPlanet[p]} ${PLANET_SYMBOL[p]}`);
  const routes = routeRows(b);
  const reached = new Set(routes.map((r) => r.planet));
  const none = b.rows.flatMap((r) => (typeof r.factor === 'object' && r.factor.part === 'through' && !reached.has(PLANET_SYMBOL[r.factor.planet]) ? [PLANET_SYMBOL[r.factor.planet]] : []));
  const named = (factor: string) => b.rows.find((r) => r.factor === factor);
  const queen = named('Queen');
  return {
    sources: [...sources, `${fmtRate(b.sources.qi)} qi/s`].join(' · '),
    routes,
    noRoute: none.length > 0 ? `${none.join(' ')} · no route` : null,
    along: b.rows.flatMap((r) => (typeof r.factor === 'string' && ALONG[r.factor] ? [ALONG[r.factor]!(r, b)] : [])),
    lost: LOST.flatMap(([factor, line]) => {
      const row = named(factor);
      return row ? [line(row, b)] : [];
    }),
    atHeart: [
      ...b.elements.map((e) => `${e.element === 'Raw' ? 'Raw qi' : ELEMENT_SYMBOL[e.element]} ${multiplierReadout(1 + e.bonus)}`),
      ...(queen ? [`Queen row ${multiplierReadout(queen.nominal)}`] : []),
    ],
    paths: rates.paths.filter((p) => PATHS[p.path].honey).map((p) => p.path),
  };
}
