import { describe, expect, it } from 'vitest';
import { advance, advanceTo, aimInEffect, apply, beelineInEffect, beelineNext, beelineReadout, byBeeline, depthOf, grimoireEntries, initialState, neighbours, ordersReadout, permits, shellById, shortestBeeline, strikeOrder, strikes, type Cell, type GameState } from './engine';
import { D } from './num';
import { acted, focusing, habited } from './cadence.test-helper';
import { crafted, LILITH } from './ground.test-helper';

/**
 * One crafted front: the hive holds its first ground and a line over the top
 * of Lilith's slit, 2,-1 to 7,-1, with 10,000 bees, so every front cell is
 * a front to rank, and the shell has no deposits.
 */
function craftedFront(): GameState {
  const cells: Record<string, Partial<Cell>> = {};
  for (const [key, cell] of Object.entries(initialState(5, 'lilith').map.cells)) if (cell.side === 'shell') cells[key] = { yield: 1 };
  for (const key of ['2,-1', '3,-2', '4,-2', '5,-2', '5,-1', '6,-1', '7,-1']) cells[key] = { side: 'hive', hold: D(100) };
  return crafted(cells, 10000);
}

describe('the beeline in the strike (spec 04, The beeline)', () => {
  it('puts its next cell first when the soldiers can reach it, and wide ranks the rest', () => {
    const s = craftedFront();
    const wide = strikeOrder(LILITH, s.map.cells, { aim: 'wide', beeline: null });
    expect(wide[0]).not.toBe('5,0');
    const order = strikeOrder(LILITH, s.map.cells, { aim: 'beeline', beeline: ['5,0', '4,1'] });
    expect(order).toEqual(['5,0', ...wide.filter((k) => k !== '5,0')]);
  });

  it('strikes wide when its next cell is out of reach, and with none at all', () => {
    const s = craftedFront();
    const wide = strikeOrder(LILITH, s.map.cells, { aim: 'wide', beeline: null });
    // 4,1 is under the slit, not on the front.
    expect(strikeOrder(LILITH, s.map.cells, { aim: 'beeline', beeline: ['4,1'] })).toEqual(wide);
    expect(strikeOrder(LILITH, s.map.cells, { aim: 'beeline', beeline: null })).toEqual(wide);
  });

  it('aims at the first of its cells the hive does not hold, so it works back along a cell she retook', () => {
    const s = craftedFront();
    const held = { ...s.map.cells, '5,0': { ...s.map.cells['5,0']!, side: 'hive' as const } };
    // With 5,0 held, the next is 4,1 (beside 5,0).
    expect(strikeOrder(LILITH, held, { aim: 'beeline', beeline: ['5,0', '4,1'] })[0]).toBe('4,1');
    // Under any other aim the beeline has no effect.
    expect(strikeOrder(LILITH, s.map.cells, { aim: 'wide', beeline: ['5,0', '4,1'] })).toEqual(strikeOrder(LILITH, s.map.cells, { aim: 'wide', beeline: null }));
  });
});

const MIN = 60_000;

describe('drawing the beeline (spec 04, The beeline)', () => {
  it('draws a chain of her cells, the first beside the hive’s ground, and sets the aim to it', () => {
    // On Lilith's first ground 2,0 is beside 1,0, and 2,1 beside 2,0 (but not beside the hive).
    const s = acted(habited(), { type: 'setAim', aim: 'heart', at: 0 }, { type: 'setBeeline', beeline: ['2,0', '2,1'], at: 0 });
    expect(s.orders).toMatchObject({ aim: 'beeline', beeline: { cells: ['2,0', '2,1'], was: 'heart' } });
    expect(aimInEffect(s)).toBe('beeline');
    // Drawing one replaces the last, and keeps the aim it was first drawn over.
    const again = acted(s, { type: 'setBeeline', beeline: ['2,0'], at: 0 });
    expect(again.orders).toMatchObject({ aim: 'beeline', beeline: { cells: ['2,0'], was: 'heart' } });
    // Cleared by the player, the aim goes back to what it was.
    expect(acted(again, { type: 'setBeeline', beeline: null, at: 0 }).orders).toMatchObject({ aim: 'heart', beeline: null });
  });

  it('refuses a chain that is not one: not hers, not from the hive’s ground, broken, doubled back, empty, or the one drawn', () => {
    const s = habited();
    for (const beeline of [['1,0'], ['2,1'], ['2,0', '3,1'], ['2,0', '3,0', '2,0'], [], ['99,99']]) expect(permits(s, { type: 'setBeeline', beeline }), beeline.join(' ')).toEqual({ refused: true });
    // 3,1 lies in Lilith's slit: a gap.
    expect(permits(s, { type: 'setBeeline', beeline: ['2,0', '2,1', '3,1'] })).toEqual({ refused: true });
    expect(permits(s, { type: 'setBeeline', beeline: null })).toEqual({ refused: true });
    const drawn = acted(s, { type: 'setBeeline', beeline: ['2,0', '2,1'], at: 0 });
    expect(permits(drawn, { type: 'setBeeline', beeline: ['2,0', '2,1'] })).toEqual({ refused: true });
    expect(apply(drawn, { type: 'setBeeline', beeline: ['2,0', '2,1'], at: 0 })).toBe(drawn);
  });

  it('waits for the end of focus and of a breather', () => {
    expect(permits(focusing(25), { type: 'setBeeline', beeline: ['2,0'] })).toEqual({ waits: 'focus' });
    const ended = acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN }, { type: 'dismiss', at: 50 * MIN }, { type: 'takeBreather', at: 50 * MIN });
    // The hive has taken ground in the session: a beeline from where it stands now.
    expect(permits(ended, { type: 'setBeeline', beeline: shortestBeeline(ended, '9,0') })).toEqual({ waits: 'breather' });
  });

  it('a tap draws the shortest: fewest cells from the hive’s ground, then the least hold in all', () => {
    // 2,1 is two cells from the hive's ground, through 2,0 or 1,1; the one with less hold wins.
    const through = (key: string): string[] | null => shortestBeeline(crafted({ [key]: { hold: D(1) } }), '2,1');
    expect(through('2,0')).toEqual(['2,0', '2,1']);
    expect(through('1,1')).toEqual(['1,1', '2,1']);
    // A cell beside the hive's ground is a beeline of one; the hive's own cells and gaps have none.
    expect(shortestBeeline(habited(), '2,0')).toEqual(['2,0']);
    expect(shortestBeeline(habited(), '1,0')).toBeNull();
    expect(shortestBeeline(habited(), '3,1')).toBeNull();
    // Every tapped beeline is one the engine takes.
    const deep = shortestBeeline(habited(), '9,0')!;
    expect(deep.at(-1)).toBe('9,0');
    expect(permits(habited(), { type: 'setBeeline', beeline: deep })).toBe(true);
  });
});

describe('the aim and the beeline (ADR 0025; spec 04, The beeline)', () => {
  const drawn = (): GameState => acted(craftedFront(), { type: 'setBeeline', beeline: ['5,0', '4,1'], at: 0 });
  const order = (s: GameState): string[] => strikeOrder(LILITH, s.map.cells, { aim: s.orders.aim, beeline: beelineInEffect(s)?.cells ?? null, levels: s.levels });

  it('under wide, deposits and heart the beeline has no effect', () => {
    for (const aim of ['wide', 'deposits', 'heart'] as const) {
      const aimed = acted(drawn(), { type: 'setAim', aim, at: 0 });
      expect(aimed.orders.beeline?.cells).toEqual(['5,0', '4,1']);
      expect(strikes(aimed), aim).toEqual(strikes({ ...aimed, orders: { ...aimed.orders, beeline: null } }));
    }
    expect(order(drawn())[0]).toBe('5,0');
  });

  it('beeline cannot be chosen with none drawn, and can be chosen again with one the aim has left', () => {
    expect(permits(craftedFront(), { type: 'setAim', aim: 'beeline' })).toEqual({ refused: true });
    const heart = acted(drawn(), { type: 'setAim', aim: 'heart', at: 0 });
    expect(acted(heart, { type: 'setAim', aim: 'beeline', at: 0 }).orders.aim).toBe('beeline');
  });

  it('an aim of beeline left with none acts as wide', () => {
    // Set by hand: no play leaves the aim on the beeline with none.
    const left: GameState = { ...craftedFront(), orders: { ...craftedFront().orders, aim: 'beeline' } };
    expect(aimInEffect(left)).toBe('wide');
    expect(strikes(left)).toEqual(strikes(craftedFront()));
    expect(ordersReadout(left).aim.value).toBe('wide');
  });

  it('reads the beeline: its cells, those taken and the depth it ends at, or none', () => {
    expect(beelineReadout(craftedFront())).toEqual({ name: 'Beeline', value: 'none', effect: null });
    const r = beelineReadout(drawn());
    expect(r).toEqual({ name: 'Beeline', value: '2 cells', effect: `0 taken · ends at depth ${depthOf(LILITH, '4,1')}` });
    expect(ordersReadout(drawn()).aim).toMatchObject({ name: 'Aim', value: 'beeline' });
  });
});

describe('the beeline in play (spec 04, The beeline)', () => {
  // Propylaia, 20 bees: 8 soldiers. 0,2 at a hold of 2 falls only to soldiers sent at it first.
  const propylaia = (): GameState => crafted({ '0,2': { hold: D(2) } }, 20, 'propylaia');
  const shell = shellById('propylaia');

  it('acts from the next played second: the soldiers go first to its next cell', () => {
    expect(advance(propylaia(), 1, 'focus').map.cells['0,2']!.side).toBe('shell');
    const drawn = acted(propylaia(), { type: 'setBeeline', beeline: ['0,2'], at: 0 });
    expect(Object.keys(strikes(drawn))[0]).toBe('0,2');
    expect(advance(drawn, 1, 'focus').map.cells['0,2']!.side).toBe('hive');
  });

  it('keeps its shape as its cells fall, and is done when its last cell falls: the aim goes back to what it was', () => {
    const beyond = neighbours(shell, '0,2').find((k) => propylaia().map.cells[k]?.side === 'shell' && !neighbours(shell, k).some((n) => propylaia().map.cells[n]?.side === 'hive'))!;
    const long = acted(propylaia(), { type: 'setAim', aim: 'heart', at: 0 }, { type: 'setBeeline', beeline: ['0,2', beyond], at: 0 });
    const first = advance(long, 1, 'focus');
    expect(first.map.cells['0,2']!.side).toBe('hive');
    expect(first.orders).toMatchObject({ aim: 'beeline', beeline: { cells: ['0,2', beyond] } });
    expect(beelineNext(first)).toBe(beyond);
    const short = acted(propylaia(), { type: 'setAim', aim: 'heart', at: 0 }, { type: 'setBeeline', beeline: ['0,2'], at: 0 });
    expect(advance(short, 1, 'focus').orders).toMatchObject({ aim: 'heart', beeline: null });
  });
});

const listed = (s: GameState): boolean => grimoireEntries(s).some((e) => e.concept === 'Beeline');

describe('the Grimoire’s Beeline entry', () => {
  it('appears once a beeline is first drawn, and stays once it is cleared', () => {
    expect(listed(habited())).toBe(false);
    const drawn = acted(habited(), { type: 'setBeeline', beeline: ['2,0'], at: 0 });
    expect(listed(drawn)).toBe(true);
    expect(listed(advance(acted(drawn, { type: 'setBeeline', beeline: null, at: 0 }), 60, 'focus'))).toBe(true);
  });
});

describe('the plain player’s tie-break toward the beeline (spec 04, Buildings)', () => {
  it('prefers, among equally ranked cells, the one nearest the beeline’s next cell, then by key', () => {
    // On Lilith's ground from 3,-2: 2,-1 is 1 away, 2,0 is 2, 1,1 is 3.
    expect(['1,1', '2,-1', '2,0'].sort(byBeeline(LILITH, '3,-2'))).toEqual(['2,-1', '2,0', '1,1']);
    expect(['2,0', '1,1', '0,1'].sort(byBeeline(LILITH, null))).toEqual(['0,1', '1,1', '2,0']);
  });
});
