import { fmt, fmtRate, gt, lt, lte, toNumber, type Num } from '../engine/num';
import { AutoSwarmInspector } from './AutoSwarm';
import { inHue } from './ElementSymbol';
import { BuyControl } from './ZodiacTab';
import { ELEMENT_SYMBOL, FLOAT_SLACK, percent } from './format';
import { textPresentation } from './glyph';
import { heartStoneLines } from './Stone';
import { HeartBreakdown, JellyInspector } from './GroupedReadouts';
import { inspectDecan, inspectPath, inspectPlanet, inspectQueen, inspectSign, lockLine, sanctumName } from './inspectReadouts';
import {
  absorbedShare,
  fogReadout,
  nextPoint,
  pointsLit,
  supernalThreshold,
  reachesTarget,
  isPath,
  isDecan,
  isPlanet,
  isQueenItem,
  isSign,
  signInfo,
  permits,
  CATALOGUE,
  HEART,
  isMapped,
  inTheAbyss,
  keyOf,
  PLANET_SYMBOL,
  ring,
  abyssGated,
  planetaryStanding,
  fillsStone,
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
const SIGIL_EFFECT: Record<SigilKind, string> = { Conduit: 'Joins two glyphs so they touch for paths' };

/** Why to place each sigil, after its route line (spec 12): the Conduit's is that the qliphoth never drain it and it costs a route nothing. */
const SIGIL_WHY: Record<SigilKind, readonly string[]> = { Conduit: ['Never drained · runs along the qliphoth', 'Changes no qi · adds no honey'] };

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
  /** Sends `target`. */
  dispatch: (action: Action) => void;
  /** Wall-clock ms, stamping the actions sent. */
  now: () => number;
  /** Whether nothing is chosen and the Heart's readout stands in: then without its breakdown, which shows once the Heart or honey is clicked. */
  idle?: boolean;
  /** Opens a path's readout, from the Heart's path letters. */
  onPath?: (path: PathName) => void;
}

/**
 * What the Inspector shows: a cell of the hive, a sign of the zodiac row, a
 * decan, an item of the Queen row, a path on the map, a planet of the planet
 * row, the auto-swarm setting, or the Queen levels bought (`queen`, from the
 * Ledger's royal jelly), or the fog as a whole (`fog`, spec 14).
 */
export type Inspected = Hex | Sign | Decan | QueenItem | PathName | Planet | 'autoSwarm' | 'queen' | 'fog';

/** The cell `inspected` names, or null when it names a sign, decan, Queen item, path, planet, auto-swarm, the Queen levels or the fog. */
export const inspectedCell = (inspected: Inspected): Hex | null =>
  inspected === 'autoSwarm' || inspected === 'queen' || inspected === 'fog' || isSign(inspected) || isDecan(inspected) || isQueenItem(inspected) || isPath(inspected) || isPlanet(inspected) ? null : inspected;

/**
 * The fixed Inspector panel: the clicked cell's, sign's or Queen item's readout, one line
 * each. A sanctum's name line is dim, as its planet's glyph is on the map.
 */
export function Inspector({ state, rates, inspected, dispatch, now, idle = false, onPath }: InspectorProps) {
  // Auto-swarm has a panel of its own, with a threshold to type and a switch.
  if (inspected === 'autoSwarm') return AutoSwarmInspector({ state, dispatch, now });
  // The royal jelly's is grouped (spec 16), its Queen row a grid.
  if (inspected === 'queen') return <JellyInspector state={state} />;
  const cell = inspectedCell(inspected);
  const lines = inspected === 'fog'
    ? (fogReadout(state) ?? [])
    : isSign(inspected)
    ? inspectSign(inspected, state, rates)
    : isDecan(inspected)
      ? inspectDecan(inspected, state)
      : isQueenItem(inspected)
        ? inspectQueen(inspected, state)
        : isPath(inspected)
          ? inspectPath(inspected, rates, state.hive)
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
      {/* The Heart shows how its honey is made, factor by factor (spec 12), grouped (spec 16). */}
      {cell && !idle && keyOf(cell) === keyOf(HEART) && <HeartBreakdown state={state} rates={rates} onPath={onPath} />}
      {cell && <TargetControl state={state} cell={cell} dispatch={dispatch} now={now} />}
      {(isSign(inspected) || isDecan(inspected)) && <BuyControl state={state} item={inspected} dispatch={dispatch} now={now} />}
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
 * `Target` on a qliphah that may be targeted other than the target itself;
 * nothing anywhere else, nor while an honesty report is owed. No control
 * clears the target (spec 16): the player changes it only by targeting
 * another. In a focus session, a breather or the bivouac it is drawn
 * disabled (spec 11): targeting waits for tending.
 */
function TargetControl({ state, cell, dispatch, now }: { state: GameState; cell: Hex; dispatch: (action: Action) => void; now: () => number }) {
  const permit = permits(state, { type: 'target', cell });
  // Refused (not targetable, or the target already) or waiting on the report: no control at all.
  if (permit !== true && ('refused' in permit || permit.waits === 'report')) return null;
  const waits = permit !== true;
  return (
    <button type="button" disabled={waits} onClick={waits ? undefined : () => dispatch({ type: 'target', cell, at: now() })}>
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
      // The Heart and its honey/s lead on one line, as a sanctum's name line carries its resistance (spec 16: about 17 lines in Citrinitas).
      return [
        `Heart · Honey ${fmt(state.honey)} · ${fmtRate(rates.honey)}/s`,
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
        ...(at.lock ? [lockLine(at.lock, !!hive.target && keyOf(hive.target) === k, rates)] : []),
        ...diverting(k, rates),
      ];
  }
  const crystal = hive.crystals.includes(k);
  const content = hive.contents[k];
  if (!content) return withCrystal(['Open cell · empty'], crystal);
  if (content.kind === 'sigil') return withCrystal([`◇ ${content.sigil} · sigil`, SIGIL_EFFECT[content.sigil], routeLine(k, state, rates), ...SIGIL_WHY[content.sigil]], crystal);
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
