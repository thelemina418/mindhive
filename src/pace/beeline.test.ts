import { describe, expect, it } from 'vitest';
import { demonReadings, initialState, shortestBeeline, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { beelineWanted, drawBeeline } from './beeline';
import { tend } from './cycle';

/** `state` with the hive's ground carried by hand along the shortest beeline to `key`, to two cells short of it: a reaching demon there wakes. */
function near(state: GameState, key: string): GameState {
  const chain = shortestBeeline(state, key)!;
  const cells = { ...state.map.cells };
  for (const k of chain.slice(0, -2)) cells[k] = { ...cells[k]!, side: 'hive', hold: D(100) };
  return { ...state, map: { ...state.map, cells } };
}

const awake = (s: GameState, key: string): boolean => demonReadings(s).find((d) => d.key === key)?.awake ?? false;

// Golachab's Halphas stands on 8,1, its Valefor on 6,4.
const HALPHAS = '8,1';
const VALEFOR = '6,4';

/** Beside the Valefor with the Halphas taken: it stands three cells off, and would wake with it. */
const nearValefor = (): GameState => {
  const s = near(initialState(5, 'golachab'), VALEFOR);
  return { ...s, map: { ...s.map, cells: { ...s.map.cells, [HALPHAS]: { ...s.map.cells[HALPHAS]!, side: 'hive' } } } };
};

describe('the plain player’s beeline (spec 02, The shells’ demons; spec 04, The beeline)', () => {
  it('draws none while no Halphas, Raum or Valefor is awake', () => {
    const s = initialState(5, 'golachab');
    expect(awake(s, HALPHAS) || awake(s, VALEFOR)).toBe(false);
    expect(beelineWanted(s)).toBeNull();
    expect(drawBeeline(s, 0)).toBe(s);
  });

  it('taps a beeline to a waking Valefor when no Halphas is awake', () => {
    const s = nearValefor();
    expect([awake(s, VALEFOR), awake(s, HALPHAS)]).toEqual([true, false]);
    const drawn = drawBeeline(s, 0);
    expect(drawn.orders).toMatchObject({ aim: 'beeline', beeline: { cells: shortestBeeline(s, VALEFOR), was: 'wide' } });
    // Drawn already, it draws it again no more.
    expect(drawBeeline(drawn, 0)).toBe(drawn);
  });

  it('turns to a waking Halphas before a Valefor', () => {
    const s = near(near(initialState(5, 'golachab'), VALEFOR), HALPHAS);
    expect([awake(s, VALEFOR), awake(s, HALPHAS)]).toEqual([true, true]);
    expect(beelineWanted(s)).toBe(HALPHAS);
    expect(drawBeeline(drawBeeline(nearValefor(), 0), 0).orders.beeline?.cells.at(-1)).toBe(VALEFOR);
    expect(drawBeeline(s, 0).orders.beeline?.cells).toEqual(shortestBeeline(s, HALPHAS));
  });

  it('draws it in tending', () => {
    const s = nearValefor();
    expect(tend(s, 0).orders.beeline?.cells.at(-1)).toBe(VALEFOR);
  });
});
