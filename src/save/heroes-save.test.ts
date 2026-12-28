import { describe, expect, it } from 'vitest';
import { createSaveStore } from './store';
import { encode } from './codec';
import { SAVE_VERSION } from './migrations';
import { demonsOf, renown, shellOf, type GameState, type HeroAbilityId } from '../engine/engine';
import { D, toNumber } from '../engine/num';
import { NO_HEROES, type Heroes } from '../engine/state';
import { acted } from '../engine/cadence.test-helper';
import { allWon } from '../engine/heroes.test-helper';
import { crafted } from '../engine/ground.test-helper';
import { saved } from '../engine/saved.test-helper';
import { fakeStorage, KEY } from './store.test-helper';

const text = (state: unknown, version: number): string => JSON.stringify({ format: 'hive', version, revision: 1, savedAt: 0, state: encode(state as GameState) });

/** `s` led by a Matriarch whose Lullaby acts on `demon`. */
const lulledBy = (s: GameState, demon: string): GameState => {
  const met = { ...allWon(s), ladder: { ...s.ladder, defeats: [{ shell: 'propylaia' as const, vows: {}, credited: 0 }] } };
  return acted(met, { type: 'lead', hero: 'matriarch', slots: [{ ability: 'lullaby', form: 'plain' }], at: 0 }, { type: 'setOff', ability: 'lullaby', cell: demon, at: 0 });
};

/** An Architect with a Sanctuary acting and a Raising day cooling down, whose Work stands uncounted. */
const architect = {
  id: 'architect',
  slots: [{ ability: 'sanctuary' as HeroAbilityId, form: 'first' }, { ability: 'raisingDay' as HeroAbilityId, form: 'second' }],
  uses: { sanctuary: { cells: ['1,0'], left: 812, wait: 2300.25 }, raisingDay: { cells: ['0,1'], left: 0, wait: 40.5 } },
  own: '0,1',
};

describe('version 52 of the save: a Hero grows by renown', () => {
  it('pays back the jelly its tree cost, begins the trees again, and counts each shell past the gate for every Hero', () => {
    const s = saved(50);
    const trees = { warrior: { abilities: ['charge'], upgrades: [{ ability: 'warCry', form: 'first' }], slot: true }, architect: { abilities: [], upgrades: [{ ability: 'sanctuary', form: 'first' }], slot: false }, matriarch: { abilities: [], upgrades: [], slot: false } };
    const v51 = {
      ...s,
      jelly: D(1),
      ladder: { ...s.ladder, defeats: [{ shell: 'propylaia', vows: {}, credited: 0 }, { shell: 'lilith', vows: {}, credited: 5 }] },
      heroes: { picked: ['warrior', 'architect'], trees, next: { id: 'warrior', slots: [{ ability: 'warCry', form: 'first' }, { ability: 'charge', form: 'plain' }] } },
      hero: { ...architect, uses: { sanctuary: { cells: ['1,0'], left: 812, wait: 2300 } } },
    };
    const back = createSaveStore(fakeStorage({ [KEY]: text(v51, 51) })).load()!;
    // The Warrior's 10, 5 and 25, and the Architect's 5.
    expect(toNumber(back.jelly)).toBe(46);
    expect(back.heroes).toEqual({ ...NO_HEROES, picked: ['warrior', 'architect'], next: { id: 'warrior', slots: [{ ability: 'warCry', form: 'plain' }, { ability: 'quarry', form: 'plain' }] } });
    expect(back.ladder.defeats.map((d) => d.hero)).toEqual([undefined, 'every']);
    for (const hero of ['warrior', 'architect', 'matriarch'] as const) expect(renown(back, hero)).toBe(2);
    // The hive under way goes on with what its Hero starts with, and what it had set off.
    expect(back.hero).toEqual({ id: 'architect', slots: [{ ability: 'movingDay', form: 'plain' }, { ability: 'sanctuary', form: 'plain' }], uses: { sanctuary: { cells: ['1,0'], left: 812, wait: 2300 } } });
  });

  it('refuses a defeat led by no Hero of the ladder’s', () => {
    const s = crafted({});
    const fell = (hero: string) => ({ ...s, ladder: { ...s.ladder, defeats: [{ shell: 'lilith', vows: {}, credited: 0, hero }] } });
    expect(createSaveStore(fakeStorage()).importText(text(fell('matriarch'), SAVE_VERSION)).ok).toBe(true);
    expect(createSaveStore(fakeStorage()).importText(text(fell('oracle'), SAVE_VERSION)).ok).toBe(false);
  });
});

describe('version 51 of the save: two abilities from the start, and upgrades by themselves', () => {
  it('pays back a second ability bought; the rest of what a tree cost comes back at version 52', () => {
    const bare = { abilities: [], forks: [], slot: false };
    const heroes = { picked: ['warrior', 'architect'], trees: { warrior: { abilities: ['quarry', 'charge'], forks: ['warCry'], slot: true }, architect: { ...bare, abilities: ['keystone'] }, matriarch: bare }, next: null };
    const back = createSaveStore(fakeStorage({ [KEY]: text({ ...crafted({}), jelly: D(3), heroes }, 50) })).load()!;
    // 3, the 5 of a second ability, then the third ability's 10 twice, two upgrades of 5 and the slot's 25.
    expect(toNumber(back.jelly)).toBe(3 + 5 + 20 + 10 + 25);
    expect(back.heroes.trees).toEqual(NO_HEROES.trees);
  });
});

describe('version 50 of the save: the Heroes won and their trees (#538)', () => {
  it('counts the Hero that leads a version 49 hive as won, with the abilities it starts with', () => {
    const { heroes: _, ...v49 } = { ...saved(50), hero: { ...architect, uses: {} } };
    const back = createSaveStore(fakeStorage({ [KEY]: text(v49, 49) })).load();
    expect(back!.hero).toEqual({ id: 'architect', slots: [{ ability: 'movingDay', form: 'plain' }, { ability: 'sanctuary', form: 'plain' }], uses: {} });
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
    const now = { id: 'architect', slots: [{ ability: 'sanctuary', form: 'first' }, { ability: 'movingDay', form: 'second' }], uses: { sanctuary: { cells: ['1,0'], left: 812, wait: 2300.25 }, movingDay: { cells: [], left: 0, wait: 40.5 } } };
    const s = { ...crafted({}), hero: now } as GameState;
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

describe('what the fourth and fifth Hero abilities keep', () => {
  it('comes back: a demon a Lullaby has asleep, and a Work the Lodge doesn’t count', () => {
    const s = crafted({}, 200, 'gamaliel');
    const demon = Object.keys(demonsOf(shellOf(s)))[0]!;
    const kept = { ...lulledBy(s, demon), groundworks: { '1,0': { kind: 'granary' as const, work: 0, stands: true, free: true as const } } };
    const storage = fakeStorage();
    createSaveStore(storage).save(kept);
    const back = createSaveStore(storage).load()!;
    expect(back.map.cells[demon]).toMatchObject({ side: 'shell', asleep: true });
    expect(back.hero).toEqual(kept.hero);
    expect(back.groundworks).toEqual(kept.groundworks);
  });
});
