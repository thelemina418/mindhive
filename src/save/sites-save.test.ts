import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { advanceTo, initialState, type GameState } from '../engine/engine';
import { acted, habited } from '../engine/cadence.test-helper';
import { focusingPlaced, placed } from '../engine/saved.test-helper';
import { fakeStorage, KEY, pushedBack } from './store.test-helper';

const MIN = 60_000;

/** `state` as version 12 saved it: a build plan at its `next` kind in place of the sites and the Temenos mark, and the Build plan's Grimoire entry read. */
const v12 = (state: GameState, next = 1): string => {
  const { sites: _, temenos: __, ...rest } = state;
  const grimoire = { ...state.grimoire, seen: [...state.grimoire.seen, 'Build plan'] };
  return JSON.stringify({ format: 'hive', version: 12, revision: 1, savedAt: 0, state: encode({ ...rest, buildPlan: { kinds: ['comb', 'fort', 'comb'], next }, grimoire }) });
};

/** A first session played out with a comb standing on the Heart's ring, ended and dismissed, and a point bought. */
const tended = (): GameState =>
  acted(advanceTo(focusingPlaced(habited(), [['comb', '0,1']], 50), 50 * MIN), { type: 'endFocus', at: 50 * MIN }, { type: 'dismiss', at: 50 * MIN }, { type: 'buyPoint', at: 50 * MIN });

describe('version 13 of the save: placement and sites (spec 04, Placement and sites)', () => {
  it('migrates a version 12 save to its buildings kept, no sites, no Temenos mark, and the plan dropped', () => {
    const state = tended();
    const loaded = createSaveStore(fakeStorage({ [KEY]: v12(state, 2) })).load()!;
    expect(loaded.buildings).toEqual({ '0,1': 'comb' });
    expect(loaded.sites).toEqual({});
    expect(loaded.temenos).toBe('none');
    expect('buildPlan' in loaded).toBe(false);
    expect(loaded.grimoire.seen).not.toContain('Build plan');
    // Version 15 keeps no cell levels, nor version 16 the builders working at a building.
    expect(loaded).toEqual(pushedBack({ ...state, levels: {}, hive: { ...state.hive, raising: false } }));
  });

  it('round-trips sites and the Temenos mark exactly, and writes the version now', () => {
    const state = { ...placed(tended(), [['comb', '9,0']], 50 * MIN), temenos: 'unspent' as const };
    expect(state.sites).toEqual({ '9,0': 'comb' });
    const text = createSaveStore(fakeStorage()).exportText(state);
    expect(JSON.parse(text).version).toBe(19);
    expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: true, state });
  });

  it('refuses sites or a Temenos mark of the wrong shape', () => {
    const fresh = initialState(0, 'lilith');
    const wrong: GameState[] = [
      { ...fresh, sites: { '99,99': 'comb' } },
      { ...fresh, sites: { '1,0': 'tower' as never } },
      // Never on the Heart, nor where a building stands.
      { ...fresh, sites: { '0,0': 'comb' } },
      { ...fresh, buildings: { '1,0': 'comb' }, sites: { '1,0': 'comb' } },
      { ...fresh, sites: undefined as never },
      { ...fresh, temenos: 'maybe' as never },
    ];
    for (const state of wrong) {
      const text = JSON.stringify({ format: 'hive', version: 13, revision: 1, savedAt: 0, state: encode(state) });
      expect(createSaveStore(fakeStorage()).importText(text)).toEqual({ ok: false, refusal: 'unreadable' });
    }
    // A site on the shell's ground is a site's own.
    const text = JSON.stringify({ format: 'hive', version: 13, revision: 1, savedAt: 0, state: encode({ ...fresh, sites: { '9,0': 'comb' } }) });
    expect(createSaveStore(fakeStorage()).importText(text)).toMatchObject({ ok: true });
  });
});
