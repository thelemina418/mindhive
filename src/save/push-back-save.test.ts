import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { initialState, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { saved } from '../engine/saved.test-helper';
import { fakeStorage } from './store.test-helper';

/** A first session on Lilith played out and dismissed: ground taken, walls laid and her husks on their way. */
const tended = (): GameState => saved(50);

describe('push back in the save (#344)', () => {
  it('writes at the version now, and round-trips walls, husks in flight and the walls kept exactly', () => {
    const s = tended();
    const state = acted(s, { type: 'setKeep', keep: 2, at: s.clock! });
    const inFlight: GameState = { ...state, husks: { next: 17, flying: [{ target: Object.keys(state.walls)[0]!, left: 5 }], demons: {} } };
    const text = createSaveStore(fakeStorage()).exportText(inFlight);
    expect(JSON.parse(text).version).toBe(SAVE_VERSION);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state: inFlight });
  });

  it('refuses walls and husks of the wrong shape', () => {
    const fresh = initialState();
    const held = Object.keys(fresh.walls)[0]!;
    const theirs = Object.entries(fresh.map.cells).find(([, c]) => c.side === 'shell')![0];
    const wrong: GameState[] = [
      // More wax than its scaffolds hold, wax below 0, part of a scaffold, a wall on her ground.
      { ...fresh, walls: { [held]: { wax: 301, scaffolds: 3 } } },
      { ...fresh, walls: { [held]: { wax: -1, scaffolds: 3 } } },
      { ...fresh, walls: { [held]: { wax: 0, scaffolds: 1.5 } } },
      { ...fresh, walls: { [theirs]: { wax: 0, scaffolds: 1 } } },
      { ...fresh, husks: { next: Number.NaN, flying: [], demons: {} } },
      { ...fresh, husks: { next: 10, flying: [{ target: 'nowhere', left: 1 }], demons: {} } },
      { ...fresh, husks: { next: 10, flying: [{ target: held, left: -1 }], demons: {} } },
      // A husk from no cell, a demon's spell on no cell.
      { ...fresh, husks: { next: 10, flying: [{ target: held, left: 1, from: 'nowhere' }], demons: {} } },
      { ...fresh, husks: { next: 10, flying: [], demons: { nowhere: 5 } } },
      { ...fresh, orders: { ...fresh.orders, keep: -1 as never } },
    ];
    for (const state of wrong) {
      const text = JSON.stringify({ format: 'hive', version: SAVE_VERSION, revision: 1, savedAt: 0, state: encode(state) });
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });
});
