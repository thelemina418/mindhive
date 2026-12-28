/**
 * Version 56 of the save (#601): the Yard and the Rampart are gone, taken down
 * where they stood, and Raising day is Moving day, in every slot, use and
 * upgrade. One under way ends, its cooldown as it was, for it has no cell to
 * act on. The Work the Lodge didn't count for it stays uncounted by itself.
 */
import { isPlain } from './shape';

const GONE: readonly unknown[] = ['yard', 'rampart'];

const renamed = (id: unknown): unknown => (id === 'raisingDay' ? 'movingDay' : id);
const inList = (list: unknown): unknown => (Array.isArray(list) ? list.map((x: unknown) => (isPlain(x) ? { ...x, ability: renamed(x.ability) } : x)) : list);

function ledAs(hero: unknown): unknown {
  if (!isPlain(hero)) return hero;
  const { own: _, ...rest } = hero;
  const uses = isPlain(hero.uses) ? { uses: Object.fromEntries(Object.entries(hero.uses).map(([a, u]) => (a === 'raisingDay' && isPlain(u) ? ['movingDay', { ...u, cells: [], left: 0 }] : [a, u]))) } : {};
  return { ...rest, slots: inList(hero.slots), ...uses };
}

const worksLeft = (works: unknown, own: unknown): unknown =>
  isPlain(works) ? Object.fromEntries(Object.entries(works).flatMap(([key, w]) => (isPlain(w) && GONE.includes(w.kind) ? [] : [[key, isPlain(w) && key === own ? { ...w, free: true } : w]]))) : works;

export function withMovingDay(state: unknown): unknown {
  if (!isPlain(state)) return state;
  const { hero, heroes, groundworks } = state;
  const trees = isPlain(heroes) && isPlain(heroes.trees) ? { trees: Object.fromEntries(Object.entries(heroes.trees).map(([id, tree]) => [id, isPlain(tree) ? { ...tree, upgrades: inList(tree.upgrades) } : tree])) } : {};
  return {
    ...state,
    ...(hero === undefined ? {} : { hero: ledAs(hero) }),
    ...(isPlain(heroes) ? { heroes: { ...heroes, ...trees, next: ledAs(heroes.next) } } : {}),
    ...(groundworks === undefined ? {} : { groundworks: worksLeft(groundworks, isPlain(hero) ? hero.own : null) }),
  };
}
