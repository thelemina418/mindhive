import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { advance, initialState, type GameState } from '../engine/engine';
import { onFront } from '../engine/laying.test-helper';
import { fakeStorage } from './store.test-helper';

/** Lilith's front held and ten minutes played: wax laid by chandlers, a raid on its way. */
function raided(): GameState {
  const s = advance(onFront(3), 600, 'focus');
  const target = Object.keys(s.wax)[0]!;
  return { ...s, husks: { ...s.husks, next: 17, flying: [{ target, left: 5 }, { target, left: 5 }] } };
}

describe('push back in the save (spec 09, Push back)', () => {
  it('writes at the version now, and round-trips the wax, her husks on their way and the raids counted exactly', () => {
    const state = raided();
    expect(Object.values(state.wax).some((w) => w % 1 !== 0)).toBe(true);
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(JSON.parse(text).version).toBe(SAVE_VERSION);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });

  it('refuses wax and husks of the wrong shape', () => {
    const fresh = initialState();
    const held = '1,0';
    const theirs = Object.entries(fresh.map.cells).find(([, c]) => c.side === 'shell')![0];
    const husks = { next: 10, flying: [], demons: {} };
    const wrong: unknown[] = [
      // Wax below 0, wax of no amount, wax on her ground and off the map.
      { ...fresh, wax: { [held]: -1 } },
      { ...fresh, wax: { [held]: '3' } },
      { ...fresh, wax: { [theirs]: 40 } },
      { ...fresh, wax: { nowhere: 40 } },
      { ...fresh, wax: undefined },
      { ...fresh, husks: { ...husks, next: Number.NaN } },
      { ...fresh, husks: { ...husks, flying: [{ target: 'nowhere', left: 1 }] } },
      { ...fresh, husks: { ...husks, flying: [{ target: held, left: -1 }] } },
      // A husk from no cell, a demon's spell on no cell.
      { ...fresh, husks: { ...husks, flying: [{ target: held, left: 1, from: 'nowhere' }] } },
      { ...fresh, husks: { ...husks, demons: { nowhere: 5 } } },
    ];
    for (const [i, state] of wrong.entries()) {
      const text = JSON.stringify({ format: 'hive', version: SAVE_VERSION, revision: 1, savedAt: 0, state: encode(state) });
      expect(createSaveStore(fakeStorage()).importText(text), `${i}`).toEqual({ ok: false, refusal: 'unreadable' });
    }
  });
});
