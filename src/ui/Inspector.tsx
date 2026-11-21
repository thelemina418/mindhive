import { fmt, fmtRate, gt, type Num } from '../engine/num';
import { ELEMENT_SYMBOL } from './format';
import { percent } from './ConquestBar';
import {
  absorbedShare,
  canTarget,
  targetUnlocked,
  CATALOGUE,
  keyOf,
  neighbours,
  PLANET_SYMBOL,
  ring,
  TUNING,
  type Action,
  type CellKey,
  type GameState,
  type Hex,
  type HiveRates,
  type SigilKind,
  type Variety,
} from '../engine/engine';


/** Each variety's single effect sentence, its numbers taken from TUNING. */
const EFFECT: Record<Variety, string> = {
  Sol: `Emits raw qi and multiplies passing qi ×${TUNING.sulphur}`,
  Luna: `Fixes ${Math.round(TUNING.salt * 100)}% of passing qi into Tide`,
  Hermes: 'Passes qi on without loss',
  Aphrodite: 'Pulls adjacent sources’ qi through its route',
};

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
const divertRate = (d: Num): string => (d.lte(0) ? '0' : d.lt(1) ? (Math.floor(d.toNumber() * 100 + 1e-6) / 100).toFixed(2) : fmtRate(d));

/** Whether `cell` borders the hive's target. */
function bordersTarget(cell: Hex, state: GameState): boolean {
  const { target } = state.hive;
  return target ? neighbours(cell).some((n) => keyOf(n) === keyOf(target)) : false;
}

/**
 * Where an occupied cell's qi comes from, how much passes through it, and its
 * drain while non-zero, unless the conquest line shows the drain instead.
 */
function routeLine(k: CellKey, state: GameState, rates: HiveRates, withDrain = true): string {
  if (rates.routes.some((r) => r.cells === null && keyOf(r.source) === k)) return 'Stranded';
  const flow = rates.byCell[k];
  if (!flow) return 'No qi passes through';
  const others = flow.sources.filter((s) => keyOf(s) !== k);
  const from = others.length > 0 ? `On route from ${names(others, state)}` : 'On route to Heart';
  const drain = withDrain && flow.drain > 0 ? ` · Drain ${Math.round(flow.drain * 100)}%` : '';
  return `${from} · ${fmtRate(flow.through)} qi/s through${drain}`;
}

export interface InspectorProps {
  state: GameState;
  rates: HiveRates;
  /** The cell clicked last, or null before any. */
  cell: Hex | null;
  /** Sends `target` and `clearTarget`; without it no control is offered. */
  dispatch?: (action: Action) => void;
  /** Wall-clock ms, stamping the actions sent. */
  now?: () => number;
}

/**
 * The fixed Inspector panel: the clicked cell's readout, one line each. A
 * sanctum's name line is dim, as its planet's glyph is on the map.
 */
export function Inspector({ state, rates, cell, dispatch, now = () => 0 }: InspectorProps) {
  const lines = cell ? inspect(cell, state, rates) : [];
  const cellState = cell && state.hive.cells[keyOf(cell)];
  const sanctum = cellState?.kind === 'sealed' && cellState.sanctum !== null && ring(cell!) <= state.hive.maxRadius;
  return (
    <aside class="inspector" aria-label="Inspector">
      {lines.map((line, i) => (
        <p key={i} class={i === 0 && sanctum ? 'dim' : undefined}>
          {line}
        </p>
      ))}
      {cell && dispatch && <TargetControl state={state} cell={cell} dispatch={dispatch} now={now} />}
    </aside>
  );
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
 * sentence. Pure: the cell, the game state and the hive's rates in, lines out.
 */
export function inspect(cell: Hex, state: GameState, rates: HiveRates): string[] {
  const k = keyOf(cell);
  const { hive } = state;
  const at = ring(cell) > hive.maxRadius ? undefined : hive.cells[k];
  switch (at?.kind) {
    case undefined:
    case 'unmapped':
      return ['Unmapped · beyond this arc'];
    case 'heart':
      return ['Heart', `Honey  ${fmt(state.honey)}  · ${fmtRate(rates.honey)}/s`];
    case 'sealed':
      return [
        ...(at.sanctum
          ? [`${PLANET_SYMBOL[at.sanctum]} Sanctum · ${at.sanctum}`, `Conquering it unseals ${at.sanctum}`]
          : ['Qliphah · sealed', 'Conquering it adds the cell to the hive']),
        // Absorbed qi is kept per qliphah, so a former target shows its share too.
        `Resistance ${fmt(at.resistance)} · ${percent(absorbedShare(state, cell))}`,
        ...(at.lock ? [`Accepts ${ELEMENT_SYMBOL[at.lock]} only`] : []),
        ...diverting(k, rates),
      ];
  }
  const content = hive.contents[k];
  if (!content) return ['Open cell · empty'];
  if (content.kind === 'sigil') return [`◇ ${content.sigil} · sigil`, SIGIL_EFFECT[content.sigil], routeLine(k, state, rates)];
  const { variety, planet } = content;
  const info = CATALOGUE[variety];
  const { tint } = info;
  const source = info.emits !== undefined;
  const name = [
    `${PLANET_SYMBOL[planet]} ${variety}`,
    info.principle,
    ...(tint ? [`tints ${ELEMENT_SYMBOL[tint]}`] : []),
    ...(source ? ['source'] : []),
  ];
  // Beside the target, the drain moves from the route line to the conquest line, keeping five lines at most.
  const conquest = bordersTarget(cell, state) && rates.byCell[k] ? rates.byCell[k] : undefined;
  const lines = [name.join(' · '), EFFECT[variety], routeLine(k, state, rates, !conquest)];
  const made = rates.bySource[k];
  if (made && gt(made, 0)) lines.push(`Honey · ${fmtRate(made)}/s from this source`);
  if (info.store === 'Tide') lines.push(`Tide  ${fmt(state.tide)}  · releases in next breather`);
  if (conquest) {
    const drain = conquest.drain > 0 ? [`Drain ${Math.round(conquest.drain * 100)}%`] : [];
    lines.push([...drain, `Diverting ${divertRate(conquest.diverted)} qi/s`].join(' · '));
  }
  return lines;
}
