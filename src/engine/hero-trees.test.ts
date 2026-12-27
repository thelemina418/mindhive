/** The Heroes kept from hive to hive (spec 09, Heroes; #538): won by items, grown with royal jelly, planned for the next hive. */
import { describe, expect, it } from 'vitest';
import { abilitiesOf, bringsItem, heroesWon, initialState, itemsOwed, leadsNext, permits, reliquaryLine, swarm, TUNING, type GameState, type Intent } from './engine';
import { reliquariesNow } from './reliquaries';
import { acted } from './cadence.test-helper';
import { allWon } from './heroes.test-helper';
import { crafted } from './ground.test-helper';
import { D, toNumber } from './num';
import type { ShellId } from './shells';

const fell = (...shells: ShellId[]) => shells.map((shell) => ({ shell, vows: {}, credited: 0 }));
/** On Lilith, the gate passed, with `jelly`, a reliquary taken on each of `taken`. */
const at = (jelly = 0, ...taken: ShellId[]): GameState => {
  const s = crafted({}, 200);
  return { ...s, jelly: D(jelly), ladder: { ...s.ladder, defeats: fell('propylaia'), reliquaries: Object.fromEntries(taken.map((id) => [id, [0]])) } };
};
const pick = (hero: 'warrior' | 'architect' | 'matriarch'): Intent & { at: number } => ({ type: 'pickItem', hero, at: 0 });
const TREE = TUNING.heroes.tree;

describe('winning a Hero', () => {
  it('picks one item of three once the gate is passed, and no more until another is found', () => {
    expect(itemsOwed(initialState(0))).toBe(0);
    expect(permits(initialState(0), pick('warrior'))).toEqual({ refused: true });
    const s = acted(at(), pick('matriarch'));
    expect(heroesWon(s)).toEqual(['matriarch']);
    expect(permits(s, pick('warrior'))).toEqual({ refused: true });
  });

  it('finds another with the first reliquary taken on each shell after: two shells win all three', () => {
    const one = acted(at(0, 'lilith'), pick('warrior'));
    expect(itemsOwed(one)).toBe(1);
    expect(permits(one, pick('warrior'))).toEqual({ refused: true });
    expect(heroesWon(acted(one, pick('architect')))).toEqual(['warrior', 'architect']);
    // The last has nothing to pick between, so it is won as it is found.
    expect(heroesWon(at(0, 'lilith', 'gamaliel'))).toEqual(['warrior', 'architect', 'matriarch']);
    expect(itemsOwed(at(0, 'lilith', 'gamaliel'))).toBe(0);
  });

  it('is said by the reliquary that would bring one', () => {
    const s = at();
    const key = reliquariesNow(s)[0]!;
    expect(bringsItem(s)).toBe(true);
    expect(reliquaryLine(s, key)).toMatch(/ royal jelly and a Hero’s item$/);
    expect(reliquaryLine(at(0, 'lilith'), reliquariesNow(s)[1]!)).toMatch(/ royal jelly$/);
  });
});

describe('growing a Hero’s tree', () => {
  type Ability = 'warCry' | 'quarry' | 'charge' | 'keystone';
  const buys = (ability: Ability) => ({ type: 'growHero', hero: 'warrior', grows: { kind: 'ability', ability }, at: 0 }) as const;
  const upgrades = (ability: Ability, form: 'first' | 'second') => ({ type: 'growHero', hero: 'warrior', grows: { kind: 'upgrade', ability, form }, at: 0 }) as const;
  const slot = { type: 'growHero', hero: 'warrior', grows: { kind: 'slot' }, at: 0 } as const;

  it('starts with two abilities, and buys the third, each upgrade and the third slot in jelly', () => {
    const s = acted(at(100), pick('warrior'));
    expect(abilitiesOf(s.heroes.trees.warrior, 'warrior')).toEqual(['warCry', 'quarry']);
    for (const early of [slot, upgrades('charge', 'first'), buys('quarry')]) expect(permits(s, early)).toEqual({ refused: true });
    const one = acted(s, upgrades('warCry', 'second'));
    expect(toNumber(one.jelly)).toBe(100 - TREE.upgrade);
    expect(permits(one, upgrades('warCry', 'second'))).toEqual({ refused: true });
    const all = acted(one, upgrades('warCry', 'first'), buys('charge'), slot);
    expect(toNumber(all.jelly)).toBe(100 - 2 * TREE.upgrade - TREE.ability - TREE.slot);
    for (const again of [slot, buys('charge'), upgrades('warCry', 'first'), buys('keystone')]) expect(permits(all, again)).toEqual({ refused: true });
  });

  it('is refused past the jelly held, and for a Hero not won', () => {
    expect(permits(acted(at(TREE.ability - 1), pick('warrior')), buys('charge'))).toEqual({ refused: true });
    expect(permits(at(100), buys('charge'))).toEqual({ refused: true });
  });

  it('allows a hive what is grown, and nothing more', () => {
    const s = acted(at(TREE.upgrade), pick('warrior'), upgrades('warCry', 'first'));
    const lead = (...slots: ['warCry' | 'quarry' | 'charge', 'plain' | 'first' | 'second'][]) => permits(s, { type: 'lead', hero: 'warrior', slots: slots.map(([ability, form]) => ({ ability, form })) });
    expect(lead(['warCry', 'first'], ['quarry', 'plain'])).toBe(true);
    expect(lead(['warCry', 'second'])).toEqual({ refused: true });
    expect(lead(['charge', 'plain'])).toEqual({ refused: true });
  });

  it('gives an upgrade to the hive under way, but not to an ability while it acts', () => {
    const slots = (a: 'plain' | 'first', b: 'plain' | 'first') => [{ ability: 'warCry', form: a }, { ability: 'quarry', form: b }] as const;
    const began = acted(at(20), pick('warrior'), { type: 'lead', hero: 'warrior', slots: slots('plain', 'plain'), at: 0 }, { type: 'setOff', ability: 'warCry', cell: null, at: 0 }, upgrades('warCry', 'first'), upgrades('quarry', 'first'));
    const s = { ...began, hive: { ...began.hive, played: 600 } };
    expect(permits(s, { type: 'lead', hero: 'warrior', slots: slots('first', 'plain') })).toEqual({ refused: true });
    const given = acted(s, { type: 'lead', hero: 'warrior', slots: slots('plain', 'first'), at: 0 });
    expect(given.hero!.slots).toEqual(slots('plain', 'first'));
    expect(given.hero!.uses).toEqual(s.hero!.uses);
    // What it was given stays to the swarm.
    expect(permits(given, { type: 'lead', hero: 'warrior', slots: slots('plain', 'plain') })).toEqual({ refused: true });
  });

  it('fills a slot left empty in the hive under way, which goes on with what it has set off', () => {
    const began = acted(at(5), pick('warrior'), { type: 'lead', hero: 'warrior', slots: [{ ability: 'warCry', form: 'plain' }], at: 0 }, { type: 'setOff', ability: 'warCry', cell: null, at: 0 });
    const s = { ...began, hive: { ...began.hive, played: 600 } };
    expect(permits(s, { type: 'lead', hero: 'warrior', slots: [{ ability: 'quarry', form: 'plain' }, { ability: 'warCry', form: 'plain' }] })).toEqual({ refused: true });
    const filled = acted(s, { type: 'lead', hero: 'warrior', slots: [{ ability: 'warCry', form: 'plain' }, { ability: 'quarry', form: 'plain' }], at: 0 });
    expect(filled.hero!.uses).toEqual(s.hero!.uses);
    expect(filled.hero!.slots).toHaveLength(2);
    expect(filled.hive.brood).toBe(s.hive.brood);
  });
});

describe('the Hero planned for the next hive', () => {
  const s = (() => {
    const t = allWon(at());
    const led = acted(t, { type: 'lead', hero: 'warrior', slots: [{ ability: 'warCry', form: 'first' }], at: 0 });
    return { ...led, hive: { ...led.hive, played: 600 } };
  })();
  const plan = { type: 'planHero', hero: 'architect', slots: [{ ability: 'keystone', form: 'second' }], at: 0 } as const;

  it('leads it at the swarm, and this one keeps its own until then', () => {
    const planned = acted(s, plan);
    expect(planned.hero).toEqual(s.hero);
    const next = swarm(planned);
    expect(next.hero).toEqual({ id: 'architect', slots: plan.slots, uses: {}, own: null });
    expect(next.heroes.next).toBeNull();
  });

  it('is whoever leads this one while none is planned, so planning the same is refused', () => {
    expect(leadsNext(s)).toEqual({ id: 'warrior', slots: s.hero!.slots });
    expect(permits(s, { type: 'planHero', hero: 'warrior', slots: s.hero!.slots })).toEqual({ refused: true });
    expect(swarm(s).hero!.slots).toEqual(s.hero!.slots);
  });

  it('goes on with only what its tree has grown, where a hive before the trees had more', () => {
    const old = { ...s, heroes: { ...initialState(0).heroes, picked: ['warrior' as const] } };
    expect(swarm({ ...old, hero: { ...old.hero!, slots: [{ ability: 'charge', form: 'second' }, { ability: 'warCry', form: 'first' }] } }).hero!.slots).toEqual([{ ability: 'warCry', form: 'plain' }]);
  });
});
