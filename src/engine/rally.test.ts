import { describe, expect, it } from 'vitest';
import { advance, advanceTo, aimInEffect, apply, byRally, grimoireEntries, HEART, initialState, nearestRally, ordersReadout, permits, rallyInEffect, strikeOrder, strikes, type Cell, type GameState } from './engine';
import { D } from './num';
import { acted, focusing, habited } from './cadence.test-helper';
import { crafted, LILITH } from './ground.test-helper';

const MIN = 60_000;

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

describe('the rally marker (spec 04, The tended hive, Orders)', () => {
  it('puts the front nearest it first, along the ground, and wide ranks the rest', () => {
    // The marker at 4,1, under the slit: 5,0 is 1 from it; 0,2, 1,1 and 2,0 are 4, round the slit's west end; 3,-1 is
    // 5. Straight across the slit 1,1 and 2,0 would be 3 away.
    const s = craftedFront();
    const order = strikeOrder(LILITH, s.map.cells, { aim: 'rally', rally: '4,1' });
    expect(order[0]).toBe('5,0');
    expect(order.indexOf('3,-1')).toBeGreaterThan(order.indexOf('2,0'));
    expect(strikeOrder(LILITH, s.map.cells, { aim: 'rally', rally: null })[0]).not.toBe('5,0');
    // With no marker, rally ranks as wide does.
    expect(strikeOrder(LILITH, s.map.cells, { aim: 'rally', rally: null })).toEqual(strikeOrder(LILITH, s.map.cells, { aim: 'wide', rally: null }));
  });

  it('acts in play from the next played second: on Propylaia the soldiers go first to the cell nearest it', () => {
    // 20 bees: 8 soldiers. With no marker all 8 strike 1,1; with the marker on 0,2, 4 strike 0,2 (2.8 against its 2.5)
    // and 4 strike 1,1. 0,2 at a hold of 2 falls only to the marker.
    const s = crafted({ '0,2': { hold: D(2) } }, 20, 'propylaia');
    expect(advance(s, 1, 'focus').map.cells['0,2']!.side).toBe('shell');
    const marked = acted(s, { type: 'setRally', rally: '0,2', at: 0 });
    expect(Object.keys(strikes(marked))).toEqual(['0,2', '1,1']);
    expect(advance(marked, 1, 'focus').map.cells['0,2']!.side).toBe('hive');
  });
});

describe('the aim and the rally marker (ADR 0025: Push becomes Aim)', () => {
  const marked = (): GameState => acted(craftedFront(), { type: 'setRally', rally: '4,1', at: 0 });
  const order = (s: GameState): string[] => strikeOrder(LILITH, s.map.cells, { aim: s.orders.aim, rally: rallyInEffect(s), levels: s.levels });

  it('marking a cell sets the aim to rally, and clearing the marker sets it back to wide', () => {
    expect(marked().orders).toMatchObject({ aim: 'rally', rally: '4,1' });
    expect(aimInEffect(marked())).toBe('rally');
    // Moving the marker under another aim aims at it again.
    const moved = acted(marked(), { type: 'setAim', aim: 'heart', at: 0 }, { type: 'setRally', rally: '9,0', at: 0 });
    expect(moved.orders).toMatchObject({ aim: 'rally', rally: '9,0' });
    expect(acted(marked(), { type: 'setRally', rally: null, at: 0 }).orders).toMatchObject({ aim: 'wide', rally: null });
  });

  it('clearing a marker the aim is not on leaves that aim', () => {
    const heart = acted(marked(), { type: 'setAim', aim: 'heart', at: 0 });
    expect(acted(heart, { type: 'setRally', rally: null, at: 0 }).orders).toMatchObject({ aim: 'heart', rally: null });
  });

  it('under wide, deposits and heart the marker has no effect: the order is the one with no marker', () => {
    for (const aim of ['wide', 'deposits', 'heart'] as const) {
      const aimed = acted(marked(), { type: 'setAim', aim, at: 0 });
      expect(aimed.orders.rally).toBe('4,1');
      expect(order(aimed), aim).toEqual(order(acted(craftedFront(), ...(aim === 'wide' ? [] : [{ type: 'setAim', aim, at: 0 } as const]))));
      expect(strikes(aimed), aim).toEqual(strikes({ ...aimed, orders: { ...aimed.orders, rally: null } }));
    }
    // And rally itself differs from each of them here.
    expect(order(marked())[0]).toBe('5,0');
    expect(order(acted(marked(), { type: 'setAim', aim: 'wide', at: 0 }))[0]).not.toBe('5,0');
  });

  it('rally cannot be chosen with no marker, and can be chosen again with one the aim has left', () => {
    expect(permits(craftedFront(), { type: 'setAim', aim: 'rally' })).toEqual({ refused: true });
    const heart = acted(marked(), { type: 'setAim', aim: 'heart', at: 0 });
    expect(permits(heart, { type: 'setAim', aim: 'rally' })).toBe(true);
    expect(acted(heart, { type: 'setAim', aim: 'rally', at: 0 }).orders).toMatchObject({ aim: 'rally', rally: '4,1' });
  });

  it('an aim of rally left with no marker acts as wide', () => {
    // Set by hand: no play leaves the aim on rally with no marker.
    const left: GameState = { ...craftedFront(), orders: { ...craftedFront().orders, aim: 'rally' } };
    expect(aimInEffect(left)).toBe('wide');
    expect(order(left)).toEqual(order(craftedFront()));
    expect(strikes(left)).toEqual(strikes(craftedFront()));
    expect(ordersReadout(left).aim.value).toBe('wide');
    // Wide can be chosen, which writes what already acts.
    expect(acted(left, { type: 'setAim', aim: 'wide', at: 0 }).orders.aim).toBe('wide');
  });

  it('the marker’s cell taken clears it, and the aim goes back to wide', () => {
    // 0,2 at a hold of 2 falls to the soldiers the marker sends in the first second.
    const s = acted(crafted({ '0,2': { hold: D(2) } }, 20, 'propylaia'), { type: 'setRally', rally: '0,2', at: 0 });
    expect(s.orders.aim).toBe('rally');
    const taken = advance(s, 1, 'focus');
    expect(taken.map.cells['0,2']!.side).toBe('hive');
    expect(taken.orders).toMatchObject({ aim: 'wide', rally: null });
  });

  it('reads the aim in effect', () => {
    expect(ordersReadout(marked()).aim).toMatchObject({ name: 'Aim', value: 'rally' });
    expect(ordersReadout(habited()).aim).toMatchObject({ name: 'Aim', value: 'wide' });
  });
});

const listed = (s: GameState): boolean => grimoireEntries(s).some((e) => e.concept === 'Rally marker');

describe('the Grimoire’s Rally marker entry (spec 04, Grimoire)', () => {
  it('appears once a marker is first set, and stays once it is cleared', () => {
    const s = habited();
    expect(listed(s)).toBe(false);
    const set = acted(s, { type: 'setRally', rally: '2,1', at: 0 });
    expect(listed(set)).toBe(true);
    const cleared = acted(set, { type: 'setRally', rally: null, at: 0 });
    expect(listed(advance(cleared, 60, 'focus'))).toBe(true);
  });
});

describe('the deployment tie-break (spec 04, Buildings)', () => {
  it('prefers, among equally ranked cells, the one nearest the marker', () => {
    // On Lilith's ground from 3,-2: 2,-1 is 1 away, 2,0 is 2, 1,1 is 3.
    expect(nearestRally(LILITH, ['1,1', '2,0', '2,-1'], '3,-2')).toBe('2,-1');
    expect(['1,1', '2,-1', '2,0'].sort(byRally(LILITH, '3,-2'))).toEqual(['2,-1', '2,0', '1,1']);
  });

  it('breaks a tie in distance, or no marker at all, by key', () => {
    // 1,0 and 0,1 are both 1 from the Heart: "0,1" sorts first.
    expect(nearestRally(LILITH, ['1,0', '0,1'], HEART)).toBe('0,1');
    expect(nearestRally(LILITH, ['2,0', '1,1', '0,1'], null)).toBe('0,1');
  });

  it('gives nothing with no candidate', () => {
    expect(nearestRally(LILITH, [], '3,-2')).toBeNull();
  });
});

describe('setRally (spec 04, Orders)', () => {
  it('sets, moves and clears the marker in tending', () => {
    const set = acted(habited(), { type: 'setRally', rally: '2,1', at: 0 });
    expect(set.orders.rally).toBe('2,1');
    const moved = acted(set, { type: 'setRally', rally: '2,0', at: 0 });
    expect(moved.orders.rally).toBe('2,0');
    expect(acted(moved, { type: 'setRally', rally: null, at: 0 }).orders.rally).toBeNull();
  });

  it('is refused when it changes nothing, or names no cell of hers', () => {
    const s = habited();
    expect(permits(s, { type: 'setRally', rally: null })).toEqual({ refused: true });
    expect(permits(s, { type: 'setRally', rally: '99,99' })).toEqual({ refused: true });
    // 3,1 lies in Lilith's slit: a gap, not a cell of the map.
    expect(permits(s, { type: 'setRally', rally: '3,1' })).toEqual({ refused: true });
    // The hive's own ground: the Heart and the cells beside it.
    expect(permits(s, { type: 'setRally', rally: HEART })).toEqual({ refused: true });
    expect(permits(s, { type: 'setRally', rally: '1,0' })).toEqual({ refused: true });
    const set = acted(s, { type: 'setRally', rally: '2,1', at: 0 });
    expect(permits(set, { type: 'setRally', rally: '2,1' })).toEqual({ refused: true });
    expect(apply(set, { type: 'setRally', rally: '2,1', at: 0 })).toBe(set);
  });

  it('waits for the end of focus and of a breather', () => {
    expect(permits(focusing(25), { type: 'setRally', rally: '2,1' })).toEqual({ waits: 'focus' });
    const ended = acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN }, { type: 'dismiss', at: 50 * MIN }, { type: 'takeBreather', at: 50 * MIN });
    expect(permits(ended, { type: 'setRally', rally: '2,1' })).toEqual({ waits: 'breather' });
  });
});
