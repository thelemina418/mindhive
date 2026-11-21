import { fmt, fmtRate, gt, ZERO } from '../engine/num';
import {
  CATALOGUE,
  keyOf,
  PLANET_SYMBOL,
  ring,
  TUNING,
  type CellKey,
  type Element,
  type GameState,
  type Hex,
  type HiveRates,
  type SigilKind,
  type Variety,
} from '../engine/engine';

/** The alchemical symbol of each element, as tints are written. */
const ELEMENT_SYMBOL: Record<Element, string> = { Fire: '🜂', Water: '🜄', Air: '🜁', Earth: '🜃' };

/** Each variety's single effect sentence, its numbers taken from TUNING. */
const EFFECT: Record<Variety, string> = {
  Sol: `Emits raw qi and multiplies passing qi ×${TUNING.sulphur}`,
  Luna: `Fixes ${Math.round(TUNING.salt * 100)}% of passing qi into Tide`,
  Hermes: 'Passes qi on without loss',
  Aphrodite: 'Draws an adjacent stranded source’s qi into its route',
};

/** Each sigil's single effect sentence. */
const SIGIL_EFFECT: Record<SigilKind, string> = { Conduit: 'Carries routes and paths' };

/** The element a variety tints qi with, read from its own step, or null. */
const tintOf = (variety: Variety): Element | null =>
  CATALOGUE[variety].step({ rate: ZERO, tint: null, fixed: ZERO }, false).tint;

/** The varieties of `cells`' glyphs, by name, a repeated one as `Sol ×2`. */
function names(cells: readonly Hex[], state: GameState): string {
  const counts = new Map<string, number>();
  for (const c of cells) {
    const content = state.hive.contents[keyOf(c)];
    if (content?.kind === 'glyph') counts.set(content.variety, (counts.get(content.variety) ?? 0) + 1);
  }
  return [...counts].map(([n, count]) => (count > 1 ? `${n} ×${count}` : n)).join(', ');
}

/** Where an occupied cell's qi comes from and how much passes through it. */
function routeLine(k: CellKey, state: GameState, rates: HiveRates): string {
  if (rates.routes.some((r) => r.cells === null && keyOf(r.source) === k)) return 'Stranded';
  const flow = rates.byCell[k];
  if (!flow) return 'No qi passes through';
  const others = flow.sources.filter((s) => keyOf(s) !== k);
  const from = others.length > 0 ? `On route from ${names(others, state)}` : 'On route to Heart';
  return `${from} · ${fmtRate(flow.through)} qi/s through`;
}

export interface InspectorProps {
  state: GameState;
  rates: HiveRates;
  /** The cell clicked last, or null before any. */
  cell: Hex | null;
}

/**
 * The fixed Inspector panel: the clicked cell's readout, one line each. A
 * sanctum's name line is dim, as its planet's glyph is on the map.
 */
export function Inspector({ state, rates, cell }: InspectorProps) {
  const lines = cell ? inspect(cell, state, rates) : [];
  const sealed = cell && state.hive.cells[keyOf(cell)];
  const sanctum = sealed?.kind === 'sealed' && sealed.sanctum !== null && ring(cell!) <= state.hive.maxRadius;
  return (
    <aside class="inspector" aria-label="Inspector">
      {lines.map((line, i) => (
        <p key={i} class={i === 0 && sanctum ? 'dim' : undefined}>
          {line}
        </p>
      ))}
    </aside>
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
      return at.sanctum
        ? [`${PLANET_SYMBOL[at.sanctum]} Sanctum · ${at.sanctum}`, `Conquering it unseals ${at.sanctum}`]
        : ['Qliphah · sealed', 'Conquering it adds the cell to the hive'];
  }
  const content = hive.contents[k];
  if (!content) return ['Open cell · empty'];
  if (content.kind === 'sigil') return [`◇ ${content.sigil} · sigil`, SIGIL_EFFECT[content.sigil], routeLine(k, state, rates)];
  const { variety, planet } = content;
  const info = CATALOGUE[variety];
  const tint = tintOf(variety);
  const source = info.emits !== undefined;
  const name = [
    `${PLANET_SYMBOL[planet]} ${variety}`,
    info.principle,
    ...(tint ? [`tints ${ELEMENT_SYMBOL[tint]}`] : []),
    ...(source ? ['source'] : []),
  ];
  const lines = [name.join(' · '), EFFECT[variety], routeLine(k, state, rates)];
  const made = rates.bySource[k];
  if (made && gt(made, 0)) lines.push(`Honey · ${fmtRate(made)}/s from this source`);
  if (variety === 'Luna') lines.push(`Tide  ${fmt(state.tide)}  · releases in next breather`);
  return lines;
}
