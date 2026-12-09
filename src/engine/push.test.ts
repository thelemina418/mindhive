import { describe, expect, it } from 'vitest';
import { advance, bees, depthOf, frontWord, HEART, initialState, neighbours, posts, strikes, type Cell, type GameState } from './engine';
import { D } from './num';
import { crafted, held, LILITH, LILITH_HEART } from './ground.test-helper';

const HOUR = 3600;

describe('push back (spec 02, The simulation, step 5)', () => {
  it('pushes a hive front cell 0.077 × 1.25^depth per shell cell beside it, by the pushing cell’s depth, against 0.3/s recovery', () => {
    // No bees: no strike, guard 1, recovery 0.3/s. 2,0 is pushed by 3,-1 2,1 (depth 3, 0.150390625/s each)
    // and 2,-1 1,1 (depth 2, 0.1203125/s each), never across the slit's gap at 3,0: 0.54140625/s.
    // 100 + 0.3 − 0.54140625 = 99.75859375.
    const s = advance(crafted({ '2,0': { side: 'hive', hold: D(100) } }, 0), 1, 'focus');
    expect(s.map.cells['2,0']!.hold.toNumber()).toBeCloseTo(99.75859375, 7);
  });

  it('returns a hive cell whose hold reaches 0 to the shell, at its full hold', () => {
    const s = advance(crafted({ '2,0': { side: 'hive', hold: D(0.1) } }, 0), 1, 'focus');
    expect(s.map.cells['2,0']).toMatchObject({ side: 'shell' });
    expect(s.map.cells['2,0']!.hold.toNumber()).toBe(6_250);
    expect(frontWord(s)).toBe('Pushed back');
  });

  it('recovers no higher than the hive’s full hold', () => {
    // 100 bees: 35 soldiers over 1,0 1,-1 0,1, so 1,-1 recovers 0.3 × (1 + 35/3/3) = 1.467/s, pushed by
    // 2,-1 2,-2 (depth 2): 0.241/s, so 99.99 gains 1.226 and stops at 100. Nothing falls in one step.
    const s = advance(crafted({ '1,-1': { hold: D(99.99) } }, 100), 1, 'focus');
    expect(s.map.cells['1,-1']!.hold.toNumber()).toBe(100);
  });

  it('quickens recovery by the guard: 1 + (soldiers ÷ the hive’s front cells) ÷ 3', () => {
    // 60 bees: 21 soldiers over 1,0 1,-1 0,1: guard 1 + 7/3, recovery 1/s. The strike falls on shell
    // cells, so what it ranks doesn’t matter here: 1,0 at 50 gains 1 − its push.
    // 1,0 is pushed by 2,0 2,-1 1,1 (depth 2): 3 × 0.1203125.
    const s = advance(crafted({ '1,0': { hold: D(50) } }, 60.5), 1, 'focus');
    expect(s.map.cells['1,0']!.hold.toNumber()).toBeCloseTo(50 + 1 - 3 * 0.1203125, 7);
  });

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

describe('strike only holdable ground (spec 02, The simulation, step 3)', () => {
  it('never strikes a front cell whose push back as the hive’s would exceed its recovery (by more than `strike.margin`, 0 since #251)', () => {
    // 28 bees: 9 soldiers. Taken, 2,0 would be pushed 0.5414/s (above) and the hive's front would be
    // 1,0 1,-1 0,1 2,0: recovery 0.3 × (1 + 9/4/3) = 0.525/s, short of it. Struck before the rule
    // as the lowest hold, it is now passed over.
    const s = crafted({ '2,0': { hold: D(1) } }, 28);
    expect(Object.keys(strikes(s))).not.toContain('2,0');
    // 29 bees: 10 soldiers make recovery 0.3 × (1 + 10/4/3) = 0.55/s, and 2,0 is struck.
    expect(Object.keys(strikes(crafted({ '2,0': { hold: D(1) } }, 29)))).toContain('2,0');
  });

  it('may always strike Lilith’s heart', () => {
    const cells: Record<string, Partial<Cell>> = {};
    for (const key of Object.keys(initialState(5, 'lilith').map.cells)) if (depthOf(LILITH, key) <= 16) cells[key] = { side: 'hive', hold: D(100) };
    expect(Object.keys(strikes(crafted(cells, 20)))).toEqual([LILITH_HEART]);
  });

  it('stalls with nothing it could hold: no strike, every soldier guarding the hive’s front cells, still harvesting', () => {
    // Hold every cell to depth 4: a deep front (2,3 3,2 5,-2 5,-3) no 7 soldiers could hold.
    const cells: Record<string, Partial<Cell>> = {};
    for (const key of Object.keys(initialState(5, 'lilith').map.cells)) if (depthOf(LILITH, key) <= 4) cells[key] = { side: 'hive', hold: D(100) };
    const s = crafted(cells, 20);
    expect(strikes(s)).toEqual({});
    const p = posts(s);
    const guards = Object.values(p).reduce((n, x) => n + x.soldiers, 0);
    expect(guards).toBe(bees(s).soldiers);
    expect(p[HEART]?.soldiers ?? 0).toBe(0);
    expect(posts(s)).toEqual(posts(crafted(cells, 20)));
  });
});

describe('the front’s word (spec 02, Drawing it)', () => {
  const lost = () => advance(crafted({ '2,0': { side: 'hive', hold: D(0.1) } }, 0), 1, 'focus');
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
