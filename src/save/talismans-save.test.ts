import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { HEART, talismanReadout, type GameState } from '../engine/engine';
import { acted, habited } from '../engine/cadence.test-helper';
import { fakeStorage, KEY } from './store.test-helper';

/** A game with ♂ at level 5 (8h): two talisman points. */
const marsAt5 = (): GameState => ({ ...habited(), planetTime: { Mars: 8 * 3600 } });

/** `state` as version 28 saved it: no talismans. */
function v28(state: GameState): string {
  const { talismans: _, ...rest } = encode(state) as Record<string, unknown>;
  return JSON.stringify({ format: 'hive', version: 28, revision: 1, savedAt: 0, state: rest });
}

const load = (text: string): GameState => createSaveStore(fakeStorage({ [KEY]: text })).load()!;

describe('version 29 of the save: talismans placed (spec 07, Talismans; #445)', () => {
  it('loads a version 28 save with no talisman placed, every planet’s points in hand', () => {
    const state = marsAt5();
    const loaded = load(v28(state));
    expect(loaded.talismans).toEqual([]);
    expect(loaded).toEqual(state);
    expect(talismanReadout(loaded).find((t) => t.planet === 'Mars')!.inHand).toBe(2);
  });

  it('round-trips talismans placed', () => {
    const state = acted(marsAt5(), { type: 'placeTalisman', planet: 'Mars', cell: HEART, at: 0 }, { type: 'placeTalisman', planet: 'Mars', cell: '1,0', at: 0 });
    const store = createSaveStore(fakeStorage());
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(31);
    expect(store.importText(store.exportText(state))).toEqual({ ok: true, state });
  });

  it('refuses a talisman on her ground, of no planet, or past its planet’s points', () => {
    const store = createSaveStore(fakeStorage());
    const state = marsAt5();
    const hers = Object.keys(state.map.cells).find((k) => state.map.cells[k]!.side === 'shell')!;
    for (const talismans of [[{ planet: 'Mars', cell: hers, points: 1 }], [{ planet: 'Pluto', cell: HEART, points: 1 }], [1, 2, 3].map(() => ({ planet: 'Mars', cell: HEART, points: 1 }))]) {
      expect(store.importText(store.exportText({ ...state, talismans } as unknown as GameState)).ok).toBe(false);
    }
  });
});

describe('the 2-point and 3-point talismans in the save (spec 07, #428, #433; #446)', () => {
  /** ♂ at level 8 (23h): three points. */
  const marsAt8 = (): GameState => ({ ...habited(), planetTime: { Mars: 23 * 3600 } });

  it('round-trips a 2-point and a 3-point talisman, with no new version', () => {
    const store = createSaveStore(fakeStorage());
    const two = acted(marsAt8(), { type: 'placeTalisman', planet: 'Mars', cell: HEART, points: 2, at: 0 });
    const three = acted(marsAt8(), { type: 'placeTalisman', planet: 'Mars', cell: HEART, points: 3, at: 0 });
    for (const state of [two, three]) expect(store.importText(store.exportText(state))).toEqual({ ok: true, state });
  });

  it('round-trips a comb asleep on a cell ♀’s 2-point talisman has left', () => {
    const store = createSaveStore(fakeStorage());
    const venus = { ...habited(), planetTime: { Venus: 8 * 3600 } };
    const state = acted(venus, { type: 'placeTalisman', planet: 'Venus', cell: '1,0', points: 2, at: 0 }, { type: 'raiseComb', cell: '1,0', at: 0 }, { type: 'liftTalisman', planet: 'Venus', cell: '1,0', at: 0 });
    expect(state.combs).toEqual({ '1,0': 1 });
    expect(store.importText(store.exportText(state))).toEqual({ ok: true, state });
  });

  it('refuses a talisman of 4 points, or two 3-point ones of a planet', () => {
    const store = createSaveStore(fakeStorage());
    const sun = { ...habited(), planetTime: { Sun: 2000 * 3600 } };
    for (const talismans of [[{ planet: 'Sun', cell: HEART, points: 4 }], [{ planet: 'Sun', cell: HEART, points: 3 }, { planet: 'Sun', cell: '1,0', points: 3 }]]) {
      expect(store.importText(store.exportText({ ...sun, talismans } as unknown as GameState)).ok).toBe(false);
    }
  });
});
