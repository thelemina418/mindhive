import { describe, expect, it } from 'vitest';
import { advance, bees, depthOf, frontWord, HEART, initialState, neighbours, strikes, type Cell, type GameState } from './engine';
import { D } from './num';
import { crafted, held, LILITH, LILITH_HEART } from './ground.test-helper';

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
  it('may always strike Lilith’s heart', () => {
    const cells: Record<string, Partial<Cell>> = {};
    for (const key of Object.keys(initialState(5, 'lilith').map.cells)) if (depthOf(LILITH, key) <= 16) cells[key] = { side: 'hive', hold: D(100) };
    expect(Object.keys(strikes(crafted(cells, 20)))).toEqual([LILITH_HEART]);
  });

  it('strikes the front however deep, since nothing is pushed back', () => {
    // Hold every cell to depth 10: the front narrows to 8,0's neighbours 9,-1 and 9,0 (depth 11), struck though the hive could not have held them under the old push back.
    const cells: Record<string, Partial<Cell>> = {};
    for (const key of Object.keys(initialState(5, 'lilith').map.cells)) if (depthOf(LILITH, key) <= 10) cells[key] = { side: 'hive', hold: D(100) };
    const s = crafted(cells, 8);
    // 8 bees, none kept: 40% is 3 soldiers, striking 3/s in all.
    expect(bees(s).soldiers).toBe(3);
    const struck = strikes(s);
    expect(Object.keys(struck).length).toBeGreaterThan(0);
    for (const key of Object.keys(struck)) expect(depthOf(LILITH, key)).toBeGreaterThan(10);
    expect(Object.values(struck).reduce((n, x) => n + x, 0)).toBeCloseTo(3);
  });
});

describe('the front’s word (spec 02, Drawing it)', () => {
  /** A new game with ground lost at its last step, set by hand: no shell takes ground back now (#344 brings her push back). */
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
