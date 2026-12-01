import { FLOAT_SLACK, ELEMENT_SYMBOL, percent } from './format';
import { decanReadout, signReadout } from './zodiacReadout';
import { queenEffectLine, queenReadout } from './queenReadout';
import {
  ANCHOR_LABEL,
  decanInfo,
  elementBonus,
  endPlaced,
  isAnchor,
  levelProgress,
  PATHS,
  PLANET_SYMBOL,
  planetAllowance,
  planetRectification,
  planetRectified,
  QUEEN_ITEMS,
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
  type GameState,
  type Hive,
  type HiveRates,
  type PathEnd,
  type PathName,
  type Planet,
  type QueenItem,
  type Sign,
} from '../engine/engine';

/**
 * The Inspector's readouts for what is not a cell: a path, a sign, a decan, a
 * Queen row item and a planet of the planet row. Pure: lines out.
 */

/** A planet's sanctum by name: ♄'s adds its averse, Satariel (#35). */
export const sanctumName = (planet: Planet): string =>
  `${PLANET_SYMBOL[planet]} Sanctum · ${planet}${planet === 'Saturn' ? ` · ${SATURN_AVERSE}` : ''}`;

/** A multiplier to hundredths, floored so it is never shown above what it gives: ×1.95, ×1. */
const multiplierReadout = (x: number): string => `×${Math.floor(x * 100 + FLOAT_SLACK) / 100}`;

/** How a path's end reads as the other end of an unlit path: `☉`, `the Heart`, `the Supernals`, `ring 5`. */
const endName = (e: PathEnd): string => (isAnchor(e) ? (e === 'Malkuth' ? ANCHOR_LABEL[e] : `the ${ANCHOR_LABEL[e]}`) : PLANET_SYMBOL[e]);

/** What would stand for a path's end that is missing: `a ☿ glyph`, `a glyph beside the Heart`, `a glyph on ring 5`. */
const ANCHOR_WANTED: Readonly<Record<Anchor, string>> = { Kether: 'a glyph beside the Heart', Chokmah: 'a glyph on the Supernals', Malkuth: 'a glyph on ring 5' };
const endWanted = (e: PathEnd): string => (isAnchor(e) ? ANCHOR_WANTED[e] : `a ${PLANET_SYMBOL[e]} glyph`);

/**
 * What would light an unlit path (spec 12): its missing end, in one chain with
 * the end already placed; both ends when neither is; one chain when both are
 * placed apart.
 */
function needs([a, b]: readonly [PathEnd, PathEnd], hive: Hive): string {
  const hasA = endPlaced(hive, a);
  const hasB = endPlaced(hive, b);
  if (hasA && hasB) return `Needs ${endName(a)} and ${endName(b)} in one chain`;
  if (hasA) return `Needs ${endWanted(b)} in one chain with ${endName(a)}`;
  if (hasB) return `Needs ${endWanted(a)} in one chain with ${endName(b)}`;
  return `Needs ${endWanted(a)} and ${endWanted(b)} in one chain`;
}

/**
 * The Inspector's readout for `path`, in any mode: its letter, name, ends and
 * trump; its one effect sentence, the base number written in; while active,
 * its strength, by which that number is scaled, and its links; while not,
 * what would light it. Pure: the path, the rates and the hive in, lines out.
 */
export function inspectPath(path: PathName, rates: HiveRates, hive: Hive): string[] {
  const { letter, ends, trump, effect } = PATHS[path];
  const active = rates.paths.find((p) => p.path === path);
  const end = (e: PathEnd) => (isAnchor(e) ? ANCHOR_LABEL[e] : PLANET_SYMBOL[e]);
  const links = active?.links.length ?? 0;
  return [
    `${letter} ${path} · ${end(ends[0])}–${end(ends[1])} · ${trump}`,
    effect,
    ...(active ? [`Active · ${multiplierReadout(active.strength)} · ${links} ${links === 1 ? 'link' : 'links'}`] : ['Not active', needs(ends, hive)]),
  ];
}

/**
 * The Inspector's readout for `sign`: a sealed sign's one line, its name and
 * ruler; an open sign's three, its readout as the row shows it, what a level
 * adds to its ruler's multiplier and that multiplier, from every sign it
 * rules, and the honey bonus of its whole triplicity. Pure: the sign and the
 * game state in, lines out.
 */
export function inspectSign(sign: Sign, state: GameState): string[] {
  const details = signInfo(sign);
  const ruler = PLANET_SYMBOL[details.ruler];
  // Open first: the copy test reads `!` in code beside JSX-like text as copy.
  if (signOpen(state, sign)) {
    // As the levels count in this hive: a rectified sign's for more (#46).
    const counted = rectifiedLevels(state.hive, state.zodiac);
    const bonus = Math.round((elementBonus(counted, details.element) - 1) * 100);
    const multiplier = rulerMultiplier(counted, details.ruler) * planetRectification(state.hive, details.ruler);
    return [
      signReadout(state, details),
      ...(signRectified(state.hive, sign) ? [`Rectified until the swarm · its levels count ${multiplierReadout(TUNING.rectified.sign)}`] : []),
      `ruled by ${ruler} · +${percent(TUNING.zodiac.rulerBonus)} a level · ${ruler} ${multiplierReadout(multiplier)} once per route`,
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

/** Hours to one decimal place, truncated (with float slack) so a level is never shown reached early. */
const hoursOf = (h: number): string => (Math.floor(h * 10 + FLOAT_SLACK) / 10).toFixed(1);

/**
 * The Inspector's readout for a planet of the planet row (spec 10): its name
 * and level, `sealed` while it is; its progress to the next level; its
 * allowance left of all of it; while rectified, by how much; and while
 * sealed, the sanctum whose conquest unseals it. Pure.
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
    ...(sealed ? [`Unsealed by conquering ${sanctumName(planet)}`] : []),
  ];
}
