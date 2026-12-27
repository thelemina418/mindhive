import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import type { GameState, HeroAbilityId } from '../engine/engine';
import { crafted } from '../engine/ground.test-helper';
import { saved } from '../engine/saved.test-helper';
import { fakeStorage, KEY } from './store.test-helper';

const text = (state: unknown, version: number): string => JSON.stringify({ format: 'hive', version, revision: 1, savedAt: 0, state: encode(state as GameState) });

/** An Architect with a Sanctuary acting and a Raising day cooling down, whose Work stands uncounted. */
const architect = {
  id: 'architect',
  slots: [{ ability: 'sanctuary' as HeroAbilityId, form: 'first' }, { ability: 'raisingDay' as HeroAbilityId, form: 'second' }],
  uses: { sanctuary: { cells: ['1,0'], left: 812, wait: 2300.25 }, raisingDay: { cells: ['0,1'], left: 0, wait: 40.5 } },
  own: '0,1',
};

describe('version 49 of the save: the Hero (spec 09, Heroes; #537)', () => {
  it('gives an older hive none, and leaves all the rest as it was', () => {
    const { hero: _, ...v48 } = saved(50);
    expect(createSaveStore(fakeStorage({ [KEY]: text(v48, 48) })).load()).toEqual(saved(50));
  });

  it('keeps what acts and what cools down across a save and a load', () => {
    const store = createSaveStore(fakeStorage());
    const s = { ...crafted({}), hero: architect } as GameState;
    expect(store.importText(store.exportText(s))).toEqual({ ok: true, state: s });
  });

  it('refuses one that makes no sense', () => {
    const use = architect.uses.sanctuary;
    const refused = {
      'of no kind': { ...architect, id: 'oracle' },
      'with a slot empty': { ...architect, slots: architect.slots.slice(1), uses: {} },
      'with another Hero’s ability': { ...architect, slots: [architect.slots[1], { ability: 'warCry', form: 'plain' }], uses: {} },
      'on no cell': { ...architect, uses: { sanctuary: { ...use, cells: ['nowhere'] } } },
      'less than no time left': { ...architect, uses: { sanctuary: { ...use, left: -1 } } },
      'using an ability in no slot': { ...architect, uses: { keystone: use } },
      missing: undefined,
    };
    for (const [name, hero] of Object.entries(refused)) expect(createSaveStore(fakeStorage()).importText(text({ ...crafted({}), hero }, SAVE_VERSION)).ok, name).toBe(false);
  });
});
