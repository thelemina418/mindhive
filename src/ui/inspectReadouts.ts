import { fmt, fmtRate } from '../engine/num';
import { dignityPips, endLabel, FLOAT_SLACK, ELEMENT_SYMBOL, multiplierReadout, percent } from './format';
import { standingLines } from './standingModifiers';
import { decanReadout, signReadout } from './zodiacReadout';
import { queenEffectLine, queenReadout } from './queenReadout';
import {
  decanInfo,
  elementBonus,
  endPlaced,
  hiveRates,
  honeyBreakdown,
  jellyPaid,
  nextJellyHoney,
  isAnchor,
  levelProgress,
  PATHS,
  PLANET_SYMBOL,
  planetAllowance,
  planetDignity,
  planetRectified,
  QUEEN_ITEMS,
  activeHabits,
  rectifiedLevels,
  remaining,
  rulerMultiplier,
  SATURN_AVERSE,
  shapeMet,
  signInfo,
  signOpen,
  signRectified,
  TUNING,
  unsealedPlanets,
  type Anchor,
  type Decan,
  type Element,
  type GameState,
  type Hive,
  type HiveRates,
  type PathEnd,
  type PathName,
  type Planet,
  type QueenItem,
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

/** Where a glyph touches an anchor (spec 15): `beside the Heart`, `on or beside the Supernals`, `on ring 5`. */
const ANCHOR_TOUCHED: Readonly<Record<Anchor, string>> = { Kether: 'beside the Heart', Chokmah: 'on or beside the Supernals', Malkuth: 'on ring 5' };
const glyphOf = (p: PathEnd): string => `a ${endName(p)} glyph`;

/**
 * What would light an unlit path (spec 15), its two ends touching: a glyph of
 * one beside the other's, or joined by Conduits alone. Between planets, the
 * missing glyph touching the one placed; both glyphs when neither is; the two
 * touching when both are placed apart. With an anchor, the planet's glyph
 * where it touches it. Aleph, between two anchors, asks for its Conduits.
 */
function needs([a, b]: readonly [PathEnd, PathEnd], hive: Hive): string {
  if (isAnchor(a) && isAnchor(b)) return `Needs Conduits from ${endName(a)} to ${endName(b)}`;
  if (isAnchor(a)) return `Needs ${glyphOf(b)} ${ANCHOR_TOUCHED[a]}`;
  if (isAnchor(b)) return `Needs ${glyphOf(a)} ${ANCHOR_TOUCHED[b]}`;
  const hasA = endPlaced(hive, a);
  const hasB = endPlaced(hive, b);
  if (hasA && hasB) return `Needs ${endName(a)} and ${endName(b)} to touch`;
  if (hasA) return `Needs ${glyphOf(b)} touching ${endName(a)}`;
  if (hasB) return `Needs ${glyphOf(a)} touching ${endName(b)}`;
  return `Needs ${glyphOf(a)} touching ${glyphOf(b)}`;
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
    ...(active ? [`Active · ${multiplierReadout(active.strength)} · ${pairs} touching ${pairs === 1 ? 'pair' : 'pairs'}`] : ['Not active', needs(ends, hive)]),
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
 * ruler; an open sign's four, in plain words (spec 12): its readout as the
 * row shows it, the multiplier its ruler's signs give every route through one
 * of its glyphs with how many routes do, what each level adds, and the honey
 * bonus of its whole triplicity. Pure: the sign, the game state and the rates
 * the ledger reads in, lines out.
 */
export function inspectSign(sign: Sign, state: GameState, rates: HiveRates = hiveRates(state)): string[] {
  const details = signInfo(sign);
  const ruler = PLANET_SYMBOL[details.ruler];
  // Open first: the copy test reads `!` in code beside JSX-like text as copy.
  if (signOpen(state, sign)) {
    // As the levels count in this hive: a rectified sign's for more (#46).
    const counted = rectifiedLevels(state.hive, state.zodiac);
    const bonus = Math.round((elementBonus(counted, details.element) - 1) * 100);
    // The signs alone, as the breakdown's line reads: a rectified ruler's factor has a line of its own.
    const multiplier = rulerMultiplier(counted, details.ruler);
    const breakdown = honeyBreakdown(state, rates);
    const through = breakdown.rows.find((r) => typeof r.factor === 'object' && r.factor.part === 'signs' && r.factor.planet === details.ruler)?.routes ?? 0;
    return [
      signReadout(state, details),
      ...(signRectified(state.hive, sign) ? [`Rectified until the swarm · its levels count ${multiplierReadout(TUNING.rectified.sign)}`] : []),
      `Every route through a ${ruler} glyph ${multiplierReadout(multiplier)} · ${through}/${breakdown.routes} routes`,
      `+${percent(TUNING.zodiac.rulerBonus)} for each level of a ${ruler} sign`,
      ...(planetRectified(state.hive, details.ruler) ? [`${ruler} rectified until the swarm · ${multiplierReadout(TUNING.rectified.planet)}`] : []),
      `${ELEMENT_SYMBOL[details.element]} ${details.element} honey +${bonus}%`,
    ];
  }
  return [`${details.symbol} ${details.name} · ruled by ${ruler} · sealed`];
}

/**
 * The Inspector's readout for `decan`: its readout as the row shows it (level
 * and next cost), its effect line, and whether its ruler's glyphs form its
 * shape on the hive now.
 */
export const inspectDecan = (decan: Decan, state: GameState): string[] => [
  decanReadout(state, decan),
  decanInfo(decan).line,
  shapeMet(state.hive, decan) ? 'Shape met' : 'Shape not met',
];

/** The Inspector's readout for a Queen row item: its readout as the row shows it (level and next cost), then its effect. */
export const inspectQueen = (item: QueenItem, state: GameState): string[] => [
  queenReadout(state, QUEEN_ITEMS.find((q) => q.item === item)!),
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
    queen: QUEEN_ITEMS.filter(({ item }) => (state.queen[item] ?? 0) > 0).map(({ item, label }) => ({ label, level: state.queen[item]!, effect: queenEffectLine(state, item) })),
    standing: standingLines(state),
    next: `Next jelly · ${at ? `at ${fmt(at)} hive honey, or one more conquest` : 'one more conquest'}`,
  };
}

/** Hours to one decimal place, truncated (with float slack) so a level is never shown reached early. */
const hoursOf = (h: number): string => (Math.floor(h * 10 + FLOAT_SLACK) / 10).toFixed(1);

/**
 * A planet's Dignity in full (spec 15, Readouts): with some, its factor, its
 * hours this hive, the hours past which the planet row's next pip fills (1,
 * 3, 7, 15 h; none once all five are) and that a swarm clears it,
 * `Dignity ×1.18 · 2.4 h this hive · next ◆ at 3 h · cleared by a swarm`;
 * with none, what builds it: `Dignity none · built by focus on <habit>`, or
 * `· no habit` when the planet holds none. Pure.
 */
function dignityLine(state: GameState, planet: Planet): string {
  const { hours, factor } = planetDignity(state, planet);
  if (hours <= 0) {
    const habit = activeHabits(state).find((h) => h.planet === planet);
    return `Dignity none · ${habit ? `built by focus on ${habit.name}` : 'no habit'}`;
  }
  // The row's pip n fills past 2^(n−1) − 1 h, so with `pips` filled the next fills past 2^pips − 1 h.
  const pips = dignityPips(hours);
  const next = pips < 5 ? [`next ◆ at ${2 ** pips - 1} h`] : [];
  return [`Dignity ${multiplierReadout(factor)}`, `${hoursOf(hours)} h this hive`, ...next, 'cleared by a swarm'].join(' · ');
}

/**
 * The Inspector's readout for a planet of the planet row (spec 10): its name
 * and level, `sealed` while it is; its progress to the next level; its
 * allowance left of all of it; while rectified, by how much; but for ☉,
 * its Dignity in full, sealed or not (spec 15); and while sealed, the
 * sanctum whose conquest unseals it. Pure.
 */
export function inspectPlanet(planet: Planet, state: GameState): string[] {
  const glyph = PLANET_SYMBOL[planet];
  const sealed = !unsealedPlanets(state).includes(planet);
  const p = levelProgress(state, planet);
  return [
    `${glyph} ${planet}${sealed ? ' · sealed' : ''} · Lv ${p.level}`,
    `${hoursOf(p.hours)}h of ${hoursOf(p.next)}h to Lv ${p.level + 1}`,
    `${remaining(state, planet)} left of ${planetAllowance(state, planet)}`,
    ...(planetRectified(state.hive, planet) ? [`${glyph} rectified until the swarm · ${multiplierReadout(TUNING.rectified.planet)}`] : []),
    ...(planet !== 'Sun' ? [dignityLine(state, planet)] : []),
    ...(sealed ? [`Unsealed by conquering ${sanctumName(planet)}`] : []),
  ];
}

/** A change as a signed whole percentage, `−28%` or `+50%`, rounded. */
const change = (effect: number): string => {
  const p = Math.round((effect - 1) * 100);
  return `${p < 0 ? '−' : '+'}${Math.abs(p)}%`;
};

/** `N/M routes`: the routes a factor reaches of every route to the Heart. */
const reach = (row: BreakdownRow, b: HoneyBreakdown): string => `${row.routes}/${b.routes} routes`;

/**
 * The paths whose effect changes the honey made: at emission, along the
 * route, at the Heart, by what is diverted from it, or by the Tide released
 * as honey (Samekh, Tav). The rest act on conquest, the breather or the Stone.
 */
const HONEY_PATHS: ReadonlySet<PathName> = new Set<PathName>(['Samekh', 'Ayin', 'Nun', 'Tzaddi', 'Yod', 'Kaph', 'Zain', 'Beth', 'Gimel', 'Daleth', 'Heh', 'Vav', 'Tav', 'Qoph']);

/** A ruler's factor other than its signs', its shapes' or its rectification, as the line names it. */
const RULER_PART: Record<'shapes' | 'rectified' | 'dignity', string> = { shapes: 'decans', rectified: 'rectified', dignity: 'Dignity' };

/** One row's line, or null for a row another line shows (paths, the element's honey). */
function rowLine(row: BreakdownRow, b: HoneyBreakdown): string | null {
  const { factor } = row;
  if (typeof factor === 'object') {
    const { part, planet } = factor;
    const glyph = PLANET_SYMBOL[planet];
    return part === 'signs'
      ? `Every route through a ${glyph} glyph ${multiplierReadout(row.nominal)} · ${reach(row, b)}`
      : `${glyph} ${RULER_PART[part]} · ${multiplierReadout(row.nominal)} · ${reach(row, b)}`;
  }
  switch (factor) {
    case 'stranded':
      return `Stranded · ${b.sources.count - b.routes} of ${b.sources.count} sources · ${change(row.effect)}`;
    case 'Sulphur':
      return `Sulphur · ${multiplierReadout(row.nominal)} on the longest route`;
    case 'Zeus':
      return `♃ Zeus · ${multiplierReadout(row.nominal)} · ${reach(row, b)}`;
    case 'crystal':
      return `Crystals · ${multiplierReadout(row.nominal)} · ${reach(row, b)}`;
    case 'Salt':
      return `Tide · ${change(row.effect)} fixed`;
    case 'drain':
      return `Drain · ${change(row.effect)}`;
    case 'diverted':
      return `Diverted · ${change(row.effect)} to the target`;
    case 'Stone':
      return `${ELEMENT_SYMBOL.Spirit} Spirit into the Stone · ${change(row.effect)}`;
    case 'Queen':
      return `Queen row · ${multiplierReadout(row.nominal)}`;
    default:
      // Mercury's step passes qi on unchanged; paths and the element's honey have lines of their own.
      return null;
  }
}

/**
 * How honey is made (spec 12): the Heart's breakdown, grouped by factor
 * rather than by route, read from the rates the ledger reads. The sources and
 * their qi/s, then each factor in the order the router takes it, each
 * planet's signs at `N/M routes` even where none pass, then every active path
 * that changes honey in its effect's words, the element's honey and the honey/s. Pure: lines out.
 */
export function honeyLines(state: GameState, rates: HiveRates): string[] {
  const b = honeyBreakdown(state, rates);
  const sources = TREE_ORDER.filter((p) => b.sources.byPlanet[p]).map((p) => `${b.sources.byPlanet[p]} ${PLANET_SYMBOL[p]}`);
  // Each active path that changes honey, in its effect's words, by its strength when not ×1.
  const paths = rates.paths
    .filter((p) => HONEY_PATHS.has(p.path))
    .map((p) => `${p.path} ${PATHS[p.path].effect}${multiplierReadout(p.strength) === '×1' ? '' : ` at ${multiplierReadout(p.strength)}`}`);
  const element = b.elements.map((e) => `${ELEMENT_SYMBOL[e.element]} +${Math.round(e.bonus * 100)}%`);
  return [
    `Sources · ${[...sources, `${fmtRate(b.sources.qi)} qi/s`].join(' · ')}`,
    ...b.rows.flatMap((row) => rowLine(row, b) ?? []),
    ...(paths.length > 0 ? [`Paths · ${paths.join(' · ')}`] : []),
    ...(element.length > 0 ? [`Element honey · ${element.join(' · ')}`] : []),
    `Honey · ${fmtRate(b.honey)}/s`,
  ];
}
