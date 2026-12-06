import { describe, expect, it } from 'vitest';
import { advance, bees, depthOf, frontWord, HEART, initialState, LILITH_HEART, neighbours, posts, strikes, type Cell, type GameState } from './engine';
import { D } from './num';

/** A game whose cells are set by hand (ground no play reaches from a new game), with `brood` bees. */
function crafted(cells: Record<string, Partial<Cell>>, brood = 20): GameState {
  const s = initialState(5);
  const all = { ...s.map.cells };
  for (const [k, c] of Object.entries(cells)) all[k] = { ...all[k]!, ...c };
  return { ...s, map: { ...s.map, cells: all }, hive: { ...s.hive, brood } };
}

const HOUR = 3600;
const held = (s: GameState): string[] => Object.keys(s.map.cells).filter((k) => s.map.cells[k]!.side === 'hive').sort();

describe('push back (spec 02, The simulation, step 5)', () => {
  it('pushes a hive front cell 0.03 × 1.62^depth per shell cell beside it, by the pushing cell’s depth, against 0.3/s recovery', () => {
    // No bees: no strike, guard 1, recovery 0.3/s. 2,0 is pushed by 3,0 3,-1 2,1 (depth 3, 0.1275/s each)
    // and 2,-1 1,1 (depth 2, 0.0787/s each): 0.5401/s. 100 + 0.3 − 0.5401 = 99.7599.
    const s = advance(crafted({ '2,0': { side: 'hive', hold: D(100) } }, 0), 1, 'focus');
    expect(s.map.cells['2,0']!.hold.toNumber()).toBeCloseTo(99.75989848, 7);
  });

  it('returns a hive cell whose hold reaches 0 to the shell, at its full hold', () => {
    const s = advance(crafted({ '2,0': { side: 'hive', hold: D(0.1) } }, 0), 1, 'focus');
    expect(s.map.cells['2,0']).toMatchObject({ side: 'shell' });
    expect(s.map.cells['2,0']!.hold.toNumber()).toBe(15_680);
    expect(frontWord(s)).toBe('Pushed back');
  });

  it('recovers no higher than the hive’s full hold', () => {
    // No bees: 1,-1 recovers 0.3/s, pushed by 2,-1 2,-2 1,-2 (depth 2): 0.236/s, so 99.99 gains 0.064 and stops at 100.
    const s = advance(crafted({ '1,-1': { hold: D(99.99) } }, 0), 1, 'focus');
    expect(s.map.cells['1,-1']!.hold.toNumber()).toBe(100);
  });

  it('quickens recovery by the guard: 1 + (soldiers ÷ the hive’s front cells) ÷ 3', () => {
    // 60 bees: 21 soldiers over 1,0 1,-1 0,1: guard 1 + 7/3, recovery 1/s. Nothing holdable to strike
    // that is shallower, so the strike's targets don't matter here: 1,0 at 50 gains 1 − its push.
    // 1,0 is pushed by 2,0 2,-1 1,1 (depth 2): 3 × 0.078732.
    const s = advance(crafted({ '1,0': { hold: D(50) } }, 60.5), 1, 'focus');
    expect(s.map.cells['1,0']!.hold.toNumber()).toBeCloseTo(50 + 1 - 3 * 0.078732, 7);
  });

  it('never loses the Heart or the cells beside it, and the brood grows over 8 hours with no ground gained', () => {
    // Every shell cell held far past any strike: nothing falls in 8 hours.
    const cells: Record<string, Partial<Cell>> = {};
    for (const key of Object.keys(initialState(5).map.cells)) if (key !== HEART && !neighbours(HEART).includes(key)) cells[key] = { hold: D(1e12) };
    for (const key of neighbours(HEART)) cells[key] = { hold: D(0.01) };
    const start = crafted(cells, 0);
    const s = advance(start, 8 * HOUR, 'focus');
    expect(held(s)).toEqual(held(start));
    expect(s.hive.brood).toBeGreaterThan(start.hive.brood);
    expect(frontWord(s)).toBe('Stalled');
  });
});

describe('strike only holdable ground (spec 02, The simulation, step 3)', () => {
  it('never strikes a front cell whose push back as the hive’s would exceed its recovery by more than 10%', () => {
    // 20 bees: 7 soldiers. Taken, 2,0 would be pushed 0.5401/s (above) and the hive's front would be
    // 1,0 1,-1 0,1 2,0: recovery 0.3 × (1 + 7/4/3) = 0.475/s; 0.5401 > 1.1 × 0.475. Struck before the rule
    // as the lowest hold, it is now passed over.
    const s = crafted({ '2,0': { hold: D(1) } }, 20);
    expect(Object.keys(strikes(s))).not.toContain('2,0');
    // 100 bees: 35 soldiers make recovery 0.3 × (1 + 35/4/3) = 1.175/s, and 2,0 is struck.
    expect(Object.keys(strikes(crafted({ '2,0': { hold: D(1) } }, 100)))).toContain('2,0');
  });

  it('may always strike Lilith’s heart', () => {
    const cells: Record<string, Partial<Cell>> = {};
    for (const key of Object.keys(initialState(5).map.cells)) if (depthOf(key) <= 13) cells[key] = { side: 'hive', hold: D(100) };
    expect(Object.keys(strikes(crafted(cells, 20)))).toEqual([LILITH_HEART]);
  });

  it('stalls with nothing it could hold: no strike, every soldier guarding the hive’s front cells, still harvesting', () => {
    // Hold 2,0 2,-1 1,1 2,1 3,-1 3,-2 and the four: a deep front no 7 soldiers could hold.
    const cells: Record<string, Partial<Cell>> = {};
    for (const key of Object.keys(initialState(5).map.cells)) if (depthOf(key) <= 2) cells[key] = { side: 'hive', hold: D(100) };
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
  const gained = () => advance(crafted({ '2,-1': { hold: D(1) } }, 100), 1, 'focus');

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
    const s = freeze(initialState(5));
    expect(frontWord(s)).toBe('Holding');
    expect(frontWord(advance(s, 599, 'focus'))).toBe('Holding');
    expect(frontWord(advance(s, 600, 'focus'))).toBe('Stalled');
  });
});

/** `s` with every shell cell's hold made unbreakable, and no bees, so nothing changes hands. */
function freeze(s: GameState): GameState {
  const cells = { ...s.map.cells };
  for (const [k, c] of Object.entries(cells)) if (c.side === 'shell') cells[k] = { ...c, hold: D(1e12) };
  return { ...s, map: { ...s.map, cells }, hive: { ...s.hive, brood: 0 } };
}
