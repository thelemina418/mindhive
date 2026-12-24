import { describe, expect, it } from 'vitest';
import { advance, bees, depthOf, frontWord, HEART, initialState, neighbours, shellOf, strikes, type Cell, type GameState } from './engine';
import { D } from './num';
import { alsoHeld, crafted, held, lastCell, LILITH } from './ground.test-helper';

const PROPYLAIA_HEART = '6,0';

const HOUR = 3600;

describe('a hive that takes no ground (spec 02, The tended hive)', () => {
  it('never loses the Heart or the cells beside it, and the brood grows over 8 hours with no ground gained', () => {
    // Every shell cell held far past any strike: nothing falls in 8 hours.
    const cells: Record<string, Partial<Cell>> = {};
    for (const key of Object.keys(initialState(5, 'lilith').map.cells)) if (key !== HEART && !neighbours(LILITH, HEART).includes(key)) cells[key] = { hold: D(1e12) };
    for (const key of neighbours(LILITH, HEART)) cells[key] = { hold: D(0.01) };
    const start = crafted(cells, 0);
    const s = advance(start, 8 * HOUR, 'focus');
    expect(held(s)).toEqual(held(start));
    expect(s.hive.brood).toBeGreaterThan(start.hive.brood);
    expect(frontWord(s)).toBe('Stalled');
  });
});

describe('the strike on the front (spec 02, The tended hive, Each step 4)', () => {
  it('may strike her heart once the hive is beside it, warm enough to beat its recovery', () => {
    // Every cell of Propylaia's but her heart held and built up; her heart at full hold, 2,000, recovering 5 a second.
    const last = lastCell('propylaia');
    const s = { ...last, map: { ...last.map, cells: { ...last.map.cells, [PROPYLAIA_HEART]: { ...last.map.cells[PROPYLAIA_HEART]!, hold: D(2000) } } } };
    expect(Object.keys(strikes(s))).toEqual([PROPYLAIA_HEART]);
  });

  it('strikes the front however deep, since nothing is pushed back', () => {
    // Propylaia's court held to her door, 3,0, by hand, built up on the way: her Malphas door cell 4,0 (depth 4) is the
    // whole front, and 4 soldiers with 10 levels of stingers strike it.
    const court = alsoHeld(crafted({}, 35, 'propylaia'), '2,-2', '3,-2', '2,-1', '2,0', '1,1', '0,2', '1,2', '3,0');
    const s = { ...court, strength: { ...court.strength, levels: { ...court.strength.levels, stingers: 10 } }, levels: Object.fromEntries(['1,0', '2,0', '3,0'].map((k) => [k, { level: 3, work: 0 }])) };
    expect(bees(s).soldiers).toBe(4);
    expect(Object.keys(strikes(s))).toEqual(['4,0']);
    expect(depthOf(shellOf(s), '4,0')).toBe(4);
  });
});

describe('the front’s word (spec 02, Drawing it)', () => {
  /** A new game with ground lost at its last step, set by hand: a husk's take is hard to reach by play this early (#344). */
  const lost = (): GameState => {
    const s = advance(crafted({}, 0), 1, 'focus');
    return { ...s, hive: { ...s.hive, lost: s.hive.played } };
  };
  const gained = () => advance(crafted({ '2,-1': { hold: D(1) } }, 300), 1, 'focus');

  it('reads Advancing for 10 minutes after ground is gained, then Stalled with nothing else changing hands', () => {
    const s = gained();
    expect(held(s)).toContain('2,-1');
    expect(frontWord(s)).toBe('Advancing');
    // A shell of unbreakable holds keeps anything else from changing hands.
    expect(frontWord(advance(freeze(s), 598, 'focus'))).toBe('Advancing');
    expect(frontWord(advance(freeze(s), 600, 'focus'))).toBe('Stalled');
  });

  it('reads Pushed back for 2 minutes after ground is lost and none gained, then Holding, then Stalled', () => {
    const s = freeze(lost());
    expect(frontWord(s)).toBe('Pushed back');
    expect(frontWord(advance(s, 118, 'focus'))).toBe('Pushed back');
    expect(frontWord(advance(s, 120, 'focus'))).toBe('Holding');
    expect(frontWord(advance(s, 598, 'focus'))).toBe('Holding');
    expect(frontWord(advance(s, 600, 'focus'))).toBe('Stalled');
  });

  it('reads Holding in a new game, and Stalled once nothing changed hands for 10 minutes', () => {
    const s = freeze(initialState(5, 'lilith'));
    expect(frontWord(s)).toBe('Holding');
    expect(frontWord(advance(s, 599, 'focus'))).toBe('Holding');
    expect(frontWord(advance(s, 600, 'focus'))).toBe('Stalled');
  });
});

/** `s` with every shell cell's hold made unbreakable, so nothing falls; its bees kept, so the soldiers' guard holds what the hive holds. */
function freeze(s: GameState): GameState {
  const cells = { ...s.map.cells };
  for (const [k, c] of Object.entries(cells)) if (c.side === 'shell') cells[k] = { ...c, hold: D(1e12) };
  return { ...s, map: { ...s.map, cells } };
}
