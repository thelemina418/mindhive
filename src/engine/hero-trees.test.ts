/** The Heroes kept from hive to hive (spec 09, Heroes; #538): met in the story, grown with renown, planned for the next hive. */
import { describe, expect, it } from 'vitest';
import { abilitiesOf, bringsRelic, heroesWon, heroOwed, initialState, leadsNext, permits, reliquaryLine, renown, renownFrom, swarm, TUNING, type GameState, type Intent } from './engine';
import { renownAt } from './hero-trees';
import { defeat } from './ladder';
import { reliquariesNow } from './reliquaries';
import { acted } from './cadence.test-helper';
import { allWon } from './heroes.test-helper';
import { crafted } from './ground.test-helper';
import type { ShellId } from './shells';

const fell = (...shells: ShellId[]) => shells.map((shell) => ({ shell, vow: 0, credited: 0 }));
/** On Lilith, the gate passed, a reliquary taken on each of `taken`. */
const at = (...taken: ShellId[]): GameState => {
  const s = crafted({}, 200);
  return { ...s, openingSeen: true, heroes: initialState(0).heroes, ladder: { ...s.ladder, defeats: fell('propylaia'), reliquaries: Object.fromEntries(taken.map((id) => [id, [0]])) } };
};
/** What the story owes is told: a Hero found joins. */
const meet: Intent & { at: number } = { type: 'hearStory', at: 0 };
const TREE = TUNING.heroes.tree;
/** `s` with each of `shells` banished once by a hive the Warrior led. */
const earned = (s: GameState, ...shells: ShellId[]): GameState => ({ ...s, ladder: { ...s.ladder, defeats: [...s.ladder.defeats, ...shells.map((shell) => ({ shell, vow: 0, credited: 0, hero: 'warrior' as const }))] } });
/** 7 renown for the Warrior: 2, 2 and 3. */
const LED: ShellId[] = ['lilith', 'gamaliel', 'samael'];

describe('meeting a Hero', () => {
  it('brings the Warrior once the gate is passed, to lead at once, and no more until another is found', () => {
    expect(heroOwed(initialState(0))).toBeNull();
    const s = at();
    expect([heroOwed(s), heroesWon(s)]).toEqual(['warrior', []]);
    const met = acted(s, meet);
    expect([heroOwed(met), heroesWon(met)]).toEqual([null, ['warrior']]);
    expect(met.hero).toEqual({ id: 'warrior', slots: [{ ability: 'warCry', form: 'plain' }, { ability: 'quarry', form: 'plain' }], uses: {} });
    expect(permits(met, { type: 'hearStory' })).not.toBe(true);
  });

  it('brings the Architect with the first reliquary past the gate and the Matriarch with one on the next, whoever leads leading on', () => {
    const two = acted(at('lilith'), meet, meet);
    expect(heroesWon(two)).toEqual(['warrior', 'architect']);
    expect([two.hero!.id, two.heroes.next]).toEqual(['warrior', null]);
    expect(heroesWon(acted(at('lilith', 'gamaliel'), meet, meet, meet))).toEqual(['warrior', 'architect', 'matriarch']);
  });

  it('brings one as its hollow is freed where no reliquary was taken there, and none twice', () => {
    const s = acted(at(), meet);
    const freed = { ...s, ladder: { ...s.ladder, defeats: fell('propylaia', 'lilith') } };
    expect(heroOwed(freed)).toBe('architect');
    const both = acted({ ...freed, ladder: { ...freed.ladder, reliquaries: { lilith: [0, 1] } } }, meet);
    expect(heroOwed(both)).toBeNull();
    expect(bringsRelic(freed)).toBe(false);
  });

  it('brings the rest in order to a player who had picked another first', () => {
    const s = at('lilith');
    const had = { ...s, heroes: { ...s.heroes, picked: ['architect' as const] } };
    expect(heroOwed(had)).toBe('warrior');
    expect(heroesWon(acted(had, meet))).toEqual(['architect', 'warrior']);
  });

  it('is said by the reliquary that would bring one', () => {
    const s = at();
    const key = reliquariesNow(s)[0]!;
    expect(bringsRelic(s)).toBe(true);
    expect(reliquaryLine(s, key)).toMatch(/ royal jelly and a Hero’s relic$/);
    expect(reliquaryLine(at('lilith'), reliquariesNow(s)[1]!)).toMatch(/ royal jelly$/);
  });
});

describe('growing a Hero’s tree', () => {
  type Ability = 'warCry' | 'quarry' | 'charge' | 'breach' | 'riposte' | 'keystone';
  const buys = (ability: Ability) => ({ type: 'growHero', hero: 'warrior', grows: { kind: 'ability', ability }, at: 0 }) as const;
  const upgrades = (ability: Ability, form: 'first' | 'second') => ({ type: 'growHero', hero: 'warrior', grows: { kind: 'upgrade', ability, form }, at: 0 }) as const;
  const slot = { type: 'growHero', hero: 'warrior', grows: { kind: 'slot' }, at: 0 } as const;

  it('earns a Hero renown for each shell a hive it leads banishes, once a shell, more up the ladder', () => {
    const s = acted(at(), meet, { type: 'lead', hero: 'warrior', slots: [{ ability: 'warCry', form: 'plain' }], at: 0 });
    expect(renown(s, 'warrior')).toBe(0);
    expect(renownFrom(s, 'warrior', 'lilith')).toBe(2);
    const { ladder } = defeat(s);
    expect(ladder.defeats.at(-1)).toMatchObject({ shell: 'lilith', hero: 'warrior' });
    expect(renown({ ...s, ladder }, 'warrior')).toBe(2);
    expect(renown({ ...s, ladder }, 'architect')).toBe(0);
    expect(renownAt(ladder.defeats, 1)).toEqual({ hero: 'warrior', renown: 2 });
    // Banished again, the shell gives the same Hero nothing, and another its own.
    const again = [...ladder.defeats, ladder.defeats.at(-1)!];
    expect(renownAt(again, 2)).toBeNull();
    expect(renown({ ...s, ladder: { ...ladder, defeats: again } }, 'warrior')).toBe(2);
    expect(renownFrom({ ladder }, 'architect', 'lilith')).toBe(2);
    expect((['propylaia', 'lilith', 'gamaliel', 'samael', 'thagirion', 'thaumiel'] as const).map((shell) => renownFrom(s, 'warrior', shell))).toEqual([1, 2, 2, 3, 4, 7]);
  });

  it('earns none where no Hero led', () => {
    expect(renownAt(at().ladder.defeats, 0)).toBeNull();
    expect(defeat(at()).ladder.defeats.at(-1)).not.toHaveProperty('hero');
  });

  it('opens over several shells: no Hero in full before the tenth it leads', () => {
    const all = 10 * TREE.upgrade + TREE.abilities.reduce((n, p) => n + p, 0) + TREE.slot;
    expect(all).toBe(36);
    const climb: ShellId[] = ['lilith', 'gamaliel', 'samael', 'aarab-zaraq', 'thagirion', 'golachab', 'ghagsheblah', 'choronzon', 'satariel', 'ghagiel'];
    expect(renown(earned(at(), ...climb.slice(0, -1)), 'warrior')).toBeLessThan(all);
    expect(renown(earned(at(), ...climb), 'warrior')).toBeGreaterThanOrEqual(all);
  });

  it('starts with two abilities, and buys the third, each upgrade and the third slot in renown, never in jelly', () => {
    const s = earned(acted(at(), meet), ...LED, 'aarab-zaraq', 'thagirion');
    expect(abilitiesOf(s.heroes.trees.warrior, 'warrior')).toEqual(['warCry', 'quarry']);
    for (const early of [slot, upgrades('charge', 'first'), buys('quarry')]) expect(permits(s, early)).toEqual({ refused: true });
    const one = acted(s, upgrades('warCry', 'second'));
    expect(renown(one, 'warrior')).toBe(renown(s, 'warrior') - TREE.upgrade);
    expect(one.jelly).toEqual(s.jelly);
    expect(permits(one, upgrades('warCry', 'second'))).toEqual({ refused: true });
    const all = acted(one, upgrades('warCry', 'first'), buys('charge'), slot);
    expect(renown(all, 'warrior')).toBe(renown(s, 'warrior') - 2 * TREE.upgrade - TREE.abilities[0]! - TREE.slot);
    for (const again of [slot, buys('charge'), upgrades('warCry', 'first'), buys('keystone')]) expect(permits(all, again)).toEqual({ refused: true });
  });

  it('asks more for each ability after the third, whichever is bought first', () => {
    const s = earned(acted(at(), meet), ...LED, 'aarab-zaraq', 'thagirion');
    const spent = (g: GameState) => renown(s, 'warrior') - renown(g, 'warrior');
    const one = acted(s, buys('riposte'));
    const two = acted(one, buys('charge'));
    expect([spent(one), spent(two), spent(acted(two, buys('breach')))]).toEqual([3, 7, 12]);
  });

  it('is refused past the renown it has, and for a Hero not won', () => {
    expect(permits(earned(acted(at(), meet), 'lilith'), buys('charge'))).toEqual({ refused: true });
    expect(permits(earned(at(), ...LED), buys('charge'))).toEqual({ refused: true });
  });

  it('allows a hive what is grown, and nothing more', () => {
    const s = acted(earned(at(), 'lilith'), meet, upgrades('warCry', 'first'));
    const lead = (...slots: ['warCry' | 'quarry' | 'charge', 'plain' | 'first' | 'second'][]) => permits(s, { type: 'lead', hero: 'warrior', slots: slots.map(([ability, form]) => ({ ability, form })) });
    expect(lead(['warCry', 'first'], ['quarry', 'plain'])).toBe(true);
    expect(lead(['warCry', 'second'])).toEqual({ refused: true });
    expect(lead(['charge', 'plain'])).toEqual({ refused: true });
  });

  it('gives an upgrade to the hive under way, but not to an ability while it acts', () => {
    const slots = (a: 'plain' | 'first', b: 'plain' | 'first') => [{ ability: 'warCry', form: a }, { ability: 'quarry', form: b }] as const;
    const began = acted(earned(at(), ...LED), meet, { type: 'setOff', ability: 'warCry', cell: null, at: 0 }, upgrades('warCry', 'first'), upgrades('quarry', 'first'));
    const s = { ...began, hive: { ...began.hive, played: 600 } };
    expect(permits(s, { type: 'lead', hero: 'warrior', slots: slots('first', 'plain') })).toEqual({ refused: true });
    const given = acted(s, { type: 'lead', hero: 'warrior', slots: slots('plain', 'first'), at: 0 });
    expect(given.hero!.slots).toEqual(slots('plain', 'first'));
    expect(given.hero!.uses).toEqual(s.hero!.uses);
    // What it was given stays to the swarm.
    expect(permits(given, { type: 'lead', hero: 'warrior', slots: slots('plain', 'plain') })).toEqual({ refused: true });
  });

  it('fills a slot left empty in the hive under way, which goes on with what it has set off', () => {
    const began = acted(at(), meet, { type: 'lead', hero: 'warrior', slots: [{ ability: 'warCry', form: 'plain' }], at: 0 }, { type: 'setOff', ability: 'warCry', cell: null, at: 0 });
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
    expect(next.hero).toEqual({ id: 'architect', slots: plan.slots, uses: {} });
    expect(next.heroes.next).toBeNull();
  });

  it('is planned in a session too, and this hive plays on as it is led (#589)', () => {
    const focus = acted(s, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
    const planned = acted(focus, plan);
    expect(leadsNext(planned)).toEqual({ id: 'architect', slots: plan.slots });
    expect(planned.hero).toEqual(focus.hero);
    expect(planned.session.mode).toBe('focus');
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
