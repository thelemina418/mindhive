import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import type { GameState } from '../engine/engine';
import { crafted } from '../engine/ground.test-helper';
import { saved } from '../engine/saved.test-helper';
import { fakeStorage, KEY } from './store.test-helper';

const text = (state: unknown, version: number): string => JSON.stringify({ format: 'hive', version, revision: 1, savedAt: 0, state: encode(state as GameState) });

describe('version 46 of the save: the Works (spec 09, Works; #536)', () => {
  it('gives an older save none, and leaves all the rest as it was', () => {
    const { groundworks: _, ...v45 } = saved(50);
    const { works: _none, ...tally } = v45.hive.tally;
    expect(createSaveStore(fakeStorage({ [KEY]: text({ ...v45, hive: { ...v45.hive, tally } }, 45) })).load()).toEqual(saved(50));
  });

  const one = (groundworks: unknown): unknown => ({ ...crafted({}), groundworks });

  it('keeps one standing and one under way across a save and a load', () => {
    const store = createSaveStore(fakeStorage());
    const s = one({ '1,0': { kind: 'granary', work: 12.5, stands: false }, '0,1': { kind: 'yard', work: 0, stands: true } }) as GameState;
    expect(store.importText(store.exportText(s))).toEqual({ ok: true, state: s });
  });

  it('refuses one that makes no sense', () => {
    const good = { kind: 'granary', work: 0, stands: true };
    const refused = { 'on the Heart': { '0,0': good }, 'on no cell': { nowhere: good }, 'on ground the shell holds': { '5,0': good }, 'of no kind': { '1,0': { ...good, kind: 'tower' } }, 'less than none built': { '1,0': { ...good, work: -1 } } };
    for (const [name, g] of Object.entries(refused)) expect(createSaveStore(fakeStorage()).importText(text(one(g), SAVE_VERSION)).ok, name).toBe(false);
  });
});
