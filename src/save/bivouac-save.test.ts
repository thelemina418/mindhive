import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { importBuilt } from './built-import';
import { advanceTo, type GameState } from '../engine/engine';
import { acted } from '../engine/cadence.test-helper';
import { lastCell } from '../engine/ground.test-helper';
import { BUILT_V30, fakeStorage } from './store.test-helper';

const MIN = 60_000;

/** Lilith fallen in a 15-minute session, its report dismissed, and the hive swarmed: in the bivouac, Gamaliel chosen. */
const inBivouac = (): GameState => {
  const s = acted(advanceTo(lastCell(), 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
  return acted(advanceTo(s, 15 * MIN), { type: 'endFocus', at: 15 * MIN }, { type: 'dismiss', at: 15 * MIN }, { type: 'swarm', at: 15 * MIN });
};

const saved = (state: GameState) => JSON.stringify({ format: 'hive', version: 9, revision: 1, savedAt: 0, state: encode(state) });

describe('version 9 of the save: the bivouac', () => {
  it('round-trips a game in the bivouac, and one out of it', () => {
    const b = inBivouac();
    expect(b.bivouac).toEqual({ shell: 'gamaliel', vows: [] });
    const store = createSaveStore(fakeStorage());
    expect(store.importText(store.exportText(b))).toEqual({ ok: true, state: b });
    const left = acted(b, { type: 'leaveBivouac', at: 15 * MIN });
    expect(store.importText(store.exportText(left))).toEqual({ ok: true, state: left });
  });

  it('refuses a bivouac off the ladder, on another shell than the map’s, or with vows not listed', () => {
    const b = inBivouac();
    const wrong: GameState[] = [
      { ...b, bivouac: undefined as never },
      { ...b, bivouac: { shell: 'choronzon' as never, vows: [] } },
      { ...b, bivouac: { shell: 'lilith', vows: [] } },
      { ...b, bivouac: { shell: 'gamaliel', vows: [3 as never] } },
      { ...b, bivouac: { shell: 'gamaliel' } as never },
      { ...b, bivouac: 'gamaliel' as never },
    ];
    for (const state of wrong) expect(createSaveStore(fakeStorage()).importText(saved(state))).toEqual({ ok: false, refusal: 'unreadable' });
  });

  it('starts a built save’s import outside the bivouac', () => {
    expect(importBuilt(JSON.parse(BUILT_V30)).bivouac).toBeNull();
  });
});
