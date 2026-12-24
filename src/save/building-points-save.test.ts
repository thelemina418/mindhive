import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { SAVE_VERSION } from './migrations';
import type { GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { saved } from '../engine/saved.test-helper';
import { fakeStorage } from './store.test-helper';

/** A first session played out and dismissed, a point bought, a lodge standing on 0,1 with a level ordered, and a lodge site on 9,0: in tending. */
const tended = (): GameState => {
  const s = saved(50);
  const at = s.clock!;
  return acted(s, { type: 'buyPropolis', at }, { type: 'place', kind: 'lodge', cell: '0,1', at }, { type: 'place', kind: 'lodge', cell: '9,0', at }, { type: 'orderLevel', cell: '0,1', at });
};

describe('buildings on points in the save (#342)', () => {
  it('writes at the version now, and round-trips building levels and the build-up order exactly', () => {
    const state = tended();
    expect(state.orders.buildUp).toEqual(['0,1']);
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(JSON.parse(text).version).toBe(SAVE_VERSION);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });
});
