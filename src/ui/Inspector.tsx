import { fmt, fmtRate, gt, lt, lte, toNumber, type Num } from '../engine/num';
import { AutoSwarmInspector } from './AutoSwarm';
import { inHue } from './ElementSymbol';
import { ELEMENT_SYMBOL, FLOAT_SLACK, percent } from './format';
import { decanReadout, signReadout } from './zodiacReadout';
import { textPresentation } from './glyph';
import { queenEffectLine, queenReadout } from './QueenRow';
import { heartStoneLines } from './Stone';
import {
  absorbedShare,
  nextPoint,
  pointsLit,
  supernalThreshold,
  reachesTarget,
  canTarget,
  elementBonus,
  rulerMultiplier,
  isPath,
  isAnchor,
  ANCHOR_LABEL,
  isDecan,
  isPlanet,
  levelProgress,
  planetAllowance,
  remaining,
  unsealedPlanets,
  isQueenItem,
  isSign,
  decanInfo,
  shapeMet,
  PATHS,
  QUEEN_ITEMS,
  signInfo,
  signOpen,
  targetUnlocked,
  CATALOGUE,
  isMapped,
  inTheAbyss,
  keyOf,
  PLANET_SYMBOL,
  ring,
  abyssGated,
  planetaryStanding,
  planetRectification,
  planetRectified,
  fillsStone,
  rectifiedLevels,
  signRectified,
  SATURN_AVERSE,
  shellAt,
  shellName,
  signShellAt,
  signShellName,
  TUNING,
  type Action,
  type CellKey,
  type Decan,
  type GameState,
  type Hex,
  type Hive,
  type HiveRates,
  type PathName,
  type PathEnd,
  type Planet,
  type SigilKind,
  type QueenItem,
  type Sign,
  type Variety,
} from '../engine/engine';


/** Each variety's single effect sentence, its numbers taken from TUNING. */
const EFFECT: Record<Variety, string> = {
  Sol: `Emits raw qi and multiplies passing qi ×${TUNING.sulphur}`,
  Shemesh: `Emits qi; what it sends into the Heart arrives as ${ELEMENT_SYMBOL.Spirit} Spirit`,
  Helios: 'Shines straight across empty cells to the next glyph or the Heart',
  Luna: `Fixes ${percent(TUNING.salt)} of passing qi into Tide`,
  Selene: `Fixes ${percent(TUNING.salt)} of each route beside it into Tide; no drain beside it in a breather`,
  Levanah: `Fixes ${percent(TUNING.salt)} of passing qi into Tide; its tint reaches meetings two cells away`,
  Hermes: 'Passes qi on without loss',
  Thoth: 'Conducts across one empty cell in a straight line',
  Kokab: 'Its qi carries every tint its route has taken, for meetings',
  Aphrodite: 'Pulls adjacent sources’ qi through its route',
  Ishtar: `Diverts into a target up to ${TUNING.ishtarReach} cells away`,
  Nogah: 'Links to the six cells two steps away between the straight lines',
  Ares: `Qi it diverts counts ×${TUNING.ares} against resistance`,
  Enyalios: 'Diverts down any straight line of empty cells',
  Madim: `Emits ${TUNING.madimKindling} qi/s per qliphah beside it`,
  Zeus: `Each route through or beside him: qi ×${TUNING.zeus}`,
  Marduk: `Each route within two cells of him: qi ×${TUNING.zeus}`,
  Tzedek: `Beside a meeting: the qi leaving him and his neighbours is ${ELEMENT_SYMBOL.Spirit} Spirit`,
  Kronos: 'Closed on two sides; leaves a crystal where its qi passes',
  Shabbathai: 'Open only along its ring; leaves a crystal where its qi passes',
  Kaiwan: 'Closed toward the Heart; leaves a crystal where its qi passes',
};

/** A crystal cell's line, whatever occupies it. */
const CRYSTAL_LINE = `Crystal · ×${TUNING.crystal} on each route through it`;

/**
 * `lines` with a crystal cell's line after the first three (or appended to a
 * shorter list), kept to five lines: past five, the last two share one line.
 */
function withCrystal(lines: string[], crystal: boolean): string[] {
  if (!crystal) return lines;
  const out = [...lines.slice(0, 3), CRYSTAL_LINE, ...lines.slice(3)];
  return out.length > 5 ? [...out.slice(0, 4), out.slice(4).join(' · ')] : out;
}

/** Each sigil's single effect sentence. */
const SIGIL_EFFECT: Record<SigilKind, string> = { Conduit: 'Carries routes and paths' };

/** The varieties of `cells`' glyphs, by name, a repeated one as `Sol ×2`. */
function names(cells: readonly Hex[], state: GameState): string {
  const counts = new Map<string, number>();
  for (const c of cells) {
    const content = state.hive.contents[keyOf(c)];
    if (content?.kind === 'glyph') counts.set(content.variety, (counts.get(content.variety) ?? 0) + 1);
  }
  return [...counts].map(([n, count]) => (count > 1 ? `${n} ×${count}` : n)).join(', ');
}

/**
 * A diversion rate: hundredths below 1 qi/s, where tenths would hide the cost
 * (0.25, not 0.2), else as every rate is shown. Floored, like `fmtRate`.
 * Nothing at all is `0`, as beside a locked target no qi there matches.
 */
const divertRate = (d: Num): string => (lte(d, 0) ? '0' : lt(d, 1) ? (Math.floor(toNumber(d) * 100 + 1e-6) / 100).toFixed(2) : fmtRate(d));

/**
 * Where an occupied cell's qi comes from and how much passes through it, and
 * at a meeting that it makes Spirit; its drain is on the conquest line.
 */
function routeLine(k: CellKey, state: GameState, rates: HiveRates): string {
  if (rates.routes.some((r) => r.cells === null && keyOf(r.source) === k)) return 'Stranded';
  const flow = rates.byCell[k];
  if (!flow) return 'No qi passes through';
  const others = flow.sources.filter((s) => keyOf(s) !== k);
  const from = others.length > 0 ? `On route from ${names(others, state)}` : 'On route to Heart';
  const meeting = flow.meeting ? ` · makes ${ELEMENT_SYMBOL.Spirit} Spirit` : '';
  return `${from} · ${fmtRate(flow.through)} qi/s through${meeting}`;
}

export interface InspectorProps {
  state: GameState;
  rates: HiveRates;
  /** The cell, sign, decan, Queen item or path clicked last. */
  inspected: Inspected;
  /** Sends `target` and `clearTarget`. */
  dispatch: (action: Action) => void;
  /** Wall-clock ms, stamping the actions sent. */
  now: () => number;
}

/** What the Inspector shows: a cell of the hive, a sign of the zodiac row, a decan, an item of the Queen row, a path on the map, a planet of the planet row or the auto-swarm setting. */
export type Inspected = Hex | Sign | Decan | QueenItem | PathName | Planet | 'autoSwarm';

/** The cell `inspected` names, or null when it names a sign, decan, Queen item, path, planet or auto-swarm. */
export const inspectedCell = (inspected: Inspected): Hex | null =>
  inspected === 'autoSwarm' || isSign(inspected) || isDecan(inspected) || isQueenItem(inspected) || isPath(inspected) || isPlanet(inspected) ? null : inspected;

/**
 * The fixed Inspector panel: the clicked cell's, sign's or Queen item's readout, one line
 * each. A sanctum's name line is dim, as its planet's glyph is on the map.
 */
export function Inspector({ state, rates, inspected, dispatch, now }: InspectorProps) {
  // Auto-swarm has a panel of its own, with a threshold to type and a switch.
  if (inspected === 'autoSwarm') return AutoSwarmInspector({ state, dispatch, now });
  const cell = inspectedCell(inspected);
  const lines = isSign(inspected)
    ? inspectSign(inspected, state)
    : isDecan(inspected)
      ? inspectDecan(inspected, state)
      : isQueenItem(inspected)
        ? inspectQueen(inspected, state)
        : isPath(inspected)
          ? inspectPath(inspected, rates)
          : isPlanet(inspected)
            ? inspectPlanet(inspected, state)
            : inspect(inspected, state, rates);
  const cellState = cell && state.hive.cells[keyOf(cell)];
  // A sanctum's name line is dim, and an averse shell's: their glyphs are dim on the map.
  const dimName = cellState?.kind === 'sealed' && (cellState.sanctum !== null || shellAt(state.hive, keyOf(cell!)) !== null || signShellAt(state.hive, keyOf(cell!)) !== null) && isMapped(state.hive, cell!);
  return (
    // Keyed by what it reads, so a new selection mounts afresh and fades in (spec 09, Motion).
    <aside key={JSON.stringify(inspected)} class="inspector" aria-label="Inspector">
      {lines.map((line, i) => (
        <p key={i} class={i === 0 && dimName ? 'dim' : undefined}>
          {inHue(textPresentation(line))}
        </p>
      ))}
      {cell && <TargetControl state={state} cell={cell} dispatch={dispatch} now={now} />}
    </aside>
  );
}

/**
 * The Supernals sanctum's share absorbed, the points lit and the share the
 * next lights at (#36). The threshold reads rounded up, so once the share
 * absorbed (floored) reaches it the point is lit. Kether's is the crossing.
 */
function supernalsLine(state: GameState, cell: Hex): string {
  const lit = pointsLit(state);
  const next = nextPoint(state);
  return [
    `Absorbed ${percent(absorbedShare(state, cell))}`,
    ...(lit.length > 0 ? [`${lit.join(', ')} lit`] : []),
    ...(next ? [`${next} ${next === 'Kether' ? 'crosses' : 'lights'} at ${Math.ceil(supernalThreshold(next) * 100 - FLOAT_SLACK)}%`] : []),
  ].join(' · ');
}

/** The target's cost: the qi/s diverted into it and the honey/s forgone. None on any other qliphah. */
function diverting(k: CellKey, rates: HiveRates): string[] {
  const into = rates.diversion[k];
  return into ? [`Diverting ${divertRate(into)} qi/s · −${divertRate(rates.forgone)} honey/s`] : [];
}

/**
 * In tending, `Target` on a qliphah that may be targeted, or `Clear target` on
 * the target itself; nothing anywhere else, nor outside tending or while an
 * honesty report is owed.
 */
function TargetControl({ state, cell, dispatch, now }: { state: GameState; cell: Hex; dispatch: (action: Action) => void; now: () => number }) {
  if (!targetUnlocked(state)) return null;
  const { target } = state.hive;
  if (target && keyOf(target) === keyOf(cell)) {
    return (
      <button type="button" onClick={() => dispatch({ type: 'clearTarget', at: now() })}>
        Clear target
      </button>
    );
  }
  if (!canTarget(state, cell)) return null;
  return (
    <button type="button" onClick={() => dispatch({ type: 'target', cell, at: now() })}>
      Target
    </button>
  );
}

/**
 * The Inspector's readout for `cell`: at most 5 lines, only the effect line a
 * sentence. A crystal cell adds its line (`withCrystal`). Pure: the cell, the game state and the hive's rates in, lines out.
 */
export function inspect(cell: Hex, state: GameState, rates: HiveRates): string[] {
  const k = keyOf(cell);
  const { hive } = state;
  const at = isMapped(hive, cell) ? hive.cells[k] : undefined;
  switch (at?.kind) {
    case undefined:
    case 'unmapped':
      // Under fog: no readout (spec 10). The map never inspects one.
      if (!inTheAbyss(hive, cell)) return [];
      // The Supernals' mark stands on the Abyss before their cell is mapped (#31).
      return hive.sanctums.Supernals === k
        ? ['Supernals · beyond this arc', `Mapped once ${TUNING.abyssJelly} royal jelly has been paid in all`]
        : ['Abyss · beyond this arc'];
    case 'heart':
      return [
        'Heart',
        `Honey  ${fmt(state.honey)}  · ${fmtRate(rates.honey)}/s`,
        // In Rubedo, Spirit here fills the Stone (#52); before, it makes honey, its rate shown once any arrives.
        ...(fillsStone(state) ? heartStoneLines(state, rates) : gt(rates.spirit, 0) ? [`${ELEMENT_SYMBOL.Spirit} Spirit · ${fmtRate(rates.spirit)} qi/s`] : []),
      ];
    case 'sealed':
      if (at.sanctum === 'Supernals') {
        // The Supernals read like a sanctum, their Spirit lock on the name line.
        return [
          `Supernals · ${fmt(at.resistance)} · Spirit only`,
          'Conquering it crosses the Abyss',
          // Gated (#47): it takes no Spirit while a planetary shell stands.
          ...(abyssGated(state.hive) ? [`Closed while ${planetaryStanding(state.hive)} of the six planetary shells ${planetaryStanding(state.hive) === 1 ? 'stands' : 'stand'}`] : []),
          supernalsLine(state, cell),
          ...diverting(k, rates),
        ];
      }
      return [
        ...(at.sanctum
          ? [sanctumName(at.sanctum), `Conquering it unseals ${at.sanctum}`]
          : [qliphahName(hive, cell), conqueringLine(hive, cell)]),
        // Absorbed qi is kept per qliphah, so a former target shows its share too.
        `Resistance ${fmt(at.resistance)} · ${percent(absorbedShare(state, cell))}`,
        ...(at.lock ? [`Accepts ${ELEMENT_SYMBOL[at.lock]} only`] : []),
        ...diverting(k, rates),
      ];
  }
  const crystal = hive.crystals.includes(k);
  const content = hive.contents[k];
  if (!content) return withCrystal(['Open cell · empty'], crystal);
  if (content.kind === 'sigil') return withCrystal([`◇ ${content.sigil} · sigil`, SIGIL_EFFECT[content.sigil], routeLine(k, state, rates)], crystal);
  const { variety, planet } = content;
  const info = CATALOGUE[variety];
  const { tint } = info;
  const source = info.emits !== undefined || info.kindles !== undefined;
  const name = [
    `${PLANET_SYMBOL[planet]} ${variety}`,
    info.principle,
    ...(tint ? [`tints ${ELEMENT_SYMBOL[tint]}`] : []),
    ...(source ? ['source'] : []),
  ];
  const lines = [name.join(' · '), EFFECT[variety], routeLine(k, state, rates)];
  const made = rates.bySource[k];
  if (made && gt(made, 0)) lines.push(`Honey · ${fmtRate(made)}/s from this source`);
  if (info.store === 'Tide') lines.push(`Tide  ${fmt(state.tide)}  · releases in next breather`);
  const conquest = conquestLine(cell, state, rates);
  if (conquest) lines.push(conquest);
  return withCrystal(lines, crystal);
}

/** A planet's sanctum by name: ♄'s adds its averse, Satariel (#35). */
const sanctumName = (planet: Planet): string =>
  `${PLANET_SYMBOL[planet]} Sanctum · ${planet}${planet === 'Saturn' ? ` · ${SATURN_AVERSE}` : ''}`;

/** An ordinary qliphah's name line: an averse shell's name and its planet (#35) or sign (#45), or its ring. */
function qliphahName(hive: Hive, cell: Hex): string {
  const shell = shellAt(hive, keyOf(cell));
  if (shell) return `${shellName(shell)} · averse of ${PLANET_SYMBOL[shell]}`;
  const sign = signShellAt(hive, keyOf(cell));
  return sign ? `${signShellName(sign)} · averse of ${signInfo(sign).symbol}` : `Qliphah · ring ${ring(cell)}`;
}

/** What conquering an ordinary qliphah does: an averse shell's fall rectifies its planet or sign until the swarm (#46). */
function conqueringLine(hive: Hive, cell: Hex): string {
  const planet = shellAt(hive, keyOf(cell));
  const sign = signShellAt(hive, keyOf(cell));
  const averse = planet ? PLANET_SYMBOL[planet] : sign ? signInfo(sign).symbol : null;
  return averse ? `Conquering it rectifies ${averse} until the swarm` : 'Conquering it adds the cell to the hive';
}

/**
 * A glyph's one conquest line, while its drain or diversion is non-zero:
 * `Drain 20% · Diverting 0.25 qi/s` beside the target (`Diverting 0` when the
 * target's lock refuses its tint, so the lock shows as the reason), `Drain 20%`
 * alone elsewhere. At most a fifth line: a glyph is never both a source (honey
 * line) and a Tide store, so name, effect, route, one of those and this fit.
 */
function conquestLine(cell: Hex, state: GameState, rates: HiveRates): string | null {
  const flow = rates.byCell[keyOf(cell)];
  if (!flow) return null;
  const beside = reachesTarget(state.hive, cell);
  if (flow.drain <= 0 && !beside) return null;
  const drain = flow.drain > 0 ? [`Drain ${Math.round(flow.drain * 100)}%`] : [];
  const diverting = beside ? [`Diverting ${divertRate(flow.diverted)} qi/s`] : [];
  return [...drain, ...diverting].join(' · ');
}

/** A multiplier to hundredths, floored so it is never shown above what it gives: ×1.95, ×1. */
const multiplierReadout = (x: number): string => `×${Math.floor(x * 100 + FLOAT_SLACK) / 100}`;

/**
 * The Inspector's readout for `path`: its letter, name, ends and trump;
 * its one effect sentence, the base number written in; and its strength while
 * active, by which that number is scaled. Pure: the path and the rates in, lines out.
 */
export function inspectPath(path: PathName, rates: HiveRates): string[] {
  const { letter, ends, trump, effect } = PATHS[path];
  const active = rates.paths.find((p) => p.path === path);
  const end = (e: PathEnd) => (isAnchor(e) ? ANCHOR_LABEL[e] : PLANET_SYMBOL[e]);
  return [
    `${letter} ${path} · ${end(ends[0])}–${end(ends[1])} · ${trump}`,
    effect,
    active ? `Active · ${multiplierReadout(active.strength)}` : 'Not active',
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
const hoursOf = (h: number): string => (Math.floor(h * 10 + 1e-9) / 10).toFixed(1);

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
