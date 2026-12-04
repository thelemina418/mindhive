import { VARIETIES, type GameState, type Hive, type Planet, type Variety } from './engine';
import { edited, scenario } from './scenario.test-helper';

const planetOf = (variety: Variety): Planet =>
  (Object.entries(VARIETIES) as [Planet, readonly Variety[]][]).find(([, vs]) => vs.includes(variety))![0];

/**
 * The opening state's hive in Citrinitas: one swarm and ♄ unsealed, so Spirit
 * forms (`ArcRules.spirit`). The hive itself is the opening one: no ♄ cell, so
 * no Abyss is drawn.
 */
export const afterSaturn = (): GameState => scenario(edited((s) => ({ ...s, swarms: 1, unsealed: ['Saturn'] })));

/**
 * Test helper: `s` (`afterSaturn()` by default) with exactly `layout` on the
 * hive, each of its cells opened, set into the contents directly as no
 * allowance there allows (`edited`). Keys are `q,r`. The builder's `laid`
 * places through actions instead.
 */
export const laid = (layout: Record<string, Variety | 'Conduit'>, s: GameState = afterSaturn()): GameState => edited((state) => laidByHand(layout, state))(s);

function laidByHand(layout: Record<string, Variety | 'Conduit'>, s: GameState): GameState {
  const cells = { ...s.hive.cells };
  const contents: Record<string, Hive['contents'][string]> = {};
  for (const [k, v] of Object.entries(layout)) {
    cells[k] = { kind: 'open' };
    contents[k] = v === 'Conduit' ? { kind: 'sigil', sigil: 'Conduit' } : { kind: 'glyph', planet: planetOf(v), variety: v };
  }
  return { ...s, hive: { ...s.hive, cells, contents } };
}

/**
 * A meeting at M (2,0), a Hermes (🜁). Sol S (3,0) is pulled by Aphrodite (2,1)
 * (🜃) through M, then Luna T (1,0) (🜄), to the Heart. A second Sol (3,-2)
 * runs through Ares (2,-1) (🜂) and T. Around M: Earth, Fire, Water and its
 * own Air.
 */
export const FOUR = { '3,0': 'Sol', '2,1': 'Aphrodite', '2,0': 'Hermes', '1,0': 'Luna', '3,-2': 'Sol', '2,-1': 'Ares' } as const;
/** The same without Ares and its Sol: Earth, Water and Air around M. */
export const THREE = { '3,0': 'Sol', '2,1': 'Aphrodite', '2,0': 'Hermes', '1,0': 'Luna' } as const;

