import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { importBuilt } from './built-import';
import { advanceTo, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { acted } from '../engine/cadence.test-helper';
import { lastCell } from '../engine/ground.test-helper';
import { BUILT_V30, fakeStorage } from './store.test-helper';

const MIN = 60_000;
const AT = 15 * MIN;

/** Lilith fallen in a 15-minute session, its report dismissed, the hive swarmed, and Fecund and Temenos bought: in the bivouac. */
const crowned = (): GameState => {
  const s = acted(advanceTo(lastCell(), 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
  const b = acted(advanceTo(s, AT), { type: 'endFocus', at: AT }, { type: 'dismiss', at: AT }, { type: 'swarm', at: AT });
  // More jelly than one defeat pays: Temenos costs 20.
  return acted({ ...b, jelly: D(30) }, { type: 'buyPower', power: 'fecund', at: AT }, { type: 'buyPower', power: 'temenos', at: AT });
};

const saved = (state: GameState) => JSON.stringify({ format: 'hive', version: 9, revision: 1, savedAt: 0, state: encode(state) });

describe('version 9 of the save: the Queen powers', () => {
  it('keeps the powers across a reload, in the bivouac and in the attempt after', () => {
    const b = crowned();
    expect(b.queen).toEqual({ fecund: 1, viaticum: 0, quickening: 0, temenos: 1 });
    const store = createSaveStore(fakeStorage());
    expect(store.importText(store.exportText(b))).toEqual({ ok: true, state: b });
    const left = acted(b, { type: 'leaveBivouac', at: AT });
    expect(store.importText(store.exportText(left))).toEqual({ ok: true, state: left });
  });

  it('refuses a power missing, a level not whole, or a power held past its levels', () => {
    const b = crowned();
    const wrong: GameState[] = [
      { ...b, queen: undefined as never },
      { ...b, queen: { fecund: 1, viaticum: 0, quickening: 0 } as never },
      { ...b, queen: { ...b.queen, fecund: 1.5 } },
      { ...b, queen: { ...b.queen, viaticum: -1 } },
      { ...b, queen: { ...b.queen, temenos: 2 } },
    ];
    for (const state of wrong) expect(createSaveStore(fakeStorage()).importText(saved(state))).toEqual({ ok: false, refusal: 'unreadable' });
  });

  it('imports a built save with no Queen powers', () => {
    expect(importBuilt(JSON.parse(BUILT_V30)).queen).toEqual({ fecund: 0, viaticum: 0, quickening: 0, temenos: 0 });
  });
});
