import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { SAVE_VERSION } from './migrations';
import type { GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { saved } from '../engine/saved.test-helper';
import { fakeStorage } from './store.test-helper';

/** A first session played out and dismissed, a point bought, an armoury standing on 0,1 with a champion trained and a level ordered, and a lodge site on 9,0: in tending. */
const tended = (): GameState => {
  const s = saved(50);
  const at = s.clock!;
  return acted(s, { type: 'buyPropolis', at }, { type: 'place', kind: 'armoury', cell: '0,1', at }, { type: 'place', kind: 'lodge', cell: '9,0', at }, { type: 'train', at }, { type: 'orderLevel', cell: '0,1', at });
};

describe('buildings on points in the save (#342)', () => {
  it('writes at the version now, and round-trips building levels, the build-up order, the training and champions exactly', () => {
    const state = acted(tended(), { type: 'setTraining', on: false, at: tended().clock! });
    expect(state.hive.champions).toBe(1);
    expect(state.orders.buildUp).toEqual(['0,1']);
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(JSON.parse(text).version).toBe(SAVE_VERSION);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });
});
