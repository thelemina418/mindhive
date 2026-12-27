import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import type { GameState, HeroAbilityId } from '../engine/engine';
import { D, toNumber } from '../engine/num';
import { NO_HEROES, type Heroes } from '../engine/state';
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

describe('version 51 of the save: two abilities from the start, and upgrades by themselves', () => {
  it('pays back a second ability bought, and keeps both upgrades of a fork', () => {
    const bare = { abilities: [], forks: [], slot: false };
    const heroes = { picked: ['warrior', 'architect'], trees: { warrior: { abilities: ['quarry', 'charge'], forks: ['warCry'], slot: true }, architect: { ...bare, abilities: ['keystone'] }, matriarch: bare }, next: null };
    const back = createSaveStore(fakeStorage({ [KEY]: text({ ...crafted({}), jelly: D(3), heroes }, 50) })).load()!;
    expect(toNumber(back.jelly)).toBe(8);
    expect(back.heroes.trees).toEqual({
      warrior: { abilities: ['charge'], upgrades: [{ ability: 'warCry', form: 'first' }, { ability: 'warCry', form: 'second' }], slot: true },
      architect: { abilities: ['keystone'], upgrades: [], slot: false },
      matriarch: { abilities: [], upgrades: [], slot: false },
    });
  });
});

describe('version 50 of the save: the Heroes won and their trees (#538)', () => {
  it('counts the Hero that leads a version 49 hive as won, and leaves it as it is', () => {
    const { heroes: _, ...v49 } = { ...saved(50), hero: { ...architect, uses: {}, own: null } };
    const back = createSaveStore(fakeStorage({ [KEY]: text(v49, 49) })).load();
    expect(back!.hero).toEqual({ ...architect, uses: {}, own: null });
    expect(back!.heroes).toEqual({ ...NO_HEROES, picked: ['architect'] });
  });

  it('keeps what is won, grown and planned across a save and a load', () => {
    const store = createSaveStore(fakeStorage());
    const heroes: Heroes = { picked: ['matriarch'], trees: { ...NO_HEROES.trees, matriarch: { abilities: ['stillness'], upgrades: [{ ability: 'highSummer', form: 'second' }], slot: false } }, next: { id: 'matriarch', slots: [{ ability: 'highSummer', form: 'second' }] } };
    const s: GameState = { ...crafted({}), heroes };
    expect(store.importText(store.exportText(s))).toEqual({ ok: true, state: s });
  });
});

describe('version 49 of the save: the Hero (spec 09, Heroes; #537)', () => {
  it('gives an older hive none, and leaves all the rest as it was', () => {
    const { hero: _, heroes: _none, ...v48 } = saved(50);
    expect(createSaveStore(fakeStorage({ [KEY]: text(v48, 48) })).load()).toEqual(saved(50));
  });

  it('keeps what acts and what cools down across a save and a load', () => {
    const store = createSaveStore(fakeStorage());
    const s = { ...crafted({}), hero: architect } as GameState;
    expect(store.importText(store.exportText(s))).toEqual({ ok: true, state: s });
  });

  it('refuses what is kept of the Heroes where it makes no sense', () => {
    const good = crafted({}).heroes;
    const warrior = good.trees.warrior;
    const refused = {
      missing: undefined,
      'one picked twice': { ...good, picked: ['warrior', 'warrior'] },
      'a tree short': { ...good, trees: { warrior, architect: warrior } },
      'an ability it starts with grown': { ...good, trees: { ...good.trees, warrior: { ...warrior, abilities: ['quarry'] } } },
      'another Hero’s upgrade': { ...good, trees: { ...good.trees, warrior: { ...warrior, upgrades: [{ ability: 'keystone', form: 'first' }] } } },
      'an upgrade of no kind': { ...good, trees: { ...good.trees, warrior: { ...warrior, upgrades: [{ ability: 'warCry', form: 'plain' }] } } },
      'one planned with no ability': { ...good, next: { id: 'warrior', slots: [] } },
    };
    expect(createSaveStore(fakeStorage()).importText(text({ ...crafted({}), heroes: good }, SAVE_VERSION)).ok).toBe(true);
    for (const [name, heroes] of Object.entries(refused)) expect(createSaveStore(fakeStorage()).importText(text({ ...crafted({}), heroes }, SAVE_VERSION)).ok, name).toBe(false);
  });

  it('refuses one that makes no sense', () => {
    const use = architect.uses.sanctuary;
    const refused = {
      'of no kind': { ...architect, id: 'oracle' },
      'with no ability': { ...architect, slots: [], uses: {} },
      'with another Hero’s ability': { ...architect, slots: [architect.slots[1], { ability: 'warCry', form: 'plain' }], uses: {} },
      'on no cell': { ...architect, uses: { sanctuary: { ...use, cells: ['nowhere'] } } },
      'less than no time left': { ...architect, uses: { sanctuary: { ...use, left: -1 } } },
      'using an ability in no slot': { ...architect, uses: { keystone: use } },
      missing: undefined,
    };
    for (const [name, hero] of Object.entries(refused)) expect(createSaveStore(fakeStorage()).importText(text({ ...crafted({}), hero }, SAVE_VERSION)).ok, name).toBe(false);
  });
});
