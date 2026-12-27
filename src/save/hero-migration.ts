/**
 * Version 50 of the save (spec 09, Heroes; #538): what the player keeps of
 * the Heroes. A version 49 hive could be led by any of them, in any form,
 * for nothing: the one that leads it now is won, and leads it to its swarm
 * as it is; the trees begin ungrown.
 */
import { add, D } from '../engine/num';
import { encode, numOf } from './codec';
import { isPlain } from './shape';

/** An ungrown tree as version 50 wrote it: never the engine's own, which may change. */
const ungrown = () => ({ abilities: [], forks: [], slot: false });

export const withHeroes = (state: unknown): unknown =>
  isPlain(state) ? { ...state, heroes: { picked: isPlain(state.hero) ? [state.hero.id] : [], trees: { warrior: ungrown(), architect: ungrown(), matriarch: ungrown() }, next: null } } : state;

/** Each Hero's second ability, sold for 5 royal jelly at version 50 and had from the start since. */
const SECOND: Readonly<Record<string, string>> = { warrior: 'quarry', architect: 'sanctuary', matriarch: 'callToArms' };

/**
 * Version 51 of the save: a Hero starts with two abilities, and each upgrade
 * is bought by itself. A second ability bought before is its own for nothing
 * now, so its 5 jelly come back; a fork bought gave both upgrades, and does.
 */
export const withUpgrades = (state: unknown): unknown => {
  if (!isPlain(state) || !isPlain(state.heroes) || !isPlain(state.heroes.trees)) return state;
  let owed = 0;
  const trees = Object.fromEntries(
    Object.entries(state.heroes.trees).map(([hero, tree]) => {
      if (!isPlain(tree) || !Array.isArray(tree.abilities) || !Array.isArray(tree.forks)) return [hero, tree];
      if (tree.abilities.includes(SECOND[hero])) owed += 5;
      return [hero, { abilities: tree.abilities.filter((a) => a !== SECOND[hero]), upgrades: tree.forks.flatMap((ability) => [{ ability, form: 'first' }, { ability, form: 'second' }]), slot: tree.slot }];
    }),
  );
  return { ...state, jelly: owed === 0 ? state.jelly : encode(add(numOf(state.jelly), D(owed))), heroes: { ...state.heroes, trees } };
};

/** What a Hero has from the start since version 51. */
const STARTS: Readonly<Record<string, readonly string[]>> = { warrior: ['warCry', 'quarry'], architect: ['raisingDay', 'sanctuary'], matriarch: ['highSummer', 'callToArms'] };

/** `led` (a Hero, its slots and its uses) with only the abilities it starts with, as they start. */
const asStarted = (led: unknown): unknown => {
  if (!isPlain(led) || !Array.isArray(led.slots) || typeof led.id !== 'string') return led;
  const starts = STARTS[led.id] ?? [];
  const uses = isPlain(led.uses) ? { uses: Object.fromEntries(Object.entries(led.uses).filter(([a]) => starts.includes(a))) } : {};
  return { ...led, slots: starts.map((ability) => ({ ability, form: 'plain' })), ...uses };
};

/**
 * Version 52 of the save: a Hero's tree is grown with renown, earned by the
 * hives it leads (#555). Whatever jelly a tree cost comes back, and the trees
 * begin again. Who led a hive that banished a shell before was not kept, so
 * each such shell past the gate counts for every Hero.
 */
export const withRenown = (state: unknown): unknown => {
  if (!isPlain(state) || !isPlain(state.heroes) || !isPlain(state.heroes.trees) || !isPlain(state.ladder) || !Array.isArray(state.ladder.defeats)) return state;
  const count = (x: unknown): number => (Array.isArray(x) ? x.length : 0);
  const owed = Object.values(state.heroes.trees).reduce<number>((sum, t) => (isPlain(t) ? sum + 10 * count(t.abilities) + 5 * count(t.upgrades) + (t.slot === true ? 25 : 0) : sum), 0);
  const defeats = state.ladder.defeats.map((d) => (isPlain(d) && d.shell !== 'propylaia' ? { ...d, hero: 'every' } : d));
  const tree = () => ({ abilities: [], upgrades: [], slot: false });
  return {
    ...state,
    jelly: owed === 0 ? state.jelly : encode(add(numOf(state.jelly), D(owed))),
    hero: asStarted(state.hero),
    heroes: { ...state.heroes, trees: { warrior: tree(), architect: tree(), matriarch: tree() }, next: asStarted(state.heroes.next) },
    ladder: { ...state.ladder, defeats },
  };
};
